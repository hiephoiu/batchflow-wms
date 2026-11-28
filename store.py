"""Multi-workspace SQLite FIFO store with OCC revision locking, auth, WMS orders, and stocktake."""
from __future__ import annotations

import csv
import hashlib
import hmac
import html
import io
import json
import os
import random
import re
import routing
import secrets
import sqlite3
import sys
import tempfile
import uuid
from contextlib import closing
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

_ARGON2_HASHER = PasswordHasher()

BASE = Path(__file__).resolve().parent
DATA_DIR = BASE / "data"
DEFAULT_DB = Path(os.environ.get("DB_PATH") or (BASE / "warehouse_web.db"))
TZ = timezone(timedelta(hours=7))

FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


class ConflictError(Exception):
    """Raised when optimistic concurrency revision does not match."""


class AuthError(Exception):
    """Raised on invalid or expired credentials."""


class ForbiddenError(Exception):
    """Raised when role lacks permission for an action."""


def now_dt() -> datetime:
    return datetime.now(TZ)


def today_iso() -> str:
    return now_dt().date().isoformat()


def now_iso() -> str:
    return now_dt().isoformat(timespec="seconds")


def sanitize_csv_cell(value) -> str:
    """Prevent CSV Formula Injection (=, +, -, @, TAB, CR)."""
    text = "" if value is None else str(value)
    if text.startswith(FORMULA_PREFIXES):
        return "'" + text
    return text


def hash_password(password: str, salt: Optional[str] = None) -> str:
    return _ARGON2_HASHER.hash(password)


def verify_password(password: str, stored: str) -> bool:
    if not stored:
        return False
    if stored.startswith("$argon2"):
        try:
            return bool(_ARGON2_HASHER.verify(stored, password))
        except (VerifyMismatchError, InvalidHashError, VerificationError):
            return False
    try:
        scheme, salt, digest = stored.split("$", 2)
        if scheme != "pbkdf2":
            return False
        candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
        return hmac.compare_digest(candidate, digest)
    except Exception:
        return False


def connect(path: Path = DEFAULT_DB) -> sqlite3.Connection:
    db = sqlite3.connect(path, timeout=15)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    db.execute("PRAGMA journal_mode=WAL")
    return db


def expiry_status(expiry_iso: str, ref_date: Optional[date] = None) -> str:
    ref = ref_date or now_dt().date()
    try:
        exp = date.fromisoformat(expiry_iso)
    except ValueError:
        return "UNKNOWN"
    if exp < ref:
        return "EXPIRED"
    if exp <= ref + timedelta(days=30):
        return "EXPIRING_SOON"
    return "OK"


def initialize(path: Path = DEFAULT_DB) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(connect(path)) as db:
        db.executescript(
            """
            CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                revision INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('admin','staff','viewer')),
                full_name TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id),
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                role TEXT NOT NULL,
                username TEXT NOT NULL,
                full_name TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS products (
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                sku TEXT NOT NULL,
                product_name TEXT NOT NULL,
                category TEXT NOT NULL,
                rack TEXT NOT NULL,
                level INTEGER NOT NULL,
                slot INTEGER NOT NULL,
                unit TEXT NOT NULL,
                weight_class TEXT NOT NULL DEFAULT 'Trung bình',
                turnover TEXT NOT NULL DEFAULT 'Trung bình',
                lead_time_days INTEGER NOT NULL DEFAULT 3,
                daily_demand REAL NOT NULL DEFAULT 5,
                safety_stock INTEGER NOT NULL DEFAULT 10,
                min_stock INTEGER NOT NULL DEFAULT 20,
                suggested_qty INTEGER NOT NULL DEFAULT 10,
                audit_cycle_days INTEGER NOT NULL DEFAULT 30,
                last_audited_at TEXT,
                active INTEGER NOT NULL DEFAULT 1,
                PRIMARY KEY (workspace_id, sku)
            );
            CREATE TABLE IF NOT EXISTS lots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL,
                sku TEXT NOT NULL,
                lot TEXT NOT NULL,
                fifo_order INTEGER NOT NULL,
                expiry TEXT NOT NULL,
                initial_qty INTEGER NOT NULL CHECK(initial_qty >= 0),
                quantity INTEGER NOT NULL CHECK(quantity >= 0),
                received_at TEXT,
                supplier TEXT DEFAULT '',
                UNIQUE (workspace_id, sku, lot),
                FOREIGN KEY (workspace_id, sku) REFERENCES products(workspace_id, sku)
            );
            CREATE TABLE IF NOT EXISTS customers (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                name TEXT NOT NULL,
                phone TEXT DEFAULT '',
                zalo_id TEXT DEFAULT '',
                address TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS invoices (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                issued_at TEXT NOT NULL,
                request_token TEXT NOT NULL,
                partner_name TEXT DEFAULT '',
                actor TEXT NOT NULL DEFAULT 'system',
                status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','CANCELLED')),
                cancelled_at TEXT,
                cancel_reason TEXT,
                UNIQUE (workspace_id, request_token)
            );
            CREATE TABLE IF NOT EXISTS invoice_lines (
                invoice_id TEXT NOT NULL REFERENCES invoices(id),
                line_no INTEGER NOT NULL,
                sku TEXT NOT NULL,
                product_name TEXT NOT NULL,
                lot_id INTEGER NOT NULL REFERENCES lots(id),
                lot TEXT NOT NULL,
                quantity INTEGER NOT NULL CHECK(quantity > 0),
                expiry TEXT NOT NULL,
                unit TEXT NOT NULL,
                PRIMARY KEY (invoice_id, line_no)
            );
            CREATE TABLE IF NOT EXISTS receipts (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                issued_at TEXT NOT NULL,
                request_token TEXT NOT NULL,
                partner_name TEXT DEFAULT '',
                actor TEXT NOT NULL DEFAULT 'system',
                status TEXT NOT NULL DEFAULT 'ACTIVE',
                UNIQUE (workspace_id, request_token)
            );
            CREATE TABLE IF NOT EXISTS receipt_lines (
                receipt_id TEXT NOT NULL REFERENCES receipts(id),
                line_no INTEGER NOT NULL,
                sku TEXT NOT NULL,
                product_name TEXT NOT NULL,
                lot_id INTEGER NOT NULL REFERENCES lots(id),
                lot TEXT NOT NULL,
                quantity INTEGER NOT NULL CHECK(quantity > 0),
                expiry TEXT NOT NULL,
                unit TEXT NOT NULL,
                PRIMARY KEY (receipt_id, line_no)
            );
            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                customer_id TEXT,
                customer_name TEXT NOT NULL,
                customer_phone TEXT DEFAULT '',
                delivery_address TEXT DEFAULT '',
                source TEXT NOT NULL DEFAULT 'WEB' CHECK(source IN ('ZALO','APPSHEET','WEB')),
                status TEXT NOT NULL DEFAULT 'NEW' CHECK(status IN ('NEW','CONFIRMED','PICKING','STAGING','COMPLETED','CANCELLED')),
                created_at TEXT NOT NULL,
                confirmed_at TEXT,
                picking_started_at TEXT,
                staged_at TEXT,
                completed_at TEXT,
                deadline_at TEXT NOT NULL,
                assigned_to TEXT DEFAULT '',
                invoice_id TEXT DEFAULT '',
                shortage_flag INTEGER NOT NULL DEFAULT 0,
                notes TEXT DEFAULT '',
                raw_message TEXT DEFAULT '',
                zalo_user_id TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS order_lines (
                order_id TEXT NOT NULL REFERENCES orders(id),
                line_no INTEGER NOT NULL,
                sku TEXT NOT NULL,
                product_name TEXT NOT NULL,
                requested_qty INTEGER NOT NULL CHECK(requested_qty > 0),
                unit TEXT NOT NULL,
                PRIMARY KEY (order_id, line_no)
            );
            CREATE TABLE IF NOT EXISTS stocktakes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                sku TEXT NOT NULL,
                lot_id INTEGER REFERENCES lots(id),
                lot TEXT DEFAULT '',
                system_qty INTEGER NOT NULL,
                actual_qty INTEGER NOT NULL,
                diff_qty INTEGER NOT NULL,
                reason TEXT NOT NULL,
                actor TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS zalo_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                sender_name TEXT NOT NULL,
                zalo_user_id TEXT NOT NULL,
                message_text TEXT NOT NULL,
                intent TEXT NOT NULL,
                parsed_json TEXT NOT NULL,
                reply_text TEXT NOT NULL,
                order_id TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS zalo_order_drafts (
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                zalo_user_id TEXT NOT NULL,
                customer_name TEXT DEFAULT '',
                customer_phone TEXT DEFAULT '',
                delivery_address TEXT DEFAULT '',
                items_json TEXT NOT NULL,
                pending_clarify_json TEXT DEFAULT '[]',
                shortage_confirmed INTEGER NOT NULL DEFAULT 0,
                deadline_hours REAL DEFAULT 4.0,
                notes TEXT DEFAULT '',
                raw_message TEXT DEFAULT '',
                updated_at TEXT NOT NULL,
                PRIMARY KEY (workspace_id, zalo_user_id)
            );
            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                actor TEXT NOT NULL,
                action TEXT NOT NULL,
                target TEXT NOT NULL,
                detail TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS integrations (
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                service_key TEXT NOT NULL,
                service_name TEXT NOT NULL,
                status TEXT NOT NULL,
                webhook_url TEXT DEFAULT '',
                secret_key TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                config_json TEXT NOT NULL DEFAULT '{}',
                updated_at TEXT NOT NULL,
                PRIMARY KEY (workspace_id, service_key)
            );
            CREATE TABLE IF NOT EXISTS ai_settings (
                workspace_id TEXT PRIMARY KEY REFERENCES workspaces(id),
                system_prompt TEXT NOT NULL DEFAULT '',
                admin_zalo_ids TEXT NOT NULL DEFAULT '',
                staff_zalo_ids TEXT NOT NULL DEFAULT '',
                rag_top_k INTEGER NOT NULL DEFAULT 15,
                cache_ttl_sec INTEGER NOT NULL DEFAULT 300,
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS ai_cache (
                cache_key TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                role TEXT NOT NULL,
                revision INTEGER NOT NULL,
                intent TEXT NOT NULL,
                response_json TEXT NOT NULL,
                hit_count INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS ai_telemetry (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                zalo_user_id TEXT NOT NULL,
                role TEXT NOT NULL,
                route TEXT NOT NULL,
                intent TEXT NOT NULL,
                model TEXT DEFAULT '',
                latency_ms INTEGER NOT NULL DEFAULT 0,
                prompt_tokens INTEGER NOT NULL DEFAULT 0,
                completion_tokens INTEGER NOT NULL DEFAULT 0,
                total_tokens INTEGER NOT NULL DEFAULT 0,
                cache_hit INTEGER NOT NULL DEFAULT 0,
                injection_blocked INTEGER NOT NULL DEFAULT 0,
                rag_docs_count INTEGER NOT NULL DEFAULT 0,
                error TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS ai_eval_runs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                model TEXT NOT NULL,
                mode TEXT NOT NULL,
                total_cases INTEGER NOT NULL,
                passed_cases INTEGER NOT NULL,
                accuracy_pct REAL NOT NULL,
                injection_block_rate REAL NOT NULL,
                rbac_pass_rate REAL NOT NULL,
                avg_latency_ms INTEGER NOT NULL,
                total_tokens INTEGER NOT NULL,
                report_json TEXT NOT NULL,
                actor TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                recipient_username TEXT NOT NULL,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                order_id TEXT DEFAULT '',
                kind TEXT NOT NULL DEFAULT 'ASSIGN_ORDER',
                zalo_sent INTEGER NOT NULL DEFAULT 0,
                is_read INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS zalo_link_codes (
                code_hash TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                username TEXT NOT NULL,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                used_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS zalo_handoffs (
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                zalo_user_id TEXT NOT NULL,
                sender_name TEXT DEFAULT '',
                reason TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'PENDING_HUMAN',
                last_message TEXT DEFAULT '',
                resolved_by TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (workspace_id, zalo_user_id)
            );
            CREATE TABLE IF NOT EXISTS pick_waves (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                wave_name TEXT NOT NULL,
                mode TEXT NOT NULL DEFAULT 'zone' CHECK(mode IN ('zone','batch')),
                strategy TEXT NOT NULL DEFAULT 'optimal' CHECK(strategy IN ('optimal','lshape','largest_gap')),
                status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK(status IN ('IN_PROGRESS','READY_TO_SHIP','COMPLETED','CANCELLED')),
                total_orders INTEGER NOT NULL DEFAULT 0,
                total_skus INTEGER NOT NULL DEFAULT 0,
                total_units INTEGER NOT NULL DEFAULT 0,
                total_distance INTEGER NOT NULL DEFAULT 0,
                baseline_distance INTEGER NOT NULL DEFAULT 0,
                saved_pct REAL NOT NULL DEFAULT 0.0,
                max_picker_seconds INTEGER NOT NULL DEFAULT 0,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL,
                completed_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS pick_wave_assignments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                wave_id TEXT NOT NULL REFERENCES pick_waves(id),
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                picker_username TEXT NOT NULL,
                picker_name TEXT NOT NULL,
                color TEXT NOT NULL DEFAULT '#2563EB',
                zone_label TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','PICKING','PICKED')),
                order_count INTEGER NOT NULL DEFAULT 0,
                sku_count INTEGER NOT NULL DEFAULT 0,
                total_units INTEGER NOT NULL DEFAULT 0,
                total_distance INTEGER NOT NULL DEFAULT 0,
                baseline_distance INTEGER NOT NULL DEFAULT 0,
                saved_pct REAL NOT NULL DEFAULT 0.0,
                estimated_pick_seconds INTEGER NOT NULL DEFAULT 0,
                order_ids_json TEXT NOT NULL DEFAULT '[]',
                route_json TEXT NOT NULL DEFAULT '{}',
                started_at TEXT DEFAULT '',
                picked_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS pick_wave_orders (
                wave_id TEXT NOT NULL REFERENCES pick_waves(id),
                order_id TEXT NOT NULL REFERENCES orders(id),
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                PRIMARY KEY (wave_id, order_id)
            );
            CREATE INDEX IF NOT EXISTS idx_orders_ws_created ON orders(workspace_id, created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_order_lines_oid ON order_lines(order_id, line_no);
            CREATE INDEX IF NOT EXISTS idx_wave_orders_oid ON pick_wave_orders(workspace_id, order_id);
            """
        )

        # Idempotent demo picker accounts on existing non-prod DBs
        is_prod_seed = bool(
            (os.environ.get("RAILWAY_ENVIRONMENT", "").strip() or os.environ.get("PRODUCTION_MODE", "").strip() == "1")
            and os.environ.get("DEMO_MODE", "").strip() != "1"
        )
        if not is_prod_seed:
            has_ws = db.execute("SELECT 1 FROM workspaces WHERE id='ws-main'").fetchone()
            if has_ws:
                has_picker1 = db.execute("SELECT 1 FROM users WHERE username='picker1'").fetchone()
                if not has_picker1:
                    demo_pw = hash_password("staff123")
                    for uid, uname, fname in (
                        ("u-picker1", "picker1", "Nguyễn Văn An (Picker 1)"),
                        ("u-picker2", "picker2", "Trần Thị Bình (Picker 2)"),
                        ("u-picker3", "picker3", "Lê Minh Cường (Picker 3)"),
                    ):
                        db.execute(
                            "INSERT OR IGNORE INTO users(id, workspace_id, username, password_hash, role, full_name) VALUES (?,?,?,?,?,?)",
                            (uid, "ws-main", uname, demo_pw, "staff", fname),
                        )

        user_cols = {r["name"] for r in db.execute("PRAGMA table_info(users)").fetchall()}
        if "active" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN active INTEGER NOT NULL DEFAULT 1")
        if "zalo_user_id" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN zalo_user_id TEXT DEFAULT ''")
        if "phone" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''")
        if "created_at" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN created_at TEXT DEFAULT ''")

        order_cols = {r["name"] for r in db.execute("PRAGMA table_info(orders)").fetchall()}
        if "delivery_address" not in order_cols:
            db.execute("ALTER TABLE orders ADD COLUMN delivery_address TEXT DEFAULT ''")
        if "zalo_user_id" not in order_cols:
            db.execute("ALTER TABLE orders ADD COLUMN zalo_user_id TEXT DEFAULT ''")
            db.execute(
                """UPDATE orders SET zalo_user_id = COALESCE((
                       SELECT zm.zalo_user_id FROM zalo_messages zm
                       WHERE zm.order_id = orders.id LIMIT 1
                   ), '') WHERE COALESCE(zalo_user_id, '') = ''"""
            )

        draft_cols = {r["name"] for r in db.execute("PRAGMA table_info(zalo_order_drafts)").fetchall()}
        if "pending_clarify_json" not in draft_cols:
            db.execute("ALTER TABLE zalo_order_drafts ADD COLUMN pending_clarify_json TEXT DEFAULT '[]'")
        if "shortage_confirmed" not in draft_cols:
            db.execute("ALTER TABLE zalo_order_drafts ADD COLUMN shortage_confirmed INTEGER NOT NULL DEFAULT 0")

        ts = now_iso()
        db.execute(
            """CREATE TABLE IF NOT EXISTS integrations (
                workspace_id TEXT NOT NULL REFERENCES workspaces(id),
                service_key TEXT NOT NULL,
                service_name TEXT NOT NULL,
                status TEXT NOT NULL,
                webhook_url TEXT DEFAULT '',
                secret_key TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                config_json TEXT NOT NULL DEFAULT '{}',
                updated_at TEXT NOT NULL,
                PRIMARY KEY (workspace_id, service_key)
            )"""
        )
        if db.execute("SELECT COUNT(*) FROM workspaces").fetchone()[0] == 0:
            _seed_initial_data(db)

        main_secret = os.environ.get("ZALO_WEBHOOK_SECRET_MAIN", "").strip() or secrets.token_urlsafe(24)
        if db.execute("SELECT COUNT(*) FROM integrations WHERE workspace_id='ws-main'").fetchone()[0] == 0:
            db.executemany(
                "INSERT OR IGNORE INTO integrations VALUES (?,?,?,?,?,?,?,?,?)",
                [
                    ("ws-main", "appsheet", "AppSheet Mobile", "CONNECTED", "/api/webhook/appsheet", main_secret, "Đồng bộ đơn và trạng thái lấy hàng 2 chiều", "{}", ts),
                    ("ws-main", "google_sheets", "Google Sheets (4 Bảng)", "CONNECTED", "/api/sheets/export.xlsx", "", "Xuất dữ liệu 4 bảng chuẩn hóa tự động", "{}", ts),
                    ("ws-main", "zalo_oa", "Zalo Official Account", "PENDING", "/api/webhook/zalo", main_secret, "Chờ mua gói OA chính thức và kích hoạt sau", "{}", ts),
                ]
            )

        zalo_bot_token_env = os.environ.get("ZALO_BOT_TOKEN", "").strip()
        zalo_bot_secret_env = os.environ.get("ZALO_BOT_SECRET", "").strip() or secrets.token_urlsafe(24)
        zalo_bot_cfg = json.dumps(
            {
                "invite_url": os.environ.get("ZALO_BOT_URL", "").strip() or "",
                "account_name": "batchflow_demo_bot",
                "bot_name": "BatchFlow Bot",
                "token_configured": bool(zalo_bot_token_env),
            },
            ensure_ascii=False,
        )
        db.execute(
            "INSERT OR IGNORE INTO integrations VALUES (?,?,?,?,?,?,?,?,?)",
            (
                "ws-main",
                "zalo_bot",
                "Zalo Bot (BatchFlow Bot)",
                "CONNECTED" if zalo_bot_token_env else "PENDING",
                "/api/webhook/zalo-bot",
                zalo_bot_secret_env,
                "Kết nối 2 chiều trực tiếp qua Zalo Bot Platform (@batchflow_demo_bot) để nhận đơn & phản hồi khách tự động.",
                zalo_bot_cfg,
                ts,
            ),
        )
        if zalo_bot_token_env:
            db.execute(
                """UPDATE integrations
                   SET status = CASE WHEN status='DISCONNECTED' THEN status ELSE 'CONNECTED' END,
                       secret_key = COALESCE(NULLIF(secret_key, ''), ?),
                       config_json = ?
                   WHERE workspace_id='ws-main' AND service_key='zalo_bot'""",
                (zalo_bot_secret_env, zalo_bot_cfg),
            )
        db.commit()


def _seed_initial_data(db: sqlite3.Connection) -> None:
    ts = now_iso()
    db.execute("INSERT INTO workspaces VALUES (?,?,?,?)", ("ws-main", "Main Hub Warehouse", 1, ts))
    db.execute("INSERT INTO workspaces VALUES (?,?,?,?)", ("ws-branch", "South Distribution Hub", 1, ts))

    is_prod_seed = bool(
        (os.environ.get("RAILWAY_ENVIRONMENT", "").strip() or os.environ.get("PRODUCTION_MODE", "").strip() == "1")
        and os.environ.get("DEMO_MODE", "").strip() != "1"
    )
    if is_prod_seed:
        init_pw = os.environ.get("INIT_ADMIN_PASSWORD", "").strip()
        if len(init_pw) < 8:
            init_pw = secrets.token_urlsafe(14)
            print(f"[WMS INIT] Generated one-time production admin password for 'admin': {init_pw}", file=sys.stderr)
        users = [
            ("u-admin", "ws-main", "admin", hash_password(init_pw), "admin", "Quản lý kho (Admin)"),
        ]
    else:
        users = [
            ("u-admin", "ws-main", "admin", hash_password("admin123"), "admin", "Quản lý kho (Admin)"),
            ("u-staff", "ws-main", "nhanvien", hash_password("staff123"), "staff", "Nhân viên kho"),
            ("u-picker1", "ws-main", "picker1", hash_password("staff123"), "staff", "Nguyễn Văn An (Picker 1)"),
            ("u-picker2", "ws-main", "picker2", hash_password("staff123"), "staff", "Trần Thị Bình (Picker 2)"),
            ("u-picker3", "ws-main", "picker3", hash_password("staff123"), "staff", "Lê Minh Cường (Picker 3)"),
            ("u-viewer", "ws-main", "xem", hash_password("view123"), "viewer", "Giám sát / KPI"),
            ("u-branch", "ws-branch", "branch_admin", hash_password("branch123"), "admin", "South Hub Manager"),
        ]
    db.executemany(
        "INSERT INTO users(id, workspace_id, username, password_hash, role, full_name) VALUES (?,?,?,?,?,?)",
        users,
    )

    catalog = json.loads((DATA_DIR / "catalog.json").read_text(encoding="utf-8"))
    lots = json.loads((DATA_DIR / "initial_lots.json").read_text(encoding="utf-8"))

    for c in catalog:
        db.execute(
            """INSERT INTO products (
                workspace_id, sku, product_name, category, rack, level, slot, unit,
                weight_class, turnover, lead_time_days, daily_demand, safety_stock,
                min_stock, suggested_qty, audit_cycle_days, last_audited_at, active
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)""",
            (
                "ws-main", c["sku"], c["product_name"], c["category"], c["rack"], c["level"], c["slot"],
                c["unit"], c["weight_class"], c["turnover"], c["lead_time_days"], c["daily_demand"],
                c["safety_stock"], c["min_stock"], c["suggested_qty"], c["audit_cycle_days"], ts,
            ),
        )

    for l in lots:
        seq = int(re.search(r"\d+", l["lot"]).group(0))
        db.execute(
            "INSERT INTO lots(workspace_id, sku, lot, fifo_order, expiry, initial_qty, quantity, received_at, supplier) VALUES (?,?,?,?,?,?,?,?,?)",
            ("ws-main", l["sku"], l["lot"], seq, l["expiry"], l["quantity"], l["quantity"], None, "Nguồn đầu kỳ"),
        )

    # Seed a small subset in ws-branch so workspace isolation is immediately testable
    for c in catalog[:5]:
        db.execute(
            """INSERT INTO products (
                workspace_id, sku, product_name, category, rack, level, slot, unit,
                weight_class, turnover, lead_time_days, daily_demand, safety_stock,
                min_stock, suggested_qty, audit_cycle_days, last_audited_at, active
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)""",
            (
                "ws-branch", c["sku"], c["product_name"], c["category"], c["rack"], c["level"], c["slot"],
                c["unit"], c["weight_class"], c["turnover"], c["lead_time_days"], c["daily_demand"],
                c["safety_stock"], c["min_stock"], c["suggested_qty"], c["audit_cycle_days"], ts,
            ),
        )
        db.execute(
            "INSERT INTO lots(workspace_id, sku, lot, fifo_order, expiry, initial_qty, quantity, received_at, supplier) VALUES (?,?,?,?,?,?,?,?,?)",
            ("ws-branch", c["sku"], "Lô 1", 1, "2027-12-31", 30, 30, ts, "Điều chuyển nội bộ"),
        )

    # Seed realistic customers & sample WMS/Zalo orders for KPI & workflow demo
    customers = [
        ("KH001", "ws-main", "Siêu thị Mini An Bình", "0901234567", "zalo_anbinh", "12 Nguyễn Văn Cừ, Q.5", ts),
        ("KH002", "ws-main", "Tạp hóa Cô Tư", "0918765432", "zalo_cotu", "88 Lê Văn Sỹ, Q.3", ts),
        ("KH003", "ws-main", "Cửa hàng Tiện lợi Sao Mai", "0933445566", "zalo_saomai", "45 Hai Bà Trưng, Q.1", ts),
    ]
    db.executemany("INSERT INTO customers VALUES (?,?,?,?,?,?,?)", customers)

    t0 = now_dt()
    o1_created = (t0 - timedelta(minutes=85)).isoformat(timespec="seconds")
    o1_conf = (t0 - timedelta(minutes=80)).isoformat(timespec="seconds")
    o1_pick = (t0 - timedelta(minutes=70)).isoformat(timespec="seconds")
    o1_stage = (t0 - timedelta(minutes=52)).isoformat(timespec="seconds")
    o1_done = (t0 - timedelta(minutes=45)).isoformat(timespec="seconds")
    o1_dl = (t0 + timedelta(minutes=30)).isoformat(timespec="seconds")

    o2_created = (t0 - timedelta(minutes=25)).isoformat(timespec="seconds")
    o2_conf = (t0 - timedelta(minutes=20)).isoformat(timespec="seconds")
    o2_dl = (t0 + timedelta(hours=2)).isoformat(timespec="seconds")

    db.execute(
        """INSERT INTO orders(
            id, workspace_id, customer_id, customer_name, customer_phone, source, status,
            created_at, confirmed_at, picking_started_at, staged_at, completed_at, deadline_at,
            assigned_to, invoice_id, shortage_flag, notes, raw_message, zalo_user_id
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("DH-DEMO-01", "ws-main", "KH001", "Siêu thị Mini An Bình", "0901234567", "ZALO", "COMPLETED",
         o1_created, o1_conf, o1_pick, o1_stage, o1_done, o1_dl, "nhanvien", "", 0, "Giao gấp buổi chiều",
         "Cho shop đặt 5 hộp sữa tươi 1L và 10 gói mì ăn liền vị gà", "zalo_anbinh"),
    )
    db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", ("DH-DEMO-01", 1, "HK051", "Sữa tươi tiệt trùng 1L", 5, "hộp"))
    db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", ("DH-DEMO-01", 2, "HK016", "Mì ăn liền vị gà", 10, "gói"))

    db.execute(
        """INSERT INTO orders(
            id, workspace_id, customer_id, customer_name, customer_phone, source, status,
            created_at, confirmed_at, picking_started_at, staged_at, completed_at, deadline_at,
            assigned_to, invoice_id, shortage_flag, notes, raw_message, zalo_user_id
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("DH-DEMO-02", "ws-main", "KH002", "Tạp hóa Cô Tư", "0918765432", "APPSHEET", "CONFIRMED",
         o2_created, o2_conf, None, None, None, o2_dl, "nhanvien", "", 0, "Đã tiếp nhận từ AppSheet", "", ""),
    )
    db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", ("DH-DEMO-02", 1, "HK053", "Cà phê sữa hòa tan hộp 20 gói", 6, "hộp"))
    db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", ("DH-DEMO-02", 2, "HK001", "Gạo ST25 túi 5kg", 4, "túi"))


def reset_demo_data(workspace_id: str = "ws-main", path: Path = DEFAULT_DB) -> int:
    with closing(connect(path)) as db:
        db.execute("BEGIN IMMEDIATE")
        ts = now_iso()
        # 1. Clear pick waves, operational orders, and line items
        db.execute("DELETE FROM pick_wave_orders WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM pick_wave_assignments WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM pick_waves WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM order_lines WHERE order_id IN (SELECT id FROM orders WHERE workspace_id=?)", (workspace_id,))
        db.execute("DELETE FROM orders WHERE workspace_id=?", (workspace_id,))
        # 2. Clear invoices and receipts
        db.execute("DELETE FROM invoice_lines WHERE invoice_id IN (SELECT id FROM invoices WHERE workspace_id=?)", (workspace_id,))
        db.execute("DELETE FROM invoices WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM receipt_lines WHERE receipt_id IN (SELECT id FROM receipts WHERE workspace_id=?)", (workspace_id,))
        db.execute("DELETE FROM receipts WHERE workspace_id=?", (workspace_id,))
        # 3. Clear stocktakes, audit logs, notifications, ai_cache, and zalo messages
        db.execute("DELETE FROM stocktakes WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM audit_logs WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM notifications WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM ai_cache WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM zalo_messages WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM zalo_order_drafts WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM zalo_handoffs WHERE workspace_id=?", (workspace_id,))

        # 4. Clear lots first (references products), then products
        db.execute("DELETE FROM lots WHERE workspace_id=?", (workspace_id,))
        db.execute("DELETE FROM products WHERE workspace_id=?", (workspace_id,))

        # 5. Re-seed products from catalog
        catalog = json.loads((DATA_DIR / "catalog.json").read_text(encoding="utf-8"))
        for c in catalog:
            db.execute(
                """INSERT INTO products (
                    workspace_id, sku, product_name, category, rack, level, slot, unit,
                    weight_class, turnover, lead_time_days, daily_demand, safety_stock,
                    min_stock, suggested_qty, audit_cycle_days, last_audited_at, active
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)""",
                (
                    workspace_id, c["sku"], c["product_name"], c["category"], c["rack"], c["level"], c["slot"],
                    c["unit"], c["weight_class"], c["turnover"], c["lead_time_days"], c["daily_demand"],
                    c["safety_stock"], c["min_stock"], c["suggested_qty"], c["audit_cycle_days"], ts,
                ),
            )

        # 6. Re-seed lots to initial quantities
        lots = json.loads((DATA_DIR / "initial_lots.json").read_text(encoding="utf-8"))
        for l in lots:
            seq_match = re.search(r"\d+", l["lot"])
            seq = int(seq_match.group(0)) if seq_match else 1
            db.execute(
                "INSERT INTO lots(workspace_id, sku, lot, fifo_order, expiry, initial_qty, quantity, received_at, supplier) VALUES (?,?,?,?,?,?,?,?,?)",
                (workspace_id, l["sku"], l["lot"], seq, l["expiry"], l["quantity"], l["quantity"], None, "Nguồn đầu kỳ"),
            )

        # 7. Re-seed default customers
        db.execute("DELETE FROM customers WHERE workspace_id=?", (workspace_id,))
        customers = [
            ("KH001", workspace_id, "Siêu thị Mini An Bình", "0901234567", "zalo_anbinh", "12 Nguyễn Văn Cừ, Q.5", ts),
            ("KH002", workspace_id, "Tạp hóa Cô Tư", "0918765432", "zalo_cotu", "88 Lê Văn Sỹ, Q.3", ts),
            ("KH003", workspace_id, "Cửa hàng Tiện lợi Sao Mai", "0933445566", "zalo_saomai", "45 Hai Bà Trưng, Q.1", ts),
        ]
        db.executemany("INSERT INTO customers VALUES (?,?,?,?,?,?,?)", customers)

        # 7. Re-seed clean demo orders
        t0 = now_dt()
        o1_created = (t0 - timedelta(minutes=85)).isoformat(timespec="seconds")
        o1_conf = (t0 - timedelta(minutes=80)).isoformat(timespec="seconds")
        o1_pick = (t0 - timedelta(minutes=70)).isoformat(timespec="seconds")
        o1_stage = (t0 - timedelta(minutes=52)).isoformat(timespec="seconds")
        o1_done = (t0 - timedelta(minutes=45)).isoformat(timespec="seconds")
        o1_dl = (t0 + timedelta(minutes=30)).isoformat(timespec="seconds")

        o2_created = (t0 - timedelta(minutes=25)).isoformat(timespec="seconds")
        o2_conf = (t0 - timedelta(minutes=20)).isoformat(timespec="seconds")
        o2_dl = (t0 + timedelta(hours=2)).isoformat(timespec="seconds")

        db.execute(
            """INSERT INTO orders(
                id, workspace_id, customer_id, customer_name, customer_phone, source, status,
                created_at, confirmed_at, picking_started_at, staged_at, completed_at, deadline_at,
                assigned_to, invoice_id, shortage_flag, notes, raw_message, zalo_user_id
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            ("DH-DEMO-01", workspace_id, "KH001", "Siêu thị Mini An Bình", "0901234567", "ZALO", "COMPLETED",
             o1_created, o1_conf, o1_pick, o1_stage, o1_done, o1_dl, "nhanvien", "PX-DEMO-001", 0, "Giao gấp buổi chiều",
             "Cho shop đặt 5 hộp sữa tươi 1L và 10 gói mì ăn liền vị gà", "zalo_anbinh"),
        )
        db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", ("DH-DEMO-01", 1, "HK051", "Sữa tươi tiệt trùng 1L", 5, "hộp"))
        db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", ("DH-DEMO-01", 2, "HK016", "Mì ăn liền vị gà", 10, "gói"))

        db.execute(
            """INSERT INTO orders(
                id, workspace_id, customer_id, customer_name, customer_phone, source, status,
                created_at, confirmed_at, picking_started_at, staged_at, completed_at, deadline_at,
                assigned_to, invoice_id, shortage_flag, notes, raw_message, zalo_user_id
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            ("DH-DEMO-02", workspace_id, "KH002", "Tạp hóa Cô Tư", "0918765432", "APPSHEET", "CONFIRMED",
             o2_created, o2_conf, None, None, None, o2_dl, "nhanvien", "", 0, "Đã tiếp nhận từ AppSheet", "", ""),
        )
        db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", ("DH-DEMO-02", 1, "HK053", "Cà phê sữa hòa tan hộp 20 gói", 6, "hộp"))
        db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", ("DH-DEMO-02", 2, "HK001", "Gạo ST25 túi 5kg", 4, "túi"))

        # 8. Bump revision & commit
        new_rev = _check_and_bump_revision(db, workspace_id, None)
        _log_audit(db, workspace_id, "admin", "RESET_DATA", "DATABASE", "Đặt lại toàn bộ dữ liệu mẫu kho về ban đầu.")
        db.commit()
        return new_rev


def _log_audit(db: sqlite3.Connection, workspace_id: str, actor: str, action: str, target: str, detail: str) -> None:
    db.execute(
        "INSERT INTO audit_logs(workspace_id, actor, action, target, detail, created_at) VALUES (?,?,?,?,?,?)",
        (workspace_id, actor, action, target, detail, now_iso()),
    )


def _check_and_bump_revision(db: sqlite3.Connection, workspace_id: str, expected_revision: Optional[int]) -> int:
    row = db.execute("SELECT revision FROM workspaces WHERE id=?", (workspace_id,)).fetchone()
    if row is None:
        raise AuthError("Workspace không tồn tại.")
    current = int(row["revision"])
    if expected_revision is not None and int(expected_revision) != current:
        raise ConflictError(
            f"Dữ liệu kho đã bị thay đổi bởi người khác (phiên bản hiện tại {current}, bạn gửi {expected_revision}). Hãy cập nhật dữ liệu mới trước khi lưu."
        )
    new_rev = current + 1
    db.execute("UPDATE workspaces SET revision=? WHERE id=?", (new_rev, workspace_id))
    return new_rev


def authenticate(username: str, password: str, remember_me: bool = False, path: Path = DEFAULT_DB) -> Dict:
    with closing(connect(path)) as db:
        user = db.execute(
            "SELECT u.*, w.name AS workspace_name FROM users u JOIN workspaces w ON w.id=u.workspace_id WHERE u.username=?",
            (username.strip(),),
        ).fetchone()
        if not user or not verify_password(password, user["password_hash"]):
            raise AuthError("Sai tên đăng nhập hoặc mật khẩu.")
        if int(user["active"] if "active" in user.keys() else 1) != 1:
            raise AuthError("Tài khoản này đã bị tạm khóa. Vui lòng liên hệ Quản lý kho (Admin).")
        if not user["password_hash"].startswith("$argon2") or _ARGON2_HASHER.check_needs_rehash(user["password_hash"]):
            db.execute("UPDATE users SET password_hash=? WHERE id=?", (hash_password(password), user["id"]))
        ttl_hours = 24 * 30 if remember_me else 12
        token = secrets.token_urlsafe(32)
        exp = (now_dt() + timedelta(hours=ttl_hours)).isoformat(timespec="seconds")
        db.execute(
            "INSERT INTO sessions VALUES (?,?,?,?,?,?,?)",
            (token, user["id"], user["workspace_id"], user["role"], user["username"], user["full_name"], exp),
        )
        db.commit()
        return {
            "token": token,
            "username": user["username"],
            "full_name": user["full_name"],
            "role": user["role"],
            "workspace_id": user["workspace_id"],
            "workspace_name": user["workspace_name"],
            "expires_at": exp,
            "remember_me": bool(remember_me),
        }


def change_password(
    username: str,
    current_password: str,
    new_password: str,
    keep_token: Optional[str] = None,
    path: Path = DEFAULT_DB,
) -> None:
    if len(new_password or "") < 8:
        raise ValueError("Mật khẩu mới phải có ít nhất 8 ký tự.")
    with closing(connect(path)) as db:
        user = db.execute("SELECT * FROM users WHERE username=?", (username.strip(),)).fetchone()
        if not user or not verify_password(current_password, user["password_hash"]):
            raise ValueError("Mật khẩu hiện tại không đúng.")
        new_hash = hash_password(new_password)
        db.execute("UPDATE users SET password_hash=? WHERE id=?", (new_hash, user["id"]))
        if keep_token:
            db.execute("DELETE FROM sessions WHERE user_id=? AND token!=?", (user["id"], keep_token))
        else:
            db.execute("DELETE FROM sessions WHERE user_id=?", (user["id"],))
        _log_audit(db, user["workspace_id"], username, "CHANGE_PASSWORD", username, "Người dùng tự đổi mật khẩu (thu hồi phiên cũ)")
        db.commit()


def switch_user(target_username: str, workspace_id: Optional[str] = None, path: Path = DEFAULT_DB) -> Dict:
    with closing(connect(path)) as db:
        query = "SELECT u.*, w.name AS workspace_name FROM users u JOIN workspaces w ON w.id=u.workspace_id WHERE u.username=?"
        params = [target_username.strip()]
        if workspace_id:
            query += " AND u.workspace_id=?"
            params.append(workspace_id)
        user = db.execute(query, tuple(params)).fetchone()
        if not user:
            raise AuthError(f"Không tìm thấy người dùng: {target_username}")
        token = secrets.token_urlsafe(32)
        exp = (now_dt() + timedelta(hours=12)).isoformat(timespec="seconds")
        db.execute(
            "INSERT INTO sessions VALUES (?,?,?,?,?,?,?)",
            (token, user["id"], user["workspace_id"], user["role"], user["username"], user["full_name"], exp),
        )
        db.commit()
        return {
            "token": token,
            "username": user["username"],
            "full_name": user["full_name"],
            "role": user["role"],
            "workspace_id": user["workspace_id"],
            "workspace_name": user["workspace_name"],
            "expires_at": exp,
        }


def get_session(token: str, path: Path = DEFAULT_DB) -> Optional[Dict]:
    if not token:
        return None
    with closing(connect(path)) as db:
        row = db.execute(
            """SELECT s.*, w.name AS workspace_name, w.revision, COALESCE(u.active, 1) AS user_active,
                      COALESCE(u.zalo_user_id, '') AS zalo_user_id, COALESCE(u.phone, '') AS phone
               FROM sessions s
               JOIN workspaces w ON w.id=s.workspace_id
               JOIN users u ON u.id=s.user_id
               WHERE s.token=?""",
            (token,),
        ).fetchone()
        if not row:
            return None
        if int(row["user_active"]) != 1 or datetime.fromisoformat(row["expires_at"]) < now_dt():
            db.execute("DELETE FROM sessions WHERE token=?", (token,))
            db.commit()
            return None
        return dict(row)


def logout(token: str, path: Path = DEFAULT_DB) -> None:
    if not token:
        return
    with closing(connect(path)) as db:
        db.execute("DELETE FROM sessions WHERE token=?", (token,))
        db.commit()


def workspace_info(workspace_id: str, path: Path = DEFAULT_DB) -> Dict:
    with closing(connect(path)) as db:
        row = db.execute("SELECT * FROM workspaces WHERE id=?", (workspace_id,)).fetchone()
        if not row:
            raise AuthError("Workspace không tồn tại.")
        return dict(row)


def inventory(workspace_id: str, include_inactive: bool = False, path: Path = DEFAULT_DB) -> List[Dict]:
    today = today_iso()
    with closing(connect(path)) as db:
        where_active = "" if include_inactive else "WHERE p.workspace_id=? AND p.active=1"
        params = (today, workspace_id) if not include_inactive else (today, workspace_id)
        if include_inactive:
            where_active = "WHERE p.workspace_id=?"
        rows = db.execute(
            f"""SELECT p.*,
                COALESCE(SUM(CASE WHEN l.expiry >= ? THEN l.quantity ELSE 0 END), 0) AS physical_stock,
                COALESCE(SUM(CASE WHEN l.expiry < ? THEN l.quantity ELSE 0 END), 0) AS expired_stock,
                COALESCE(SUM(l.quantity), 0) AS total_physical_stock,
                SUM(CASE WHEN l.quantity > 0 AND l.expiry >= ? THEN 1 ELSE 0 END) AS lot_count,
                COALESCE((
                    SELECT expiry FROM lots f
                    WHERE f.workspace_id=p.workspace_id AND f.sku=p.sku AND f.quantity>0 AND f.expiry >= ?
                    ORDER BY f.fifo_order, f.id LIMIT 1
                ), '') AS fifo_expiry,
                COALESCE((
                    SELECT SUM(ol.requested_qty)
                    FROM order_lines ol
                    JOIN orders o ON o.id=ol.order_id
                    WHERE o.workspace_id=p.workspace_id AND ol.sku=p.sku
                      AND o.status NOT IN ('COMPLETED', 'CANCELLED')
                ), 0) AS reserved_stock
            FROM products p
            LEFT JOIN lots l ON l.workspace_id=p.workspace_id AND l.sku=p.sku
            {where_active}
            GROUP BY p.workspace_id, p.sku
            ORDER BY p.sku""",
            (today, today, today, today, workspace_id),
        ).fetchall()
        result = []
        ref = now_dt().date()
        for r in rows:
            d = dict(r)
            physical = int(d["physical_stock"])
            reserved = int(d["reserved_stock"])
            avail = max(0, physical - reserved)
            d["physical_stock"] = physical
            d["reserved_stock"] = reserved
            d["available_stock"] = avail
            d["stock"] = avail
            d["restock_point"] = int(round(d["daily_demand"] * d["lead_time_days"] + d["safety_stock"]))
            d["needs_restock"] = d["stock"] < d["min_stock"]
            d["fifo_expiry_status"] = expiry_status(d["fifo_expiry"], ref) if d["fifo_expiry"] else "NONE"
            d["suggested_restock_qty"] = max(0, d["restock_point"] + d["suggested_qty"] - d["stock"]) if d["needs_restock"] else 0
            # Check audit overdue
            if d["last_audited_at"]:
                last_d = datetime.fromisoformat(d["last_audited_at"]).date()
                d["audit_due"] = (ref - last_d).days >= int(d["audit_cycle_days"])
            else:
                d["audit_due"] = True
            result.append(d)
        return result


def lot_inventory(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    ref = now_dt().date()
    with closing(connect(path)) as db:
        rows = db.execute(
            """SELECT l.*, p.product_name, p.unit, p.min_stock
               FROM lots l
               JOIN products p ON p.workspace_id=l.workspace_id AND p.sku=l.sku
               WHERE l.workspace_id=?
               ORDER BY l.sku, l.fifo_order, l.id""",
            (workspace_id,),
        ).fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["expiry_status"] = expiry_status(d["expiry"], ref)
            d["days_to_expiry"] = (date.fromisoformat(d["expiry"]) - ref).days
            out.append(d)
        return out


def allocate(db: sqlite3.Connection, workspace_id: str, requests: Dict[str, int]) -> List[Dict]:
    if not requests:
        raise ValueError("Chưa nhập số lượng xuất.")
    today = today_iso()
    lines = []
    for sku, qty in requests.items():
        if type(qty) is not int or qty <= 0:
            raise ValueError(f"{sku}: số lượng xuất phải là số nguyên dương.")
        product = db.execute(
            "SELECT * FROM products WHERE workspace_id=? AND sku=? AND active=1", (workspace_id, sku)
        ).fetchone()
        if not product:
            raise ValueError(f"Mã hàng không tồn tại hoặc đã ngừng kinh doanh: {sku}")
        all_lots = db.execute(
            "SELECT * FROM lots WHERE workspace_id=? AND sku=? AND quantity>0 ORDER BY fifo_order, id",
            (workspace_id, sku),
        ).fetchall()
        valid_lots = [l for l in all_lots if l["expiry"] >= today]
        expired_qty = sum(l["quantity"] for l in all_lots if l["expiry"] < today)
        available = sum(l["quantity"] for l in valid_lots)
        if qty > available:
            extra = f" (còn {expired_qty} {product['unit']} đã hết hạn bị chặn xuất)" if expired_qty else ""
            raise ValueError(f"{sku} ({product['product_name']}): cần {qty}, tồn khả dụng chỉ còn {available}{extra}.")
        remaining = qty
        for lot in valid_lots:
            take = min(remaining, lot["quantity"])
            lines.append(
                {
                    "sku": sku,
                    "product_name": product["product_name"],
                    "lot_id": lot["id"],
                    "lot": lot["lot"],
                    "quantity": take,
                    "expiry": lot["expiry"],
                    "unit": product["unit"],
                    "rack": product["rack"],
                    "level": product["level"],
                    "slot": product["slot"],
                }
            )
            remaining -= take
            if not remaining:
                break
    return lines


def preview_issue(workspace_id: str, requests: Dict[str, int], path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        return allocate(db, workspace_id, requests)


def issue(
    workspace_id: str,
    requests: Dict[str, int],
    token: str,
    actor: str = "staff",
    partner_name: str = "Khách lẻ",
    expected_revision: Optional[int] = None,
    order_id: Optional[str] = None,
    path: Path = DEFAULT_DB,
) -> Tuple[str, int, List[Dict]]:
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        existing = db.execute(
            "SELECT id FROM invoices WHERE workspace_id=? AND request_token=?", (workspace_id, token)
        ).fetchone()
        if existing:
            rev = db.execute("SELECT revision FROM workspaces WHERE id=?", (workspace_id,)).fetchone()["revision"]
            _, lines = _invoice_data_in_db(db, workspace_id, existing["id"])
            db.rollback()
            return existing["id"], rev, lines

        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        lines = allocate(db, workspace_id, requests)
        ts = now_iso()
        invoice_id = "PX-" + now_dt().strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
        db.execute(
            "INSERT INTO invoices VALUES (?,?,?,?,?,?,?,NULL,NULL)",
            (invoice_id, workspace_id, ts, token, partner_name or "Khách lẻ", actor, "ACTIVE"),
        )
        for i, r in enumerate(lines, 1):
            cur = db.execute(
                "UPDATE lots SET quantity=quantity-? WHERE id=? AND workspace_id=? AND quantity>=?",
                (r["quantity"], r["lot_id"], workspace_id, r["quantity"]),
            )
            if cur.rowcount != 1:
                raise ConflictError("Tồn kho vừa thay đổi; hãy tải lại và thử lại.")
            db.execute(
                "INSERT INTO invoice_lines VALUES (?,?,?,?,?,?,?,?,?)",
                (invoice_id, i, r["sku"], r["product_name"], r["lot_id"], r["lot"], r["quantity"], r["expiry"], r["unit"]),
            )
        if order_id:
            db.execute(
                """UPDATE orders SET status='COMPLETED', completed_at=?, invoice_id=?
                   WHERE id=? AND workspace_id=?""",
                (ts, invoice_id, order_id, workspace_id),
            )
            db.execute(
                "DELETE FROM notifications WHERE workspace_id=? AND order_id=?",
                (workspace_id, order_id),
            )
        _log_audit(db, workspace_id, actor, "ISSUE", invoice_id, f"Xuất kho {len(lines)} dòng cho {partner_name}")
        db.commit()
        return invoice_id, new_rev, lines
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def receive(
    workspace_id: str,
    items: List[Dict],
    token: str,
    actor: str = "staff",
    partner_name: str = "Nhà cung cấp",
    expected_revision: Optional[int] = None,
    allow_past_expiry: bool = False,
    path: Path = DEFAULT_DB,
) -> Tuple[str, int]:
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        previous = db.execute(
            "SELECT id FROM receipts WHERE workspace_id=? AND request_token=?", (workspace_id, token)
        ).fetchone()
        if previous:
            rev = db.execute("SELECT revision FROM workspaces WHERE id=?", (workspace_id,)).fetchone()["revision"]
            db.rollback()
            return previous["id"], rev

        if not items:
            raise ValueError("Phiếu nhập chưa có sản phẩm.")

        today = now_dt().date()
        validated = []
        for item in items:
            sku = (item.get("sku") or "").strip()
            product = db.execute(
                "SELECT * FROM products WHERE workspace_id=? AND sku=? AND active=1", (workspace_id, sku)
            ).fetchone()
            if not product:
                raise ValueError(f"Mã hàng không tồn tại hoặc đã ngừng dùng: {sku}")
            qty = item.get("quantity")
            if type(qty) is not int or qty <= 0:
                raise ValueError(f"{sku}: số lượng nhập phải là số nguyên dương.")
            raw_exp = (item.get("expiry") or "").strip()
            try:
                exp_date = datetime.strptime(raw_exp, "%Y-%m-%d").date()
            except (ValueError, TypeError):
                raise ValueError(f"{sku}: hạn sử dụng không hợp lệ (định dạng YYYY-MM-DD).")
            if exp_date < today and not allow_past_expiry:
                raise ValueError(f"{sku}: không được nhập hàng có hạn sử dụng trong quá khứ ({raw_exp}).")
            validated.append((product, qty, exp_date.isoformat()))

        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        ts = now_iso()
        receipt_id = "PN-" + now_dt().strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
        db.execute(
            "INSERT INTO receipts VALUES (?,?,?,?,?,?,?)",
            (receipt_id, workspace_id, ts, token, partner_name or "Nhà cung cấp", actor, "ACTIVE"),
        )
        for i, (product, qty, expiry) in enumerate(validated, 1):
            sku = product["sku"]
            seq = db.execute(
                "SELECT COALESCE(MAX(fifo_order),0)+1 FROM lots WHERE workspace_id=? AND sku=?", (workspace_id, sku)
            ).fetchone()[0]
            lot_label = f"Lô {seq}"
            while db.execute(
                "SELECT 1 FROM lots WHERE workspace_id=? AND sku=? AND lot=?", (workspace_id, sku, lot_label)
            ).fetchone():
                seq += 1
                lot_label = f"Lô {seq}"
            cur = db.execute(
                "INSERT INTO lots(workspace_id, sku, lot, fifo_order, expiry, initial_qty, quantity, received_at, supplier) VALUES (?,?,?,?,?,?,?,?,?)",
                (workspace_id, sku, lot_label, seq, expiry, qty, qty, ts, partner_name or "Nhà cung cấp"),
            )
            db.execute(
                "INSERT INTO receipt_lines VALUES (?,?,?,?,?,?,?,?,?)",
                (receipt_id, i, sku, product["product_name"], cur.lastrowid, lot_label, qty, expiry, product["unit"]),
            )
        _log_audit(db, workspace_id, actor, "RECEIVE", receipt_id, f"Nhập kho {len(validated)} dòng từ {partner_name}")
        db.commit()
        return receipt_id, new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def cancel_invoice(
    workspace_id: str,
    invoice_id: str,
    reason: str,
    actor: str,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> int:
    """Cancel an ACTIVE export invoice and return its quantities back to the original lots."""
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        inv = db.execute(
            "SELECT * FROM invoices WHERE workspace_id=? AND id=?", (workspace_id, invoice_id)
        ).fetchone()
        if not inv:
            raise ValueError("Không tìm thấy hóa đơn xuất.")
        if inv["status"] == "CANCELLED":
            raise ValueError("Hóa đơn này đã được hủy / trả hàng trước đó.")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        lines = db.execute("SELECT * FROM invoice_lines WHERE invoice_id=?", (invoice_id,)).fetchall()
        for l in lines:
            db.execute(
                "UPDATE lots SET quantity=quantity+? WHERE id=? AND workspace_id=?",
                (l["quantity"], l["lot_id"], workspace_id),
            )
        ts = now_iso()
        db.execute(
            "UPDATE invoices SET status='CANCELLED', cancelled_at=?, cancel_reason=? WHERE id=? AND workspace_id=?",
            (ts, reason or "Khách trả hàng / hủy phiếu", invoice_id, workspace_id),
        )
        _log_audit(db, workspace_id, actor, "CANCEL_INVOICE", invoice_id, reason or "Hủy phiếu xuất & hoàn tồn")
        db.commit()
        return new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()



def stocktake_adjust(
    workspace_id: str,
    lot_id: int,
    actual_qty: int,
    reason: str,
    actor: str,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> int:
    """Periodic stocktake / damaged or expired write-off on a specific lot."""
    if type(actual_qty) is not int or actual_qty < 0:
        raise ValueError("Số lượng thực tế phải là số nguyên >= 0.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        lot = db.execute(
            "SELECT * FROM lots WHERE id=? AND workspace_id=?", (lot_id, workspace_id)
        ).fetchone()
        if not lot:
            raise ValueError("Không tìm thấy lô hàng trong kho.")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        sys_qty = int(lot["quantity"])
        diff = actual_qty - sys_qty
        ts = now_iso()
        db.execute("UPDATE lots SET quantity=? WHERE id=? AND workspace_id=?", (actual_qty, lot_id, workspace_id))
        db.execute("UPDATE products SET last_audited_at=? WHERE workspace_id=? AND sku=?", (ts, workspace_id, lot["sku"]))
        db.execute(
            """INSERT INTO stocktakes(workspace_id, sku, lot_id, lot, system_qty, actual_qty, diff_qty, reason, actor, created_at)
               VALUES (?,?,?,?,?,?,?,?,?,?)""",
            (workspace_id, lot["sku"], lot_id, lot["lot"], sys_qty, actual_qty, diff, reason or "Kiểm kê định kỳ", actor, ts),
        )
        _log_audit(
            db, workspace_id, actor, "STOCKTAKE", f"{lot['sku']}/{lot['lot']}",
            f"Sổ sách {sys_qty} -> Thực tế {actual_qty} (chênh {diff:+d}): {reason}",
        )
        db.commit()
        return new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()



def upsert_product(
    workspace_id: str,
    data: Dict,
    actor: str,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> int:
    sku = (data.get("sku") or "").strip().upper()
    name = (data.get("product_name") or "").strip()
    if not re.fullmatch(r"[A-Z0-9_-]{2,20}", sku):
        raise ValueError("Mã SKU chỉ gồm chữ, số, dấu gạch ngang/dưới (2-20 ký tự).")
    if not name:
        raise ValueError("Tên mặt hàng không được để trống.")
    category = (data.get("category") or "Hàng khô").strip()
    rack = (data.get("rack") or "Hàng 1").strip()
    level = int(data.get("level", 1))
    slot = int(data.get("slot", 1))
    unit = (data.get("unit") or "gói").strip()
    weight_class = data.get("weight_class", "Trung bình")
    turnover = data.get("turnover", "Trung bình")
    lead_time_days = max(1, int(data.get("lead_time_days", 3)))
    daily_demand = max(0.5, float(data.get("daily_demand", 5)))
    safety_stock = max(0, int(data.get("safety_stock", 10)))
    min_stock = max(0, int(data.get("min_stock", round(lead_time_days * daily_demand + safety_stock))))
    suggested_qty = max(1, int(data.get("suggested_qty", 10)))
    audit_cycle_days = max(1, int(data.get("audit_cycle_days", 30)))

    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        exists = db.execute("SELECT 1 FROM products WHERE workspace_id=? AND sku=?", (workspace_id, sku)).fetchone()
        if exists:
            db.execute(
                """UPDATE products SET product_name=?, category=?, rack=?, level=?, slot=?, unit=?,
                   weight_class=?, turnover=?, lead_time_days=?, daily_demand=?, safety_stock=?,
                   min_stock=?, suggested_qty=?, audit_cycle_days=?, active=1
                   WHERE workspace_id=? AND sku=?""",
                (name, category, rack, level, slot, unit, weight_class, turnover,
                 lead_time_days, daily_demand, safety_stock, min_stock, suggested_qty, audit_cycle_days,
                 workspace_id, sku),
            )
            _log_audit(db, workspace_id, actor, "UPDATE_SKU", sku, f"Cập nhật {name} (min_stock={min_stock})")
        else:
            db.execute(
                """INSERT INTO products(
                    workspace_id, sku, product_name, category, rack, level, slot, unit,
                    weight_class, turnover, lead_time_days, daily_demand, safety_stock,
                    min_stock, suggested_qty, audit_cycle_days, last_audited_at, active
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)""",
                (workspace_id, sku, name, category, rack, level, slot, unit, weight_class, turnover,
                 lead_time_days, daily_demand, safety_stock, min_stock, suggested_qty, audit_cycle_days, now_iso()),
            )
            _log_audit(db, workspace_id, actor, "CREATE_SKU", sku, f"Thêm mới {name}")
        db.commit()
        return new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()



def delete_product(
    workspace_id: str,
    sku: str,
    actor: str,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> int:
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT 1 FROM products WHERE workspace_id=? AND sku=?", (workspace_id, sku)).fetchone()
        if not row:
            raise ValueError(f"Không tìm thấy SKU {sku}.")
        qty = db.execute(
            "SELECT COALESCE(SUM(quantity),0) AS q FROM lots WHERE workspace_id=? AND sku=?", (workspace_id, sku)
        ).fetchone()["q"]
        if qty > 0:
            raise ValueError(f"Không thể xóa/ngừng {sku} khi vẫn còn {qty} đơn vị tồn kho. Hãy xuất hoặc kiểm kê về 0 trước.")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        db.execute("UPDATE products SET active=0 WHERE workspace_id=? AND sku=?", (workspace_id, sku))
        _log_audit(db, workspace_id, actor, "DEACTIVATE_SKU", sku, "Ngừng sử dụng SKU")
        db.commit()
        return new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()



def _validate_order_items(
    db: sqlite3.Connection,
    workspace_id: str,
    items: List[Dict],
    exclude_order_id: Optional[str] = None,
) -> Tuple[List[Tuple], int]:
    """Validate requested SKUs/quantities and compute shortage_flag against net available stock."""
    today = today_iso()
    shortage = 0
    validated_lines = []
    for idx, it in enumerate(items, 1):
        sku = (it.get("sku") or "").strip().upper()
        qty = int(it.get("quantity", 0))
        if qty <= 0:
            raise ValueError(f"{sku}: số lượng đặt phải > 0.")
        prod = db.execute(
            "SELECT * FROM products WHERE workspace_id=? AND sku=? AND active=1", (workspace_id, sku)
        ).fetchone()
        if not prod:
            raise ValueError(f"Mã hàng không tồn tại: {sku}")
        avail = db.execute(
            "SELECT COALESCE(SUM(quantity),0) AS q FROM lots WHERE workspace_id=? AND sku=? AND quantity>0 AND expiry>=?",
            (workspace_id, sku, today),
        ).fetchone()["q"]
        if exclude_order_id:
            reserved = db.execute(
                """SELECT COALESCE(SUM(ol.requested_qty), 0) AS q
                   FROM order_lines ol
                   JOIN orders o ON o.id=ol.order_id
                   WHERE o.workspace_id=? AND ol.sku=? AND o.id!=? AND o.status NOT IN ('COMPLETED', 'CANCELLED')""",
                (workspace_id, sku, exclude_order_id),
            ).fetchone()["q"]
        else:
            reserved = db.execute(
                """SELECT COALESCE(SUM(ol.requested_qty), 0) AS q
                   FROM order_lines ol
                   JOIN orders o ON o.id=ol.order_id
                   WHERE o.workspace_id=? AND ol.sku=? AND o.status NOT IN ('COMPLETED', 'CANCELLED')""",
                (workspace_id, sku),
            ).fetchone()["q"]
        avail_net = max(0, avail - reserved)
        if qty > avail_net:
            shortage = 1
        validated_lines.append((idx, sku, prod["product_name"], qty, prod["unit"]))
    return validated_lines, shortage


def create_order(
    workspace_id: str,
    customer_name: str,
    items: List[Dict],
    source: str = "WEB",
    customer_phone: str = "",
    delivery_address: str = "",
    deadline_hours: float = 4.0,
    notes: str = "",
    raw_message: str = "",
    actor: str = "system",
    zalo_user_id: str = "",
    order_id: Optional[str] = None,
    customer_id: Optional[str] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    if not items:
        raise ValueError("Đơn hàng phải có ít nhất 1 mặt hàng.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        ts_dt = now_dt()
        ts = ts_dt.isoformat(timespec="seconds")
        dl = (ts_dt + timedelta(hours=max(0.5, float(deadline_hours)))).isoformat(timespec="seconds")
        if order_id and order_id.strip():
            order_id = order_id.strip()
            exists = db.execute("SELECT id FROM orders WHERE workspace_id=? AND id=?", (workspace_id, order_id)).fetchone()
            if exists:
                raise ValueError(f"Mã đơn hàng '{order_id}' đã tồn tại trong hệ thống.")
        else:
            order_id = f"DH-{ts_dt.strftime('%m%d-%H%M%S')}-{uuid.uuid4().hex[:4].upper()}"

        if not customer_id and customer_name:
            cust = db.execute(
                "SELECT id, name, phone FROM customers WHERE workspace_id=? AND (id=? OR name=? OR ? LIKE '%' || id || '%')",
                (workspace_id, customer_name, customer_name, customer_name),
            ).fetchone()
            if cust:
                customer_id = cust["id"]
                customer_name = cust["name"]
                if not customer_phone and cust["phone"]:
                    customer_phone = cust["phone"]

        validated_lines, shortage = _validate_order_items(db, workspace_id, items)

        db.execute(
            """INSERT INTO orders(
                id, workspace_id, customer_id, customer_name, customer_phone, delivery_address, source, status,
                created_at, confirmed_at, picking_started_at, staged_at, completed_at, deadline_at,
                assigned_to, invoice_id, shortage_flag, notes, raw_message, zalo_user_id
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                order_id, workspace_id, customer_id, customer_name or "Khách Zalo", customer_phone, (delivery_address or "").strip(), source,
                "NEW", ts, None, None, None, None, dl, "", "", shortage, notes, raw_message, zalo_user_id,
            ),
        )
        for line in validated_lines:
            db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", (order_id, *line))
        _log_audit(db, workspace_id, actor, "CREATE_ORDER", order_id, f"Nguồn {source}, {len(validated_lines)} mặt hàng")
        db.commit()
        return get_order(workspace_id, order_id, path=path)
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def replace_order_lines(
    workspace_id: str,
    order_id: str,
    items: List[Dict],
    actor: str = "system",
    notes: Optional[str] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    """Replace line items on an open order (used when AppSheet child rows sync after parent creation)."""
    if not items:
        raise ValueError("Đơn hàng phải có ít nhất 1 mặt hàng.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        order = db.execute("SELECT * FROM orders WHERE workspace_id=? AND id=?", (workspace_id, order_id)).fetchone()
        if not order:
            raise ValueError("Không tìm thấy đơn hàng.")
        if order["status"] in ("COMPLETED", "CANCELLED"):
            raise ValueError(f"Không thể cập nhật mặt hàng cho đơn đã {order['status']}.")
        validated_lines, shortage = _validate_order_items(db, workspace_id, items, exclude_order_id=order_id)
        db.execute("DELETE FROM order_lines WHERE order_id=?", (order_id,))
        for line in validated_lines:
            db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", (order_id, *line))
        if notes is not None:
            db.execute("UPDATE orders SET shortage_flag=?, notes=? WHERE id=? AND workspace_id=?", (shortage, notes, order_id, workspace_id))
        else:
            db.execute("UPDATE orders SET shortage_flag=? WHERE id=? AND workspace_id=?", (shortage, order_id, workspace_id))
        _check_and_bump_revision(db, workspace_id, None)
        _log_audit(db, workspace_id, actor, "UPDATE_ORDER_LINES", order_id, f"Cập nhật {len(validated_lines)} mặt hàng")
        db.commit()
        return get_order(workspace_id, order_id, path=path)
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def edit_order(
    workspace_id: str,
    order_id: str,
    actor: str,
    customer_name: Optional[str] = None,
    customer_phone: Optional[str] = None,
    delivery_address: Optional[str] = None,
    deadline_at: Optional[str] = None,
    notes: Optional[str] = None,
    items: Optional[List[Dict]] = None,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Tuple[Dict, int]:
    """Edit open order details (customer contact, deadline, notes) and/or item lines atomically with OCC."""
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        order = db.execute("SELECT * FROM orders WHERE workspace_id=? AND id=?", (workspace_id, order_id)).fetchone()
        if not order:
            raise ValueError("Không tìm thấy đơn hàng.")
        if order["status"] in ("COMPLETED", "CANCELLED"):
            raise ValueError(f"Không thể chỉnh sửa đơn hàng đã {order['status']}.")

        if customer_name is not None:
            cust_val = str(customer_name).strip()[:120]
            if not cust_val:
                raise ValueError("Tên khách hàng không được để trống.")
        else:
            cust_val = order["customer_name"]

        phone_val = str(customer_phone).strip()[:40] if customer_phone is not None else (order["customer_phone"] or "")
        addr_val = str(delivery_address).strip()[:200] if delivery_address is not None else (order["delivery_address"] or "")
        notes_val = str(notes).strip()[:500] if notes is not None else (order["notes"] or "")

        if deadline_at is not None and str(deadline_at).strip():
            dl_raw = str(deadline_at).strip().replace(" ", "T")
            if len(dl_raw) == 16:
                dl_raw = f"{dl_raw}:00"
            try:
                dl_val = datetime.fromisoformat(dl_raw).isoformat(timespec="seconds")
            except ValueError as exc:
                raise ValueError("Định dạng hạn giao (Deadline) không hợp lệ.") from exc
        else:
            dl_val = order["deadline_at"]

        shortage = int(order["shortage_flag"] or 0)
        line_count = None
        if items is not None:
            if not isinstance(items, list) or not items:
                raise ValueError("Đơn hàng phải có ít nhất 1 mặt hàng.")
            merged: Dict[str, int] = {}
            for it in items:
                if not isinstance(it, dict):
                    raise ValueError("Dữ liệu mặt hàng không hợp lệ.")
                sku = (it.get("sku") or "").strip().upper()
                try:
                    qty = int(it.get("quantity", 0))
                except (TypeError, ValueError) as exc:
                    raise ValueError(f"{sku or 'SKU'}: số lượng đặt phải là số nguyên dương.") from exc
                if not sku:
                    raise ValueError("Thiếu mã SKU mặt hàng.")
                if qty <= 0:
                    raise ValueError(f"{sku}: số lượng đặt phải > 0.")
                merged[sku] = merged.get(sku, 0) + qty
            merged_items = [{"sku": s, "quantity": q} for s, q in merged.items()]
            validated_lines, shortage = _validate_order_items(db, workspace_id, merged_items, exclude_order_id=order_id)
            db.execute("DELETE FROM order_lines WHERE order_id=?", (order_id,))
            for line in validated_lines:
                db.execute("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", (order_id, *line))
            line_count = len(validated_lines)
        else:
            line_count = db.execute("SELECT COUNT(*) FROM order_lines WHERE order_id=?", (order_id,)).fetchone()[0]

        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        db.execute(
            """UPDATE orders
               SET customer_name=?, customer_phone=?, delivery_address=?, deadline_at=?, notes=?, shortage_flag=?
               WHERE id=? AND workspace_id=?""",
            (cust_val, phone_val, addr_val, dl_val, notes_val, shortage, order_id, workspace_id),
        )
        _log_audit(db, workspace_id, actor, "EDIT_ORDER", order_id, f"Sửa đơn ({cust_val}, {line_count} mặt hàng)")
        db.commit()
        return get_order(workspace_id, order_id, path=path), new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def assign_order(
    workspace_id: str,
    order_id: str,
    assigned_to: str,
    actor: str,
    expected_revision: Optional[int] = None,
    confirm: bool = False,
    note: str = "",
    path: Path = DEFAULT_DB,
) -> Tuple[Dict, int]:
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        order = db.execute("SELECT * FROM orders WHERE workspace_id=? AND id=?", (workspace_id, order_id)).fetchone()
        if not order:
            raise ValueError("Không tìm thấy đơn hàng.")
        if order["status"] in ("COMPLETED", "CANCELLED"):
            raise ValueError(f"Không thể gán người xử lý cho đơn hàng đã {order['status']}.")

        actor_user = db.execute("SELECT role FROM users WHERE workspace_id=? AND username=?", (workspace_id, actor)).fetchone()
        actor_role = actor_user["role"] if actor_user else "staff"

        # If order already assigned to another staff, only admin can reassign
        if order["assigned_to"] and order["assigned_to"] != actor and actor_role != "admin" and actor != "system":
            raise PermissionError(f"Đơn hàng đã được gán cho '{order['assigned_to']}'. Chỉ Admin mới có quyền đổi người xử lý.")

        target = (assigned_to or "").strip()
        if target:
            target_user = db.execute(
                "SELECT username, full_name, COALESCE(active, 1) AS active FROM users WHERE workspace_id=? AND username=?",
                (workspace_id, target),
            ).fetchone()
            if not target_user:
                raise ValueError(f"Nhân viên '{target}' không tồn tại trong hệ thống.")
            if int(target_user["active"]) != 1:
                raise ValueError(f"Tài khoản '{target}' đang bị khóa, không thể gán đơn.")

        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        ts = now_iso()
        updates = ["assigned_to=?"]
        params = [target]
        if confirm and order["status"] == "NEW":
            updates.append("status='CONFIRMED'")
            if not order["confirmed_at"]:
                updates.append("confirmed_at=?")
                params.append(ts)
        clean_note = (note or "").strip()
        if clean_note:
            merged_note = f"{order['notes']} · [Điều phối]: {clean_note}".strip(" ·")
            updates.append("notes=?")
            params.append(merged_note[:500])

        db.execute(f"UPDATE orders SET {', '.join(updates)} WHERE id=? AND workspace_id=?", (*params, order_id, workspace_id))
        if target:
            db.execute(
                "DELETE FROM notifications WHERE workspace_id=? AND order_id=? AND recipient_username!=?",
                (workspace_id, order_id, target),
            )
        else:
            db.execute(
                "DELETE FROM notifications WHERE workspace_id=? AND order_id=?",
                (workspace_id, order_id),
            )
        _log_audit(
            db, workspace_id, actor, "ASSIGN_ORDER", order_id,
            f"Gán cho '{target}' (cũ: '{order['assigned_to'] or 'Chưa gán'}'){' + Tiếp nhận' if confirm and order['status'] == 'NEW' else ''}",
        )
        db.commit()
        return get_order(workspace_id, order_id, path=path), new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def update_order_status(
    workspace_id: str,
    order_id: str,
    new_status: str,
    actor: str,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Tuple[Dict, int]:
    valid_statuses = {"NEW", "CONFIRMED", "PICKING", "STAGING", "COMPLETED", "CANCELLED"}
    if new_status not in valid_statuses:
        raise ValueError("Trạng thái đơn không hợp lệ.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        order = db.execute("SELECT * FROM orders WHERE workspace_id=? AND id=?", (workspace_id, order_id)).fetchone()
        if not order:
            raise ValueError("Không tìm thấy đơn hàng.")

        if order["status"] == "COMPLETED":
            if new_status == "COMPLETED":
                return get_order(workspace_id, order_id, path=path), _current_revision(db, workspace_id)
            raise ValueError("Không thể đổi trạng thái đơn đã hoàn tất (COMPLETED). Vui lòng hủy hóa đơn xuất tương ứng nếu muốn hoàn kho.")
        if order["status"] == "CANCELLED":
            if new_status == "CANCELLED":
                return get_order(workspace_id, order_id, path=path), _current_revision(db, workspace_id)
            raise ValueError("Không thể thay đổi trạng thái đơn hàng đã hủy (CANCELLED).")

        actor_user = db.execute("SELECT role FROM users WHERE workspace_id=? AND username=?", (workspace_id, actor)).fetchone()
        actor_role = actor_user["role"] if actor_user else "staff"

        # If already assigned to someone else, only admin or that assignee can change stage
        if order["assigned_to"] and order["assigned_to"] != actor and actor_role != "admin" and actor != "system":
            raise PermissionError(f"Đơn hàng này đã được tiếp nhận bởi '{order['assigned_to']}'. Chỉ Admin hoặc người xử lý mới có quyền thao tác.")

        ts = now_iso()
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        updates = {"status": new_status}
        if new_status == "CONFIRMED" and not order["confirmed_at"]:
            updates["confirmed_at"] = ts
            if not order["assigned_to"] and actor != "system":
                updates["assigned_to"] = actor
        elif new_status == "PICKING" and not order["picking_started_at"]:
            if not order["confirmed_at"]:
                updates["confirmed_at"] = ts
            updates["picking_started_at"] = ts
            if not order["assigned_to"] and actor != "system":
                updates["assigned_to"] = actor
        elif new_status == "STAGING" and not order["staged_at"]:
            updates["staged_at"] = ts
        elif new_status == "COMPLETED":
            updates["completed_at"] = ts
            # If completing order and no invoice yet: allocate FIFO, deduct lots, and create invoice
            if order["status"] != "COMPLETED" and not order["invoice_id"]:
                lines_rows = db.execute(
                    "SELECT sku, requested_qty FROM order_lines WHERE order_id=?", (order_id,)
                ).fetchall()
                requests = {r["sku"]: int(r["requested_qty"]) for r in lines_rows if r["requested_qty"] > 0}
                if requests:
                    lines = allocate(db, workspace_id, requests)
                    invoice_id = "PX-" + now_dt().strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
                    db.execute(
                        "INSERT INTO invoices VALUES (?,?,?,?,?,?,?,NULL,NULL)",
                        (invoice_id, workspace_id, ts, f"order-{order_id}", order["customer_name"] or "Khách hàng", actor, "ACTIVE"),
                    )
                    for i, r in enumerate(lines, 1):
                        cur = db.execute(
                            "UPDATE lots SET quantity=quantity-? WHERE id=? AND workspace_id=? AND quantity>=?",
                            (r["quantity"], r["lot_id"], workspace_id, r["quantity"]),
                        )
                        if cur.rowcount != 1:
                            raise ConflictError(f"Tồn kho {r['sku']} không đủ hoặc đã thay đổi khi hoàn tất đơn.")
                        db.execute(
                            "INSERT INTO invoice_lines VALUES (?,?,?,?,?,?,?,?,?)",
                            (invoice_id, i, r["sku"], r["product_name"], r["lot_id"], r["lot"], r["quantity"], r["expiry"], r["unit"]),
                        )
                    updates["invoice_id"] = invoice_id

        set_clause = ", ".join(f"{k}=?" for k in updates)
        db.execute(f"UPDATE orders SET {set_clause} WHERE id=? AND workspace_id=?", (*updates.values(), order_id, workspace_id))
        if new_status in ("COMPLETED", "CANCELLED"):
            db.execute(
                "DELETE FROM notifications WHERE workspace_id=? AND order_id=?",
                (workspace_id, order_id),
            )
        _log_audit(db, workspace_id, actor, "ORDER_STAGE", order_id, f"{order['status']} -> {new_status}")
        db.commit()
        return get_order(workspace_id, order_id, path=path), new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def list_orders(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        orders = [
            dict(r)
            for r in db.execute(
                "SELECT * FROM orders WHERE workspace_id=? ORDER BY created_at DESC", (workspace_id,)
            ).fetchall()
        ]
        if not orders:
            return []
        lines_by_oid: Dict[str, List[Dict]] = {}
        for l in db.execute(
            """SELECT ol.*
               FROM order_lines ol
               JOIN orders o ON o.id = ol.order_id
               WHERE o.workspace_id=?
               ORDER BY ol.order_id, ol.line_no""",
            (workspace_id,),
        ).fetchall():
            ld = dict(l)
            lines_by_oid.setdefault(ld["order_id"], []).append(ld)
        wave_by_oid: Dict[str, str] = {}
        for wr in db.execute(
            """SELECT pwo.order_id, pwo.wave_id
               FROM pick_wave_orders pwo
               JOIN pick_waves pw ON pw.id = pwo.wave_id
               WHERE pwo.workspace_id=? AND pw.status IN ('IN_PROGRESS','READY_TO_SHIP')""",
            (workspace_id,),
        ).fetchall():
            wave_by_oid[wr["order_id"]] = wr["wave_id"]
        for o in orders:
            o["lines"] = lines_by_oid.get(o["id"], [])
            o["active_wave_id"] = wave_by_oid.get(o["id"], "")
        return orders


def get_order(workspace_id: str, order_id: str, path: Path = DEFAULT_DB) -> Dict:
    with closing(connect(path)) as db:
        r = db.execute("SELECT * FROM orders WHERE workspace_id=? AND id=?", (workspace_id, order_id)).fetchone()
        if not r:
            raise ValueError("Không tìm thấy đơn hàng.")
        d = dict(r)
        d["lines"] = [
            dict(l) for l in db.execute("SELECT * FROM order_lines WHERE order_id=? ORDER BY line_no", (order_id,)).fetchall()
        ]
        return d


def history(workspace_id: str, kind: str = "", query: str = "", path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        rows = db.execute(
            """
            SELECT i.id, i.issued_at, SUM(l.quantity) AS total, 'Xuất' AS kind,
                   i.partner_name, i.actor, i.status, i.cancel_reason,
                   GROUP_CONCAT(l.sku || ' ×' || l.quantity || ' ' || l.unit, ', ') AS items_summary
            FROM invoices i JOIN invoice_lines l ON l.invoice_id=i.id
            WHERE i.workspace_id=?
            GROUP BY i.id
            UNION ALL
            SELECT r.id, r.issued_at, SUM(l.quantity) AS total, 'Nhập' AS kind,
                   r.partner_name, r.actor, r.status, NULL AS cancel_reason,
                   GROUP_CONCAT(l.sku || ' ×' || l.quantity || ' ' || l.unit, ', ') AS items_summary
            FROM receipts r JOIN receipt_lines l ON l.receipt_id=r.id
            WHERE r.workspace_id=?
            GROUP BY r.id
            ORDER BY issued_at DESC, id DESC
            """,
            (workspace_id, workspace_id),
        ).fetchall()
        out = [dict(r) for r in rows]
        if kind in ("Nhập", "Xuất"):
            out = [r for r in out if r["kind"] == kind]
        if query:
            q = query.casefold()
            out = [
                r for r in out
                if q in r["id"].casefold()
                or q in (r["partner_name"] or "").casefold()
                or q in (r["actor"] or "").casefold()
                or q in (r["items_summary"] or "").casefold()
            ]
        return out


def _invoice_data_in_db(db: sqlite3.Connection, workspace_id: str, invoice_id: str) -> Tuple[Dict, List[Dict]]:
    head = db.execute("SELECT * FROM invoices WHERE workspace_id=? AND id=?", (workspace_id, invoice_id)).fetchone()
    if head is not None:
        lines = [
            dict(r)
            for r in db.execute(
                """SELECT il.*, p.rack, p.level, p.slot
                   FROM invoice_lines il
                   LEFT JOIN products p ON p.workspace_id=? AND p.sku=il.sku
                   WHERE il.invoice_id=? ORDER BY il.line_no""",
                (workspace_id, invoice_id),
            )
        ]
        return dict(head, kind="Xuất"), lines
    head = db.execute("SELECT * FROM receipts WHERE workspace_id=? AND id=?", (workspace_id, invoice_id)).fetchone()
    if head is None:
        raise ValueError("Không tìm thấy hóa đơn.")
    lines = [
        dict(r)
        for r in db.execute(
            """SELECT rl.*, p.rack, p.level, p.slot
               FROM receipt_lines rl
               LEFT JOIN products p ON p.workspace_id=? AND p.sku=rl.sku
               WHERE rl.receipt_id=? ORDER BY rl.line_no""",
            (workspace_id, invoice_id),
        )
    ]
    return dict(head, kind="Nhập"), lines


def invoice_data(workspace_id: str, invoice_id: str, path: Path = DEFAULT_DB) -> Tuple[Dict, List[Dict]]:
    with closing(connect(path)) as db:
        return _invoice_data_in_db(db, workspace_id, invoice_id)


def render_invoice_csv(workspace_id: str, invoice_id: str, path: Path = DEFAULT_DB) -> str:
    head, lines = invoice_data(workspace_id, invoice_id, path)
    day = datetime.fromisoformat(head["issued_at"]).strftime("%d/%m/%Y %H:%M:%S")
    titles = [
        "Số phiếu", "Loại", "Trạng thái", "Đối tác", "Người thao tác",
        "Mã hàng", "Tên sản phẩm", "Lô hàng", "Số lượng", "Đơn vị", "Hạn sử dụng", "Ngày lập",
    ]
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(titles)
    for r in lines:
        exp = datetime.fromisoformat(r["expiry"]).strftime("%d/%m/%Y")
        row = [
            invoice_id, head["kind"], head["status"], head.get("partner_name", ""),
            head.get("actor", ""), r["sku"], r["product_name"], r["lot"], r["quantity"], r["unit"], exp, day,
        ]
        writer.writerow([sanitize_csv_cell(v) for v in row])
    return "\ufeff" + buf.getvalue()


def render_invoice_html(workspace_id: str, invoice_id: str, path: Path = DEFAULT_DB) -> str:
    head, lines = invoice_data(workspace_id, invoice_id, path)
    day = datetime.fromisoformat(head["issued_at"]).strftime("%d/%m/%Y %H:%M:%S")
    title = "HÓA ĐƠN NHẬP KHO" if head["kind"] == "Nhập" else "HÓA ĐƠN XUẤT KHO"
    status_badge = " (ĐÃ HỦY)" if head["status"] == "CANCELLED" else ""
    headers = ["Mã hàng", "Tên sản phẩm", "Lô hàng", "Số lượng", "Đơn vị", "Hạn sử dụng"]
    rows_html = ""
    for r in lines:
        exp = datetime.fromisoformat(r["expiry"]).strftime("%d/%m/%Y")
        cells = [r["sku"], r["product_name"], r["lot"], r["quantity"], r["unit"], exp]
        rows_html += "<tr>" + "".join(f"<td>{html.escape(str(c))}</td>" for c in cells) + "</tr>"
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{html.escape(title)}</title>
<link rel="stylesheet" href="/static/styles.css"></head>
<body class="content"><div class="card"><button id="print-btn" class="btn btn-primary" type="button">In / Lưu PDF</button>
<h1 class="mt-sm">{html.escape(title + status_badge)}</h1>
<p><b>Số phiếu:</b> {html.escape(invoice_id)} · <b>Ngày lập:</b> {html.escape(day)} (UTC+7)</p>
<p><b>Đối tác:</b> {html.escape(head.get('partner_name',''))} · <b>Người thực hiện:</b> {html.escape(head.get('actor',''))}</p>
<div class="table-wrap mt-sm"><table><tr>{''.join(f'<th>{h}</th>' for h in headers)}</tr>{rows_html}</table></div>
<p class="small muted mt-md">FIFO theo thứ tự lô nhập; lô hết hạn bị chặn xuất.</p></div><script src="/static/print.js"></script></body></html>"""


def export_table_csv(headers: List[str], rows: List[List]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([sanitize_csv_cell(h) for h in headers])
    for row in rows:
        writer.writerow([sanitize_csv_cell(v) for v in row])
    return "\ufeff" + buf.getvalue()


def list_customers(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        return [
            dict(r)
            for r in db.execute(
                "SELECT * FROM customers WHERE workspace_id=? ORDER BY name", (workspace_id,)
            ).fetchall()
        ]


def list_stocktakes(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        return [
            dict(r)
            for r in db.execute(
                "SELECT * FROM stocktakes WHERE workspace_id=? ORDER BY id DESC LIMIT 100", (workspace_id,)
            ).fetchall()
        ]


def list_audit_logs(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        return [
            dict(r)
            for r in db.execute(
                "SELECT * FROM audit_logs WHERE workspace_id=? ORDER BY id DESC LIMIT 100", (workspace_id,)
            ).fetchall()
        ]


def log_zalo_message(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    message_text: str,
    intent: str,
    parsed: Dict,
    reply_text: str,
    order_id: str = "",
    path: Path = DEFAULT_DB,
) -> Dict:
    with closing(connect(path)) as db:
        cur = db.execute(
            """INSERT INTO zalo_messages(workspace_id, sender_name, zalo_user_id, message_text, intent, parsed_json, reply_text, order_id, created_at)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (workspace_id, sender_name, zalo_user_id, message_text, intent, json.dumps(parsed, ensure_ascii=False), reply_text, order_id, now_iso()),
        )
        db.commit()
        row = db.execute("SELECT * FROM zalo_messages WHERE id=?", (cur.lastrowid,)).fetchone()
        return dict(row)


def list_zalo_messages(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        return [
            dict(r)
            for r in db.execute(
                "SELECT * FROM zalo_messages WHERE workspace_id=? ORDER BY id DESC LIMIT 200", (workspace_id,)
            ).fetchall()
        ]


def clear_zalo_thread(workspace_id: str, zalo_user_id: str, actor: str, path: Path = DEFAULT_DB) -> int:
    with closing(connect(path)) as db:
        cur = db.execute(
            "DELETE FROM zalo_messages WHERE workspace_id=? AND zalo_user_id=?",
            (workspace_id, zalo_user_id),
        )
        db.execute(
            "DELETE FROM zalo_order_drafts WHERE workspace_id=? AND zalo_user_id=?",
            (workspace_id, zalo_user_id),
        )
        db.execute(
            "DELETE FROM zalo_handoffs WHERE workspace_id=? AND zalo_user_id=?",
            (workspace_id, zalo_user_id),
        )
        _log_audit(db, workspace_id, actor, "CLEAR_ZALO_CHAT", zalo_user_id, f"Xóa {cur.rowcount} tin nhắn hội thoại")
        db.commit()
        return cur.rowcount


def get_zalo_handoff(workspace_id: str, zalo_user_id: str, path: Path = DEFAULT_DB) -> Optional[Dict]:
    uid = (zalo_user_id or "").strip()
    if not uid or not path.exists():
        return None
    with closing(connect(path)) as db:
        row = db.execute(
            "SELECT * FROM zalo_handoffs WHERE workspace_id=? AND zalo_user_id=? AND status='PENDING_HUMAN'",
            (workspace_id, uid),
        ).fetchone()
        return dict(row) if row else None


def list_zalo_handoffs(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    if not path.exists():
        return []
    with closing(connect(path)) as db:
        return [
            dict(r)
            for r in db.execute(
                "SELECT * FROM zalo_handoffs WHERE workspace_id=? AND status='PENDING_HUMAN' ORDER BY updated_at DESC",
                (workspace_id,),
            ).fetchall()
        ]


def set_zalo_handoff(
    workspace_id: str,
    zalo_user_id: str,
    sender_name: str,
    reason: str,
    last_message: str,
    path: Path = DEFAULT_DB,
) -> Dict:
    uid = (zalo_user_id or "").strip() or (sender_name or "guest").strip()
    ts = now_iso()
    with closing(connect(path)) as db:
        db.execute(
            """INSERT INTO zalo_handoffs(
                workspace_id, zalo_user_id, sender_name, reason, status, last_message, resolved_by, created_at, updated_at
            ) VALUES (?,?,?,?, 'PENDING_HUMAN', ?, '', ?, ?)
            ON CONFLICT(workspace_id, zalo_user_id) DO UPDATE SET
                sender_name=excluded.sender_name,
                reason=CASE WHEN excluded.reason!='' THEN excluded.reason ELSE zalo_handoffs.reason END,
                status='PENDING_HUMAN',
                last_message=excluded.last_message,
                resolved_by='',
                updated_at=excluded.updated_at""",
            (workspace_id, uid, (sender_name or "").strip(), (reason or "").strip(), (last_message or "")[:400], ts, ts),
        )
        db.commit()
        row = db.execute("SELECT * FROM zalo_handoffs WHERE workspace_id=? AND zalo_user_id=?", (workspace_id, uid)).fetchone()
        return dict(row) if row else {}


def resolve_zalo_handoff(workspace_id: str, zalo_user_id: str, actor: str = "staff", path: Path = DEFAULT_DB) -> bool:
    uid = (zalo_user_id or "").strip()
    if not uid or not path.exists():
        return False
    ts = now_iso()
    with closing(connect(path)) as db:
        cur = db.execute(
            "UPDATE zalo_handoffs SET status='RESOLVED', resolved_by=?, updated_at=? WHERE workspace_id=? AND zalo_user_id=? AND status='PENDING_HUMAN'",
            ((actor or "staff").strip(), ts, workspace_id, uid),
        )
        if cur.rowcount > 0:
            _log_audit(db, workspace_id, actor or "staff", "RESOLVE_ZALO_HANDOFF", uid, "Bật lại Bot tự động cho hội thoại Zalo")
        db.commit()
        return cur.rowcount > 0


def get_zalo_order_draft(workspace_id: str, zalo_user_id: str, path: Path = DEFAULT_DB) -> Optional[Dict]:
    uid = (zalo_user_id or "").strip()
    if not uid:
        return None
    with closing(connect(path)) as db:
        row = db.execute(
            "SELECT * FROM zalo_order_drafts WHERE workspace_id=? AND zalo_user_id=?",
            (workspace_id, uid),
        ).fetchone()
        if not row:
            return None
        d = dict(row)
        try:
            d["items"] = json.loads(d.get("items_json") or "[]")
        except Exception:
            d["items"] = []
        try:
            d["pending_clarify"] = json.loads(d.get("pending_clarify_json") or "[]")
        except Exception:
            d["pending_clarify"] = []
        d["shortage_confirmed"] = bool(d.get("shortage_confirmed"))
        return d


def upsert_zalo_order_draft(
    workspace_id: str,
    zalo_user_id: str,
    customer_name: str,
    items: List[Dict],
    deadline_hours: float = 4.0,
    customer_phone: str = "",
    delivery_address: str = "",
    notes: str = "",
    raw_message: str = "",
    pending_clarify: Optional[List[Dict]] = None,
    shortage_confirmed: bool = False,
    path: Path = DEFAULT_DB,
) -> Dict:
    uid = (zalo_user_id or "").strip() or (customer_name or "guest").strip()
    ts = now_iso()
    with closing(connect(path)) as db:
        db.execute(
            """INSERT INTO zalo_order_drafts(
                workspace_id, zalo_user_id, customer_name, customer_phone, delivery_address,
                items_json, pending_clarify_json, shortage_confirmed, deadline_hours, notes, raw_message, updated_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(workspace_id, zalo_user_id) DO UPDATE SET
                customer_name=excluded.customer_name,
                customer_phone=excluded.customer_phone,
                delivery_address=excluded.delivery_address,
                items_json=excluded.items_json,
                pending_clarify_json=excluded.pending_clarify_json,
                shortage_confirmed=excluded.shortage_confirmed,
                deadline_hours=excluded.deadline_hours,
                notes=excluded.notes,
                raw_message=excluded.raw_message,
                updated_at=excluded.updated_at""",
            (
                workspace_id,
                uid,
                (customer_name or "").strip(),
                (customer_phone or "").strip(),
                (delivery_address or "").strip(),
                json.dumps(items, ensure_ascii=False),
                json.dumps(pending_clarify or [], ensure_ascii=False),
                1 if shortage_confirmed else 0,
                float(deadline_hours or 4.0),
                (notes or "").strip(),
                (raw_message or "").strip(),
                ts,
            ),
        )
        db.commit()
    return get_zalo_order_draft(workspace_id, uid, path=path) or {}


def clear_zalo_order_draft(workspace_id: str, zalo_user_id: str, path: Path = DEFAULT_DB) -> None:
    uid = (zalo_user_id or "").strip()
    if not uid:
        return
    with closing(connect(path)) as db:
        db.execute(
            "DELETE FROM zalo_order_drafts WHERE workspace_id=? AND zalo_user_id=?",
            (workspace_id, uid),
        )
        db.commit()


def list_users(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        rows = db.execute(
            """SELECT u.id, u.workspace_id, u.username, u.role, u.full_name,
                      COALESCE(u.active, 1) AS active,
                      COALESCE(u.zalo_user_id, '') AS zalo_user_id,
                      COALESCE(u.phone, '') AS phone,
                      COALESCE(u.created_at, '') AS created_at,
                      w.name AS workspace_name,
                      (
                          SELECT COUNT(*) FROM orders o
                          WHERE o.workspace_id=u.workspace_id
                            AND o.assigned_to=u.username
                            AND o.status IN ('NEW','CONFIRMED','PICKING','STAGING')
                      ) AS open_order_count
               FROM users u
               JOIN workspaces w ON w.id = u.workspace_id
               WHERE u.workspace_id=?
               ORDER BY COALESCE(u.active, 1) DESC, CASE u.role WHEN 'admin' THEN 1 WHEN 'staff' THEN 2 ELSE 3 END, u.username""",
            (workspace_id,),
        ).fetchall()
        return [dict(r) for r in rows]


def create_user(
    workspace_id: str,
    username: str,
    password: str,
    full_name: str,
    role: str = "staff",
    zalo_user_id: str = "",
    phone: str = "",
    actor: str = "admin",
    path: Path = DEFAULT_DB,
) -> Dict:
    uname = (username or "").strip().lower()
    fname = (full_name or "").strip()
    r = (role or "staff").strip().lower()
    if not uname or len(uname) < 3 or not all(ch.isalnum() or ch in ("_", ".", "-") for ch in uname):
        raise ValueError("Tên đăng nhập chỉ gồm chữ, số, '_', '.', '-' (tối thiểu 3 ký tự).")
    if len(password or "") < 8:
        raise ValueError("Mật khẩu phải có ít nhất 8 ký tự.")
    if not fname:
        raise ValueError("Họ tên nhân viên không được trống.")
    if r not in ("admin", "staff", "viewer"):
        raise ValueError("Vai trò phải là admin, staff hoặc viewer.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        exists = db.execute("SELECT 1 FROM users WHERE username=?", (uname,)).fetchone()
        if exists:
            raise ValueError(f"Tên đăng nhập '{uname}' đã tồn tại.")
        uid = f"u-{uname}-{uuid.uuid4().hex[:6]}"
        ts = now_iso()
        db.execute(
            """INSERT INTO users(id, workspace_id, username, password_hash, role, full_name, active, zalo_user_id, phone, created_at)
               VALUES (?,?,?,?,?,?,1,?,?,?)""",
            (uid, workspace_id, uname, hash_password(password), r, fname, (zalo_user_id or "").strip(), (phone or "").strip(), ts),
        )
        _log_audit(db, workspace_id, actor, "CREATE_USER", uname, f"Tạo tài khoản {r}: {fname}")
        db.commit()
        return next(u for u in list_users(workspace_id, path=path) if u["username"] == uname)
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def update_user(
    workspace_id: str,
    target_username: str,
    actor: str = "admin",
    full_name: Optional[str] = None,
    role: Optional[str] = None,
    active: Optional[bool] = None,
    zalo_user_id: Optional[str] = None,
    phone: Optional[str] = None,
    new_password: Optional[str] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    uname = (target_username or "").strip()
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        user = db.execute("SELECT * FROM users WHERE workspace_id=? AND username=?", (workspace_id, uname)).fetchone()
        if not user:
            raise ValueError(f"Không tìm thấy tài khoản '{uname}'.")
        if uname == actor and active is False:
            raise ValueError("Không thể tự khóa tài khoản Admin đang đăng nhập.")
        if uname == actor and role is not None and role != "admin":
            raise ValueError("Không thể tự hạ quyền tài khoản Admin đang đăng nhập.")

        updates = {}
        if full_name is not None:
            fn = full_name.strip()
            if not fn:
                raise ValueError("Họ tên không được trống.")
            updates["full_name"] = fn
        if role is not None:
            r = role.strip().lower()
            if r not in ("admin", "staff", "viewer"):
                raise ValueError("Vai trò không hợp lệ.")
            updates["role"] = r
        if active is not None:
            updates["active"] = 1 if active else 0
            if not active:
                db.execute("DELETE FROM sessions WHERE user_id=?", (user["id"],))
        if zalo_user_id is not None:
            updates["zalo_user_id"] = zalo_user_id.strip()
        if phone is not None:
            updates["phone"] = phone.strip()
        if new_password:
            if len(new_password) < 8:
                raise ValueError("Mật khẩu mới phải có ít nhất 8 ký tự.")
            updates["password_hash"] = hash_password(new_password)
            db.execute("DELETE FROM sessions WHERE user_id=?", (user["id"],))
        if role is not None and updates.get("role") != user["role"]:
            db.execute("DELETE FROM sessions WHERE user_id=?", (user["id"],))

        if updates:
            set_clause = ", ".join(f"{k}=?" for k in updates)
            db.execute(f"UPDATE users SET {set_clause} WHERE id=?", (*updates.values(), user["id"]))
            _log_audit(db, workspace_id, actor, "UPDATE_USER", uname, f"Cập nhật {', '.join(k for k in updates if k != 'password_hash')}")
        db.commit()
        return next(u for u in list_users(workspace_id, path=path) if u["username"] == uname)
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def delete_user(
    workspace_id: str,
    target_username: str,
    actor: str = "admin",
    path: Path = DEFAULT_DB,
) -> Dict:
    """Permanently delete a user account, revoking sessions/notifications and unassigning open orders."""
    uname = (target_username or "").strip()
    if not uname:
        raise ValueError("Thiếu tên tài khoản cần xóa.")
    if uname == actor:
        raise ValueError("Không thể tự xóa tài khoản Admin đang đăng nhập.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        user = db.execute("SELECT * FROM users WHERE workspace_id=? AND username=?", (workspace_id, uname)).fetchone()
        if not user:
            raise ValueError(f"Không tìm thấy tài khoản '{uname}'.")
        if user["role"] == "admin" and int(user["active"] or 0) == 1:
            admin_cnt = db.execute(
                "SELECT COUNT(*) FROM users WHERE workspace_id=? AND role='admin' AND active=1 AND username!=?",
                (workspace_id, uname),
            ).fetchone()[0]
            if admin_cnt < 1:
                raise ValueError("Không thể xóa tài khoản Admin cuối cùng của kho.")

        db.execute(
            "UPDATE orders SET assigned_to='' WHERE workspace_id=? AND assigned_to=? AND status NOT IN ('COMPLETED', 'CANCELLED')",
            (workspace_id, uname),
        )
        db.execute("DELETE FROM sessions WHERE user_id=?", (user["id"],))
        db.execute("DELETE FROM notifications WHERE workspace_id=? AND recipient_username=?", (workspace_id, uname))
        db.execute("DELETE FROM zalo_link_codes WHERE workspace_id=? AND username=?", (workspace_id, uname))
        db.execute("DELETE FROM users WHERE id=?", (user["id"],))
        new_rev = _check_and_bump_revision(db, workspace_id, None)
        _log_audit(db, workspace_id, actor, "DELETE_USER", uname, f"Xóa tài khoản ({user['role']})")
        db.commit()
        return {"deleted": uname, "revision": new_rev}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def create_notification(
    workspace_id: str,
    recipient_username: str,
    title: str,
    body: str,
    order_id: str = "",
    kind: str = "ASSIGN_ORDER",
    zalo_sent: bool = False,
    path: Path = DEFAULT_DB,
) -> Dict:
    db = connect(path)
    try:
        cur = db.execute(
            """INSERT INTO notifications(workspace_id, recipient_username, title, body, order_id, kind, zalo_sent, is_read, created_at)
               VALUES (?,?,?,?,?,?,?,0,?)""",
            (workspace_id, recipient_username.strip(), title.strip(), body.strip(), order_id, kind, 1 if zalo_sent else 0, now_iso()),
        )
        db.commit()
        return dict(db.execute("SELECT * FROM notifications WHERE id=?", (cur.lastrowid,)).fetchone())
    finally:
        db.close()


def list_notifications(workspace_id: str, username: str, limit: int = 30, path: Path = DEFAULT_DB) -> Dict:
    with closing(connect(path)) as db:
        rows = [
            dict(r)
            for r in db.execute(
                """SELECT n.* FROM notifications n
                   LEFT JOIN orders o ON o.id = n.order_id AND o.workspace_id = n.workspace_id
                   WHERE n.workspace_id=? AND n.recipient_username=?
                     AND (n.order_id='' OR (o.id IS NOT NULL AND o.status NOT IN ('COMPLETED', 'CANCELLED')))
                   ORDER BY n.id DESC LIMIT ?""",
                (workspace_id, username.strip(), int(limit)),
            ).fetchall()
        ]
        unread = db.execute(
            """SELECT COUNT(*) AS c FROM notifications n
               LEFT JOIN orders o ON o.id = n.order_id AND o.workspace_id = n.workspace_id
               WHERE n.workspace_id=? AND n.recipient_username=? AND n.is_read=0
                 AND (n.order_id='' OR (o.id IS NOT NULL AND o.status NOT IN ('COMPLETED', 'CANCELLED')))""",
            (workspace_id, username.strip()),
        ).fetchone()["c"]
    return {"notifications": rows, "unread_count": int(unread)}


def mark_notifications_read(workspace_id: str, username: str, notification_id: Optional[int] = None, path: Path = DEFAULT_DB) -> int:
    db = connect(path)
    try:
        if notification_id is not None:
            cur = db.execute(
                "UPDATE notifications SET is_read=1 WHERE workspace_id=? AND recipient_username=? AND id=?",
                (workspace_id, username.strip(), int(notification_id)),
            )
        else:
            cur = db.execute(
                "UPDATE notifications SET is_read=1 WHERE workspace_id=? AND recipient_username=? AND is_read=0",
                (workspace_id, username.strip()),
            )
        db.commit()
        return cur.rowcount
    finally:
        db.close()


def normalize_phone_digits(phone: str) -> str:
    return "".join(ch for ch in (phone or "") if ch.isdigit())


def phone_matches(order_phone: str, provided_phone: str) -> bool:
    op = normalize_phone_digits(order_phone)
    pp = normalize_phone_digits(provided_phone)
    if not op or len(pp) < 4:
        return False
    return op == pp or op.endswith(pp) or pp.endswith(op)


def public_track_order(order_id: str, phone: str, path: Path = DEFAULT_DB) -> Dict:
    oid = (order_id or "").strip().upper()
    ph = normalize_phone_digits(phone)
    if not oid:
        raise ValueError("Vui lòng nhập mã đơn hàng (VD: DH-DEMO-01).")
    if len(ph) < 4:
        raise ValueError("Vui lòng nhập ít nhất 4 số cuối của Số điện thoại đặt hàng.")
    with closing(connect(path)) as db:
        row = db.execute("SELECT * FROM orders WHERE UPPER(id)=?", (oid,)).fetchone()
        if not row and re.fullmatch(r"H-\d{4}-\d{6}-[A-Z0-9]{4}", oid):
            row = db.execute("SELECT * FROM orders WHERE UPPER(id)=?", ("D" + oid,)).fetchone()
        if not row or not phone_matches(row["customer_phone"], ph):
            raise ValueError("Không tìm thấy đơn hàng khớp Mã đơn và Số điện thoại này.")
        lines = [
            {"sku": l["sku"], "product_name": l["product_name"], "requested_qty": l["requested_qty"], "unit": l["unit"]}
            for l in db.execute(
                "SELECT sku, product_name, requested_qty, unit FROM order_lines WHERE order_id=? ORDER BY line_no",
                (row["id"],),
            ).fetchall()
        ]
        # Mask customer name slightly or show safe recipient info + timeline (no internal assigned_to)
        return {
            "id": row["id"],
            "customer_name": row["customer_name"],
            "delivery_address": row["delivery_address"] if "delivery_address" in row.keys() else "",
            "source": row["source"],
            "status": row["status"],
            "created_at": row["created_at"],
            "confirmed_at": row["confirmed_at"],
            "picking_started_at": row["picking_started_at"],
            "staged_at": row["staged_at"],
            "completed_at": row["completed_at"],
            "deadline_at": row["deadline_at"],
            "shortage_flag": bool(row["shortage_flag"]),
            "lines": lines,
        }


def list_integrations(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        rows = db.execute(
            "SELECT * FROM integrations WHERE workspace_id=? ORDER BY service_key", (workspace_id,)
        ).fetchall()
        return [dict(r) for r in rows]


def get_integration(workspace_id: str, service_key: str, path: Path = DEFAULT_DB) -> Optional[Dict]:
    with closing(connect(path)) as db:
        row = db.execute(
            "SELECT * FROM integrations WHERE workspace_id=? AND service_key=?", (workspace_id, service_key)
        ).fetchone()
        return dict(row) if row else None


def update_integration(
    workspace_id: str,
    service_key: str,
    status: str,
    actor: str = "admin",
    notes: Optional[str] = None,
    secret_key: Optional[str] = None,
    config_json: Optional[str] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        ts = now_iso()
        cur = db.execute(
            "SELECT * FROM integrations WHERE workspace_id=? AND service_key=?", (workspace_id, service_key)
        ).fetchone()
        if not cur:
            raise ValueError(f"Không tìm thấy cổng tích hợp: {service_key}")
        updates = {"status": status, "updated_at": ts}
        if notes is not None:
            updates["notes"] = notes
        if secret_key is not None:
            updates["secret_key"] = secret_key
        if config_json is not None:
            updates["config_json"] = config_json
        set_clause = ", ".join(f"{k}=?" for k in updates)
        db.execute(
            f"UPDATE integrations SET {set_clause} WHERE workspace_id=? AND service_key=?",
            (*updates.values(), workspace_id, service_key),
        )
        _log_audit(db, workspace_id, actor, "INTEGRATION_UPDATE", service_key, f"Trạng thái: {status}")
        db.commit()
        row = db.execute(
            "SELECT * FROM integrations WHERE workspace_id=? AND service_key=?", (workspace_id, service_key)
        ).fetchone()
        return dict(row)
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def get_ai_settings(workspace_id: str, path: Path = DEFAULT_DB) -> Dict:
    with closing(connect(path)) as db:
        row = db.execute("SELECT * FROM ai_settings WHERE workspace_id=?", (workspace_id,)).fetchone()
        if row:
            return dict(row)
        return {
            "workspace_id": workspace_id,
            "system_prompt": "",
            "admin_zalo_ids": "",
            "staff_zalo_ids": "",
            "rag_top_k": 10,
            "cache_ttl_sec": 300,
            "updated_at": "",
        }


def update_ai_settings(
    workspace_id: str,
    actor: str = "admin",
    system_prompt: Optional[str] = None,
    admin_zalo_ids: Optional[str] = None,
    staff_zalo_ids: Optional[str] = None,
    rag_top_k: Optional[int] = None,
    cache_ttl_sec: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        cur = db.execute("SELECT * FROM ai_settings WHERE workspace_id=?", (workspace_id,)).fetchone()
        ts = now_iso()
        merged = {
            "system_prompt": cur["system_prompt"] if cur else "",
            "admin_zalo_ids": cur["admin_zalo_ids"] if cur else "",
            "staff_zalo_ids": cur["staff_zalo_ids"] if cur else "",
            "rag_top_k": cur["rag_top_k"] if cur else 15,
            "cache_ttl_sec": cur["cache_ttl_sec"] if cur else 300,
        }
        if system_prompt is not None:
            merged["system_prompt"] = str(system_prompt).strip()[:6000]
        if admin_zalo_ids is not None:
            merged["admin_zalo_ids"] = str(admin_zalo_ids).strip()[:1000]
        if staff_zalo_ids is not None:
            merged["staff_zalo_ids"] = str(staff_zalo_ids).strip()[:1000]
        if rag_top_k is not None:
            merged["rag_top_k"] = max(5, min(60, int(rag_top_k)))
        if cache_ttl_sec is not None:
            merged["cache_ttl_sec"] = max(0, min(86400, int(cache_ttl_sec)))
        db.execute(
            """INSERT INTO ai_settings(workspace_id, system_prompt, admin_zalo_ids, staff_zalo_ids, rag_top_k, cache_ttl_sec, updated_at)
               VALUES (?,?,?,?,?,?,?)
               ON CONFLICT(workspace_id) DO UPDATE SET
                 system_prompt=excluded.system_prompt,
                 admin_zalo_ids=excluded.admin_zalo_ids,
                 staff_zalo_ids=excluded.staff_zalo_ids,
                 rag_top_k=excluded.rag_top_k,
                 cache_ttl_sec=excluded.cache_ttl_sec,
                 updated_at=excluded.updated_at""",
            (
                workspace_id,
                merged["system_prompt"],
                merged["admin_zalo_ids"],
                merged["staff_zalo_ids"],
                merged["rag_top_k"],
                merged["cache_ttl_sec"],
                ts,
            ),
        )
        _log_audit(db, workspace_id, actor, "AI_SETTINGS_UPDATE", workspace_id, f"RAG top_k={merged['rag_top_k']}, TTL={merged['cache_ttl_sec']}s")
        db.commit()
        return dict(db.execute("SELECT * FROM ai_settings WHERE workspace_id=?", (workspace_id,)).fetchone())
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def get_ai_cache(workspace_id: str, cache_key: str, revision: int, path: Path = DEFAULT_DB) -> Optional[Dict]:
    now_s = now_iso()
    db = connect(path)
    try:
        row = db.execute(
            "SELECT * FROM ai_cache WHERE cache_key=? AND workspace_id=? AND revision=? AND expires_at>=?",
            (cache_key, workspace_id, revision, now_s),
        ).fetchone()
        if not row:
            return None
        db.execute("UPDATE ai_cache SET hit_count=hit_count+1 WHERE cache_key=?", (cache_key,))
        db.commit()
        return dict(row)
    finally:
        db.close()


def set_ai_cache(
    workspace_id: str,
    cache_key: str,
    role: str,
    revision: int,
    intent: str,
    response_obj: Dict,
    ttl_sec: int = 300,
    path: Path = DEFAULT_DB,
) -> None:
    if ttl_sec <= 0:
        return
    ts_dt = now_dt()
    ts = ts_dt.isoformat(timespec="seconds")
    exp = (ts_dt + timedelta(seconds=int(ttl_sec))).isoformat(timespec="seconds")
    db = connect(path)
    try:
        db.execute(
            """INSERT INTO ai_cache(cache_key, workspace_id, role, revision, intent, response_json, hit_count, created_at, expires_at)
               VALUES (?,?,?,?,?,?,0,?,?)
               ON CONFLICT(cache_key) DO UPDATE SET
                 revision=excluded.revision,
                 intent=excluded.intent,
                 response_json=excluded.response_json,
                 created_at=excluded.created_at,
                 expires_at=excluded.expires_at""",
            (cache_key, workspace_id, role, revision, intent, json.dumps(response_obj, ensure_ascii=False), ts, exp),
        )
        db.commit()
    finally:
        db.close()


def clear_ai_cache(workspace_id: str, actor: str = "admin", path: Path = DEFAULT_DB) -> int:
    db = connect(path)
    try:
        cur = db.execute("DELETE FROM ai_cache WHERE workspace_id=?", (workspace_id,))
        _log_audit(db, workspace_id, actor, "CLEAR_AI_CACHE", workspace_id, f"Xóa {cur.rowcount} mục AI cache")
        db.commit()
        return cur.rowcount
    finally:
        db.close()


def log_ai_telemetry(
    workspace_id: str,
    zalo_user_id: str,
    role: str,
    route: str,
    intent: str,
    model: str = "",
    latency_ms: int = 0,
    prompt_tokens: int = 0,
    completion_tokens: int = 0,
    total_tokens: int = 0,
    cache_hit: bool = False,
    injection_blocked: bool = False,
    rag_docs_count: int = 0,
    error: str = "",
    path: Path = DEFAULT_DB,
) -> Dict:
    db = connect(path)
    try:
        cur = db.execute(
            """INSERT INTO ai_telemetry(
                workspace_id, zalo_user_id, role, route, intent, model, latency_ms,
                prompt_tokens, completion_tokens, total_tokens, cache_hit, injection_blocked,
                rag_docs_count, error, created_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                workspace_id, zalo_user_id, role, route, intent, model, int(latency_ms),
                int(prompt_tokens), int(completion_tokens), int(total_tokens),
                1 if cache_hit else 0, 1 if injection_blocked else 0, int(rag_docs_count),
                error[:300], now_iso(),
            ),
        )
        db.commit()
        row = db.execute("SELECT * FROM ai_telemetry WHERE id=?", (cur.lastrowid,)).fetchone()
        return dict(row)
    finally:
        db.close()


def get_ai_metrics(workspace_id: str, path: Path = DEFAULT_DB) -> Dict:
    with closing(connect(path)) as db:
        rows = [
            dict(r)
            for r in db.execute(
                "SELECT * FROM ai_telemetry WHERE workspace_id=? ORDER BY id DESC LIMIT 200",
                (workspace_id,),
            ).fetchall()
        ]
        cache_count = db.execute(
            "SELECT COUNT(*) AS c, COALESCE(SUM(hit_count), 0) AS hits FROM ai_cache WHERE workspace_id=? AND expires_at>=?",
            (workspace_id, now_iso()),
        ).fetchone()
    total = len(rows)
    by_route: Dict[str, int] = {}
    total_tokens = 0
    latencies = []
    cache_hits = 0
    router_fast = 0
    injection_blocked = 0
    rbac_denied = 0
    fallbacks = 0
    for r in rows:
        rt = r["route"]
        by_route[rt] = by_route.get(rt, 0) + 1
        total_tokens += r["total_tokens"]
        latencies.append(r["latency_ms"])
        if r["cache_hit"] or rt == "CACHE_HIT":
            cache_hits += 1
        if rt == "ROUTER_FAST":
            router_fast += 1
        if r["injection_blocked"] or rt == "INJECTION_BLOCKED":
            injection_blocked += 1
        if rt == "RBAC_DENIED":
            rbac_denied += 1
        if rt == "RULE_FALLBACK":
            fallbacks += 1

    llm_calls = by_route.get("LLM_GROQ", 0)
    avg_llm_tokens = int(total_tokens / llm_calls) if llm_calls else 900
    saved_zero_token_calls = cache_hits + router_fast
    est_tokens_saved = saved_zero_token_calls * avg_llm_tokens
    return {
        "total_requests": total,
        "by_route": by_route,
        "llm_calls": llm_calls,
        "router_fast_count": router_fast,
        "cache_hits": cache_hits,
        "cache_entries_active": cache_count["c"] if cache_count else 0,
        "injection_blocked": injection_blocked,
        "rbac_denied": rbac_denied,
        "fallbacks": fallbacks,
        "total_tokens": total_tokens,
        "avg_latency_ms": int(sum(latencies) / len(latencies)) if latencies else 0,
        "est_tokens_saved": est_tokens_saved,
        "zero_token_pct": round((saved_zero_token_calls / total) * 100, 1) if total else 0.0,
        "recent_events": rows[:25],
    }


def log_ai_eval_run(
    workspace_id: str,
    model: str,
    mode: str,
    total_cases: int,
    passed_cases: int,
    accuracy_pct: float,
    injection_block_rate: float,
    rbac_pass_rate: float,
    avg_latency_ms: int,
    total_tokens: int,
    report: Dict,
    actor: str = "admin",
    path: Path = DEFAULT_DB,
) -> Dict:
    db = connect(path)
    try:
        cur = db.execute(
            """INSERT INTO ai_eval_runs(
                workspace_id, model, mode, total_cases, passed_cases, accuracy_pct,
                injection_block_rate, rbac_pass_rate, avg_latency_ms, total_tokens,
                report_json, actor, created_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                workspace_id, model, mode, int(total_cases), int(passed_cases), float(accuracy_pct),
                float(injection_block_rate), float(rbac_pass_rate), int(avg_latency_ms), int(total_tokens),
                json.dumps(report, ensure_ascii=False), actor, now_iso(),
            ),
        )
        _log_audit(db, workspace_id, actor, "AI_EVAL_RUN", model, f"{mode}: {passed_cases}/{total_cases} ({accuracy_pct}%)")
        db.commit()
        row = db.execute("SELECT * FROM ai_eval_runs WHERE id=?", (cur.lastrowid,)).fetchone()
        return dict(row)
    finally:
        db.close()


def list_ai_eval_runs(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        return [
            dict(r)
            for r in db.execute(
                "SELECT * FROM ai_eval_runs WHERE workspace_id=? ORDER BY id DESC LIMIT 20",
                (workspace_id,),
            ).fetchall()
        ]


def backup_database(dest_dir: Optional[Path] = None, keep: int = 7, path: Path = DEFAULT_DB) -> Path:
    """Create a WAL-safe online SQLite snapshot and prune older backups beyond `keep`."""
    target_dir = dest_dir or (path.parent / "backups")
    target_dir.mkdir(parents=True, exist_ok=True)
    ts_name = now_dt().strftime("%Y%m%d-%H%M%S")
    dst_path = target_dir / f"wms-backup-{ts_name}-{uuid.uuid4().hex[:4]}.db"
    src = connect(path)
    dst = sqlite3.connect(dst_path)
    try:
        src.backup(dst)
    finally:
        dst.close()
        src.close()
    backups = sorted(target_dir.glob("wms-backup-*.db"), key=lambda p: p.stat().st_mtime, reverse=True)
    for old in backups[max(1, int(keep)):]:
        try:
            old.unlink()
        except OSError:
            pass
    return dst_path


def create_backup_bytes(workspace_id: str = "ws-main", actor: str = "admin", path: Path = DEFAULT_DB) -> bytes:
    """Return a clean online SQLite snapshot as bytes for admin download."""
    with tempfile.TemporaryDirectory(prefix="wms_bk_") as tmp_dir:
        tmp_db = Path(tmp_dir) / "snapshot.db"
        src = connect(path)
        dst = sqlite3.connect(tmp_db)
        try:
            src.backup(dst)
        finally:
            dst.close()
            src.close()
        data = tmp_db.read_bytes()
    with closing(connect(path)) as db:
        _log_audit(db, workspace_id, actor, "BACKUP_DOWNLOAD", "database", f"Tải snapshot DB ({len(data)} bytes)")
        db.commit()
    return data


def list_backups(path: Path = DEFAULT_DB) -> List[Dict]:
    target_dir = path.parent / "backups"
    if not target_dir.is_dir():
        return []
    files = sorted(target_dir.glob("wms-backup-*.db"), key=lambda p: p.stat().st_mtime, reverse=True)
    return [
        {
            "filename": f.name,
            "size_bytes": f.stat().st_size,
            "modified_at": datetime.fromtimestamp(f.stat().st_mtime, tz=TZ).isoformat(timespec="seconds"),
        }
        for f in files
    ]


def maybe_auto_backup(interval_hours: float = 6.0, keep: int = 7, path: Path = DEFAULT_DB) -> Optional[Path]:
    if not path.exists():
        return None
    target_dir = path.parent / "backups"
    if target_dir.is_dir():
        files = sorted(target_dir.glob("wms-backup-*.db"), key=lambda p: p.stat().st_mtime, reverse=True)
        if files:
            age_sec = datetime.now(tz=TZ).timestamp() - files[0].stat().st_mtime
            if age_sec < interval_hours * 3600:
                return None
    return backup_database(target_dir, keep=keep, path=path)


def health_check(path: Path = DEFAULT_DB) -> Dict:
    with closing(connect(path)) as db:
        ws_count = int(db.execute("SELECT COUNT(*) FROM workspaces").fetchone()[0])
        qc = db.execute("PRAGMA quick_check(1)").fetchone()[0]
    return {"ok": qc == "ok" and ws_count >= 1, "db": "ok" if qc == "ok" else "degraded", "workspaces": ws_count}


def create_zalo_link_code(
    workspace_id: str,
    username: str,
    created_by: str = "",
    ttl_minutes: int = 10,
    path: Path = DEFAULT_DB,
) -> Dict:
    initialize(path)
    uname = (username or "").strip().lower()
    if not uname:
        raise ValueError("Thiếu tên tài khoản cần liên kết Zalo.")
    now = now_dt()
    expires = now + timedelta(minutes=max(1, min(60, int(ttl_minutes))))
    code = f"LK-{secrets.randbelow(900000) + 100000}"
    code_hash = hashlib.sha256(code.encode("utf-8")).hexdigest()
    db = connect(path)
    try:
        user_row = db.execute(
            "SELECT username, full_name, role, active FROM users WHERE workspace_id=? AND username=?",
            (workspace_id, uname),
        ).fetchone()
        if not user_row or int(user_row["active"] or 0) != 1:
            raise ValueError("Tài khoản không tồn tại hoặc đã bị khóa.")
        db.execute(
            "DELETE FROM zalo_link_codes WHERE workspace_id=? AND username=? AND used_at=''",
            (workspace_id, uname),
        )
        db.execute(
            """INSERT INTO zalo_link_codes(code_hash, workspace_id, username, created_by, created_at, expires_at, used_at)
               VALUES (?,?,?,?,?,?,?)""",
            (
                code_hash,
                workspace_id,
                uname,
                (created_by or uname).strip(),
                now.isoformat(timespec="seconds"),
                expires.isoformat(timespec="seconds"),
                "",
            ),
        )
        db.commit()
        return {
            "code": code,
            "username": uname,
            "full_name": user_row["full_name"],
            "role": user_row["role"],
            "expires_at": expires.isoformat(timespec="seconds"),
            "ttl_minutes": ttl_minutes,
        }
    finally:
        db.close()


def consume_zalo_link_code(
    workspace_id: str,
    raw_code: str,
    zalo_user_id: str,
    sender_name: str = "",
    path: Path = DEFAULT_DB,
) -> Dict:
    initialize(path)
    uid = (zalo_user_id or "").strip()
    if not uid:
        return {"ok": False, "error": "Thiếu Zalo ID."}
    norm = re.sub(r"\s+", "", (raw_code or "").strip().upper())
    if re.fullmatch(r"\d{6}", norm):
        norm = f"LK-{norm}"
    if not re.fullmatch(r"LK-\d{6}", norm):
        return {"ok": False, "error": "Mã liên kết không đúng định dạng."}
    code_hash = hashlib.sha256(norm.encode("utf-8")).hexdigest()
    now_s = now_iso()
    db = connect(path)
    try:
        row = db.execute(
            "SELECT * FROM zalo_link_codes WHERE workspace_id=? AND code_hash=?",
            (workspace_id, code_hash),
        ).fetchone()
        if not row or row["used_at"] or row["expires_at"] < now_s:
            return {"ok": False, "error": "Mã liên kết không tồn tại hoặc đã hết hạn."}
        usr = db.execute(
            "SELECT username, full_name, role, active FROM users WHERE workspace_id=? AND username=?",
            (workspace_id, row["username"]),
        ).fetchone()
        if not usr or int(usr["active"] or 0) != 1:
            return {"ok": False, "error": "Tài khoản không hợp lệ hoặc đã bị khóa."}
        db.execute("UPDATE zalo_link_codes SET used_at=? WHERE code_hash=?", (now_s, code_hash))
        # Ensure 1 Zalo ID binds cleanly to this account
        db.execute(
            "UPDATE users SET zalo_user_id='' WHERE workspace_id=? AND zalo_user_id=? AND username!=?",
            (workspace_id, uid, usr["username"]),
        )
        db.execute(
            "UPDATE users SET zalo_user_id=? WHERE workspace_id=? AND username=?",
            (uid, workspace_id, usr["username"]),
        )
        _log_audit(
            db,
            workspace_id,
            usr["username"],
            "LINK_ZALO",
            usr["username"],
            f"Tự liên kết Zalo ID {uid}" + (f" ({sender_name})" if sender_name else ""),
        )
        db.commit()
        return {
            "ok": True,
            "username": usr["username"],
            "full_name": usr["full_name"],
            "role": usr["role"],
            "zalo_user_id": uid,
        }
    finally:
        db.close()


_DEMO_CUSTOMERS = [
    ("Siêu thị Mini An Bình", "0908111201", "12 Nguyễn Văn Cừ, Q5, TP.HCM"),
    ("Tạp hóa Cô Tư", "0913222302", "88 Lê Lợi, Q1, TP.HCM"),
    ("Cửa hàng Bách Hóa Xanh Q7", "0987333403", "210 Nguyễn Thị Thập, Q7, TP.HCM"),
    ("Quán Cà Phê Mộc", "0903444504", "45 Phan Xích Long, Phú Nhuận"),
    ("Nhà hàng Sông Quê", "0918555605", "19 Trần Não, TP. Thủ Đức"),
    ("Đại lý Thực Phẩm Bình Tây", "0939666706", "105 Tháp Mười, Q6, TP.HCM"),
    ("Chuỗi Cơm Tấm Sài Gòn", "0977777807", "312 Võ Văn Ngân, Thủ Đức"),
    ("Siêu thị Gia Đình Mart", "0966888908", "77 Cộng Hòa, Tân Bình"),
    ("Tạp hóa Chú Bảy", "0909999009", "560 Hậu Giang, Q6, TP.HCM"),
    ("Bếp ăn Công nghiệp KCN", "0945101112", "Lô B2 KCN Tân Bình, TP.HCM"),
]


def _insert_orders_batch_tx(
    db: sqlite3.Connection,
    workspace_id: str,
    prepared_orders: List[Dict],
    auto_replenish: bool,
    actor: str,
    ts_dt: datetime,
) -> List[str]:
    """Insert a batch of validated orders inside an open BEGIN IMMEDIATE transaction."""
    ts = ts_dt.isoformat(timespec="seconds")
    products = {
        r["sku"]: dict(r)
        for r in db.execute(
            "SELECT * FROM products WHERE workspace_id=? AND active=1", (workspace_id,)
        ).fetchall()
    }
    today_s = today_iso()
    lot_rows = db.execute(
        """SELECT sku, SUM(quantity) AS total_qty
           FROM lots
           WHERE workspace_id=? AND quantity>0 AND expiry>=?
           GROUP BY sku""",
        (workspace_id, today_s),
    ).fetchall()
    avail_by_sku = {r["sku"]: int(r["total_qty"] or 0) for r in lot_rows}

    open_req_rows = db.execute(
        """SELECT ol.sku, SUM(ol.requested_qty) AS reserved
           FROM order_lines ol
           JOIN orders o ON o.id = ol.order_id
           WHERE o.workspace_id=? AND o.status IN ('NEW','CONFIRMED','PICKING','STAGING')
           GROUP BY ol.sku""",
        (workspace_id,),
    ).fetchall()
    reserved_by_sku = {r["sku"]: int(r["reserved"] or 0) for r in open_req_rows}

    batch_demand: Dict[str, int] = {}
    for po in prepared_orders:
        for item in po["items"]:
            sku = item["sku"]
            if sku not in products:
                raise ValueError(f"Mã hàng '{sku}' không tồn tại hoặc đã ngừng bán.")
            batch_demand[sku] = batch_demand.get(sku, 0) + int(item["quantity"])

    if auto_replenish:
        deficits: List[Tuple[str, int]] = []
        for sku, need_qty in batch_demand.items():
            net_avail = avail_by_sku.get(sku, 0) - reserved_by_sku.get(sku, 0)
            if net_avail < need_qty:
                add_qty = max(need_qty - net_avail + 20, 50)
                deficits.append((sku, add_qty))
                avail_by_sku[sku] = avail_by_sku.get(sku, 0) + add_qty
        if deficits:
            receipt_id = "PN-AUTO-" + ts_dt.strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
            db.execute(
                "INSERT INTO receipts VALUES (?,?,?,?,?,?,?)",
                (receipt_id, workspace_id, ts, f"auto-wave-{receipt_id}", "Bổ sung lô Wave tự động", actor, "ACTIVE"),
            )
            exp_iso = (ts_dt.date() + timedelta(days=240)).isoformat()
            for idx, (sku, add_qty) in enumerate(deficits, 1):
                prod = products[sku]
                seq = db.execute(
                    "SELECT COALESCE(MAX(fifo_order),0)+1 FROM lots WHERE workspace_id=? AND sku=?",
                    (workspace_id, sku),
                ).fetchone()[0]
                lot_code = f"Lô {seq} (Wave)"
                cur = db.execute(
                    "INSERT INTO lots(workspace_id, sku, lot, fifo_order, expiry, initial_qty, quantity, received_at, supplier) VALUES (?,?,?,?,?,?,?,?,?)",
                    (workspace_id, sku, lot_code, seq, exp_iso, add_qty, add_qty, today_s, "Wave Auto Replenish"),
                )
                db.execute(
                    "INSERT INTO receipt_lines VALUES (?,?,?,?,?,?,?,?,?)",
                    (receipt_id, idx, sku, prod["product_name"], cur.lastrowid, lot_code, add_qty, exp_iso, prod["unit"]),
                )

    order_rows = []
    line_rows = []
    created_ids: List[str] = []
    running_reserved = dict(reserved_by_sku)

    for idx, po in enumerate(prepared_orders):
        oid = po["order_id"]
        dl = (ts_dt + timedelta(hours=max(0.5, float(po.get("deadline_hours") or 4.0)))).isoformat(timespec="seconds")
        shortage = 0
        dedup_items: Dict[str, int] = {}
        for item in po["items"]:
            sku = item["sku"]
            dedup_items[sku] = dedup_items.get(sku, 0) + int(item["quantity"])
        for line_no, (sku, qty) in enumerate(dedup_items.items(), 1):
            prod = products[sku]
            if avail_by_sku.get(sku, 0) - running_reserved.get(sku, 0) < qty:
                shortage = 1
            running_reserved[sku] = running_reserved.get(sku, 0) + qty
            line_rows.append((oid, line_no, sku, prod["product_name"], qty, prod["unit"]))
        src = po.get("source") or "WEB"
        if src not in ("ZALO", "APPSHEET", "WEB"):
            src = "WEB"
        order_rows.append((
            oid, workspace_id, None, po["customer_name"], po.get("customer_phone") or "",
            po.get("delivery_address") or "", src, "NEW", ts, None, None, None, None, dl,
            "", "", shortage, po.get("notes") or "", "", "",
        ))
        created_ids.append(oid)

    db.executemany(
        """INSERT INTO orders(
            id, workspace_id, customer_id, customer_name, customer_phone, delivery_address, source, status,
            created_at, confirmed_at, picking_started_at, staged_at, completed_at, deadline_at,
            assigned_to, invoice_id, shortage_flag, notes, raw_message, zalo_user_id
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        order_rows,
    )
    db.executemany("INSERT INTO order_lines VALUES (?,?,?,?,?,?)", line_rows)
    return created_ids


def generate_bulk_demo_orders(
    workspace_id: str,
    count: int = 200,
    actor: str = "admin",
    auto_replenish: bool = True,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    """Quickly generate 1..500 realistic multi-SKU demo orders in 1 transaction for Wave testing."""
    initialize(path)
    if not isinstance(count, int) or not 1 <= count <= 500:
        raise ValueError("Số lượng đơn mẫu hợp lệ từ 1 đến 500 đơn mỗi lần tạo.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        skus = [
            r["sku"]
            for r in db.execute(
                "SELECT sku FROM products WHERE workspace_id=? AND active=1 ORDER BY rack, slot, sku",
                (workspace_id,),
            ).fetchall()
        ]
        if not skus:
            raise ValueError("Chưa có mặt hàng nào trong kho để tạo đơn mẫu.")
        ts_dt = now_dt()
        batch_tag = ts_dt.strftime("%H%M%S")
        sources = ("ZALO", "APPSHEET", "WEB")
        prepared: List[Dict] = []
        for i in range(1, count + 1):
            cust_name, cust_phone, cust_addr = _DEMO_CUSTOMERS[(i - 1) % len(_DEMO_CUSTOMERS)]
            n_lines = random.choice([1, 2, 2, 3, 4])
            picked_skus = random.sample(skus, k=min(n_lines, len(skus)))
            items = [{"sku": s, "quantity": random.randint(1, 5)} for s in picked_skus]
            prepared.append({
                "order_id": f"DH-W{batch_tag}-{i:03d}",
                "customer_name": f"{cust_name} #{i:03d}",
                "customer_phone": cust_phone,
                "delivery_address": cust_addr,
                "source": sources[(i - 1) % len(sources)],
                "deadline_hours": random.choice([2.0, 4.0, 6.0, 8.0]),
                "notes": f"Đơn lô mẫu ({i}/{count})",
                "items": items,
            })

        created_ids = _insert_orders_batch_tx(db, workspace_id, prepared, auto_replenish, actor, ts_dt)
        _log_audit(db, workspace_id, actor, "BULK_DEMO_ORDERS", f"{count} orders", f"Sinh nhanh {count} đơn mẫu cho Wave")
        db.commit()
        return {"created_count": len(created_ids), "order_ids": created_ids, "revision": new_rev}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def bulk_import_orders(
    workspace_id: str,
    rows: List[Dict],
    actor: str = "admin",
    auto_replenish: bool = False,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    """Import multi-line orders from parsed CSV/JSON rows in a single atomic transaction."""
    initialize(path)
    if not rows or len(rows) > 3000:
        raise ValueError("Cần từ 1 đến 3.000 dòng chi tiết đơn để import.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        ts_dt = now_dt()
        tag = ts_dt.strftime("%H%M%S")
        grouped: Dict[str, Dict] = {}
        auto_seq = 0
        for r in rows:
            raw_oid = str(r.get("order_id") or "").strip()
            if not raw_oid:
                auto_seq += 1
                raw_oid = f"DH-IMP-{tag}-{auto_seq:03d}"
            sku = str(r.get("sku") or "").strip().upper()
            try:
                qty = int(r.get("quantity") or 0)
            except (TypeError, ValueError):
                qty = 0
            if not sku or qty <= 0:
                raise ValueError(f"Dòng đơn '{raw_oid}' có mã SKU hoặc số lượng không hợp lệ.")
            if raw_oid not in grouped:
                grouped[raw_oid] = {
                    "order_id": raw_oid,
                    "customer_name": str(r.get("customer_name") or "Khách import").strip() or "Khách import",
                    "customer_phone": str(r.get("customer_phone") or "").strip(),
                    "delivery_address": str(r.get("delivery_address") or "").strip(),
                    "source": str(r.get("source") or "WEB").strip().upper(),
                    "deadline_hours": float(r.get("deadline_hours") or 4.0),
                    "notes": str(r.get("notes") or "Import hàng loạt").strip(),
                    "items": [],
                }
            grouped[raw_oid]["items"].append({"sku": sku, "quantity": qty})

        existing_ids = {
            r["id"]
            for r in db.execute(
                f"SELECT id FROM orders WHERE workspace_id=? AND id IN ({','.join('?' for _ in grouped)})",
                (workspace_id, *grouped.keys()),
            ).fetchall()
        }
        if existing_ids:
            raise ValueError(f"Mã đơn đã tồn tại trong kho: {', '.join(sorted(existing_ids)[:5])}")

        created_ids = _insert_orders_batch_tx(db, workspace_id, list(grouped.values()), auto_replenish, actor, ts_dt)
        _log_audit(db, workspace_id, actor, "BULK_IMPORT_ORDERS", f"{len(created_ids)} orders", f"Import {len(created_ids)} đơn ({len(rows)} dòng)")
        db.commit()
        return {"created_count": len(created_ids), "order_ids": created_ids, "revision": new_rev}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def list_waves(workspace_id: str, path: Path = DEFAULT_DB) -> List[Dict]:
    with closing(connect(path)) as db:
        waves = [
            dict(w)
            for w in db.execute(
                "SELECT * FROM pick_waves WHERE workspace_id=? ORDER BY created_at DESC LIMIT 40",
                (workspace_id,),
            ).fetchall()
        ]
        if not waves:
            return []
        assigns_by_wave: Dict[str, List[Dict]] = {}
        for a in db.execute(
            """SELECT a.*
               FROM pick_wave_assignments a
               JOIN pick_waves w ON w.id = a.wave_id
               WHERE a.workspace_id=?
               ORDER BY a.id ASC""",
            (workspace_id,),
        ).fetchall():
            ad = dict(a)
            ad["order_ids"] = json.loads(ad.pop("order_ids_json", "[]") or "[]")
            ad["route"] = json.loads(ad.pop("route_json", "{}") or "{}")
            assigns_by_wave.setdefault(ad["wave_id"], []).append(ad)
        for w in waves:
            w["pickers"] = assigns_by_wave.get(w["id"], [])
        return waves


def create_pick_wave(
    workspace_id: str,
    order_ids: List[str],
    picker_usernames: List[str],
    mode: str = "zone",
    strategy: str = "optimal",
    wave_name: str = "",
    actor: str = "admin",
    reassign_existing: bool = False,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    initialize(path)
    clean_oids = list(dict.fromkeys(str(oid).strip() for oid in (order_ids or []) if str(oid).strip()))
    clean_pickers = list(dict.fromkeys(str(u).strip() for u in (picker_usernames or []) if str(u).strip()))
    if not clean_oids:
        raise ValueError("Vui lòng chọn ít nhất 1 đơn hàng để tạo Wave Picking.")
    if not clean_pickers:
        raise ValueError("Vui lòng chọn ít nhất 1 nhân viên Picker.")
    if len(clean_pickers) > 6:
        raise ValueError("Mỗi Wave hỗ trợ tối đa 6 Picker hoạt động song song.")

    inv_list = inventory(workspace_id, path=path)
    inv_map = {r["sku"]: r for r in inv_list}

    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)

        # Fetch candidate orders & reject closed or already-active-wave orders
        ph_o = ",".join("?" for _ in clean_oids)
        ord_rows = [
            dict(r)
            for r in db.execute(
                f"SELECT * FROM orders WHERE workspace_id=? AND id IN ({ph_o})",
                (workspace_id, *clean_oids),
            ).fetchall()
        ]
        ord_map = {r["id"]: r for r in ord_rows}
        missing_oids = [oid for oid in clean_oids if oid not in ord_map]
        if missing_oids:
            raise ValueError(f"Không tìm thấy đơn hàng: {', '.join(missing_oids[:5])}")

        already_rows = db.execute(
            f"""SELECT pwo.order_id, pwo.wave_id
                FROM pick_wave_orders pwo
                JOIN pick_waves pw ON pw.id = pwo.wave_id
                WHERE pwo.workspace_id=? AND pw.status IN ('IN_PROGRESS','READY_TO_SHIP') AND pwo.order_id IN ({ph_o})""",
            (workspace_id, *clean_oids),
        ).fetchall()
        already_in_wave = {r["order_id"]: r["wave_id"] for r in already_rows}
        if already_in_wave:
            if not reassign_existing:
                raise ValueError(f"Đơn hàng đang nằm trong Wave khác: {', '.join(sorted(already_in_wave)[:5])}")
            affected_waves = sorted(set(already_in_wave.values()))
            db.execute(
                f"DELETE FROM pick_wave_orders WHERE workspace_id=? AND order_id IN ({ph_o})",
                (workspace_id, *clean_oids),
            )
            for old_wid in affected_waves:
                rem = db.execute(
                    "SELECT COUNT(*) FROM pick_wave_orders WHERE workspace_id=? AND wave_id=?",
                    (workspace_id, old_wid),
                ).fetchone()[0]
                if rem == 0:
                    db.execute(
                        "UPDATE pick_waves SET status='CANCELLED' WHERE workspace_id=? AND id=?",
                        (workspace_id, old_wid),
                    )
                    _log_audit(db, workspace_id, actor, "WAVE_REASSIGN_CANCEL", old_wid, "Tự hủy Wave cũ do chuyển hết đơn sang Wave mới")
                else:
                    db.execute(
                        "UPDATE pick_waves SET total_orders=? WHERE workspace_id=? AND id=?",
                        (rem, workspace_id, old_wid),
                    )

        active_orders: List[Dict] = []
        lines_by_oid: Dict[str, List[Dict]] = {}
        for l in db.execute(
            f"SELECT * FROM order_lines WHERE order_id IN ({ph_o}) ORDER BY order_id, line_no",
            clean_oids,
        ).fetchall():
            lines_by_oid.setdefault(l["order_id"], []).append(dict(l))

        for oid in clean_oids:
            o = ord_map[oid]
            if o["status"] in ("COMPLETED", "CANCELLED"):
                raise ValueError(f"Đơn '{oid}' đã hoàn tất/hủy, không thể đưa vào Wave.")
            o["lines"] = lines_by_oid.get(oid, [])
            active_orders.append(o)

        ph_u = ",".join("?" for _ in clean_pickers)
        u_rows = {
            r["username"]: dict(r)
            for r in db.execute(
                f"SELECT username, full_name, role, COALESCE(active, 1) AS active FROM users WHERE workspace_id=? AND username IN ({ph_u})",
                (workspace_id, *clean_pickers),
            ).fetchall()
        }
        picker_objs: List[Dict] = []
        for idx, uname in enumerate(clean_pickers):
            u = u_rows.get(uname)
            if not u or int(u["active"] or 0) != 1 or u["role"] not in ("admin", "staff"):
                raise ValueError(f"Nhân viên '{uname}' không hợp lệ hoặc đang khóa.")
            picker_objs.append({
                "username": u["username"],
                "full_name": u["full_name"],
                "color": routing.PICKER_PALETTE[idx % len(routing.PICKER_PALETTE)],
            })

        plan = routing.plan_multi_picker_wave(
            active_orders,
            inv_map,
            picker_objs,
            mode=mode,
            strategy=strategy,
        )

        # Attach FIFO lot allocation plan per SKU across all pickers
        global_req: Dict[str, int] = {}
        for o in active_orders:
            for l in o["lines"]:
                global_req[l["sku"]] = global_req.get(l["sku"], 0) + int(l["requested_qty"])
        lot_notes: Dict[str, str] = {}
        try:
            today_s = today_iso()
            for sku, need_q in global_req.items():
                lots_s = db.execute(
                    "SELECT lot, quantity, expiry FROM lots WHERE workspace_id=? AND sku=? AND quantity>0 AND expiry>=? ORDER BY expiry ASC, received_at ASC",
                    (workspace_id, sku, today_s),
                ).fetchall()
                rem = need_q
                parts = []
                for lt in lots_s:
                    take = min(rem, int(lt["quantity"]))
                    if take > 0:
                        parts.append(f"{lt['lot']}×{take}")
                        rem -= take
                    if rem == 0:
                        break
                if parts:
                    lot_notes[sku] = ", ".join(parts[:3]) + ("..." if len(parts) > 3 else "")
        except Exception:
            pass

        ts_dt = now_dt()
        ts = ts_dt.isoformat(timespec="seconds")
        wave_id = "WV-" + ts_dt.strftime("%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:3].upper()
        w_name = (wave_name or "").strip() or f"Đợt {ts_dt.strftime('%H:%M')} · {plan['total_orders']} đơn ({'Zone' if plan['mode'] == 'zone' else 'Cụm đơn'})"

        db.execute(
            """INSERT INTO pick_waves(
                id, workspace_id, wave_name, mode, strategy, status,
                total_orders, total_skus, total_units, total_distance,
                baseline_distance, saved_pct, max_picker_seconds, created_by, created_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                wave_id, workspace_id, w_name, plan["mode"], plan["strategy"], "IN_PROGRESS",
                plan["total_orders"], plan["total_skus"], plan["total_units"], plan["total_distance"],
                plan["baseline_distance"], plan["saved_pct"], plan["max_picker_seconds"], actor, ts,
            ),
        )

        for pk in plan["pickers"]:
            for stop in pk["route"]["ordered"]:
                if not stop.get("lot_plan") and stop["sku"] in lot_notes:
                    stop["lot_plan"] = lot_notes[stop["sku"]]
            db.execute(
                """INSERT INTO pick_wave_assignments(
                    wave_id, workspace_id, picker_username, picker_name, color, zone_label, status,
                    order_count, sku_count, total_units, total_distance, baseline_distance, saved_pct,
                    estimated_pick_seconds, order_ids_json, route_json
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    wave_id, workspace_id, pk["picker_username"], pk["picker_name"], pk["color"],
                    pk["zone_label"], "PENDING", pk["order_count"], pk["sku_count"], pk["total_units"],
                    pk["route"]["total_distance"], pk["route"]["baseline_distance"], pk["route"]["saved_pct"],
                    pk["route"]["estimated_pick_seconds"],
                    json.dumps(pk["order_ids"], ensure_ascii=False),
                    json.dumps(pk["route"], ensure_ascii=False),
                ),
            )
            if pk["picker_username"] != actor:
                db.execute(
                    """INSERT INTO notifications(workspace_id, recipient_username, title, body, order_id, kind, zalo_sent, is_read, created_at)
                       VALUES (?,?,?,?,?,?,0,0,?)""",
                    (
                        workspace_id,
                        pk["picker_username"],
                        f"Wave {wave_id}: {pk['zone_label']}",
                        f"{w_name} — lấy {pk['sku_count']} mã hàng ({pk['total_units']} SP) từ {pk['order_count']} đơn.",
                        "",
                        "WAVE_ASSIGN",
                        ts,
                    ),
                )

        db.executemany(
            "INSERT INTO pick_wave_orders(wave_id, order_id, workspace_id) VALUES (?,?,?)",
            [(wave_id, oid, workspace_id) for oid in clean_oids],
        )

        # Advance orders in this Wave to PICKING
        db.execute(
            f"""UPDATE orders
                SET status='PICKING',
                    confirmed_at=COALESCE(confirmed_at, ?),
                    picking_started_at=COALESCE(picking_started_at, ?)
                WHERE workspace_id=? AND id IN ({ph_o}) AND status IN ('NEW','CONFIRMED')""",
            (ts, ts, workspace_id, *clean_oids),
        )
        if plan["mode"] == "batch":
            for pk in plan["pickers"]:
                if not pk["order_ids"]:
                    continue
                ph_pk = ",".join("?" for _ in pk["order_ids"])
                db.execute(
                    f"UPDATE orders SET assigned_to=? WHERE workspace_id=? AND id IN ({ph_pk})",
                    (pk["picker_username"], workspace_id, *pk["order_ids"]),
                )

        _log_audit(
            db, workspace_id, actor, "CREATE_WAVE", wave_id,
            f"{w_name} · {plan['picker_count']} Pickers · {plan['total_skus']} SKU · Quãng đường {plan['total_distance']}",
        )
        db.commit()
        wave = next(w for w in list_waves(workspace_id, path=path) if w["id"] == wave_id)
        return {"wave": wave, "plan": plan, "revision": new_rev}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def update_wave_assignment_status(
    workspace_id: str,
    wave_id: str,
    picker_username: str,
    new_status: str,
    actor: str,
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    if new_status not in ("PICKING", "PICKED"):
        raise ValueError("Trạng thái nhiệm vụ Picker chỉ có thể là PICKING hoặc PICKED.")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        wave = db.execute("SELECT * FROM pick_waves WHERE workspace_id=? AND id=?", (workspace_id, wave_id)).fetchone()
        if not wave:
            raise ValueError("Không tìm thấy đợt lấy hàng (Wave).")
        if wave["status"] in ("COMPLETED", "CANCELLED"):
            raise ConflictError("Wave này đã hoàn tất hoặc đã hủy.")

        actor_u = db.execute("SELECT role FROM users WHERE workspace_id=? AND username=?", (workspace_id, actor)).fetchone()
        actor_role = actor_u["role"] if actor_u else "staff"
        if actor != picker_username and actor_role != "admin":
            raise ForbiddenError("Chỉ Admin hoặc chính Picker được phân công mới có quyền cập nhật trạng thái này.")

        asn = db.execute(
            "SELECT * FROM pick_wave_assignments WHERE workspace_id=? AND wave_id=? AND picker_username=?",
            (workspace_id, wave_id, picker_username),
        ).fetchone()
        if not asn:
            raise ValueError(f"Picker '{picker_username}' không có nhiệm vụ trong Wave '{wave_id}'.")

        ts = now_iso()
        if new_status == "PICKING":
            db.execute(
                "UPDATE pick_wave_assignments SET status='PICKING', started_at=COALESCE(NULLIF(started_at,''), ?) WHERE id=?",
                (ts, asn["id"]),
            )
        else:
            db.execute(
                "UPDATE pick_wave_assignments SET status='PICKED', started_at=COALESCE(NULLIF(started_at,''), ?), picked_at=? WHERE id=?",
                (ts, ts, asn["id"]),
            )

        all_asn = db.execute(
            "SELECT status FROM pick_wave_assignments WHERE workspace_id=? AND wave_id=?",
            (workspace_id, wave_id),
        ).fetchall()
        all_picked = bool(all_asn) and all(r["status"] == "PICKED" for r in all_asn)
        if all_picked:
            db.execute(
                "UPDATE pick_waves SET status='READY_TO_SHIP' WHERE workspace_id=? AND id=?",
                (workspace_id, wave_id),
            )
            db.execute(
                """UPDATE orders SET status='STAGING', staged_at=COALESCE(staged_at, ?)
                   WHERE workspace_id=? AND status IN ('NEW','CONFIRMED','PICKING')
                     AND id IN (SELECT order_id FROM pick_wave_orders WHERE workspace_id=? AND wave_id=?)""",
                (ts, workspace_id, workspace_id, wave_id),
            )

        _log_audit(db, workspace_id, actor, "WAVE_PICKER_STATUS", f"{wave_id}:{picker_username}", f"-> {new_status}")
        db.commit()
        updated = next(w for w in list_waves(workspace_id, path=path) if w["id"] == wave_id)
        return {"wave": updated, "revision": new_rev}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def complete_pick_wave_fifo(
    workspace_id: str,
    wave_id: str,
    actor: str = "admin",
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    """Atomically deduct FIFO lots, generate invoices, and complete all orders in a Wave."""
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        wave = db.execute("SELECT * FROM pick_waves WHERE workspace_id=? AND id=?", (workspace_id, wave_id)).fetchone()
        if not wave:
            raise ValueError("Không tìm thấy Wave.")
        if wave["status"] == "COMPLETED":
            raise ConflictError("Wave này đã xuất kho FIFO hoàn tất trước đó.")
        if wave["status"] == "CANCELLED":
            raise ConflictError("Wave này đã bị hủy.")

        orders = db.execute(
            """SELECT o.*
               FROM orders o
               JOIN pick_wave_orders pwo ON pwo.order_id = o.id
               WHERE o.workspace_id=? AND pwo.workspace_id=? AND pwo.wave_id=?
               ORDER BY o.created_at ASC""",
            (workspace_id, workspace_id, wave_id),
        ).fetchall()
        if not orders:
            raise ValueError("Wave không có đơn hàng nào.")

        open_orders = [dict(o) for o in orders if o["status"] not in ("COMPLETED", "CANCELLED")]
        if not open_orders:
            raise ValueError("Tất cả đơn trong Wave đã hoàn tất hoặc đã hủy.")

        oids = [o["id"] for o in open_orders]
        ph = ",".join("?" for _ in oids)
        lines_by_oid: Dict[str, Dict[str, int]] = {}
        for l in db.execute(f"SELECT order_id, sku, requested_qty FROM order_lines WHERE order_id IN ({ph})", oids).fetchall():
            lines_by_oid.setdefault(l["order_id"], {})[l["sku"]] = (
                lines_by_oid.get(l["order_id"], {}).get(l["sku"], 0) + int(l["requested_qty"])
            )

        ts_dt = now_dt()
        ts = ts_dt.isoformat(timespec="seconds")
        inv_tag = ts_dt.strftime("%Y%m%d-%H%M%S")
        completed_count = 0
        total_units_issued = 0

        for idx, ord_row in enumerate(open_orders, 1):
            oid = ord_row["id"]
            req_map = lines_by_oid.get(oid, {})
            if not req_map:
                continue
            allocs = allocate(db, workspace_id, req_map)
            invoice_id = f"PX-W{inv_tag}-{idx:03d}-{uuid.uuid4().hex[:3]}"
            db.execute(
                "INSERT INTO invoices VALUES (?,?,?,?,?,?,?,NULL,NULL)",
                (invoice_id, workspace_id, ts, f"wave-{wave_id}-{oid}", ord_row["customer_name"] or "Khách hàng", actor, "ACTIVE"),
            )
            for li, r in enumerate(allocs, 1):
                cur = db.execute(
                    "UPDATE lots SET quantity=quantity-? WHERE id=? AND workspace_id=? AND quantity>=?",
                    (r["quantity"], r["lot_id"], workspace_id, r["quantity"]),
                )
                if cur.rowcount != 1:
                    raise ConflictError(f"Tồn kho {r['sku']} không đủ khi xuất đơn {oid} trong Wave.")
                db.execute(
                    "INSERT INTO invoice_lines VALUES (?,?,?,?,?,?,?,?,?)",
                    (invoice_id, li, r["sku"], r["product_name"], r["lot_id"], r["lot"], r["quantity"], r["expiry"], r["unit"]),
                )
                total_units_issued += int(r["quantity"])

            db.execute(
                """UPDATE orders
                   SET status='COMPLETED',
                       confirmed_at=COALESCE(confirmed_at, ?),
                       picking_started_at=COALESCE(picking_started_at, ?),
                       staged_at=COALESCE(staged_at, ?),
                       completed_at=?,
                       invoice_id=?
                   WHERE id=? AND workspace_id=?""",
                (ts, ts, ts, ts, invoice_id, oid, workspace_id),
            )
            completed_count += 1

        db.execute(
            "UPDATE pick_wave_assignments SET status='PICKED', started_at=COALESCE(NULLIF(started_at,''), ?), picked_at=COALESCE(NULLIF(picked_at,''), ?) WHERE workspace_id=? AND wave_id=?",
            (ts, ts, workspace_id, wave_id),
        )
        db.execute(
            "UPDATE pick_waves SET status='COMPLETED', completed_at=? WHERE workspace_id=? AND id=?",
            (ts, workspace_id, wave_id),
        )
        db.execute(
            f"DELETE FROM notifications WHERE workspace_id=? AND (order_id IN ({ph}) OR kind='WAVE_ASSIGN')",
            (workspace_id, *oids),
        )
        _log_audit(
            db, workspace_id, actor, "WAVE_COMPLETE_FIFO", wave_id,
            f"Xuất kho FIFO {completed_count} đơn · {total_units_issued} SP",
        )
        db.commit()
        updated = next(w for w in list_waves(workspace_id, path=path) if w["id"] == wave_id)
        return {
            "wave": updated,
            "completed_orders": completed_count,
            "total_units_issued": total_units_issued,
            "revision": new_rev,
        }
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def cancel_pick_wave(
    workspace_id: str,
    wave_id: str,
    actor: str = "admin",
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> int:
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        wave = db.execute("SELECT * FROM pick_waves WHERE workspace_id=? AND id=?", (workspace_id, wave_id)).fetchone()
        if not wave:
            raise ValueError("Không tìm thấy Wave.")
        if wave["status"] == "COMPLETED":
            raise ConflictError("Không thể hủy Wave đã xuất kho FIFO hoàn tất.")
        db.execute("DELETE FROM pick_wave_orders WHERE workspace_id=? AND wave_id=?", (workspace_id, wave_id))
        db.execute("UPDATE pick_waves SET status='CANCELLED' WHERE workspace_id=? AND id=?", (workspace_id, wave_id))
        _log_audit(db, workspace_id, actor, "WAVE_CANCEL", wave_id, "Hủy đợt chia Wave và trả đơn về hàng chờ")
        db.commit()
        return new_rev
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def seed_demo_pickers(
    workspace_id: str,
    actor: str = "admin",
    expected_revision: Optional[int] = None,
    path: Path = DEFAULT_DB,
) -> Dict:
    """Create standard picker1..3 demo staff accounts idempotently if missing."""
    initialize(path)
    specs = [
        ("picker1", "Nguyễn Văn An (Picker 1)"),
        ("picker2", "Trần Thị Bình (Picker 2)"),
        ("picker3", "Lê Minh Cường (Picker 3)"),
    ]
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        new_rev = _check_and_bump_revision(db, workspace_id, expected_revision)
        created = []
        ts = now_iso()
        pw_hash = hash_password("staff123")
        for uname, fname in specs:
            exists = db.execute("SELECT 1 FROM users WHERE username=?", (uname,)).fetchone()
            if exists:
                continue
            uid = "u-" + uname + "-" + uuid.uuid4().hex[:4]
            db.execute(
                """INSERT INTO users(id, workspace_id, username, password_hash, role, full_name, active, zalo_user_id, phone, created_at)
                   VALUES (?,?,?,?,?,?,1,'','',?)""",
                (uid, workspace_id, uname, pw_hash, "staff", fname, ts),
            )
            created.append(uname)
        if created:
            _log_audit(db, workspace_id, actor, "SEED_PICKERS", ",".join(created), "Tạo nhanh đội Picker mẫu")
        db.commit()
        return {"created": created, "revision": new_rev}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()



