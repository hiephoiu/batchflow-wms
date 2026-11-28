"""Stdlib HTTP WMS Web Server with Auth, Workspace Isolation, OCC Revision, Rate Limit, Zalo AI & KPIs."""
from __future__ import annotations

import hmac
import ipaddress
import json
import mimetypes
import os
import re
import secrets
import sys
import threading
import time
from collections import defaultdict, deque
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from urllib.parse import unquote, urlparse


def _load_local_env() -> None:
    """Load local .env pairs into os.environ without overriding existing env or unit tests."""
    if any(m in sys.modules for m in ("unittest", "pytest")) or os.environ.get("WMS_SKIP_DOTENV") == "1":
        return
    env_path = Path(__file__).resolve().parent / ".env"
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        if line.startswith("export "):
            line = line[len("export "):].strip()
        k, v = line.split("=", 1)
        key = k.strip()
        val = v.strip()
        if len(val) >= 2 and ((val[0] == val[-1] == '"') or (val[0] == val[-1] == "'")):
            val = val[1:-1]
        if key and key not in os.environ:
            os.environ[key] = val


_load_local_env()

import agent_zalo
import ai_engine
import eval_ai
import kpi
import routing
import sheets_bridge
import store

BASE = Path(__file__).resolve().parent
STATIC_DIR = BASE / "static"

SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; "
        "script-src 'self'; "
        "style-src 'self' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data:; "
        "connect-src 'self'; "
        "object-src 'none'; "
        "base-uri 'self'; "
        "form-action 'self'; "
        "frame-ancestors 'none'"
    ),
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
}

SENSITIVE_AUTH_PATHS = {"/api/auth/login", "/api/auth/change-password", "/api/public/track-order"}
MAX_BODY_BYTES = 1 * 1024 * 1024  # 1 MB max request body size


def _cors_headers_for(headers: Dict[str, str]) -> Dict[str, str]:
    origin = (headers.get("origin") or "").strip()
    if not origin:
        return {}
    raw_allowed = os.environ.get("ALLOWED_ORIGINS", "").strip()
    if not raw_allowed:
        return {}
    allowed = {o.strip().rstrip("/") for o in raw_allowed.split(",") if o.strip() and o.strip() != "*"}
    if origin.rstrip("/") not in allowed:
        return {}
    return {
        "Access-Control-Allow-Origin": origin,
        "Vary": "Origin",
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, X-WMS-Revision, If-Match, X-Webhook-Secret, X-Bot-Api-Secret-Token, Authorization",
    }


def _is_trusted_proxy_ip(addr: str) -> bool:
    try:
        ip_obj = ipaddress.ip_address(addr.strip())
        # Loopback, private RFC1918, or RFC6598 carrier-grade NAT (100.64.0.0/10 used by Railway proxy)
        return ip_obj.is_loopback or ip_obj.is_private or (ip_obj.version == 4 and ip_obj in ipaddress.ip_network("100.64.0.0/10"))
    except ValueError:
        return False


def _resolve_client_ip(remote_addr: str, headers: Dict[str, str]) -> str:
    """Resolve client IP without trusting spoofed left-side X-Forwarded-For entries."""
    if _is_trusted_proxy_ip(remote_addr):
        xff = headers.get("x-forwarded-for", "")
        if xff:
            parts = [p.strip() for p in xff.split(",") if p.strip()]
            # Rightmost valid IP added by edge proxy cannot be forged by client prepending XFF
            for cand in reversed(parts):
                try:
                    ipaddress.ip_address(cand)
                    return cand
                except ValueError:
                    continue
    return remote_addr or "127.0.0.1"


def _session_cookie_header(token: str, max_age: int, proto: str) -> str:
    secure_part = "; Secure" if proto == "https" else ""
    return f"wms_token={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={int(max_age)}{secure_part}"


class WMSApp:
    """Zero-dependency HTTP router & security middleware for WMS."""

    def __init__(
        self,
        db_path: Path = store.DEFAULT_DB,
        rate_limit_max: int = 120,
        rate_limit_window: int = 60,
        auth_rate_max: int = 15,
        auth_rate_window: int = 300,
    ):
        self.db_path = Path(db_path)
        self.rate_limit_max = rate_limit_max
        self.rate_limit_window = rate_limit_window
        self.auth_rate_max = auth_rate_max
        self.auth_rate_window = auth_rate_window
        self.webhook_secrets: Dict[str, str] = {}
        if os.environ.get("ZALO_WEBHOOK_SECRET_MAIN", "").strip():
            self.webhook_secrets[os.environ["ZALO_WEBHOOK_SECRET_MAIN"].strip()] = "ws-main"
        if os.environ.get("ZALO_WEBHOOK_SECRET_BRANCH", "").strip():
            self.webhook_secrets[os.environ["ZALO_WEBHOOK_SECRET_BRANCH"].strip()] = "ws-branch"
        self._hits: Dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()
        self._last_alert_ts = 0.0
        store.initialize(self.db_path)
        try:
            store.maybe_auto_backup(interval_hours=6.0, keep=7, path=self.db_path)
        except Exception as bk_err:
            print(f"[WMS WARN] Auto-backup skipped: {type(bk_err).__name__}", file=sys.stderr)

    def _notify_admin_500(self, method: str, path: str, exc_name: str) -> None:
        bot_token = os.environ.get("ZALO_BOT_TOKEN", "").strip()
        raw_admins = os.environ.get("ZALO_ADMIN_IDS", "").strip()
        if not bot_token or not raw_admins:
            return
        now_t = time.monotonic()
        with self._lock:
            if now_t - self._last_alert_ts < 60.0:
                return
            self._last_alert_ts = now_t
        admin_ids = [x.strip() for x in raw_admins.split(",") if x.strip()]
        msg = f"⚠️ [WMS Alert 500] Lỗi nội bộ tại {method} {path} ({exc_name}). Vui lòng kiểm tra Railway Logs."

        def _send():
            for aid in admin_ids[:3]:
                try:
                    agent_zalo.send_zalo_bot_message(bot_token, aid, msg)
                except Exception:
                    pass

        threading.Thread(target=_send, daemon=True).start()

    def _json_resp(self, status: int, data: Dict, extra_headers: Optional[Dict[str, str]] = None) -> Tuple[int, Dict[str, str], bytes]:
        headers = {"Content-Type": "application/json; charset=utf-8", **SECURITY_HEADERS}
        if extra_headers:
            headers.update(extra_headers)
        return status, headers, json.dumps(data, ensure_ascii=False).encode("utf-8")

    def _bytes_resp(self, status: int, content_type: str, body: bytes, extra_headers: Optional[Dict[str, str]] = None) -> Tuple[int, Dict[str, str], bytes]:
        headers = {"Content-Type": content_type, **SECURITY_HEADERS}
        if extra_headers:
            headers.update(extra_headers)
        return status, headers, body

    def _extract_token(self, headers: Dict[str, str]) -> str:
        auth = headers.get("authorization", "")
        if auth.startswith("Bearer "):
            return auth[7:].strip()
        raw_cookie = headers.get("cookie", "")
        if raw_cookie:
            jar = cookies.SimpleCookie()
            try:
                jar.load(raw_cookie)
                if "wms_token" in jar:
                    return jar["wms_token"].value.strip()
            except Exception:
                pass
        return ""

    def _parse_revision(self, headers: Dict[str, str], body_json: Dict) -> Optional[int]:
        if_match = headers.get("if-match")
        if if_match is not None and if_match.strip():
            cleaned = if_match.strip().strip('"').lstrip("W/")
            try:
                return int(cleaned)
            except ValueError:
                raise ValueError("Header If-Match không hợp lệ.")
        if "revision" in body_json and body_json["revision"] is not None:
            try:
                return int(body_json["revision"])
            except (TypeError, ValueError):
                raise ValueError("Trường revision không hợp lệ.")
        return None

    def _check_rate_limit(self, client_ip: str, path: str, body_json: Optional[Dict] = None) -> bool:
        now_t = time.monotonic()
        checks = [(f"{client_ip}:{path}", self.rate_limit_max, self.rate_limit_window)]
        if path in SENSITIVE_AUTH_PATHS:
            checks.append((f"auth:{client_ip}:{path}", self.auth_rate_max, self.auth_rate_window))
            if path == "/api/auth/login" and isinstance(body_json, dict):
                uname = str(body_json.get("username") or "").strip().lower()
                if uname:
                    checks.append((f"auth_user:{uname}", self.auth_rate_max, self.auth_rate_window))
            elif path == "/api/public/track-order" and isinstance(body_json, dict):
                oid = str(body_json.get("order_id") or "").strip().upper()
                if oid:
                    checks.append((f"track_oid:{oid}", self.auth_rate_max, self.auth_rate_window))

        with self._lock:
            for key, max_hits, win_sec in checks:
                q = self._hits[key]
                while q and now_t - q[0] > win_sec:
                    q.popleft()
                if len(q) >= max_hits:
                    return False
            for key, _, _ in checks:
                self._hits[key].append(now_t)
        return True

    def _match_webhook_secret(self, service_key: str, provided_secret: str) -> Optional[str]:
        if not provided_secret:
            return None
        for expected, ws_id in self.webhook_secrets.items():
            if expected and hmac.compare_digest(provided_secret, expected):
                return ws_id
        for ws_id in ("ws-main", "ws-branch"):
            row = store.get_integration(ws_id, service_key, path=self.db_path)
            sec = (row.get("secret_key") if row else "") or ""
            if sec and hmac.compare_digest(provided_secret, sec):
                return ws_id
        return None

    def dispatch(
        self,
        method: str,
        raw_path: str,
        raw_headers: Dict[str, str],
        body: bytes = b"",
        remote_addr: str = "127.0.0.1",
    ) -> Tuple[int, Dict[str, str], bytes]:
        headers = {k.lower(): v for k, v in raw_headers.items()}
        cors_hdrs = _cors_headers_for(headers)

        def with_cors(resp: Tuple[int, Dict[str, str], bytes]) -> Tuple[int, Dict[str, str], bytes]:
            if not cors_hdrs:
                return resp
            st, h, payload = resp
            merged = dict(h)
            merged.update(cors_hdrs)
            return st, merged, payload

        if len(body) > MAX_BODY_BYTES:
            return with_cors(self._json_resp(413, {"error": "Dữ liệu gửi lên vượt quá giới hạn 1 MB."}))

        parsed = urlparse(raw_path)
        path = unquote(parsed.path)
        if method == "OPTIONS":
            return with_cors(self._bytes_resp(204, "text/plain; charset=utf-8", b""))

        raw_host = headers.get("host", "127.0.0.1:5050").strip()
        safe_host = raw_host if re.fullmatch(r"[A-Za-z0-9.\-:]{1,120}", raw_host) else "127.0.0.1:5050"
        proto = headers.get("x-forwarded-proto", "https" if "up.railway.app" in safe_host else "http").strip().lower()
        if proto not in ("http", "https"):
            proto = "https" if "up.railway.app" in safe_host else "http"
        base_url = (os.environ.get("PUBLIC_BASE_URL") or f"{proto}://{safe_host}").rstrip("/")

        try:
            body_json = json.loads(body.decode("utf-8")) if body else {}
            if not isinstance(body_json, dict):
                body_json = {}
        except Exception:
            body_json = {}

        client_ip = _resolve_client_ip(remote_addr, headers)
        if method == "POST" and not self._check_rate_limit(client_ip, path, body_json):
            return with_cors(self._json_resp(429, {"error": "Quá nhiều yêu cầu liên tiếp. Vui lòng thử lại sau ít phút."}))

        return with_cors(self._dispatch_inner(method, path, headers, body, body_json, base_url, proto))

    def _dispatch_inner(
        self,
        method: str,
        path: str,
        headers: Dict[str, str],
        body: bytes,
        body_json: Dict,
        base_url: str,
        proto: str,
    ) -> Tuple[int, Dict[str, str], bytes]:

        token = self._extract_token(headers)
        session = store.get_session(token, path=self.db_path) if token else None

        def need_auth(roles=None):
            if not session:
                return self._json_resp(401, {"error": "Chưa đăng nhập hoặc phiên đăng nhập đã hết hạn."})
            if roles and session["role"] not in roles:
                return self._json_resp(403, {"error": f"Tài khoản quyền '{session['role']}' không có phép thực hiện thao tác này."})
            return None

        try:
            # --- Static files ---
            if method == "GET" and path == "/":
                return self._bytes_resp(
                    200,
                    "text/html; charset=utf-8",
                    (STATIC_DIR / "index.html").read_bytes(),
                    {"Cache-Control": "no-cache, must-revalidate"},
                )

            if method == "GET" and path == "/sw.js":
                sw = STATIC_DIR / "sw.js"
                if sw.is_file():
                    return self._bytes_resp(
                        200,
                        "application/javascript; charset=utf-8",
                        sw.read_bytes(),
                        {"Cache-Control": "no-cache, must-revalidate"},
                    )

            if method == "GET" and path == "/favicon.ico":
                fav = STATIC_DIR / "favicon.svg"
                if fav.is_file():
                    return self._bytes_resp(200, "image/svg+xml", fav.read_bytes())

            if method == "GET" and path.startswith("/static/"):
                rel = path[len("/static/"):]
                target = (STATIC_DIR / rel).resolve()
                if not str(target).startswith(str(STATIC_DIR.resolve())) or not target.is_file():
                    return self._json_resp(404, {"error": "Không tìm thấy tệp tĩnh."})
                ctype, _ = mimetypes.guess_type(str(target))
                if target.suffix == ".js":
                    ctype = "application/javascript; charset=utf-8"
                elif target.suffix == ".css":
                    ctype = "text/css; charset=utf-8"
                elif target.suffix == ".svg":
                    ctype = "image/svg+xml"
                else:
                    ctype = ctype or "application/octet-stream"
                cache_hdr = "public, max-age=604800" if rel in ("three.min.js", "OrbitControls.js") else "no-cache, must-revalidate"
                return self._bytes_resp(200, ctype, target.read_bytes(), {"Cache-Control": cache_hdr})

            if method == "GET" and path == "/api/health":
                hc = store.health_check(self.db_path)
                return self._json_resp(200 if hc.get("ok") else 503, {"status": "ok" if hc.get("ok") else "degraded", "db": hc.get("db"), "time": store.now_iso()})

            # --- Public Auth Config & Customer Order Tracking ---
            if method == "GET" and path == "/api/auth/config":
                return self._json_resp(200, {"demo_mode": os.environ.get("DEMO_MODE", "").strip() == "1"})

            if method == "POST" and path == "/api/public/track-order":
                order = store.public_track_order(body_json.get("order_id", ""), body_json.get("phone", ""), path=self.db_path)
                return self._json_resp(200, {"order": order})

            # --- Auth ---
            if method == "POST" and path == "/api/auth/login":
                rem = bool(body_json.get("remember_me"))
                sess = store.authenticate(
                    body_json.get("username", ""), body_json.get("password", ""), remember_me=rem, path=self.db_path
                )
                max_age = 2592000 if rem else 43200
                cookie_val = _session_cookie_header(sess["token"], max_age, proto)
                return self._json_resp(200, sess, {"Set-Cookie": cookie_val})

            if method == "POST" and path == "/api/auth/logout":
                store.logout(token, path=self.db_path)
                return self._json_resp(200, {"ok": True}, {"Set-Cookie": _session_cookie_header("", 0, proto)})

            if method == "GET" and path == "/api/auth/me":
                err = need_auth()
                return err if err else self._json_resp(200, session)

            if method == "POST" and path == "/api/auth/change-password":
                err = need_auth()
                if err:
                    return err
                store.change_password(
                    session["username"],
                    body_json.get("current_password", ""),
                    body_json.get("new_password", ""),
                    keep_token=token,
                    path=self.db_path,
                )
                return self._json_resp(200, {"ok": True})

            # --- Warehouse Snapshot ---
            if method == "GET" and path == "/api/warehouse":
                err = need_auth()
                if err:
                    return err
                ws_id = session["workspace_id"]
                ws = store.workspace_info(ws_id, path=self.db_path)
                raw_ints = store.list_integrations(ws_id, path=self.db_path)
                safe_ints = [
                    it if session["role"] == "admin" else {**it, "secret_key": ""}
                    for it in raw_ints
                ]
                return self._json_resp(
                    200,
                    {
                        "workspace": ws,
                        "revision": ws["revision"],
                        "user": {
                            "username": session["username"],
                            "full_name": session["full_name"],
                            "role": session["role"],
                        },
                        "inventory": store.inventory(ws_id, path=self.db_path),
                        "lots": store.lot_inventory(ws_id, path=self.db_path),
                        "orders": store.list_orders(ws_id, path=self.db_path),
                        "waves": store.list_waves(ws_id, path=self.db_path),
                        "history": store.history(ws_id, path=self.db_path),
                        "kpis": kpi.compute_kpis(ws_id, path=self.db_path),
                        "zalo_summary": agent_zalo.aggregate_zalo_orders(ws_id, path=self.db_path),
                        "zalo_messages": store.list_zalo_messages(ws_id, path=self.db_path),
                        "zalo_handoffs": store.list_zalo_handoffs(ws_id, path=self.db_path),
                        "stocktakes": store.list_stocktakes(ws_id, path=self.db_path),
                        "audit_logs": store.list_audit_logs(ws_id, path=self.db_path),
                        "customers": store.list_customers(ws_id, path=self.db_path),
                        "integrations": safe_ints,
                        "users": store.list_users(ws_id, path=self.db_path),
                        "blueprint": sheets_bridge.integration_blueprint(base_url),
                        "ai_status": agent_zalo.get_ai_status(ws_id, path=self.db_path),
                        "ai_settings": store.get_ai_settings(ws_id, path=self.db_path) if session["role"] in ("admin", "staff") else {},
                        "ai_metrics": store.get_ai_metrics(ws_id, path=self.db_path) if session["role"] in ("admin", "staff") else {},
                        "ai_eval_runs": store.list_ai_eval_runs(ws_id, path=self.db_path) if session["role"] in ("admin", "staff") else [],
                        "notifications": store.list_notifications(ws_id, session["username"], path=self.db_path),
                        "demo_mode": os.environ.get("DEMO_MODE", "").strip() == "1",
                    },
                )

            # --- FIFO Preview / Issue / Receive ---
            if method == "POST" and path == "/api/warehouse/preview":
                err = need_auth()
                if err:
                    return err
                items = body_json.get("items") or {}
                if isinstance(items, list):
                    req_map: Dict[str, int] = {}
                    for row in items:
                        sku = (row.get("sku") or "").strip().upper()
                        qty = row.get("quantity")
                        if type(qty) is not int or qty <= 0:
                            raise ValueError(f"{sku}: số lượng phải là số nguyên dương.")
                        req_map[sku] = req_map.get(sku, 0) + qty
                elif isinstance(items, dict):
                    req_map = {str(k).strip().upper(): v for k, v in items.items()}
                else:
                    raise ValueError("Định dạng danh sách xuất không hợp lệ.")
                return self._json_resp(200, {"lines": store.preview_issue(session["workspace_id"], req_map, path=self.db_path)})

            if method == "POST" and path == "/api/warehouse/issue":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                rev = self._parse_revision(headers, body_json)
                raw_items = body_json.get("items")
                req_map: Dict[str, int] = {}
                if isinstance(raw_items, list):
                    for row in raw_items:
                        sku = (row.get("sku") or "").strip().upper()
                        qty = row.get("quantity")
                        if type(qty) is not int or qty <= 0:
                            raise ValueError(f"{sku}: số lượng xuất phải là số nguyên dương.")
                        req_map[sku] = req_map.get(sku, 0) + qty
                elif isinstance(raw_items, dict):
                    req_map = {str(k).strip().upper(): v for k, v in raw_items.items()}
                else:
                    raise ValueError("Thiếu danh sách hàng xuất kho.")
                req_token = (body_json.get("request_token") or "").strip() or os.urandom(12).hex()
                partner = (body_json.get("partner_name") or "Khách lẻ").strip()
                order_id = (body_json.get("order_id") or "").strip() or None
                inv_id, new_rev, lines = store.issue(
                    session["workspace_id"], req_map, token=req_token, actor=session["username"],
                    partner_name=partner, expected_revision=rev, order_id=order_id, path=self.db_path,
                )
                return self._json_resp(200, {"invoice_id": inv_id, "revision": new_rev, "lines": lines})

            if method == "POST" and path == "/api/warehouse/receive":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                rev = self._parse_revision(headers, body_json)
                req_token = (body_json.get("request_token") or "").strip() or os.urandom(12).hex()
                receipt_id, new_rev = store.receive(
                    session["workspace_id"],
                    body_json.get("items") or [],
                    token=req_token,
                    actor=session["username"],
                    partner_name=(body_json.get("partner_name") or "Nhà cung cấp").strip(),
                    expected_revision=rev,
                    allow_past_expiry=bool(body_json.get("allow_past_expiry", False)),
                    path=self.db_path,
                )
                return self._json_resp(200, {"receipt_id": receipt_id, "revision": new_rev})

            if method == "POST" and path == "/api/warehouse/reset-data":
                err = need_auth({"admin"})
                if err:
                    return err
                is_prod_env = bool(
                    (os.environ.get("RAILWAY_ENVIRONMENT", "").strip() or os.environ.get("PRODUCTION_MODE", "").strip() == "1")
                    and os.environ.get("DEMO_MODE", "").strip() != "1"
                )
                if is_prod_env and str(body_json.get("confirm_text") or "").strip().upper() != "RESET":
                    return self._json_resp(403, {"error": "Vui lòng nhập xác nhận RESET để đặt lại dữ liệu kho."})
                new_rev = store.reset_demo_data(session["workspace_id"], path=self.db_path)
                return self._json_resp(200, {"ok": True, "revision": new_rev, "message": "Đã đặt lại dữ liệu kho về ban đầu."})

            # --- Routing ---
            if method == "POST" and path == "/api/warehouse/route":
                err = need_auth()
                if err:
                    return err
                ws_id = session["workspace_id"]
                strategy = body_json.get("strategy", "optimal")
                if strategy not in ("optimal", "lshape", "largest_gap"):
                    strategy = "optimal"
                inv = {r["sku"]: r for r in store.inventory(ws_id, path=self.db_path)}
                skus = [str(s).strip().upper() for s in (body_json.get("skus") or []) if str(s).strip()]
                lot_notes: Dict[str, str] = {}

                if body_json.get("order_ids"):
                    order_ids = [str(oid).strip() for oid in (body_json.get("order_ids") or []) if str(oid).strip()]
                    req_map: Dict[str, int] = {}
                    sku_list: List[str] = []
                    for oid in order_ids:
                        order = store.get_order(ws_id, oid, path=self.db_path)
                        for l in order["lines"]:
                            sku_list.append(l["sku"])
                            req_map[l["sku"]] = req_map.get(l["sku"], 0) + l["requested_qty"]
                    skus = sku_list
                    try:
                        for a in store.preview_issue(ws_id, req_map, path=self.db_path):
                            lot_notes[a["sku"]] = (lot_notes.get(a["sku"], "") + f" {a['lot']} ({a['quantity']} {a['unit']})").strip()
                    except ValueError:
                        pass
                elif body_json.get("order_id"):
                    order = store.get_order(ws_id, body_json["order_id"], path=self.db_path)
                    skus = [l["sku"] for l in order["lines"]]
                    req_map = {}
                    for l in order["lines"]:
                        req_map[l["sku"]] = req_map.get(l["sku"], 0) + l["requested_qty"]
                    try:
                        for a in store.preview_issue(ws_id, req_map, path=self.db_path):
                            lot_notes[a["sku"]] = (lot_notes.get(a["sku"], "") + f" {a['lot']} ({a['quantity']} {a['unit']})").strip()
                    except ValueError:
                        pass
                elif body_json.get("invoice_id"):
                    _, lines = store.invoice_data(ws_id, body_json["invoice_id"], path=self.db_path)
                    skus = list(dict.fromkeys(l["sku"] for l in lines))
                    for l in lines:
                        lot_notes[l["sku"]] = (lot_notes.get(l["sku"], "") + f" {l['lot']} ({l['quantity']} {l['unit']})").strip()

                skus = list(dict.fromkeys(skus))
                if not skus:
                    raise ValueError("Chưa chọn mã hàng hoặc phiếu để tính lộ trình.")
                missing = [s for s in skus if s not in inv]
                if missing:
                    raise ValueError(f"Mã không tồn tại trong kho: {', '.join(missing)}")
                rows = [dict(inv[s], lot_plan=lot_notes.get(s, "")) for s in skus]
                max_rack = max((routing.rack_number(r["rack"]) for r in inv.values()), default=6)
                return self._json_resp(200, routing.calculate_route(rows, strategy=strategy, num_racks=max_rack))

            if method == "POST" and path == "/api/warehouse/route-wave":
                err = need_auth()
                if err:
                    return err
                ws_id = session["workspace_id"]
                inv = {r["sku"]: r for r in store.inventory(ws_id, path=self.db_path)}
                order_ids = [str(oid).strip() for oid in (body_json.get("order_ids") or []) if str(oid).strip()]
                if not order_ids:
                    raise ValueError("Chưa chọn đơn hàng nào để chia Wave & tính lộ trình.")
                all_orders = {o["id"]: o for o in store.list_orders(ws_id, path=self.db_path)}
                selected_orders = [all_orders[oid] for oid in order_ids if oid in all_orders]
                if not selected_orders:
                    raise ValueError("Không tìm thấy đơn hàng hợp lệ.")

                req_pickers = [str(u).strip() for u in (body_json.get("pickers") or []) if str(u).strip()]
                all_users = {
                    u["username"]: u
                    for u in store.list_users(ws_id, path=self.db_path)
                    if int(u.get("active", 1)) == 1 and u.get("role") in ("admin", "staff")
                }
                if req_pickers:
                    picker_objs = [
                        {
                            "username": u,
                            "full_name": all_users[u]["full_name"],
                            "color": routing.PICKER_PALETTE[i % len(routing.PICKER_PALETTE)],
                        }
                        for i, u in enumerate(req_pickers)
                        if u in all_users
                    ]
                else:
                    staff_list = [u for u in all_users.values() if u["role"] == "staff"] or list(all_users.values())
                    picker_objs = [
                        {
                            "username": u["username"],
                            "full_name": u["full_name"],
                            "color": routing.PICKER_PALETTE[i % len(routing.PICKER_PALETTE)],
                        }
                        for i, u in enumerate(staff_list[:4])
                    ]
                if not picker_objs:
                    raise ValueError("Không tìm thấy nhân viên Picker khả dụng.")

                mode = body_json.get("mode", "zone")
                strategy = body_json.get("strategy", "optimal")
                max_rack = max((routing.rack_number(r["rack"]) for r in inv.values()), default=6)
                if body_json.get("compare"):
                    return self._json_resp(
                        200,
                        routing.compare_wave_strategies(selected_orders, inv, picker_objs, mode=mode, num_racks=max_rack),
                    )
                plan = routing.plan_multi_picker_wave(
                    selected_orders, inv, picker_objs, mode=mode, strategy=strategy, num_racks=max_rack
                )
                return self._json_resp(200, plan)

            # --- Products CRUD ---
            if method == "POST" and path == "/api/products":
                err = need_auth({"admin"})
                if err:
                    return err
                rev = self._parse_revision(headers, body_json)
                new_rev = store.upsert_product(
                    session["workspace_id"], body_json, actor=session["username"], expected_revision=rev, path=self.db_path
                )
                return self._json_resp(200, {"ok": True, "revision": new_rev})

            if method == "DELETE" and path.startswith("/api/products/"):
                err = need_auth({"admin"})
                if err:
                    return err
                sku = path[len("/api/products/"):].strip().upper()
                rev = self._parse_revision(headers, body_json)
                new_rev = store.delete_product(
                    session["workspace_id"], sku, actor=session["username"], expected_revision=rev, path=self.db_path
                )
                return self._json_resp(200, {"ok": True, "revision": new_rev})

            # --- Stocktake ---
            if method == "POST" and path == "/api/stocktake":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                rev = self._parse_revision(headers, body_json)
                new_rev = store.stocktake_adjust(
                    session["workspace_id"],
                    int(body_json.get("lot_id", 0)),
                    body_json.get("actual_qty"),
                    (body_json.get("reason") or "Kiểm kê định kỳ").strip(),
                    actor=session["username"],
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, {"ok": True, "revision": new_rev})

            # --- Orders ---
            if method == "POST" and path == "/api/orders":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                order = store.create_order(
                    workspace_id=session["workspace_id"],
                    customer_name=(body_json.get("customer_name") or "Khách hàng").strip(),
                    items=body_json.get("items") or [],
                    source=body_json.get("source", "APPSHEET"),
                    customer_phone=(body_json.get("customer_phone") or "").strip(),
                    deadline_hours=float(body_json.get("deadline_hours", 4.0)),
                    notes=(body_json.get("notes") or "").strip(),
                    actor=session["username"],
                    path=self.db_path,
                )
                return self._json_resp(200, {"order": order})

            if method == "POST" and path.startswith("/api/orders/") and path.endswith("/status"):
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                order_id = path[len("/api/orders/"):-len("/status")].strip("/")
                rev = self._parse_revision(headers, body_json)
                order, new_rev = store.update_order_status(
                    session["workspace_id"], order_id, body_json.get("status", ""),
                    actor=session["username"], expected_revision=rev, path=self.db_path,
                )
                return self._json_resp(200, {"order": order, "revision": new_rev})

            if method == "POST" and path.startswith("/api/orders/") and path.endswith("/assign"):
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                order_id = path[len("/api/orders/"):-len("/assign")].strip("/")
                rev = self._parse_revision(headers, body_json)
                assigned_to = (body_json.get("assigned_to") or "").strip()
                confirm_flag = bool(body_json.get("confirm"))
                assign_note = (body_json.get("note") or "").strip()
                order, new_rev = store.assign_order(
                    session["workspace_id"], order_id, assigned_to,
                    actor=session["username"], expected_revision=rev,
                    confirm=confirm_flag, note=assign_note, path=self.db_path,
                )
                notif = None
                zalo_notified = False
                if assigned_to:
                    users = store.list_users(session["workspace_id"], path=self.db_path)
                    target_u = next((u for u in users if u["username"] == assigned_to), None)
                    items_txt = ", ".join(f"{l['requested_qty']} {l['unit']} {l['product_name']}" for l in order["lines"])
                    dl_txt = order["deadline_at"][:16].replace("T", " ")
                    title = f"Đơn được giao: {order['id']}"
                    body_msg = f"Khách: {order['customer_name']} · {items_txt} · Hạn {dl_txt} (Điều phối: {session['full_name']})"
                    if assign_note:
                        body_msg += f" · Ghi chú: {assign_note}"
                    bot_token = os.environ.get("ZALO_BOT_TOKEN", "").strip()
                    if target_u and target_u.get("zalo_user_id") and bot_token:
                        z_txt = f"🔔 {title}\n{body_msg}\nAnh/chị vào hệ thống BatchFlow WMS để tiếp nhận và soạn đơn giúp em nhé!"
                        z_res = agent_zalo.send_zalo_bot_message(bot_token, target_u["zalo_user_id"], z_txt)
                        zalo_notified = bool(z_res.get("ok"))
                    notif = store.create_notification(
                        session["workspace_id"], assigned_to, title, body_msg,
                        order_id=order["id"], kind="ASSIGN_ORDER", zalo_sent=zalo_notified, path=self.db_path,
                    )
                return self._json_resp(200, {"order": order, "revision": new_rev, "notification": notif, "zalo_notified": zalo_notified})

            if method == "POST" and path.startswith("/api/orders/") and path.endswith("/edit"):
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                order_id = path[len("/api/orders/"):-len("/edit")].strip("/")
                rev = self._parse_revision(headers, body_json)
                order, new_rev = store.edit_order(
                    workspace_id=session["workspace_id"],
                    order_id=order_id,
                    actor=session["username"],
                    customer_name=body_json.get("customer_name"),
                    customer_phone=body_json.get("customer_phone"),
                    delivery_address=body_json.get("delivery_address"),
                    deadline_at=body_json.get("deadline_at"),
                    notes=body_json.get("notes"),
                    items=body_json.get("items"),
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, {"order": order, "revision": new_rev})

            if method == "POST" and path == "/api/orders/bulk-demo":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                rev = self._parse_revision(headers, body_json)
                count = int(body_json.get("count") or 200)
                auto_rep = bool(body_json.get("auto_replenish", True))
                res = store.generate_bulk_demo_orders(
                    session["workspace_id"],
                    count=count,
                    actor=session["username"],
                    auto_replenish=auto_rep,
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, res)

            if method == "POST" and path == "/api/orders/import-batch":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                rev = self._parse_revision(headers, body_json)
                rows = body_json.get("rows") or []
                auto_rep = bool(body_json.get("auto_replenish", False))
                res = store.bulk_import_orders(
                    session["workspace_id"],
                    rows=rows,
                    actor=session["username"],
                    auto_replenish=auto_rep,
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, res)

            # --- Multi-Picker Wave Picking ---
            if method == "POST" and path == "/api/waves":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                rev = self._parse_revision(headers, body_json)
                res = store.create_pick_wave(
                    workspace_id=session["workspace_id"],
                    order_ids=body_json.get("order_ids") or [],
                    picker_usernames=body_json.get("pickers") or [],
                    mode=body_json.get("mode", "zone"),
                    strategy=body_json.get("strategy", "optimal"),
                    wave_name=body_json.get("wave_name", ""),
                    actor=session["username"],
                    reassign_existing=bool(body_json.get("reassign_existing", False)),
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, res)

            if method == "POST" and path == "/api/users/seed-demo-pickers":
                err = need_auth({"admin"})
                if err:
                    return err
                rev = self._parse_revision(headers, body_json)
                res = store.seed_demo_pickers(
                    session["workspace_id"],
                    actor=session["username"],
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, res)

            if method == "POST" and path.startswith("/api/waves/") and path.endswith("/picker-status"):
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                wave_id = path[len("/api/waves/"):-len("/picker-status")].strip("/")
                rev = self._parse_revision(headers, body_json)
                picker_u = (body_json.get("picker_username") or session["username"]).strip()
                res = store.update_wave_assignment_status(
                    workspace_id=session["workspace_id"],
                    wave_id=wave_id,
                    picker_username=picker_u,
                    new_status=(body_json.get("status") or "").strip().upper(),
                    actor=session["username"],
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, res)

            if method == "POST" and path.startswith("/api/waves/") and path.endswith("/complete"):
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                wave_id = path[len("/api/waves/"):-len("/complete")].strip("/")
                rev = self._parse_revision(headers, body_json)
                res = store.complete_pick_wave_fifo(
                    workspace_id=session["workspace_id"],
                    wave_id=wave_id,
                    actor=session["username"],
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, res)

            if method == "POST" and path.startswith("/api/waves/") and path.endswith("/cancel"):
                err = need_auth({"admin"})
                if err:
                    return err
                wave_id = path[len("/api/waves/"):-len("/cancel")].strip("/")
                rev = self._parse_revision(headers, body_json)
                new_rev = store.cancel_pick_wave(
                    workspace_id=session["workspace_id"],
                    wave_id=wave_id,
                    actor=session["username"],
                    expected_revision=rev,
                    path=self.db_path,
                )
                return self._json_resp(200, {"ok": True, "revision": new_rev})

            # --- Invoices & Exports ---
            if method == "POST" and path.startswith("/api/invoices/") and path.endswith("/cancel"):
                err = need_auth({"admin"})
                if err:
                    return err
                inv_id = path[len("/api/invoices/"):-len("/cancel")].strip("/")
                rev = self._parse_revision(headers, body_json)
                new_rev = store.cancel_invoice(
                    session["workspace_id"], inv_id,
                    reason=(body_json.get("reason") or "Khách trả hàng / hủy phiếu").strip(),
                    actor=session["username"], expected_revision=rev, path=self.db_path,
                )
                return self._json_resp(200, {"ok": True, "revision": new_rev})

            if method == "GET" and path.startswith("/api/invoices/") and path.endswith("/html"):
                err = need_auth()
                if err:
                    return err
                inv_id = path[len("/api/invoices/"):-len("/html")].strip("/")
                html_doc = store.render_invoice_html(session["workspace_id"], inv_id, path=self.db_path)
                return self._bytes_resp(200, "text/html; charset=utf-8", html_doc.encode("utf-8"))

            if method == "GET" and path.startswith("/api/invoices/") and path.endswith("/csv"):
                err = need_auth()
                if err:
                    return err
                inv_id = path[len("/api/invoices/"):-len("/csv")].strip("/")
                csv_doc = store.render_invoice_csv(session["workspace_id"], inv_id, path=self.db_path)
                return self._bytes_resp(
                    200, "text/csv; charset=utf-8", csv_doc.encode("utf-8"),
                    {"Content-Disposition": f'attachment; filename="{inv_id}.csv"'},
                )

            # --- Integrations ---
            if method == "GET" and path == "/api/integrations":
                err = need_auth()
                if err:
                    return err
                raw_ints = store.list_integrations(session["workspace_id"], path=self.db_path)
                integrations = [
                    it if session["role"] == "admin" else {**it, "secret_key": ""}
                    for it in raw_ints
                ]
                return self._json_resp(200, {"integrations": integrations})

            if method == "GET" and path == "/api/integrations/zalo-bot/status":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                bot_token = os.environ.get("ZALO_BOT_TOKEN", "").strip()
                row = store.get_integration("ws-main", "zalo_bot", path=self.db_path)
                me = agent_zalo.get_zalo_bot_me(bot_token) if bot_token else {"ok": False, "description": "Chưa cấu hình ZALO_BOT_TOKEN trên máy chủ."}
                masked = (bot_token[:8] + "..." + bot_token[-6:]) if len(bot_token) > 16 else ("***" if bot_token else "")
                return self._json_resp(
                    200,
                    {
                        "bot_info": me,
                        "token_masked": masked,
                        "token_configured": bool(bot_token),
                        "webhook_url": f"{base_url}/api/webhook/zalo-bot",
                        "integration": row,
                        "ai_status": agent_zalo.get_ai_status("ws-main", path=self.db_path),
                    },
                )

            if method == "POST" and path == "/api/integrations/zalo-bot/sync":
                err = need_auth({"admin"})
                if err:
                    return err
                bot_token = (body_json.get("bot_token") or os.environ.get("ZALO_BOT_TOKEN") or "").strip()
                if not bot_token:
                    raise ValueError("Chưa cấu hình ZALO_BOT_TOKEN trên máy chủ hoặc trong biểu mẫu.")
                row = store.get_integration("ws-main", "zalo_bot", path=self.db_path)
                secret_tok = (
                    (body_json.get("secret_token") or "").strip()
                    or os.environ.get("ZALO_BOT_SECRET", "").strip()
                    or (row.get("secret_key") if row else "")
                )
                if not secret_tok:
                    secret_tok = secrets.token_urlsafe(24)
                webhook_url = (body_json.get("webhook_url") or f"{base_url}/api/webhook/zalo-bot").strip()
                me_res = agent_zalo.get_zalo_bot_me(bot_token)
                wh_res = agent_zalo.set_zalo_bot_webhook(bot_token, webhook_url, secret_tok)
                if not wh_res.get("ok"):
                    return self._json_resp(400, {"error": f"Zalo setWebhook thất bại: {wh_res.get('description') or wh_res}", "bot_info": me_res, "webhook_res": wh_res})
                bot_res = me_res.get("result") or {}
                bot_name = bot_res.get("display_name") or "BatchFlow Bot"
                acc_name = bot_res.get("account_name") or "batchflow_demo_bot"
                cfg = json.dumps(
                    {
                        "invite_url": os.environ.get("ZALO_BOT_URL", "").strip() or "",
                        "account_name": acc_name,
                        "bot_name": bot_name,
                        "token_configured": True,
                        "webhook_registered_at": store.now_iso(),
                    },
                    ensure_ascii=False,
                )
                updated = store.update_integration(
                    "ws-main",
                    "zalo_bot",
                    "CONNECTED",
                    actor=session["username"],
                    notes=f"{bot_name} (@{acc_name}) đã kết nối 2 chiều qua Zalo Bot Platform API.",
                    secret_key=secret_tok,
                    config_json=cfg,
                    path=self.db_path,
                )
                return self._json_resp(200, {"ok": True, "integration": updated, "bot_info": me_res, "webhook_res": wh_res})

            if method == "POST" and path.startswith("/api/integrations/") and path.endswith("/status"):
                err = need_auth({"admin"})
                if err:
                    return err
                service_key = path[len("/api/integrations/"):-len("/status")].strip("/")
                new_status = body_json.get("status", "CONNECTED")
                notes = body_json.get("notes")
                row = store.update_integration(
                    session["workspace_id"], service_key, new_status, actor=session["username"], notes=notes, path=self.db_path
                )
                return self._json_resp(200, {"integration": row})

            # --- Users, Notifications & Accounts ---
            if method == "GET" and path == "/api/admin/backup":
                err = need_auth({"admin"})
                if err:
                    return err
                snap_bytes = store.create_backup_bytes(session["workspace_id"], session["username"], path=self.db_path)
                fname = f"wms-backup-{store.now_dt().strftime('%Y%m%d-%H%M%S')}.db"
                return self._bytes_resp(
                    200,
                    "application/octet-stream",
                    snap_bytes,
                    {"Content-Disposition": f'attachment; filename="{fname}"', "Cache-Control": "no-store"},
                )

            if method == "POST" and path == "/api/admin/backup":
                err = need_auth({"admin"})
                if err:
                    return err
                bk_path = store.backup_database(keep=7, path=self.db_path)
                return self._json_resp(200, {"ok": True, "filename": bk_path.name, "backups": store.list_backups(path=self.db_path)})

            if method == "GET" and path == "/api/users":
                err = need_auth()
                if err:
                    return err
                users = store.list_users(session["workspace_id"], path=self.db_path)
                return self._json_resp(200, {"users": users})

            if method == "POST" and path == "/api/users":
                err = need_auth({"admin"})
                if err:
                    return err
                user = store.create_user(
                    session["workspace_id"],
                    body_json.get("username", ""),
                    body_json.get("password", ""),
                    body_json.get("full_name", ""),
                    role=body_json.get("role", "staff"),
                    zalo_user_id=body_json.get("zalo_user_id", ""),
                    phone=body_json.get("phone", ""),
                    actor=session["username"],
                    path=self.db_path,
                )
                return self._json_resp(200, {"user": user})

            if method == "POST" and path.startswith("/api/users/") and path.endswith("/update"):
                err = need_auth({"admin"})
                if err:
                    return err
                target_uname = path[len("/api/users/"):-len("/update")].strip("/")
                user = store.update_user(
                    session["workspace_id"],
                    target_uname,
                    actor=session["username"],
                    full_name=body_json.get("full_name"),
                    role=body_json.get("role"),
                    active=body_json.get("active"),
                    zalo_user_id=body_json.get("zalo_user_id"),
                    phone=body_json.get("phone"),
                    new_password=body_json.get("new_password"),
                    path=self.db_path,
                )
                return self._json_resp(200, {"user": user})

            if method == "DELETE" and path.startswith("/api/users/"):
                err = need_auth({"admin"})
                if err:
                    return err
                target_uname = path[len("/api/users/"):].strip("/")
                res = store.delete_user(
                    session["workspace_id"],
                    target_uname,
                    actor=session["username"],
                    path=self.db_path,
                )
                return self._json_resp(200, {"ok": True, **res})

            if method == "POST" and path == "/api/auth/zalo-link-code":
                err = need_auth()
                if err:
                    return err
                req_uname = (body_json.get("username") or session["username"]).strip().lower()
                if req_uname != session["username"] and session["role"] != "admin":
                    return self._json_resp(403, {"error": "Chỉ Admin mới được tạo mã liên kết cho tài khoản khác."})
                res = store.create_zalo_link_code(
                    session["workspace_id"],
                    req_uname,
                    created_by=session["username"],
                    path=self.db_path,
                )
                return self._json_resp(200, {"ok": True, **res})

            if method == "GET" and path == "/api/notifications":
                err = need_auth()
                if err:
                    return err
                res = store.list_notifications(session["workspace_id"], session["username"], path=self.db_path)
                return self._json_resp(200, res)

            if method == "POST" and path == "/api/notifications/read":
                err = need_auth()
                if err:
                    return err
                nid = body_json.get("id")
                marked = store.mark_notifications_read(
                    session["workspace_id"], session["username"], int(nid) if nid is not None else None, path=self.db_path
                )
                return self._json_resp(200, {"marked": marked, **store.list_notifications(session["workspace_id"], session["username"], path=self.db_path)})

            if method == "POST" and path == "/api/auth/switch":
                err = need_auth()
                if err:
                    return err
                if os.environ.get("DEMO_MODE", "").strip() != "1":
                    return self._json_resp(403, {"error": "Chức năng đổi tài khoản nhanh đã tắt khi vận hành thực tế. Vui lòng đăng xuất và đăng nhập bằng mật khẩu."})
                target_user = (body_json.get("username") or "").strip()
                if not target_user:
                    raise ValueError("Tên đăng nhập không hợp lệ.")
                res = store.switch_user(target_user, session["workspace_id"], path=self.db_path)
                cookie_hdr = _session_cookie_header(res["token"], 43200, proto)
                return self._json_resp(
                    200,
                    {
                        "user": {
                            "username": res["username"],
                            "full_name": res["full_name"],
                            "role": res["role"],
                        },
                        "token": res["token"],
                    },
                    {"Set-Cookie": cookie_hdr},
                )

            if method == "GET" and path == "/api/export/inventory.csv":
                err = need_auth()
                if err:
                    return err
                rows = store.inventory(session["workspace_id"], path=self.db_path)
                titles = [
                    "Mã SKU", "Tên sản phẩm", "Nhóm hàng", "Kệ", "Tầng", "Vị trí", "Đơn vị",
                    "Trọng lượng", "Tần suất", "Lead Time (ngày)", "Nhu cầu/ngày", "Điểm đặt lại (Min)", "Tồn khả dụng", "HSD FIFO kế tiếp",
                ]
                table = [
                    [
                        r["sku"], r["product_name"], r["category"], r["rack"], r["level"], r["slot"], r["unit"],
                        r["weight_class"], r["turnover"], r["lead_time_days"], r["daily_demand"], r["min_stock"], r["stock"], r["fifo_expiry"],
                    ]
                    for r in rows
                ]
                csv_doc = store.export_table_csv(titles, table)
                return self._bytes_resp(
                    200, "text/csv; charset=utf-8", csv_doc.encode("utf-8"),
                    {"Content-Disposition": 'attachment; filename="inventory_fifo.csv"'},
                )

            if method == "GET" and path == "/api/export/lots.csv":
                err = need_auth()
                if err:
                    return err
                rows = store.lot_inventory(session["workspace_id"], path=self.db_path)
                titles = ["Mã SKU", "Tên sản phẩm", "Lô", "Thứ tự FIFO", "Ngày nhập", "Hạn sử dụng", "Trạng thái HSD", "Tồn lô", "Đơn vị", "Nhà cung cấp"]
                table = [
                    [
                        r["sku"], r["product_name"], r["lot"], r["fifo_order"], r["received_at"] or "Đầu kỳ",
                        r["expiry"], r["expiry_status"], r["quantity"], r["unit"], r["supplier"],
                    ]
                    for r in rows
                ]
                csv_doc = store.export_table_csv(titles, table)
                return self._bytes_resp(
                    200, "text/csv; charset=utf-8", csv_doc.encode("utf-8"),
                    {"Content-Disposition": 'attachment; filename="lots_fifo.csv"'},
                )

            # --- Zalo & AppSheet Webhooks ---
            if method == "POST" and path == "/api/webhook/zalo-bot":
                ws_id = os.environ.get("ZALO_BOT_WORKSPACE_ID", "ws-main").strip() or "ws-main"
                row = store.get_integration(ws_id, "zalo_bot", path=self.db_path)
                expected_secret = (
                    os.environ.get("ZALO_BOT_SECRET", "").strip()
                    or (row.get("secret_key") if row else "")
                )
                provided_secret = headers.get("x-bot-api-secret-token", "").strip()
                if not expected_secret or not provided_secret or not hmac.compare_digest(provided_secret, expected_secret):
                    return self._json_resp(403, {"error": "Invalid X-Bot-Api-Secret-Token"})
                if row and row.get("status") == "DISCONNECTED":
                    return self._json_resp(200, {"ok": True, "ignored": "integration_disabled"})

                msg = body_json.get("message") or {}
                sender_obj = msg.get("from") or body_json.get("sender") or {}
                if sender_obj.get("is_bot"):
                    return self._json_resp(200, {"ok": True, "ignored": "bot_message"})

                chat_obj = msg.get("chat") or {}
                chat_id = str(chat_obj.get("id") or body_json.get("chat_id") or "").strip()
                chat_type = str(chat_obj.get("chat_type") or "PRIVATE").upper()
                is_group = chat_type == "GROUP" or chat_id.startswith("zgr-")
                text = (msg.get("text") or body_json.get("text") or "").strip()
                sender_name = str(sender_obj.get("display_name") or sender_obj.get("name") or "Khách Zalo").strip()

                if not chat_id or not text:
                    return self._json_resp(200, {"ok": True, "ignored": "non_text_event"})

                logged = agent_zalo.handle_zalo_message(
                    ws_id,
                    sender_name,
                    chat_id,
                    text,
                    path=self.db_path,
                    is_group=is_group,
                )
                if logged.get("ignored"):
                    return self._json_resp(200, {"ok": True, "ignored": "group_chatter"})

                bot_token = os.environ.get("ZALO_BOT_TOKEN", "").strip()
                reply_out = (logged.get("reply_text") or logged.get("bot_reply") or "").strip()
                send_res = {"ok": False, "skipped": "no_token"}
                if bot_token and reply_out:
                    send_res = agent_zalo.send_zalo_bot_message(bot_token, chat_id, reply_out)
                return self._json_resp(200, {"ok": True, "message": logged, "zalo_sent": bool(send_res.get("ok")), "zalo_api": send_res})

            if method == "POST" and path == "/api/zalo/reply":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                chat_id = (body_json.get("zalo_user_id") or body_json.get("chat_id") or "").strip()
                reply_text = (body_json.get("message") or body_json.get("text") or "").strip()
                sender_name = (body_json.get("sender_name") or "Khách Zalo").strip()
                if not chat_id or not reply_text:
                    raise ValueError("Thiếu zalo_user_id (chat_id) hoặc nội dung tin nhắn.")
                bot_token = os.environ.get("ZALO_BOT_TOKEN", "").strip()
                send_res = agent_zalo.send_zalo_bot_message(bot_token, chat_id, reply_text) if bot_token else {"ok": False, "description": "Chưa cấu hình ZALO_BOT_TOKEN"}
                logged = store.log_zalo_message(
                    session["workspace_id"],
                    sender_name,
                    chat_id,
                    f"[NV {session['full_name']} gửi qua Bot]: {reply_text}",
                    "STAFF_REPLY",
                    {"intent": "STAFF_REPLY", "actor": session["username"], "zalo_sent": bool(send_res.get("ok"))},
                    reply_text,
                    "",
                    path=self.db_path,
                )
                return self._json_resp(200, {"ok": True, "message": logged, "zalo_api": send_res})

            # --- AI Governance, Cache, Monitoring & Model Eval ---
            if method == "GET" and path == "/api/ai/metrics":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                ws_id = session["workspace_id"]
                return self._json_resp(
                    200,
                    {
                        "ai_status": agent_zalo.get_ai_status(ws_id, path=self.db_path),
                        "ai_settings": store.get_ai_settings(ws_id, path=self.db_path),
                        "ai_metrics": store.get_ai_metrics(ws_id, path=self.db_path),
                        "ai_eval_runs": store.list_ai_eval_runs(ws_id, path=self.db_path),
                    },
                )

            if method == "POST" and path == "/api/ai/settings":
                err = need_auth({"admin"})
                if err:
                    return err
                ws_id = session["workspace_id"]
                updated = store.update_ai_settings(
                    ws_id,
                    actor=session["username"],
                    system_prompt=body_json.get("system_prompt"),
                    admin_zalo_ids=body_json.get("admin_zalo_ids"),
                    staff_zalo_ids=body_json.get("staff_zalo_ids"),
                    rag_top_k=body_json.get("rag_top_k"),
                    cache_ttl_sec=body_json.get("cache_ttl_sec"),
                    path=self.db_path,
                )
                return self._json_resp(200, {"ai_settings": updated, "ai_status": agent_zalo.get_ai_status(ws_id, path=self.db_path)})

            if method == "POST" and path == "/api/ai/cache/clear":
                err = need_auth({"admin"})
                if err:
                    return err
                ws_id = session["workspace_id"]
                cleared = store.clear_ai_cache(ws_id, actor=session["username"], path=self.db_path)
                return self._json_resp(200, {"cleared": cleared, "ai_metrics": store.get_ai_metrics(ws_id, path=self.db_path)})

            if method == "POST" and path == "/api/ai/eval":
                err = need_auth({"admin"})
                if err:
                    return err
                ws_id = session["workspace_id"]
                mode = (body_json.get("mode") or "OFFLINE_GUARDRAIL").strip().upper()
                model_id = (body_json.get("model") or "").strip()
                report = eval_ai.run_eval(
                    ws_id, mode=mode, model=model_id, actor=session["username"], path=self.db_path
                )
                return self._json_resp(
                    200,
                    {
                        "report": report,
                        "ai_eval_runs": store.list_ai_eval_runs(ws_id, path=self.db_path),
                        "ai_metrics": store.get_ai_metrics(ws_id, path=self.db_path),
                    },
                )

            if method == "POST" and path == "/api/webhook/zalo":
                secret = headers.get("x-webhook-secret", "").strip()
                sim_role = ""
                if session and session["role"] in ("admin", "staff"):
                    ws_id = session["workspace_id"]
                    req_sim = str(body_json.get("simulate_role") or "").strip().lower()
                    if session["role"] == "admin" and req_sim in ("customer", "staff", "admin"):
                        sim_role = "viewer" if req_sim == "customer" else req_sim
                    else:
                        sim_role = session["role"]
                else:
                    matched_ws = self._match_webhook_secret("zalo_oa", secret)
                    if not matched_ws:
                        return self._json_resp(401, {"error": "Thiếu xác thực phiên đăng nhập hoặc X-Webhook-Secret hợp lệ."})
                    ws_id = matched_ws
                logged = agent_zalo.handle_zalo_message(
                    ws_id,
                    (body_json.get("sender_name") or "Khách Zalo").strip(),
                    (body_json.get("zalo_user_id") or "zalo_guest").strip(),
                    (body_json.get("message") or "").strip(),
                    path=self.db_path,
                    verified_session_role=sim_role,
                )
                return self._json_resp(
                    200,
                    {
                        "message": logged,
                        "zalo_summary": agent_zalo.aggregate_zalo_orders(ws_id, path=self.db_path),
                        "zalo_handoffs": store.list_zalo_handoffs(ws_id, path=self.db_path),
                        "ai_metrics": store.get_ai_metrics(ws_id, path=self.db_path),
                    },
                )

            if method == "POST" and path == "/api/zalo/handoff/resolve":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                uid = (body_json.get("zalo_user_id") or "").strip()
                if not uid:
                    raise ValueError("Thiếu zalo_user_id.")
                resolved = store.resolve_zalo_handoff(session["workspace_id"], uid, actor=session["username"], path=self.db_path)
                return self._json_resp(
                    200,
                    {"resolved": resolved, "zalo_handoffs": store.list_zalo_handoffs(session["workspace_id"], path=self.db_path)},
                )

            if method == "POST" and path == "/api/zalo/clear":
                err = need_auth({"admin", "staff"})
                if err:
                    return err
                uid = (body_json.get("zalo_user_id") or "").strip()
                if not uid:
                    raise ValueError("Thiếu zalo_user_id.")
                deleted = store.clear_zalo_thread(session["workspace_id"], uid, actor=session["username"], path=self.db_path)
                return self._json_resp(200, {"deleted": deleted})

            if method == "POST" and path == "/api/webhook/appsheet":
                secret = headers.get("x-webhook-secret", "").strip()
                if session and session["role"] in ("admin", "staff"):
                    ws_id = session["workspace_id"]
                    actor = session["username"]
                else:
                    matched_ws = self._match_webhook_secret("appsheet", secret)
                    if not matched_ws:
                        return self._json_resp(401, {"error": "Thiếu xác thực AppSheet Webhook."})
                    ws_id = matched_ws
                    actor = "appsheet_webhook"

                customer_name = (
                    body_json.get("customer_name")
                    or body_json.get("Khach_Hang")
                    or "Đơn AppSheet"
                ).strip()
                source = (body_json.get("source") or "APPSHEET").strip()
                status = (body_json.get("status") or body_json.get("Trang_Thai") or "NEW").strip().upper()
                notes = (body_json.get("notes") or body_json.get("Ghi_Chu") or "").strip()
                details = (body_json.get("details") or body_json.get("Chi_Tiet_Mat_Hang") or "").strip()
                order_ref = (body_json.get("order_id") or body_json.get("Ma_Don") or "").strip()

                if not order_ref:
                    m = re.search(r"Đơn từ AppSheet\s+([A-Za-z0-9_\-]+)", notes)
                    if m:
                        order_ref = m.group(1).strip()

                # Check if this order already exists in WMS
                existing_order = None
                if order_ref:
                    all_orders = store.list_orders(ws_id, path=self.db_path)
                    for o in all_orders:
                        if o["id"] == order_ref or (order_ref in (o.get("notes") or "")):
                            existing_order = o
                            break

                # Parse explicit items from payload, child-row array, single child row, or details/notes text
                raw_items = body_json.get("items") or body_json.get("Chi_Tiet_Don_Hang") or body_json.get("Related Chi_Tiet_Don_Hangs")
                parsed_explicit_items = None
                is_single_child_row = False
                if isinstance(raw_items, list) and raw_items:
                    formatted_items = []
                    for it in raw_items:
                        if isinstance(it, dict):
                            sku = it.get("sku") or it.get("Ma_SKU")
                            qty = it.get("quantity") or it.get("So_Luong") or 1
                            if sku:
                                formatted_items.append({"sku": str(sku).strip().upper(), "quantity": max(1, int(float(qty)))})
                    if formatted_items:
                        parsed_explicit_items = formatted_items
                elif body_json.get("Ma_SKU") and body_json.get("So_Luong") is not None:
                    sku = str(body_json.get("Ma_SKU")).strip().upper()
                    qty = max(1, int(float(body_json.get("So_Luong") or 1)))
                    if sku:
                        parsed_explicit_items = [{"sku": sku, "quantity": qty}]
                        is_single_child_row = True

                if not parsed_explicit_items and (details.strip() or notes.strip()):
                    catalog = store.inventory(ws_id, path=self.db_path)
                    combined_text = f"{details} {notes}"
                    target_text = details if details.strip() else notes
                    extracted_skus = re.findall(r"HK\d{3}", target_text.upper())
                    if extracted_skus:
                        parsed_explicit_items = []
                        seen_skus = set()
                        for s in extracted_skus:
                            if s in seen_skus:
                                continue
                            seen_skus.add(s)
                            m_qty = re.search(rf"{s}\s*(?:[:x*\u00d7-])\s*(\d+)", target_text, re.IGNORECASE)
                            qty = int(m_qty.group(1)) if m_qty else 1
                            parsed_explicit_items.append({"sku": s, "quantity": max(1, qty)})
                    else:
                        nl_items = agent_zalo.extract_order_items(combined_text, catalog)
                        if nl_items:
                            parsed_explicit_items = nl_items

                # If order already exists: update child lines (if changed/arrived) and/or update stage
                if existing_order:
                    changed_action = "UNCHANGED"
                    updated_order = existing_order
                    if parsed_explicit_items and existing_order["status"] not in ("COMPLETED", "CANCELLED"):
                        if is_single_child_row:
                            cur_map = {}
                            if "[Tự động gán " not in (existing_order.get("notes") or ""):
                                for l in existing_order.get("lines") or []:
                                    cur_map[l["sku"]] = int(l["requested_qty"])
                            for it in parsed_explicit_items:
                                cur_map[it["sku"]] = int(it["quantity"])
                            merged_items = [{"sku": k, "quantity": v} for k, v in cur_map.items()]
                        else:
                            merged_items = parsed_explicit_items
                        cur_sig = [(l["sku"], int(l["requested_qty"])) for l in (existing_order.get("lines") or [])]
                        new_sig = [(it["sku"], int(it["quantity"])) for it in merged_items]
                        if cur_sig != new_sig:
                            clean_note = notes or (existing_order.get("notes") or "")
                            clean_note = re.sub(r"\s*\[Tự động gán [^\]]+\]", "", clean_note).strip()
                            updated_order = store.replace_order_lines(
                                ws_id, existing_order["id"], merged_items, actor=actor, notes=clean_note, path=self.db_path
                            )
                            changed_action = "LINES_UPDATED"

                    if status and status in ("NEW", "CONFIRMED", "PICKING", "STAGING", "COMPLETED", "CANCELLED"):
                        if updated_order["status"] != status:
                            updated_order, _ = store.update_order_status(
                                ws_id, updated_order["id"], status, actor=actor, path=self.db_path
                            )
                            changed_action = "STATUS_UPDATED"
                    return self._json_resp(200, {"order": updated_order, "action": changed_action})

                items = parsed_explicit_items
                if not items:
                    catalog = store.inventory(ws_id, path=self.db_path)
                    first_p = next((p for p in catalog if p.get("stock", 0) > 0), catalog[0] if catalog else None)
                    sku_choice = first_p["sku"] if first_p else "HK001"
                    items = [{"sku": sku_choice, "quantity": 1}]
                    notes = f"{notes} [Tự động gán {sku_choice} x1]".strip()

                order = store.create_order(
                    workspace_id=ws_id,
                    customer_name=customer_name,
                    items=items,
                    source=source,
                    customer_phone=(body_json.get("customer_phone") or "").strip(),
                    deadline_hours=float(body_json.get("deadline_hours", 4.0)),
                    notes=notes or f"Đồng bộ từ AppSheet {order_ref}".strip(),
                    actor=actor,
                    order_id=order_ref if order_ref else None,
                    path=self.db_path,
                )
                if status and status != "NEW" and status in ("CONFIRMED", "PICKING", "STAGING", "COMPLETED"):
                    order, _ = store.update_order_status(ws_id, order["id"], status, actor=actor, path=self.db_path)

                return self._json_resp(200, {"order": order, "action": "CREATED"})

            if method == "GET" and path == "/api/sheets/export.xlsx":
                err = need_auth()
                if err:
                    return err
                xlsx_bytes = sheets_bridge.export_google_sheets_workbook(session["workspace_id"], path=self.db_path)
                return self._bytes_resp(
                    200,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    xlsx_bytes,
                    {"Content-Disposition": 'attachment; filename="Warehouse_GoogleSheets_4Tables.xlsx"'},
                )

            return self._json_resp(404, {"error": f"Không tìm thấy endpoint {method} {path}"})

        except ValueError as err:
            return self._json_resp(400, {"error": str(err)})
        except (PermissionError, store.ForbiddenError) as err:
            return self._json_resp(403, {"error": str(err)})
        except store.ConflictError as err:
            ws_id = session["workspace_id"] if session else None
            rev = store.workspace_info(ws_id, path=self.db_path)["revision"] if ws_id else None
            return self._json_resp(409, {"error": str(err), "code": "REVISION_CONFLICT", "current_revision": rev})
        except store.AuthError as err:
            return self._json_resp(401, {"error": str(err)})
        except Exception as err:
            print(f"[WMS ERROR] {method} {path}: {type(err).__name__}", file=sys.stderr)
            self._notify_admin_500(method, path, type(err).__name__)
            return self._json_resp(500, {"error": "Lỗi máy chủ nội bộ. Vui lòng thử lại sau."})


def create_server(host: str = "127.0.0.1", port: int = 5050, app: Optional[WMSApp] = None) -> ThreadingHTTPServer:
    wms = app or WMSApp()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            msg = (format % args) if args else str(format)
            msg = re.sub(r"\?[^\s\"']+", "", msg)
            print(f"[WMS] {self.address_string()} - {msg}")

        def _send_resp(self, status: int, resp_headers: Dict[str, str], payload: bytes, send_body: bool = True):
            self.send_response(status)
            for k, v in resp_headers.items():
                self.send_header(k, v)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if send_body and payload:
                self.wfile.write(payload)

        def _handle(self, method: str, send_body: bool = True):
            raw_len = (self.headers.get("Content-Length", "0") or "0").strip()
            try:
                length = int(raw_len)
            except ValueError:
                status, resp_headers, payload = wms._json_resp(400, {"error": "Header Content-Length không hợp lệ."})
                self._send_resp(status, resp_headers, payload, send_body=send_body)
                return
            if length < 0:
                status, resp_headers, payload = wms._json_resp(400, {"error": "Header Content-Length không hợp lệ."})
                self._send_resp(status, resp_headers, payload, send_body=send_body)
                return
            if length > MAX_BODY_BYTES:
                status, resp_headers, payload = wms._json_resp(413, {"error": "Dữ liệu gửi lên vượt quá giới hạn 1 MB."})
                self._send_resp(status, resp_headers, payload, send_body=send_body)
                return
            body = self.rfile.read(length) if length > 0 else b""
            hdrs = {k: v for k, v in self.headers.items()}
            status, resp_headers, payload = wms.dispatch(method, self.path, hdrs, body, self.client_address[0])
            self._send_resp(status, resp_headers, payload, send_body=send_body)

        def do_GET(self):
            self._handle("GET")

        def do_HEAD(self):
            self._handle("GET", send_body=False)

        def do_OPTIONS(self):
            self._handle("OPTIONS", send_body=False)

        def do_POST(self):
            self._handle("POST")

        def do_DELETE(self):
            self._handle("DELETE")

    return ThreadingHTTPServer((host, port), Handler)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5050"))
    host = os.environ.get("HOST", "0.0.0.0")
    server = create_server(host, port)
    print(f"WMS Web dang chay tai: http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
