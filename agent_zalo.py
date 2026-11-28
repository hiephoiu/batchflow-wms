"""Python Zalo Webhook NLP Parser, SKU Lookup, Order Aggregator & Conversational Responder."""
from __future__ import annotations

import json
import os
import re
import time
import unicodedata
import urllib.error
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path
from typing import Dict, List, Optional

import ai_engine
import store

ZALO_BOT_API_BASE = "https://bot-api.zaloplatforms.com"
GROQ_CHAT_URL = ai_engine.GROQ_CHAT_URL
DEFAULT_GROQ_MODEL = ai_engine.DEFAULT_GROQ_MODEL
GROQ_ZALO_SCHEMA = ai_engine.GROQ_ZALO_SCHEMA


def get_ai_status(workspace_id: str = "ws-main", path: Path = store.DEFAULT_DB) -> Dict:
    return ai_engine.get_ai_status(workspace_id, path=path)


def call_groq_structured(
    messages: List[Dict],
    api_key: str = "",
    model: str = "",
    timeout: int = 12,
):
    return ai_engine.call_groq_structured(messages, api_key=api_key, model=model, timeout=timeout)


def call_zalo_bot_api(bot_token: str, method: str, payload: Optional[Dict] = None, timeout: int = 8) -> Dict:
    """Call Zalo Bot Platform HTTP API using stdlib urllib."""
    token = (bot_token or os.environ.get("ZALO_BOT_TOKEN") or "").strip()
    if not token:
        return {"ok": False, "error_code": 401, "description": "Chưa cấu hình ZALO_BOT_TOKEN."}
    url = f"{ZALO_BOT_API_BASE}/bot{token}/{method}"
    data = None
    headers = {"Accept": "application/json"}
    req_method = "GET"
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
        req_method = "POST"
    req = urllib.request.Request(url, data=data, headers=headers, method=req_method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return json.loads(raw)
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace")
        try:
            return json.loads(raw)
        except Exception:
            return {"ok": False, "error_code": e.code, "description": raw or str(e)}
    except Exception as e:
        return {"ok": False, "error_code": 500, "description": str(e)}


def get_zalo_bot_me(bot_token: str = "") -> Dict:
    return call_zalo_bot_api(bot_token, "getMe", None)


def set_zalo_bot_webhook(bot_token: str, webhook_url: str, secret_token: str) -> Dict:
    return call_zalo_bot_api(
        bot_token,
        "setWebhook",
        {"url": webhook_url, "secret_token": secret_token},
    )


def send_zalo_bot_message(bot_token: str, chat_id: str, text: str) -> Dict:
    clean_text = (text or "").strip()[:2000]
    if not chat_id or not clean_text:
        return {"ok": False, "error_code": 400, "description": "Thiếu chat_id hoặc text."}
    return call_zalo_bot_api(
        bot_token,
        "sendMessage",
        {"chat_id": str(chat_id), "text": clean_text},
    )


def fold_vi(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(c for c in nfkd if not unicodedata.combining(c)).lower().strip()


ALIASES = {
    "sua tuoi": "HK051",
    "sua bot": "HK052",
    "ca phe sua hoa tan": "HK053",
    "ca phe sua": "HK053",
    "cafe sua": "HK053",
    "ca phe hoa tan": "HK053",
    "cafe hoa tan": "HK053",
    "cf hoa tan": "HK053",
    "cf sua": "HK053",
    "ca phe rang xay": "HK054",
    "cafe rang xay": "HK054",
    "cf rang xay": "HK054",
    "tra xanh": "HK055",
    "gao lut st25": "HK004",
    "gao lut do": "HK005",
    "gao st25 thuong": "HK001",
    "st25 thuong": "HK001",
    "gao st25": "HK001",
    "gao st 25": "HK001",
    "st25": "HK001",
    "gao thom": "HK002",
    "gao jasmine": "HK002",
    "jasmine": "HK002",
    "nep": "HK003",
    "mi an lien ga": "HK016",
    "mi vi ga": "HK016",
    "mi ga": "HK016",
    "mi an lien bo": "HK017",
    "mi vi bo": "HK017",
    "mi bo": "HK017",
    "mi ly": "HK018",
    "mi spaghetti": "HK015",
    "spaghetti": "HK015",
    "sua dac": "HK027",
    "tuong ca": "HK040",
    "tuong ot": "HK039",
    "dau an": "HK038",
    "nuoc mam": "HK036",
    "nuoc tuong": "HK037",
    "duong": "HK031",
    "muoi": "HK032",
    "hat nem": "HK033",
    "bot ngot": "HK034",
    "dau do": "HK009",
    "dau xanh": "HK010",
    "dau den": "HK006",
    "ca moi": "HK021",
    "ca ngu": "HK022",
}

AMBIGUOUS_GROUPS: Dict[str, Dict] = {
    "ca_phe": {
        "label": "cà phê",
        "pattern": r"\b(?:ca\s*phe|cafe|cf)\b",
        "clear_tokens": ("sua", "hoa tan", "rang xay", "20 goi", "500g", "hk053", "hk054"),
        "skus": ("HK053", "HK054"),
    },
    "gao": {
        "label": "gạo",
        "mask_patterns": (r"\bbanh\s*gao\b",),
        "pattern": r"\bgao\b",
        "clear_tokens": ("st25", "st 25", "jasmine", "thom", "lut", "do", "nep", "hk001", "hk002", "hk003", "hk004", "hk005"),
        "skus": ("HK001", "HK002", "HK004", "HK005", "HK003"),
    },
    "sua": {
        "label": "sữa",
        "mask_patterns": (r"\bca\s*phe\s*sua\b", r"\bcafe\s*sua\b", r"\bcf\s*sua\b"),
        "pattern": r"\bsua\b",
        "clear_tokens": ("tuoi", "tiet trung", "bot", "dinh duong", "dac", "1l", "400g", "hk051", "hk052", "hk027"),
        "skus": ("HK051", "HK052", "HK027"),
    },
    "mi": {
        "label": "mì",
        "pattern": r"\bmi\b",
        "clear_tokens": ("ga", "bo", "ly", "spaghetti", "hk015", "hk016", "hk017", "hk018"),
        "skus": ("HK016", "HK017", "HK018", "HK015"),
    },
    "tuong": {
        "label": "tương",
        "pattern": r"\btuong\b",
        "clear_tokens": ("nuoc tuong", "ot", "ca", "hk037", "hk039", "hk040"),
        "skus": ("HK037", "HK039", "HK040"),
    },
    "dau": {
        "label": "đậu",
        "raw_pattern": r"(?<!\w)(?:đậu|dậu)(?!\w)",
        "clear_tokens": ("den", "do", "xanh", "phong", "ha lan", "hk006", "hk007", "hk009", "hk010", "hk025"),
        "skus": ("HK006", "HK007", "HK009", "HK010", "HK025"),
    },
    "ca_hop": {
        "label": "cá hộp",
        "raw_pattern": r"(?<!\w)cá(?:\s+hộp)?(?!\w)",
        "clear_tokens": ("moi", "ngu", "sot ca", "ngam dau", "hk021", "hk022"),
        "skus": ("HK021", "HK022"),
    },
}

UNIT_WORDS_RE = r"(?:hộp|gói|túi|bao|bịch|bộ|chai|lon|ly|thanh|cái|suất|thùng|ký|kg|lít|hop|goi|tui|bao|bich|bo|cai|suat|thung|ky|lit)"

STOP_WORDS = {
    "cho", "toi", "shop", "chi", "anh", "em", "dat", "lay", "mua", "them", "dung", "don", "cua", "la",
    "goi", "hop", "tui", "bao", "bich", "chai", "lon", "ly", "thanh", "cai", "va", "voi",
    "tra", "ma", "san", "pham", "tim", "kiem", "co", "khong", "nhung", "loai",
    "nao", "ban", "danh", "muc", "hang", "giup", "minh", "nha", "nhe", "a",
    "kiem", "ton", "kho", "con", "bao", "nhieu", "xem", "thuong", "di", "vay", "the", "thi",
}

CONTEXT_NON_PRODUCT_WORDS = STOP_WORDS | {
    "chuc", "ta", "nua", "doi", "cap", "thung", "suat", "bo", "ky", "kg", "lit",
    "mon", "thu", "cai", "nay", "kia", "do", "ay", "vua", "roi", "hoi", "truoc",
    "tren", "duoi", "ngoai", "vui", "long", "xin", "duoc", "dc", "nua", "len",
    "tu", "dat", "hang", "binh",
}

_ORDINALS_MAP = [
    (0, (r"\b(?:loai|mon|cai|ma|thu|so|phuong an|lua chon)?\s*(?:dau\s*tien|dau|nhat|thu\s*nhat|thu\s*1|so\s*1|loai\s*1|cai\s*1|mon\s*1|chon\s*1)\b",)),
    (1, (r"\b(?:loai|mon|cai|ma|thu|so)?\s*(?:thu\s*(?:hai|2)|loai\s*2|cai\s*2|mon\s*2|so\s*2|chon\s*2|tiep\s*theo)\b",)),
    (2, (r"\b(?:loai|mon|cai|ma|thu|so)?\s*(?:thu\s*(?:ba|3)|loai\s*3|cai\s*3|mon\s*3|so\s*3|chon\s*3)\b",)),
    (3, (r"\b(?:loai|mon|cai|ma|thu|so)?\s*(?:thu\s*(?:tu|bon|4)|loai\s*4|cai\s*4|mon\s*4|so\s*4|chon\s*4)\b",)),
]


def _sku_group(sku: str) -> str:
    s = (sku or "").upper()
    for gname, spec in AMBIGUOUS_GROUPS.items():
        if s in spec["skus"]:
            return gname
    return ""


def _expand_slang_qty(text: str) -> str:
    s = text or ""
    s = re.sub(r"(?<!\w)(?:nửa\s+tá|nua\s+ta)(?!\w)", "6", s, flags=re.IGNORECASE)
    s = re.sub(r"(?<!\w)tá(?!\w)", "12", s, flags=re.IGNORECASE)
    s = re.sub(r"(?<!\w)(?:chục|chuc)(?!\w)", "10", s, flags=re.IGNORECASE)
    s = re.sub(r"(?<!\w)(?:đôi|cặp|doi|cap)(?!\w)", "2", s, flags=re.IGNORECASE)
    return s


def search_skus(query: str, catalog: List[Dict], limit: int = 6) -> List[Dict]:
    """Search matching SKUs by code, name, or category."""
    folded = fold_vi(query)
    # Exact SKU code
    m_sku = re.search(r"\bhk\d{3}\b", folded)
    if m_sku:
        code = m_sku.group(0).upper()
        exact = [c for c in catalog if c["sku"] == code]
        if exact:
            return exact

    tokens = [t for t in re.findall(r"[a-z0-9]+", folded) if t not in STOP_WORDS and len(t) >= 2]
    if not tokens:
        # Return top popular SKUs when user asks general catalog ("có gì", "danh mục")
        return sorted(catalog, key=lambda c: c["stock"], reverse=True)[:limit]

    scored = []
    min_hits = 2 if len(tokens) >= 3 else 1
    for c in catalog:
        hay = fold_vi(f"{c['sku']} {c['product_name']} {c['category']}")
        hay_tokens = set(re.findall(r"[a-z0-9]+", hay))
        hits = sum(1 for t in tokens if t in hay_tokens or (len(t) >= 3 and any(ht.startswith(t) for ht in hay_tokens)))
        if hits >= min_hits:
            scored.append((hits, c["stock"], c))
    scored.sort(key=lambda x: (-x[0], -x[1]))
    return [x[2] for x in scored[:limit]]


def match_sku(fragment: str, catalog: List[Dict]) -> Dict | None:
    frag = fold_vi(fragment)
    m_sku = re.search(r"\bhk\d{3}\b", frag)
    if m_sku:
        code = m_sku.group(0).upper()
        for c in catalog:
            if c["sku"] == code:
                return c
    for alias in sorted(ALIASES, key=len, reverse=True):
        if alias in frag:
            code = ALIASES[alias]
            for c in catalog:
                if c["sku"] == code:
                    return c
    frag_tokens = set(re.findall(r"[a-z0-9]+", frag)) - STOP_WORDS
    best, best_score = None, 0.0
    for c in catalog:
        name_tokens = set(re.findall(r"[a-z0-9]+", fold_vi(c["product_name"])))
        if not frag_tokens or not name_tokens:
            continue
        overlap = len(frag_tokens & name_tokens)
        score = overlap / max(1, len(frag_tokens))
        if overlap >= 2 or (overlap == 1 and len(frag_tokens) == 1):
            if score > best_score:
                best_score = score
                best = c
    return best if best_score >= 0.45 else None


def extract_order_items(text: str, catalog: List[Dict]) -> List[Dict]:
    items, _ = analyze_order_clauses(text, catalog)
    return items


def analyze_order_clauses(text: str, catalog: List[Dict]) -> tuple[List[Dict], List[Dict]]:
    """Parse explicit unambiguous items AND generic ambiguous product mentions (never guessing a default SKU)."""
    cleaned = _expand_slang_qty(text)
    cleaned = re.sub(r"\b(giao|truoc|deadline|hen|vao|luc)\b.*$", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\bDH-[A-Z0-9-]+\b", " ", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\b\d{1,2}/\d{1,2}(?:/\d{2,4})?\b", " ", cleaned)
    cleaned = re.sub(r"\b\d{1,2}\s*(?:h|giờ)(?:\s*\d{1,2})?\b", " ", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", cleaned)
    parts = re.split(r"[,;\n+]+|\bvà\b|\bvới\b", cleaned, flags=re.IGNORECASE)
    items: Dict[str, int] = {}
    ambiguous: Dict[str, Dict] = {}

    for part in parts:
        part_s = part.strip()
        if not part_s:
            continue
        m1 = re.search(rf"(\d+)\s*{UNIT_WORDS_RE}?\s+(.+)$", part_s, re.IGNORECASE)
        m2 = re.search(r"(.+?)\s*[xX*:]\s*(\d+)\b", part_s)
        qty: Optional[int] = None
        frag = part_s
        if m2:
            frag, qty = m2.group(1), int(m2.group(2))
        elif m1:
            qty, frag = int(m1.group(1)), m1.group(2)

        frag_folded = fold_vi(frag)
        clause_ambig_groups: List[str] = []
        for gname, spec in AMBIGUOUS_GROUPS.items():
            raw_pat = spec.get("raw_pattern")
            if raw_pat:
                matched = bool(re.search(raw_pat, frag, flags=re.IGNORECASE))
            else:
                f_check = frag_folded
                for mp in spec.get("mask_patterns", ()):
                    f_check = re.sub(mp, " ", f_check)
                matched = bool(re.search(spec["pattern"], f_check))
            if matched and qty and qty > 0:
                if not any(ct in frag_folded for ct in spec["clear_tokens"]):
                    clause_ambig_groups.append(gname)
                    ambiguous[gname] = {
                        "group": gname,
                        "label": spec["label"],
                        "quantity": int(qty),
                        "skus": list(spec["skus"]),
                    }

        if clause_ambig_groups:
            continue

        if qty and qty > 0 and frag:
            prod = match_sku(frag, catalog)
            if prod:
                items[prod["sku"]] = items.get(prod["sku"], 0) + qty

    resolved = [
        {
            "sku": sku,
            "quantity": qty,
            "product_name": next(c["product_name"] for c in catalog if c["sku"] == sku),
            "unit": next(c["unit"] for c in catalog if c["sku"] == sku),
        }
        for sku, qty in items.items()
    ]
    return resolved, list(ambiguous.values())


def _extract_subtype_choice(text: str, catalog: List[Dict]) -> Optional[Dict]:
    """Resolve a subtype selection without an explicit number (e.g. 'anh dùng gạo st25' or 'sữa tươi nhé, sđt 090..., nhận tại kho')."""
    folded = fold_vi(text)
    if any(k in folded for k in ("con bao nhieu", "ton kho", "con hang", "tra ma", "danh muc")):
        return None
    # Strip trailing phone numbers, addresses, and delivery instructions before SKU matching
    stripped = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", folded)
    stripped = re.sub(r"\b(?:sdt|sđt|dien thoai|dt|giao|nhan tai kho|tai kho|dia chi)\b.*$", " ", stripped)
    clean_txt = re.sub(
        r"\b(?:anh|chi|em|toi|minh|dung|lay|chon|doi|sang|sua|thanh|loai|nhe|nha|a|di|giup|voi|cho)\b",
        " ",
        stripped,
    )
    clean_txt = re.sub(r"\s+", " ", clean_txt).strip()
    if not clean_txt:
        return None
    for gname, spec in AMBIGUOUS_GROUPS.items():
        if spec.get("raw_pattern"):
            if re.search(spec["raw_pattern"], text, flags=re.IGNORECASE) and not any(ct in clean_txt for ct in spec["clear_tokens"]):
                return None
        elif re.search(spec["pattern"], clean_txt) and not any(ct in clean_txt for ct in spec["clear_tokens"]):
            return None
    return match_sku(clean_txt, catalog) or match_sku(stripped, catalog)


def extract_deadline_hours(text: str) -> float:
    m_gap = re.search(r"trong\s*(\d+)\s*(giờ|tiếng|h)\b", text, re.IGNORECASE)
    if m_gap:
        return max(1.0, float(m_gap.group(1)))
    m_hour = re.search(r"trước\s*(\d{1,2})\s*(?:h|giờ)", text, re.IGNORECASE)
    if m_hour:
        target_h = int(m_hour.group(1))
        now = store.now_dt()
        target = now.replace(hour=min(23, target_h), minute=0, second=0, microsecond=0)
        if target <= now:
            target += timedelta(days=1)
        return max(1.0, round((target - now).total_seconds() / 3600, 1))
    if "gấp" in text.lower() or "ngay" in text.lower():
        return 2.0
    return 4.0


ORDER_STAGE_LABELS = {
    "NEW": "đang chờ nhân viên tiếp nhận",
    "CONFIRMED": "đã được tiếp nhận và chuẩn bị soạn hàng",
    "PICKING": "đang được nhân viên lấy hàng trên kệ",
    "STAGING": "đã gom xong tại khu đóng gói, chuẩn bị giao",
    "COMPLETED": "đã xuất kho hoàn tất",
    "CANCELLED": "đã hủy",
}


def _help_reply(sender_name: str) -> str:
    who = (sender_name or "").strip()
    greet = f"Dạ chào {who}!" if who and not re.match(r"^khách\s*mới", who, re.IGNORECASE) else "Dạ chào anh/chị!"
    return (
        f"{greet} Em là trợ lý đặt hàng & tra cứu kho của BatchFlow WMS. Anh/chị có thể nhắn tự nhiên cho em:\n"
        "• Đặt hàng: \"10 hộp sữa tươi 1L, 5 túi gạo ST25\" (hoặc thêm \"giao trước 17h\")\n"
        "• Hỏi hàng & tồn kho: \"cà phê còn loại nào?\", \"sữa tươi còn bao nhiêu?\"\n"
        "• Xem tiến độ / hủy đơn: \"đơn của anh đến đâu rồi\", \"hủy đơn vừa đặt\""
    )


def _find_alt_skus(sku: str, catalog: List[Dict], limit: int = 3) -> List[Dict]:
    """Return top in-stock alternatives in the same group or category, ranked by name similarity then stock."""
    target = next((c for c in catalog if c["sku"] == sku), None)
    if not target:
        return []
    grp = _sku_group(sku)
    cat = target.get("category", "")
    t_tokens = set(re.findall(r"[a-z0-9]+", fold_vi(target.get("product_name") or ""))) - STOP_WORDS

    candidates = []
    for c in catalog:
        if c["sku"] == sku or int(c.get("stock", 0)) <= 0:
            continue
        in_grp = bool(grp and _sku_group(c["sku"]) == grp)
        in_cat = bool(cat and c.get("category") == cat)
        if not in_grp and not in_cat:
            continue
        c_tokens = set(re.findall(r"[a-z0-9]+", fold_vi(c.get("product_name") or ""))) - STOP_WORDS
        overlap = len(t_tokens & c_tokens)
        candidates.append((1 if in_grp else 0, overlap, int(c.get("stock", 0)), c))

    candidates.sort(key=lambda x: (-x[0], -x[1], -x[2]))
    return [x[3] for x in candidates[:limit]]


def _format_stock_inquiry_reply(prod: Dict, catalog: List[Dict]) -> tuple[str, List[str]]:
    """Format single-SKU stock check cleanly, never asking 'bao nhiêu' when stock == 0."""
    avail = int(prod.get("stock", 0))
    if avail > 0:
        exp_note = f", HSD lô gần nhất {datetime.fromisoformat(prod['fifo_expiry']).strftime('%d/%m/%Y')}" if prod.get("fifo_expiry") else ""
        reply = f"Dạ {prod['product_name']} ({prod['sku']}) hiện còn sẵn {avail} {prod['unit']}{exp_note} ạ. Anh/chị cần đặt bao nhiêu {prod['unit']} nhắn em lên đơn nhé!"
        return reply, []
    alts = _find_alt_skus(prod["sku"], catalog, limit=3)
    alt_skus = [a["sku"] for a in alts]
    if alts:
        alt_lines = "\n".join(
            f"{idx + 1}. {a['product_name']} ({a['sku']}): còn {a['stock']} {a['unit']}"
            for idx, a in enumerate(alts)
        )
        reply = (
            f"Dạ {prod['product_name']} ({prod['sku']}) hiện tạm hết hàng (tồn khả dụng: 0 {prod['unit']}) ạ.\n"
            f"Bên em đang có các loại cùng nhóm sẵn hàng:\n{alt_lines}\n\n"
            f"Anh/chị muốn lấy loại nào (VD: \"lấy 10 {prod['unit']} loại đầu\") hay nhắn \"Chờ nhập\" kèm số lượng để em giữ đơn nhé!"
        )
    else:
        reply = (
            f"Dạ {prod['product_name']} ({prod['sku']}) hiện tạm hết hàng (tồn khả dụng: 0 {prod['unit']}) ạ. "
            f"Nếu muốn đặt chờ hàng về, anh/chị nhắn \"Chờ nhập\" kèm số lượng giúp em nhé!"
        )
    return reply, alt_skus


def _find_prior_zalo_contact(orders: List[Dict], zalo_user_id: str) -> Optional[Dict]:
    """Find most recent valid customer_phone + delivery_address for a returning Zalo user."""
    uid = (zalo_user_id or "").strip()
    if not uid:
        return None
    for o in orders:
        if o.get("source") != "ZALO" or o.get("zalo_user_id") != uid:
            continue
        ph = ai_engine.extract_full_phone_from_text(o.get("customer_phone") or "")
        addr = (o.get("delivery_address") or "").strip()
        if ph and addr and addr.lower() not in ("chưa cung cấp", "-"):
            return {
                "customer_name": (o.get("customer_name") or "").strip(),
                "customer_phone": ph,
                "delivery_address": addr,
            }
    return None


def _extract_ordinal_index(folded: str) -> Optional[int]:
    for idx, patterns in _ORDINALS_MAP:
        for pat in patterns:
            if re.search(pat, folded):
                return idx
    return None


def _is_backorder_confirm(folded: str) -> bool:
    return any(
        k in folded
        for k in ("cho nhap", "van dat", "van lay", "dat cho", "cho hang ve", "cu dat cho", "len don cho")
    )


def _is_keep_contact_confirm(folded: str) -> bool:
    clean = re.sub(r"[^\w\s]", " ", folded)
    clean = re.sub(r"\s+", " ", clean).strip()
    return clean in (
        "ok", "oke", "ok anh", "ok chi", "ok em", "ok shop", "duoc", "duoc roi",
        "dung roi", "giu nguyen", "nhu cu", "thong tin cu", "xac nhan", "chot", "chot don",
    )


def _extract_context_only_qty(text: str) -> int:
    """Return qty when message contains a quantity + unit/filler/anaphora only (e.g. 'cho anh 10 túi'), never matching questions or SKU counts like '55 mã hàng đúng không'."""
    raw = text or ""
    folded = fold_vi(raw)
    if "?" in raw or any(
        k in folded
        for k in (
            "dung khong", "phai khong", "co phai", "bao nhieu", "may loai", "may ma",
            "nhieu ma", "tong cong", "tong so", "tat ca", "moi loai", "toan bo",
        )
    ):
        return 0
    if re.search(r"\b\d+\s*(?:ma|loai|san pham|sp)\b", folded):
        return 0
    s = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", raw)
    s = re.sub(r"\bDH-[A-Z0-9-]+\b", " ", s, flags=re.IGNORECASE)
    s = _expand_slang_qty(s)
    m_num = re.search(r"\b(\d{1,5})\b", s)
    if not m_num:
        return 0
    qty = int(m_num.group(1))
    if qty <= 0 or qty > 100000:
        return 0
    rest = (s[:m_num.start()] + " " + s[m_num.end():]).strip()
    rest_tokens = [t for t in re.findall(r"[a-z0-9]+", fold_vi(rest)) if not t.isdigit()]
    if all(t in (CONTEXT_NON_PRODUCT_WORDS - {"ma", "hang"}) for t in rest_tokens):
        return qty
    return 0


def _detect_human_handoff_reason(
    text: str,
    folded: str,
    items: Optional[List[Dict]] = None,
    ambig: Optional[List[Dict]] = None,
) -> str:
    """Return concise Vietnamese handoff reason when a request is bulk/wholesale/complex/out-of-scope for bot."""
    # 1. SKU range or all-catalog wholesale patterns (e.g. "tất cả 55 mã từ HK001-HK055 mỗi loại 5")
    if re.search(r"\bhk\d{3}\s*[-–~>]+\s*hk\d{3}\b", folded):
        return "Đặt hàng theo dải nhiều mã SKU"
    if re.search(r"\btat\s+ca\s+(?:\d+\s+)?(?:ma|san\s*pham|loai|hang|kho)\b", folded) or any(
        k in folded for k in ("toan bo kho", "toan bo ma", "ca kho", "nguyen kho", "moi loai", "moi ma")
    ):
        return "Đơn hàng loạt / toàn bộ danh mục kho"
    if any(k in folded for k in ("don si", "lay si", "mua si", "gia si", "khach si", "ban si")):
        return "Đơn khách sỉ cần báo giá & điều phối riêng"

    # 2. Item count or total unit quantity thresholds
    it_list = items or []
    amb_list = ambig or []
    distinct_cnt = len(it_list) + len(amb_list)
    total_qty = sum(int(it.get("quantity") or 0) for it in it_list) + sum(int(a.get("quantity") or 0) for a in amb_list)
    if distinct_cnt >= 10:
        return f"Đơn lớn nhiều mặt hàng ({distinct_cnt} mã)"
    if total_qty >= 100:
        return f"Đơn số lượng lớn ({total_qty} sản phẩm)"

    # 3. Special B2B / VAT / Provincial / Complaint / Human support requests
    if any(k in folded for k in ("chiet khau", "bao gia", "hoa don vat", "hoa don do", "xuat hoa don", "cong no", "hop dong", "ky gui")):
        return "Yêu cầu báo giá / chiết khấu / hóa đơn VAT"
    if any(k in folded for k in ("chanh xe", "giao tinh", "lien tinh", "ship tinh", "gui xe")):
        return "Yêu cầu giao tỉnh / gửi chành xe"
    if any(k in folded for k in ("khieu nai", "doi tra", "hoan tien", "hang loi", "hang hong", "giao nham", "giao thieu", "het han")):
        return "Khiếu nại / đổi trả hàng hóa"
    if any(k in folded for k in ("gap nhan vien", "gap quan ly", "gap chu", "tu van vien", "nguoi that", "nhan vien ho tro", "goi lai giup")):
        return "Khách yêu cầu gặp nhân viên hỗ trợ"
    return ""


def _notify_staff_for_handoff(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    reason: str,
    raw_text: str,
    path: Path,
) -> bool:
    """Create bell notifications for admins/staff and ping linked admin/staff Zalo IDs."""
    who = (sender_name or zalo_user_id or "Khách Zalo").strip()
    snippet = (raw_text or "").strip()[:140]
    title = f"Zalo cần người xử lý: {who}"
    body = f"Lý do: {reason}. Tin nhắn: \"{snippet}\""
    users = store.list_users(workspace_id, path=path) if path.exists() else []
    bot_token = (os.environ.get("ZALO_BOT_TOKEN") or "").strip()
    sent_any = False
    pinged_zids = set()

    for u in users:
        if int(u.get("active", 1)) != 1 or u.get("role") not in ("admin", "staff"):
            continue
        uzid = (u.get("zalo_user_id") or "").strip()
        z_ok = False
        if bot_token and uzid and uzid != zalo_user_id and uzid not in pinged_zids:
            z_msg = (
                f"🔔 Cần hỗ trợ khách Zalo: {who} ({zalo_user_id})\n"
                f"• Lý do: {reason}\n"
                f"• Nội dung: \"{snippet}\"\n"
                f"Anh/chị vào tab Đơn Zalo OA trên web để trả lời trực tiếp nhé!"
            )
            res = send_zalo_bot_message(bot_token, uzid, z_msg)
            z_ok = bool(res.get("ok"))
            if z_ok:
                pinged_zids.add(uzid)
                sent_any = True
        store.create_notification(
            workspace_id,
            u["username"],
            title=title,
            body=body,
            order_id="",
            kind="ZALO_HANDOFF",
            zalo_sent=z_ok,
            path=path,
        )

    # Also ping configured ZALO_ADMIN_IDS env / settings if not already notified
    if bot_token:
        settings = store.get_ai_settings(workspace_id, path=path) if path.exists() else {}
        extra_ids = [
            x.strip()
            for x in ((settings.get("admin_zalo_ids") or "") + "," + os.environ.get("ZALO_ADMIN_IDS", "")).split(",")
            if x.strip()
        ]
        for zid in extra_ids:
            if zid != zalo_user_id and zid not in pinged_zids:
                res = send_zalo_bot_message(
                    bot_token,
                    zid,
                    f"🔔 Cần hỗ trợ khách Zalo: {who} ({zalo_user_id})\n• Lý do: {reason}\n• Nội dung: \"{snippet}\"",
                )
                if res.get("ok"):
                    pinged_zids.add(zid)
                    sent_any = True
    return sent_any


def _escalate_to_human(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    text: str,
    reason: str,
    role: str,
    path: Path,
    ai_used: bool = False,
    ai_model: str = "",
) -> Dict:
    """Pause AI bot strictly for this zalo_user_id, alert staff, and send a warm handoff reply."""
    store.set_zalo_handoff(workspace_id, zalo_user_id, sender_name, reason, text, path=path)
    zalo_pinged = _notify_staff_for_handoff(workspace_id, sender_name, zalo_user_id, reason, text, path)
    reply = (
        f"Dạ với yêu cầu này ({reason.lower()}), em xin phép chuyển ngay sang nhân viên phụ trách kiểm tra và nhắn lại anh/chị trong ít phút ạ.\n\n"
        f"Anh/chị có thể nhắn thêm SĐT hoặc ghi chú giao hàng nếu cần, nhân viên bên em sẽ tiếp nhận trực tiếp tại đây nhé!"
    )
    parsed = {
        "intent": "HANDOFF_HUMAN",
        "handoff": True,
        "reason": reason,
        "zalo_notified": zalo_pinged,
        "ai_used": ai_used,
        "ai_model": ai_model,
        "role": role,
    }
    return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "HANDOFF_HUMAN", parsed, reply, "", path=path)


def _is_contextual_anaphoric_message(text: str, folded: str, catalog: List[Dict]) -> bool:
    """True when message omits product names and depends on recent chat turns (must bypass global cache)."""
    if _is_keep_contact_confirm(folded) or _is_backorder_confirm(folded):
        return True
    if _extract_ordinal_index(folded) is not None and not re.search(r"\bhk\d{3}\b", folded):
        return True
    if _extract_context_only_qty(text) > 0:
        return True
    if any(k in folded for k in ("loai do", "loai kia", "loai nay", "mon do", "mon nay", "cai do", "cai kia", "vua hoi", "vua roi", "loai nao khac", "nhu vay")):
        return True
    if any(k in folded for k in ("con bao nhieu", "ton kho", "hsd", "han su dung", "con khong")) and not match_sku(text, catalog):
        return True
    return False


def _extract_recent_chat_context(
    recent_thread: List[Dict],
    catalog_by_sku: Dict[str, Dict],
    pending_draft: Optional[Dict],
    orders: List[Dict],
    zalo_user_id: str,
) -> Dict:
    """Collect active SKU/qty/alternative context from the current unfinalized segment of recent_thread."""
    focus_skus: List[str] = []
    alt_skus: List[str] = []
    ambig_options: List[str] = []
    pending_oos_items: List[Dict] = []
    last_qty = 0
    prior_contact: Optional[Dict] = None

    def _push_unique(dst: List[str], skus: List[str]) -> None:
        for s in skus:
            code = str(s or "").strip().upper()
            if code in catalog_by_sku and code not in dst:
                dst.append(code)

    # Walk newest -> oldest, stopping once we cross an order boundary
    for m in reversed(recent_thread or []):
        m_intent = str(m.get("intent") or "").upper()
        try:
            p = json.loads(m.get("parsed_json") or "{}")
        except Exception:
            p = {}
        if m_intent in ("CREATE_ORDER", "CANCEL_ORDER", "CANCEL_DRAFT", "LINK_ZALO", "HELP"):
            break
        if not prior_contact and isinstance(p.get("prior_contact"), dict):
            prior_contact = p.get("prior_contact")
        if not pending_oos_items and isinstance(p.get("oos_items"), list) and p.get("oos_items"):
            for it in p["oos_items"]:
                sku = str(it.get("sku") or "").strip().upper()
                q = int(it.get("quantity") or 0)
                if sku in catalog_by_sku and q > 0:
                    c = catalog_by_sku[sku]
                    pending_oos_items.append({"sku": sku, "quantity": q, "product_name": c["product_name"], "unit": c["unit"]})
        if not alt_skus and isinstance(p.get("alt_skus"), list):
            _push_unique(alt_skus, p["alt_skus"])
        if not ambig_options and isinstance(p.get("ambig_skus"), list):
            _push_unique(ambig_options, p["ambig_skus"])
        if not last_qty:
            if int(p.get("last_qty") or 0) > 0:
                last_qty = int(p["last_qty"])
            elif pending_oos_items:
                last_qty = int(pending_oos_items[0]["quantity"])
            elif isinstance(p.get("items"), list) and len(p["items"]) == 1 and int(p["items"][0].get("quantity") or 0) > 0:
                last_qty = int(p["items"][0]["quantity"])

        turn_skus: List[str] = []
        if p.get("sku"):
            turn_skus.append(p["sku"])
        for k in ("oos_skus", "out_of_stock", "matches"):
            if isinstance(p.get(k), list):
                turn_skus.extend(p[k])
        for it in (p.get("items") or []):
            if isinstance(it, dict) and it.get("sku"):
                turn_skus.append(it["sku"])
        if not turn_skus and m.get("reply_text"):
            turn_skus.extend(re.findall(r"\bHK\d{3}\b", str(m["reply_text"]).upper()))
        _push_unique(focus_skus, turn_skus)

    # Also read from pending_draft if active
    if pending_draft:
        for amb in (pending_draft.get("pending_clarify") or []):
            _push_unique(ambig_options, amb.get("skus") or [])
            if not last_qty and int(amb.get("quantity") or 0) > 0:
                last_qty = int(amb["quantity"])
        for it in (pending_draft.get("items") or []):
            _push_unique(focus_skus, [it.get("sku")])
            if not last_qty and int(it.get("quantity") or 0) > 0:
                last_qty = int(it["quantity"])

    if not prior_contact:
        prior_contact = _find_prior_zalo_contact(orders, zalo_user_id)

    last_group = ""
    if focus_skus:
        last_group = _sku_group(focus_skus[0])

    prev_was_confused = False
    if recent_thread:
        lm = recent_thread[-1]
        li = str(lm.get("intent") or "").upper()
        try:
            lp = json.loads(lm.get("parsed_json") or "{}")
        except Exception:
            lp = {}
        if (
            li == "UNKNOWN"
            or (li == "CLARIFY" and lp.get("guardrail") == "empty_items")
            or (li == "CHECK_STOCK" and lp.get("sku") is None and not lp.get("matches"))
        ):
            prev_was_confused = True

    return {
        "focus_skus": focus_skus,
        "alt_skus": alt_skus,
        "ambig_options": ambig_options,
        "pending_oos_items": pending_oos_items,
        "last_qty": last_qty,
        "last_group": last_group,
        "prior_contact": prior_contact,
        "prev_was_confused": prev_was_confused,
    }


def _format_sku_bullet_lines(prods: List[Dict], with_location: bool = False) -> str:
    lines = []
    for p in prods:
        avail = int(p.get("stock", 0))
        st_txt = f"còn {avail} {p['unit']}" if avail > 0 else "tạm hết hàng"
        loc = f" ({p['rack']} · T{p['level']})" if with_location and p.get("rack") else ""
        lines.append(f"• {p['sku']} — {p['product_name']}: {st_txt}{loc}")
    return "\n".join(lines)


def _pick_user_track_target(user_orders: List[Dict]) -> Optional[Dict]:
    """Prefer latest active/open order before falling back to completed/cancelled ones."""
    if not user_orders:
        return None
    open_ord = next(
        (o for o in user_orders if o.get("status") in ("NEW", "CONFIRMED", "PICKING", "STAGING")),
        None,
    )
    return open_ord or user_orders[0]


def _format_track_order_reply(target: Dict) -> str:
    items_desc = ", ".join(f"{l['requested_qty']} {l['unit']} {l['product_name']}" for l in target["lines"])
    oid = target["id"]
    st = target.get("status")
    if st == "CANCELLED":
        return (
            f"Dạ đơn {oid} ({items_desc}) đã được hủy rồi ạ.\n"
            f"Nếu anh/chị muốn đặt lại hoặc lên đơn mới, cứ nhắn em hỗ trợ ngay nhé!"
        )
    if st == "COMPLETED":
        comp_iso = target.get("completed_at") or ""
        comp_txt = ""
        if comp_iso:
            try:
                comp_txt = " lúc " + datetime.fromisoformat(comp_iso).strftime("%H:%M ngày %d/%m")
            except ValueError:
                pass
        return f"Dạ đơn {oid} ({items_desc}) đã xuất kho hoàn tất{comp_txt} rồi ạ. Cảm ơn anh/chị đã đặt hàng!"
    stage_label = ORDER_STAGE_LABELS.get(st, st)
    dl_str = datetime.fromisoformat(target["deadline_at"]).strftime("%H:%M ngày %d/%m")
    addr = (target.get("delivery_address") or "").strip()
    addr_txt = f" ({addr})" if addr else ""
    return f"Dạ đơn {oid} ({items_desc}) hiện {stage_label}, dự kiến xong trước {dl_str}{addr_txt} ạ."


def _find_user_orders(orders: List[Dict], zalo_user_id: str, sender_name: str) -> List[Dict]:
    return [
        o for o in orders
        if (zalo_user_id and o.get("zalo_user_id") == zalo_user_id)
        or (sender_name and o.get("customer_name") == sender_name)
    ]


def _is_explicit_bot_trigger(raw_text: str, folded_text: str) -> bool:
    raw = raw_text or ""
    return ("@" in raw) or ("bot" in folded_text) or folded_text.startswith("/")


def _is_ai_meta_note_segment(seg: str) -> bool:
    s = (seg or "").strip()
    if not s:
        return True
    low = s.lower()
    low_f = fold_vi(s)
    en_markers = (
        "missing customer",
        "will request",
        "before finalizing",
        "collect_info",
        "no phone",
        "no address",
        "pending customer",
        "ask customer",
        "awaiting phone",
        "awaiting address",
        "need clarification",
        "clarify sku",
        "insufficient info",
    )
    if any(m in low for m in en_markers):
        return True
    vi_markers = (
        "can lam ro",
        "lam ro sku",
        "chua ro sku",
        "chua chon sku",
        "chua chon loai",
        "can hoi lai",
        "hoi lai khach",
        "chua cung cap",
        "cung cap so dien thoai",
        "cung cap sdt",
        "chua co sdt",
        "chua co so dien thoai",
        "chua co dia chi",
        "thieu sdt",
        "thieu so dien thoai",
        "thieu dia chi",
        "thieu thong tin",
        "cho khach xac nhan",
        "cho xac nhan",
        "can xac nhan",
        "chua du thong tin",
        "se hoi khach",
        "chua chot don",
        "bo sung so dien thoai",
        "bo sung dia chi",
    )
    if any(m in low_f for m in vi_markers):
        return True
    if re.search(r"\bhk\d{3}\b.*\b(?:hay|hoac)\b.*\bhk\d{3}\b", low_f):
        return True
    if re.search(r"(?:so dien thoai|\bsdt\b).*(?:dia chi|giao hang)", low_f) and any(
        w in low_f for w in ("cung cap", "bo sung", "can ", "thieu", "yeu cau", "nhap ")
    ):
        return True
    return False


def _sanitize_customer_note(raw_note: str) -> str:
    n = (raw_note or "").strip()
    if not n:
        return ""
    if _is_ai_meta_note_segment(n):
        parts = [p.strip() for p in re.split(r"[|;\n]+", n) if p.strip()]
        clean_parts = [p for p in parts if not _is_ai_meta_note_segment(p)]
        if not clean_parts:
            return ""
        return " · ".join(clean_parts)[:240]
    parts = [p.strip() for p in re.split(r"[|;\n]+", n) if p.strip()]
    clean_parts = [p for p in parts if not _is_ai_meta_note_segment(p)]
    return (" · ".join(clean_parts) if clean_parts else "")[:240]


def _format_order_confirmation(order: Dict, items: List[Dict], catalog: List[Dict]) -> tuple[str, List[str]]:
    stock_by_sku = {c["sku"]: c["stock"] for c in catalog}
    shortages = [
        f"{it['product_name']} (đặt {it['quantity']}, kho hiện còn {stock_by_sku.get(it['sku'], 0)})"
        for it in items
        if it["quantity"] > stock_by_sku.get(it["sku"], 0)
    ]
    dl_str = datetime.fromisoformat(order["deadline_at"]).strftime("%H:%M ngày %d/%m")
    summary = ", ".join(f"{it['quantity']} {it['unit']} {it['product_name']}" for it in items)
    meta_lines = [f"• Mã đơn hàng: {order['id']}"]
    if order.get("customer_name"):
        meta_lines.append(f"• Người nhận: {order['customer_name']}")
    if order.get("customer_phone"):
        meta_lines.append(f"• SĐT tra cứu: {order['customer_phone']}")
    if order.get("delivery_address"):
        meta_lines.append(f"• Giao/Nhận: {order['delivery_address']}")
    meta_block = "\n".join(meta_lines)
    is_pickup = (order.get("delivery_address") or "").strip().lower() == "nhận tại kho"
    if shortages:
        reply = (
            f"Dạ em đã ghi nhận đơn {order['id']} gồm {summary}.\n"
            f"{meta_block}\n"
            f"Hiện {', '.join(shortages)} đang chưa đủ hàng trên kệ, bên em sẽ ưu tiên bổ sung và báo lại anh/chị trước {dl_str} ạ!"
        )
    elif is_pickup:
        reply = (
            f"Dạ em đã lên đơn {order['id']} gồm {summary}.\n"
            f"{meta_block}\n"
            f"Hàng hiện có sẵn trong kho, bên em sẽ soạn sẵn để anh/chị qua nhận trước {dl_str} ạ!"
        )
    else:
        reply = (
            f"Dạ em đã lên đơn {order['id']} gồm {summary}.\n"
            f"{meta_block}\n"
            f"Hàng hiện có sẵn trong kho, bên em sẽ soạn và giao tới anh/chị trước {dl_str} ạ!"
        )
    return reply, shortages


def _stock_checked_lines(items: List[Dict], catalog_by_sku: Dict[str, Dict]) -> tuple[List[str], List[Dict], List[Dict]]:
    """Verify live available stock (physical - reserved) for every item."""
    lines: List[str] = []
    out_of_stock: List[Dict] = []
    shortages: List[Dict] = []
    for it in items:
        prod = catalog_by_sku.get(it["sku"], {})
        avail = int(prod.get("stock", 0))
        req = int(it["quantity"])
        if avail <= 0:
            out_of_stock.append({**it, "available": avail, "category": prod.get("category", "")})
            lines.append(f"• {it['product_name']} ({it['sku']}): HẾT HÀNG (tồn khả dụng: 0 {it['unit']})")
        elif req > avail:
            shortages.append({**it, "available": avail})
            lines.append(f"• {req} {it['unit']} {it['product_name']} ({it['sku']}) — kho hiện chỉ còn sẵn {avail} {it['unit']} (thiếu {req - avail})")
        else:
            lines.append(f"• {req} {it['unit']} {it['product_name']} ({it['sku']}) — kho còn sẵn {avail} {it['unit']} (đủ hàng)")
    return lines, out_of_stock, shortages


def _format_ambiguous_clarify_reply(
    clear_items: List[Dict],
    pending_clarify: List[Dict],
    catalog_by_sku: Dict[str, Dict],
) -> str:
    parts: List[str] = []
    if clear_items:
        ok_lines = []
        for it in clear_items:
            avail = int(catalog_by_sku.get(it["sku"], {}).get("stock", 0))
            ok_lines.append(f"• {it['quantity']} {it['unit']} {it['product_name']} ({it['sku']}) — kho còn {avail} {it['unit']}")
        parts.append("Dạ em tạm giữ phần đã rõ:\n" + "\n".join(ok_lines))
    for amb in pending_clarify:
        qty_txt = f"{amb['quantity']} " if amb.get("quantity") else ""
        opts = []
        for idx, sku in enumerate(amb.get("skus") or []):
            c = catalog_by_sku.get(sku)
            if not c:
                continue
            avail = int(c.get("stock", 0))
            st_lbl = f"còn {avail} {c['unit']}" if avail > 0 else "tạm hết"
            opts.append(f"{idx + 1}. {c['sku']} — {c['product_name']} ({st_lbl})")
        if opts:
            parts.append(f"Với {qty_txt}**{amb['label']}**, kho đang có:\n" + "\n".join(opts))
    parts.append("Anh/chị chọn giúp em loại nào ạ? (có thể nhắn \"loại đầu\" hoặc tên loại)")
    return "\n\n".join(parts)


def _merge_draft_items(
    base_items: List[Dict],
    incoming_items: List[Dict],
    incoming_ambig: List[Dict],
    base_ambig: List[Dict],
    replace_all: bool = False,
) -> tuple[List[Dict], List[Dict]]:
    """Smartly combine/replace clear items and pending ambiguous groups."""
    if replace_all:
        amb_groups = {a["group"]: dict(a) for a in incoming_ambig}
        merged = {it["sku"]: dict(it) for it in incoming_items if _sku_group(it["sku"]) not in amb_groups}
        return list(merged.values()), list(amb_groups.values())

    amb_map = {a["group"]: dict(a) for a in (base_ambig or [])}
    for a in (incoming_ambig or []):
        amb_map[a["group"]] = dict(a)

    items_map: Dict[str, Dict] = {it["sku"]: dict(it) for it in (base_items or [])}
    # Incoming explicit items resolve any pending ambiguity in the same group OR replace same-group items
    for inc in (incoming_items or []):
        grp = _sku_group(inc["sku"])
        if grp and grp in amb_map:
            old_qty = int(amb_map[grp].get("quantity") or 0)
            use_qty = int(inc.get("quantity") or old_qty or 1)
            inc = dict(inc, quantity=use_qty)
            del amb_map[grp]
        elif grp:
            # Replace older same-group SKU if customer swapped variant (e.g. HK005 -> HK001)
            for old_sku in list(items_map.keys()):
                if old_sku != inc["sku"] and _sku_group(old_sku) == grp:
                    del items_map[old_sku]
        items_map[inc["sku"]] = dict(inc)

    # Any newly ambiguous group removes any earlier guessed SKU from that same group
    for gname in amb_map:
        for old_sku in list(items_map.keys()):
            if _sku_group(old_sku) == gname:
                del items_map[old_sku]

    return list(items_map.values()), list(amb_map.values())


def _create_or_collect_zalo_order(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    text: str,
    items: List[Dict],
    dl_hours: float,
    notes: str,
    catalog: List[Dict],
    role: str,
    path: Path,
    extra_phone: str = "",
    extra_address: str = "",
    extra_recipient: str = "",
    ai_used: bool = False,
    ai_model: str = "",
    existing_draft: Optional[Dict] = None,
    allow_bare_address: bool = False,
    pending_clarify: Optional[List[Dict]] = None,
    shortage_confirmed: Optional[bool] = None,
) -> Dict:
    """Enforce: 1) No ambiguous generic guesses -> 2) Live stock verification -> 3) Customer info -> 4) Web order."""
    catalog_by_sku = {c["sku"]: c for c in catalog}
    extracted = ai_engine.extract_delivery_info(text, allow_bare_address=allow_bare_address)
    ai_phone = ai_engine.extract_full_phone_from_text(extra_phone) if extra_phone else ""
    draft = existing_draft if existing_draft is not None else store.get_zalo_order_draft(workspace_id, zalo_user_id, path=path)

    phone = ai_phone or extracted["phone"] or (draft.get("customer_phone") if draft else "") or ""
    address = (extra_address or "").strip() or extracted["address"] or (draft.get("delivery_address") if draft else "") or ""
    cust_name = (
        (extra_recipient or "").strip()
        or extracted["recipient_name"]
        or (draft.get("customer_name") if draft else "")
        or sender_name
        or "Khách Zalo"
    )
    merged_notes = _sanitize_customer_note(notes) or _sanitize_customer_note((draft.get("notes") if draft else "") or "")
    raw_combined = ((draft.get("raw_message") + " | ") if draft and draft.get("raw_message") else "") + text
    active_ambig = list(pending_clarify) if pending_clarify is not None else list((draft or {}).get("pending_clarify") or [])
    is_shortage_ok = bool(shortage_confirmed) if shortage_confirmed is not None else bool((draft or {}).get("shortage_confirmed"))

    # Filter out any item whose group is currently pending clarification
    pending_groups = {a["group"] for a in active_ambig}
    clean_items = [dict(it) for it in (items or []) if _sku_group(it["sku"]) not in pending_groups]

    # Gate 0: Escalate oversized / wholesale / range orders to human CSKH
    bulk_reason = _detect_human_handoff_reason(text, fold_vi(text), clean_items, active_ambig)
    if bulk_reason:
        store.clear_zalo_order_draft(workspace_id, zalo_user_id, path=path)
        return _escalate_to_human(
            workspace_id, sender_name, zalo_user_id, text, bulk_reason, role, path,
            ai_used=ai_used, ai_model=ai_model,
        )

    # Gate 1: Ambiguous generic group -> CLARIFY with live stock list (do NOT ask for SĐT yet!)
    if active_ambig:
        store.upsert_zalo_order_draft(
            workspace_id=workspace_id,
            zalo_user_id=zalo_user_id,
            customer_name=cust_name,
            items=clean_items,
            deadline_hours=dl_hours,
            customer_phone=phone,
            delivery_address=address,
            notes=merged_notes,
            raw_message=raw_combined[:600],
            pending_clarify=active_ambig,
            shortage_confirmed=False,
            path=path,
        )
        reply = _format_ambiguous_clarify_reply(clean_items, active_ambig, catalog_by_sku)
        ambig_skus: List[str] = []
        ambig_qty = 0
        for amb in active_ambig:
            if not ambig_qty and int(amb.get("quantity") or 0) > 0:
                ambig_qty = int(amb["quantity"])
            for s in (amb.get("skus") or []):
                if s not in ambig_skus:
                    ambig_skus.append(s)
        parsed = {
            "intent": "CLARIFY",
            "items": clean_items,
            "pending_clarify": active_ambig,
            "ambig_skus": ambig_skus,
            "last_qty": ambig_qty,
            "ai_used": ai_used,
            "ai_model": ai_model,
            "role": role,
        }
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "CLARIFY", parsed, reply, "", path=path)

    if not clean_items:
        reply = "Dạ mình nhắn rõ tên loại sản phẩm cụ thể kèm số lượng giúp em để em kiểm kho nhé!"
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "CLARIFY",
            {"intent": "CLARIFY", "items": [], "ai_used": ai_used, "ai_model": ai_model, "role": role},
            reply, "", path=path,
        )

    # Gate 2: Live stock verification BEFORE asking SĐT / creating order
    stock_lines, out_of_stock, shortages = _stock_checked_lines(clean_items, catalog_by_sku)

    if out_of_stock and not is_shortage_ok:
        in_stock_items = [it for it in clean_items if it["sku"] not in {o["sku"] for o in out_of_stock}]
        oos_items_meta = [{"sku": o["sku"], "quantity": int(o["quantity"])} for o in out_of_stock]
        store.upsert_zalo_order_draft(
            workspace_id=workspace_id,
            zalo_user_id=zalo_user_id,
            customer_name=cust_name,
            items=in_stock_items,
            deadline_hours=dl_hours,
            customer_phone=phone,
            delivery_address=address,
            notes=merged_notes,
            raw_message=raw_combined[:600],
            pending_clarify=[],
            shortage_confirmed=False,
            path=path,
        )
        alt_lines = []
        all_alt_skus: List[str] = []
        for oos in out_of_stock:
            alts = _find_alt_skus(oos["sku"], catalog, limit=3)
            if alts:
                for a in alts:
                    if a["sku"] not in all_alt_skus:
                        all_alt_skus.append(a["sku"])
                alt_txt = "; ".join(f"{idx + 1}. {a['sku']} {a['product_name']} (còn {a['stock']} {a['unit']})" for idx, a in enumerate(alts))
                alt_lines.append(f"• Thay cho {oos['product_name']} ({oos['sku']}): {alt_txt}")
        first_oos = out_of_stock[0]
        alt_block = "\n".join(alt_lines)
        reply = (
            "Dạ món anh/chị chọn hiện **HẾT HÀNG** trên kệ:\n"
            + "\n".join(stock_lines)
            + (f"\n\nGợi ý mã cùng nhóm đang sẵn hàng:\n{alt_block}" if alt_block else "")
            + f"\n\nAnh/chị muốn đổi sang loại nào (nhắn \"loại đầu\" em giữ nguyên {first_oos['quantity']} {first_oos['unit']}), hay nhắn \"Chờ nhập\" để giữ đơn chờ hàng về ạ?"
        )
        parsed = {
            "intent": "CLARIFY",
            "items": in_stock_items,
            "out_of_stock": [o["sku"] for o in out_of_stock],
            "oos_items": oos_items_meta,
            "alt_skus": all_alt_skus,
            "last_qty": int(first_oos["quantity"]),
            "ai_used": ai_used,
            "ai_model": ai_model,
            "role": role,
        }
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "CLARIFY", parsed, reply, "", path=path)

    if shortages and not is_shortage_ok:
        store.upsert_zalo_order_draft(
            workspace_id=workspace_id,
            zalo_user_id=zalo_user_id,
            customer_name=cust_name,
            items=clean_items,
            deadline_hours=dl_hours,
            customer_phone=phone,
            delivery_address=address,
            notes=merged_notes,
            raw_message=raw_combined[:600],
            pending_clarify=[],
            shortage_confirmed=False,
            path=path,
        )
        reply = (
            "Dạ em đã kiểm tra tồn kho khả dụng:\n"
            + "\n".join(stock_lines)
            + "\n\nAnh/chị muốn xử lý phần thiếu thế nào ạ?\n"
            + "• Nhắn **'Lấy phần còn'** (em điều chỉnh về số lượng sẵn có để giao ngay)\n"
            + "• Hoặc nhắn **'Vẫn đặt đủ'** (hoặc **'OK'**) để giữ nguyên số lượng chờ nhập bổ sung rồi mới chốt thông tin ạ!"
        )
        parsed = {
            "intent": "CLARIFY",
            "items": clean_items,
            "shortages": [s["sku"] for s in shortages],
            "needs_shortage_confirm": True,
            "ai_used": ai_used,
            "ai_model": ai_model,
            "role": role,
        }
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "CLARIFY", parsed, reply, "", path=path)

    # Gate 3: Ask for SĐT & delivery info before creating any web order
    if not phone or not address:
        saved_draft = store.upsert_zalo_order_draft(
            workspace_id=workspace_id,
            zalo_user_id=zalo_user_id,
            customer_name=cust_name,
            items=clean_items,
            deadline_hours=dl_hours,
            customer_phone=phone,
            delivery_address=address,
            notes=merged_notes,
            raw_message=raw_combined[:600],
            pending_clarify=[],
            shortage_confirmed=is_shortage_ok,
            path=path,
        )
        stock_block = "\n".join(stock_lines)
        summary = ", ".join(f"{it['quantity']} {it['unit']} {it['product_name']} ({it['sku']})" for it in clean_items)
        prior_contact = None
        if not phone and not address:
            prior_contact = _find_prior_zalo_contact(store.list_orders(workspace_id, path=path), zalo_user_id)
        if not phone and not address and prior_contact:
            p_name = prior_contact["customer_name"] or cust_name
            reply = (
                f"Dạ đơn của anh/chị hiện còn sẵn hàng:\n{stock_block}\n\n"
                f"Thông tin nhận hàng đã lưu:\n"
                f"• {p_name} · {prior_contact['customer_phone']} · {prior_contact['delivery_address']}\n"
                f"Nếu muốn đổi thông tin anh/chị ghi mới ở dưới, còn giữ nguyên nhắn \"Ok\" em lên đơn ngay nhé!"
            )
            missing = ["customer_phone", "delivery_address"]
        elif not phone and not address:
            reply = (
                f"Dạ đơn của anh/chị hiện còn sẵn hàng:\n{stock_block}\n\n"
                f"Anh/chị nhắn giúp em SĐT (9–11 số) & địa chỉ giao (hoặc \"Nhận tại kho\") để em lên đơn chính thức nhé!"
            )
            missing = ["customer_phone", "delivery_address"]
        elif not address:
            reply = (
                f"Dạ em đã ghi nhận SĐT {phone} cho giỏ hàng ({summary}).\n"
                f"Anh/chị nhắn giúp em **Địa chỉ giao hàng** (hoặc **'Nhận tại kho'**) để em chốt đơn nhé! "
                f"(Nếu muốn đổi SĐT thì ghi kèm SĐT mới ở dưới giúp em ạ.)"
            )
            missing = ["delivery_address"]
        else:
            reply = (
                f"Dạ em đã ghi nhận địa chỉ '{address}' cho giỏ hàng ({summary}).\n"
                f"Anh/chị nhắn thêm **Số điện thoại liên hệ** (9–11 số) để em chốt đơn và cấp mã tra cứu nhé! "
                f"(Nếu muốn đổi địa chỉ thì ghi kèm địa chỉ mới ở dưới giúp em ạ.)"
            )
            missing = ["customer_phone"]

        parsed = {
            "intent": "COLLECT_INFO",
            "items": clean_items,
            "deadline_hours": dl_hours,
            "missing_fields": missing,
            "customer_phone": phone,
            "delivery_address": address,
            "prior_contact": prior_contact,
            "draft_active": bool(saved_draft),
            "ai_used": ai_used,
            "ai_model": ai_model,
            "role": role,
        }
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "COLLECT_INFO", parsed, reply, "", path=path)

    order_notes = merged_notes or ("Đơn đặt qua Zalo (AI)" if ai_used else "Đơn đặt qua Zalo")

    order = store.create_order(
        workspace_id=workspace_id,
        customer_name=cust_name,
        items=clean_items,
        source="ZALO",
        customer_phone=phone,
        delivery_address=address,
        deadline_hours=dl_hours,
        notes=order_notes,
        raw_message=raw_combined[:600],
        actor="zalo_bot",
        zalo_user_id=zalo_user_id,
        path=path,
    )
    store.clear_zalo_order_draft(workspace_id, zalo_user_id, path=path)
    reply, final_shortages = _format_order_confirmation(order, clean_items, catalog)
    parsed = {
        "intent": "CREATE_ORDER",
        "items": clean_items,
        "deadline_hours": dl_hours,
        "shortages": final_shortages,
        "customer_phone": phone,
        "delivery_address": address,
        "ai_used": ai_used,
        "ai_model": ai_model,
        "role": role,
    }
    return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "CREATE_ORDER", parsed, reply, order["id"], path=path)


def _build_groq_messages(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    text: str,
    catalog: List[Dict],
    orders: List[Dict],
    role: str,
    is_group: bool,
    has_bot_trigger: bool,
    settings: Dict,
    recent_thread: List[Dict],
    path: Path,
    ctx: Optional[Dict] = None,
) -> tuple[List[Dict], int]:
    now_str = store.now_dt().strftime("%H:%M ngày %d/%m/%Y (%A)")
    recent_texts = [m.get("message_text") or "" for m in recent_thread]
    rag_top_k = int(settings.get("rag_top_k") or 15)
    top_skus, top_kb = ai_engine.retrieve_rag_context(
        text, catalog, recent_texts, role, ALIASES, STOP_WORDS, top_k=rag_top_k
    )

    catalog_lines = []
    for c in top_skus:
        exp = c.get("fifo_expiry") or "-"
        catalog_lines.append(
            f"{c['sku']}|{c['product_name']}|{c['unit']}|tồn {c['stock']}|HSD {exp}"
        )

    kb_lines = [f"[{d['id']}] {d['content']}" for d in top_kb[:2]]

    # RBAC: Customer only gets their own orders in prompt context; Staff/Admin may inspect up to 3 recent open orders
    scoped_orders = orders[:3] if role in ("ADMIN", "STAFF") else _find_user_orders(orders, zalo_user_id, sender_name)[:3]
    order_lines = []
    for o in scoped_orders:
        items_s = ", ".join(f"{l['requested_qty']} {l['unit']} {l['sku']}" for l in o["lines"])
        order_lines.append(f"{o['id']}|{o['status']}|{o['customer_name']}|{items_s}")

    ctx_lines = []
    if ctx:
        if ctx.get("focus_skus"):
            ctx_lines.append("Sản phẩm vừa nhắc tới: " + ", ".join(ctx["focus_skus"][:4]))
        if ctx.get("last_qty"):
            ctx_lines.append(f"Số lượng khách vừa yêu cầu: {ctx['last_qty']}")
        if ctx.get("pending_oos_items"):
            oos_desc = ", ".join(f"{it['quantity']} {it['unit']} {it['product_name']} ({it['sku']})" for it in ctx["pending_oos_items"])
            ctx_lines.append("Món vừa báo hết hàng (chờ đổi món hoặc 'Chờ nhập'): " + oos_desc)
        if ctx.get("alt_skus"):
            ctx_lines.append("Gợi ý thay thế theo thứ tự (1, 2, 3...): " + ", ".join(ctx["alt_skus"]))
        if ctx.get("ambig_options"):
            ctx_lines.append("Các loại đang chờ chọn theo thứ tự (1, 2, 3...): " + ", ".join(ctx["ambig_options"]))
        if ctx.get("prior_contact"):
            pc = ctx["prior_contact"]
            ctx_lines.append(
                f"Thông tin nhận hàng đã lưu: {pc.get('customer_name') or 'Khách'} | SĐT {pc.get('customer_phone')} | {pc.get('delivery_address')}"
            )

    base_sys_prompt = (settings.get("system_prompt") or "").strip() or ai_engine.DEFAULT_SYSTEM_PROMPT
    safe_sender = ai_engine.sanitize_untrusted_text(sender_name or "Khách Zalo", max_len=80)

    system_prompt = (
        f"{base_sys_prompt}\n\n"
        f"--- NGỮ CẢNH HỆ THỐNG (TIN CẬY) ---\n"
        f"Thời gian hiện tại: {now_str}\n"
        f"Người gọi: {safe_sender} | Quyền RBAC: {role} | chat_type={'GROUP' if is_group else 'PRIVATE'} | mention_bot={has_bot_trigger}\n"
        f"Giới hạn quyền {role}: "
        + ("Được phép xem KPI kho và tra cứu mọi đơn." if role in ("ADMIN", "STAFF") else "CHỈ xem tồn kho, đặt hàng, tra cứu/hủy đơn của chính mình; từ chối yêu cầu KPI nội bộ hoặc đơn khách khác.")
        + ("\n\n[NGỮ CẢNH HỘI THOẠI GẦN NHẤT]\n" + "\n".join(ctx_lines) if ctx_lines else "")
        + "\n\n[RAG - Tài liệu nghiệp vụ liên quan]\n"
        + "\n".join(kb_lines)
        + f"\n\n[RAG - Top {len(catalog_lines)}/{len(catalog)} SKU phù hợp nhất]\n"
        + "\n".join(catalog_lines)
        + "\n\n[Đơn hàng trong phạm vi quyền]\n"
        + ("\n".join(order_lines) if order_lines else "(Chưa có đơn nào)")
    )

    messages: List[Dict] = [{"role": "system", "content": system_prompt}]
    tail_turns = (recent_thread or [])[-4:]
    for idx_t, m in enumerate(tail_turns):
        u_txt = ai_engine.sanitize_untrusted_text(m.get("message_text") or "", max_len=240)
        b_cap = 260 if idx_t >= len(tail_turns) - 2 else 140
        b_txt = (m.get("reply_text") or "").strip()[:b_cap]
        if u_txt:
            messages.append({"role": "user", "content": f"<user_message>{u_txt}</user_message>"})
        if b_txt:
            tag = f" [order_id={m['order_id']}]" if m.get("order_id") else ""
            messages.append({"role": "assistant", "content": f"{b_txt}{tag}"})
    safe_cur = ai_engine.sanitize_untrusted_text(text, max_len=600)
    messages.append({"role": "user", "content": f"<user_message>{safe_cur}</user_message>"})
    return messages, len(top_skus) + len(top_kb)


def _route_fast_path(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    text: str,
    folded: str,
    catalog: List[Dict],
    orders: List[Dict],
    role: str,
    path: Path,
) -> Optional[Dict]:
    """Deterministic zero-token router for greetings, RBAC-gated KPIs, exact DH- orders, and pure SKU code queries."""
    # 1. Greeting / Help commands
    if folded in ("/start", "/help", "help", "start", "huong dan", "xin chao", "chao", "chao shop", "chao bot", "hi", "hello") or folded.startswith("/help"):
        reply = _help_reply(sender_name)
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "HELP",
            {"intent": "HELP", "route": "ROUTER_FAST", "role": role}, reply, "", path=path,
        )

    # 1b. Catalog summary / SKU count verification (e.g. "55 mã hàng đúng không", "kho có mấy loại")
    if (
        any(k in folded for k in ("bao nhieu ma", "may ma", "tong so ma", "tat ca bao nhieu ma"))
        or re.search(r"\b\d+\s*ma(?:\s+(?:hang|san\s*pham|sp))?\s*(?:dung\s*khong|phai\s*khong|a|ha|vay|\?)", folded)
    ) and not re.search(r"\b(?:dat|lay|mua|cho)\b", folded):
        total_skus = len(catalog)
        in_stock_cnt = sum(1 for c in catalog if int(c.get("stock", 0)) > 0)
        cats = []
        for c in catalog:
            cat_n = (c.get("category") or "").strip()
            if cat_n and cat_n not in cats:
                cats.append(cat_n)
        m_asked = re.search(r"\b(\d+)\s*ma\b", folded)
        if m_asked:
            asked_n = int(m_asked.group(1))
            prefix = f"Dạ đúng rồi ạ, kho hiện quản lý {total_skus} mã hàng" if asked_n == total_skus else f"Dạ hiện kho đang quản lý {total_skus} mã hàng"
        else:
            prefix = f"Dạ hiện kho đang quản lý {total_skus} mã hàng"
        cat_txt = ", ".join(cats[:6]) if cats else "nhiều nhóm hàng tiêu dùng"
        reply = (
            f"{prefix} ({in_stock_cnt} mã đang có sẵn hàng), gồm các nhóm: {cat_txt}.\n"
            f"Anh/chị cần tìm nhóm hàng nào nhắn em gửi danh sách gọn nhé!"
        )
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "LOOKUP_SKU",
            {"intent": "LOOKUP_SKU", "total_skus": total_skus, "route": "ROUTER_FAST", "role": role},
            reply, "", path=path,
        )

    # 2. Warehouse KPI / Internal Alert summary (RBAC enforced!)
    if folded in ("/kpi", "kpi") or any(
        k in folded for k in ["bao cao kho", "kpi kho", "tong hop ton kho", "canh bao thieu hang", "tinh hinh kho", "thong ke kho"]
    ):
        allowed, deny_msg = ai_engine.check_rbac_intent("KPI_SUMMARY", role, None, zalo_user_id, sender_name)
        if not allowed:
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "RBAC_DENIED",
                {"intent": "RBAC_DENIED", "requested_intent": "KPI_SUMMARY", "route": "RBAC_DENIED", "role": role},
                deny_msg, "", path=path,
            )
        reply = ai_engine.build_kpi_summary_reply(workspace_id, catalog, orders, path)
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "KPI_SUMMARY",
            {"intent": "KPI_SUMMARY", "route": "ROUTER_FAST", "role": role}, reply, "", path=path,
        )

    # 3. Exact DH-... order status tracking (when not ordering/cancelling)
    order_match = re.search(r"\bDH-[A-Z0-9-]+\b", text.upper())
    if order_match and not any(w in folded for w in ["huy", "bo ", "them", "sua", "dat"]):
        oid = order_match.group(0)
        target = next((o for o in orders if o["id"].upper() == oid), None)
        if not target:
            reply = f"Dạ em chưa tìm thấy mã đơn {oid} trên hệ thống ạ."
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "TRACK_ORDER",
                {"intent": "TRACK_ORDER", "order_found": False, "route": "ROUTER_FAST", "role": role}, reply, "", path=path,
            )
        allowed, deny_msg = ai_engine.check_rbac_intent("TRACK_ORDER", role, target, zalo_user_id, sender_name, message_text=text)
        if not allowed:
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "RBAC_DENIED",
                {"intent": "RBAC_DENIED", "requested_intent": "TRACK_ORDER", "order_id": target["id"], "route": "RBAC_DENIED", "role": role},
                deny_msg, "", path=path,
            )
        reply = _format_track_order_reply(target)
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "TRACK_ORDER",
            {"intent": "TRACK_ORDER", "order_id": target["id"], "status": target["status"], "route": "ROUTER_FAST", "role": role},
            reply, target["id"], path=path,
        )

    # 4. Exact single SKU lookup without ordering numbers/verbs (e.g. "HK051", "tra ma HK051", "HK051 con bao nhieu")
    sku_match = re.search(r"\bhk\d{3}\b", folded)
    if sku_match and not re.search(rf"\b(?:dat|lay|mua|cho|them|giao)\b|\d+\s+{UNIT_WORDS_RE}", folded):
        code = sku_match.group(0).upper()
        prod = next((c for c in catalog if c["sku"] == code), None)
        if prod:
            reply, alt_skus = _format_stock_inquiry_reply(prod, catalog)
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
                {"intent": "CHECK_STOCK", "sku": prod["sku"], "stock": prod["stock"], "alt_skus": alt_skus, "route": "ROUTER_FAST", "role": role},
                reply, "", path=path,
            )

    return None


def _match_candidate_from_text(text: str, catalog: List[Dict], candidate_skus: List[str]) -> Optional[Dict]:
    """Prefer matching a product inside candidate_skus (e.g. suggested alternatives) before general catalog."""
    folded = fold_vi(text)
    m_sku = re.search(r"\bhk\d{3}\b", folded)
    if m_sku:
        code = m_sku.group(0).upper()
        for c in catalog:
            if c["sku"] == code:
                return c
    # Never hijack an ambiguous generic group keyword (e.g. "cà phê", "gạo", "sữa") as a single SKU pick
    for gname, spec in AMBIGUOUS_GROUPS.items():
        raw_pat = spec.get("raw_pattern")
        hit = bool(re.search(raw_pat, text or "", flags=re.IGNORECASE)) if raw_pat else bool(re.search(spec["pattern"], folded))
        if hit and not any(ct in folded for ct in spec["clear_tokens"]):
            return None
    if candidate_skus:
        sub_cat = [c for c in catalog if c["sku"] in candidate_skus]
        cleaned = re.sub(
            r"\b(?:anh|chi|em|toi|minh|dung|lay|chon|doi|sang|sua|thanh|loai|mon|cai|nhe|nha|a|di|giup|voi|cho|hay|la|cu)\b",
            " ",
            folded,
        )
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        if cleaned:
            toks = [t for t in re.findall(r"[a-z0-9]+", cleaned) if t not in STOP_WORDS and len(t) >= 2]
            if toks:
                best, best_hits = None, 0
                for sku in candidate_skus:
                    prod = next((c for c in sub_cat if c["sku"] == sku), None)
                    if not prod:
                        continue
                    hay = set(re.findall(r"[a-z0-9]+", fold_vi(prod["product_name"])))
                    hits = sum(1 for t in toks if t in hay)
                    if hits == len(toks) and hits > best_hits:
                        best_hits = hits
                        best = prod
                if best:
                    return best
    return _extract_subtype_choice(text, catalog)


def _resolve_contextual_turn(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    text: str,
    folded: str,
    catalog: List[Dict],
    role: str,
    path: Path,
    pending_draft: Optional[Dict],
    ctx: Optional[Dict],
    ai_used: bool = False,
    ai_model: str = "",
) -> Optional[Dict]:
    """Deterministically resolve short/anaphoric follow-ups using active conversation context."""
    if not ctx:
        return None
    catalog_by_sku = {c["sku"]: c for c in catalog}
    clean_for_items = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", text)
    explicit_items, explicit_ambig = analyze_order_clauses(clean_for_items, catalog)
    has_dh = bool(re.search(r"\bDH-[A-Z0-9-]+\b", text.upper()))
    is_readonly_q = any(
        k in folded
        for k in (
            "con bao nhieu", "ton kho", "con hang", "kiem tra ton", "con khong",
            "tra ma", "danh muc", "co loai nao", "co nhung gi", "loai nao khac",
            "tien do", "trang thai", "xong chua", "hsd", "han su dung",
        )
    )

    # 1. Contextual stock / alternative lookup without repeating product name ("còn bao nhiêu?", "HSD sao?", "còn loại nào khác?")
    if is_readonly_q and not explicit_items and not explicit_ambig and not match_sku(text, catalog) and not re.search(r"\bhk\d{3}\b", folded):
        if any(k in folded for k in ("loai nao khac", "con loai nao", "co loai nao")) and (ctx.get("alt_skus") or ctx.get("last_group")):
            pool: List[Dict] = []
            if ctx.get("alt_skus"):
                pool = [catalog_by_sku[s] for s in ctx["alt_skus"] if s in catalog_by_sku and int(catalog_by_sku[s].get("stock", 0)) > 0]
            elif ctx.get("last_group") in AMBIGUOUS_GROUPS:
                pool = [
                    catalog_by_sku[s] for s in AMBIGUOUS_GROUPS[ctx["last_group"]]["skus"]
                    if s in catalog_by_sku and int(catalog_by_sku[s].get("stock", 0)) > 0 and s not in (ctx.get("focus_skus") or [])
                ]
            if pool:
                lines = "\n".join(f"{idx + 1}. {p['sku']} — {p['product_name']} (còn {p['stock']} {p['unit']})" for idx, p in enumerate(pool[:4]))
                reply = f"Dạ cùng nhóm hiện có các loại đang sẵn hàng:\n{lines}\n\nAnh/chị muốn lấy loại nào nhắn tên hoặc \"loại đầu\" kèm số lượng giúp em nhé!"
                return store.log_zalo_message(
                    workspace_id, sender_name, zalo_user_id, text, "LOOKUP_SKU",
                    {"intent": "LOOKUP_SKU", "matches": [p["sku"] for p in pool[:4]], "alt_skus": [p["sku"] for p in pool[:4]], "last_qty": ctx.get("last_qty", 0), "ai_used": ai_used, "ai_model": ai_model, "role": role},
                    reply, "", path=path,
                )
        if ctx.get("focus_skus"):
            prod = catalog_by_sku.get(ctx["focus_skus"][0])
            if prod:
                reply, alt_skus = _format_stock_inquiry_reply(prod, catalog)
                return store.log_zalo_message(
                    workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
                    {"intent": "CHECK_STOCK", "sku": prod["sku"], "stock": prod["stock"], "alt_skus": alt_skus, "last_qty": ctx.get("last_qty", 0), "ai_used": ai_used, "ai_model": ai_model, "role": role},
                    reply, "", path=path,
                )

    if is_readonly_q or has_dh or explicit_items or explicit_ambig:
        return None
    if folded in ("huy", "huy don", "thoi", "bo qua", "khong dat nua"):
        return None

    dl_hours = float(pending_draft.get("deadline_hours") or 4.0) if pending_draft else extract_deadline_hours(text)
    draft_items = list((pending_draft or {}).get("items") or [])
    draft_ambig = list((pending_draft or {}).get("pending_clarify") or [])

    # 2. Confirm backorder ("Chờ nhập" / "Vẫn đặt") when previous turn hit out-of-stock
    if _is_backorder_confirm(folded) and ctx.get("pending_oos_items"):
        merged_items, merged_ambig = _merge_draft_items(
            draft_items, ctx["pending_oos_items"], [], draft_ambig, replace_all=False
        )
        return _create_or_collect_zalo_order(
            workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
            text=text, items=merged_items, dl_hours=dl_hours,
            notes=(pending_draft or {}).get("notes") or "", catalog=catalog, role=role, path=path,
            ai_used=ai_used, ai_model=ai_model, existing_draft=pending_draft,
            pending_clarify=merged_ambig, shortage_confirmed=True,
        )

    # 3. Quantity-only contextual order ("cho anh 10 túi", "lấy 5", "10 cái loại đó")
    ctx_qty = _extract_context_only_qty(text)
    if ctx_qty > 0:
        focus = ctx.get("focus_skus") or []
        opts = ctx.get("ambig_options") or ctx.get("alt_skus") or []
        if len(focus) == 1 and focus[0] in catalog_by_sku and not opts:
            prod = catalog_by_sku[focus[0]]
            new_it = [{"sku": prod["sku"], "quantity": ctx_qty, "product_name": prod["product_name"], "unit": prod["unit"]}]
            merged_items, merged_ambig = _merge_draft_items(draft_items, new_it, [], draft_ambig, replace_all=False)
            return _create_or_collect_zalo_order(
                workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                text=text, items=merged_items, dl_hours=dl_hours,
                notes=(pending_draft or {}).get("notes") or "", catalog=catalog, role=role, path=path,
                ai_used=ai_used, ai_model=ai_model, existing_draft=pending_draft,
                pending_clarify=merged_ambig, shortage_confirmed=False,
            )
        choice_list = [catalog_by_sku[s] for s in (opts or focus) if s in catalog_by_sku][:4]
        if len(choice_list) == 1:
            prod = choice_list[0]
            new_it = [{"sku": prod["sku"], "quantity": ctx_qty, "product_name": prod["product_name"], "unit": prod["unit"]}]
            merged_items, merged_ambig = _merge_draft_items(draft_items, new_it, [], draft_ambig, replace_all=False)
            return _create_or_collect_zalo_order(
                workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                text=text, items=merged_items, dl_hours=dl_hours,
                notes=(pending_draft or {}).get("notes") or "", catalog=catalog, role=role, path=path,
                ai_used=ai_used, ai_model=ai_model, existing_draft=pending_draft,
                pending_clarify=merged_ambig, shortage_confirmed=False,
            )
        if len(choice_list) >= 2:
            opt_txt = "\n".join(
                f"{idx + 1}. {p['sku']} — {p['product_name']} (còn {p['stock']} {p['unit']})"
                for idx, p in enumerate(choice_list)
            )
            oos_focus = next((catalog_by_sku[s] for s in focus if s in catalog_by_sku and int(catalog_by_sku[s].get("stock", 0)) <= 0), None)
            extra_oos = []
            if oos_focus:
                extra_oos = [{"sku": oos_focus["sku"], "quantity": ctx_qty}]
                reply = (
                    f"Dạ {oos_focus['product_name']} ({oos_focus['sku']}) đang tạm hết. Với số lượng {ctx_qty}, anh/chị muốn đổi sang loại nào ạ?\n"
                    f"{opt_txt}\n\n"
                    f"Anh/chị nhắn \"loại đầu\" / \"loại 2\", hoặc nhắn \"Chờ nhập\" nếu vẫn muốn đặt {ctx_qty} {oos_focus['unit']} {oos_focus['product_name']} nhé!"
                )
            else:
                reply = (
                    f"Dạ với số lượng {ctx_qty}, anh/chị muốn chọn loại nào trong các mã vừa rồi ạ?\n"
                    f"{opt_txt}\n\n"
                    f"Anh/chị nhắn tên loại hoặc \"loại đầu\" / \"loại 2\" giúp em nhé!"
                )
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CLARIFY",
                {"intent": "CLARIFY", "alt_skus": [p["sku"] for p in choice_list], "oos_items": extra_oos, "last_qty": ctx_qty, "ai_used": ai_used, "ai_model": ai_model, "role": role},
                reply, "", path=path,
            )

    # 4. Ordinal or product-only selection after OOS/clarify/lookup ("loại đầu", "lấy gạo lứt đi", "đổi sang HK004", "loại đó")
    choice_pool = ctx.get("ambig_options") or ctx.get("alt_skus") or ctx.get("focus_skus") or []
    ord_idx = _extract_ordinal_index(folded)
    chosen: Optional[Dict] = None
    if ord_idx is not None and 0 <= ord_idx < len(choice_pool):
        chosen = catalog_by_sku.get(choice_pool[ord_idx])
    elif any(k in folded for k in ("loai do", "mon do", "cai do", "loai nay", "mon nay", "lay luon", "chot loai do", "lay cai nay")) and len(choice_pool) == 1:
        chosen = catalog_by_sku.get(choice_pool[0])
    elif choice_pool or ctx.get("pending_oos_items"):
        chosen = _match_candidate_from_text(text, catalog, choice_pool)

    if chosen:
        inferred_qty = int(ctx.get("last_qty") or 0)
        m_num = re.search(r"\b(\d{1,5})\b", re.sub(r"\bhk\d{3}\b", " ", text, flags=re.IGNORECASE))
        if m_num:
            inferred_qty = int(m_num.group(1))
        if inferred_qty > 0:
            # Drop any previously pending OOS item from same group/pool so swap is clean
            oos_skus = {it["sku"] for it in (ctx.get("pending_oos_items") or [])}
            base_clean = [it for it in draft_items if it["sku"] not in oos_skus]
            chosen_item = {"sku": chosen["sku"], "quantity": inferred_qty, "product_name": chosen["product_name"], "unit": chosen["unit"]}
            merged_items, merged_ambig = _merge_draft_items(base_clean, [chosen_item], [], draft_ambig, replace_all=False)
            return _create_or_collect_zalo_order(
                workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                text=text, items=merged_items, dl_hours=dl_hours,
                notes=(pending_draft or {}).get("notes") or "", catalog=catalog, role=role, path=path,
                ai_used=ai_used, ai_model=ai_model, existing_draft=pending_draft,
                pending_clarify=merged_ambig, shortage_confirmed=False,
            )
        reply, alt_skus = _format_stock_inquiry_reply(chosen, catalog)
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
            {"intent": "CHECK_STOCK", "sku": chosen["sku"], "stock": chosen["stock"], "alt_skus": alt_skus, "ai_used": ai_used, "ai_model": ai_model, "role": role},
            reply, "", path=path,
        )

    return None


def _execute_ai_decision(
    ai_res: Dict,
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    text: str,
    catalog: List[Dict],
    orders: List[Dict],
    role: str,
    is_group: bool,
    has_bot_trigger: bool,
    path: Path,
    ctx: Optional[Dict] = None,
) -> Optional[Dict]:
    intent = str(ai_res.get("intent") or "").upper()
    ai_model = str(ai_res.get("_model") or DEFAULT_GROQ_MODEL)
    catalog_by_sku = {c["sku"]: c for c in catalog}

    if intent == "IGNORED":
        if is_group and not has_bot_trigger:
            return {"intent": "IGNORED", "bot_reply": "", "ignored": True}
        intent = "CHAT"

    if intent == "KPI_SUMMARY":
        allowed, deny_msg = ai_engine.check_rbac_intent("KPI_SUMMARY", role, None, zalo_user_id, sender_name)
        if not allowed:
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "RBAC_DENIED",
                {"intent": "RBAC_DENIED", "requested_intent": "KPI_SUMMARY", "ai_used": True, "ai_model": ai_model, "role": role},
                deny_msg, "", path=path,
            )
        reply = ai_engine.build_kpi_summary_reply(workspace_id, catalog, orders, path)
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "KPI_SUMMARY",
            {"intent": "KPI_SUMMARY", "ai_used": True, "ai_model": ai_model, "role": role},
            reply, "", path=path,
        )

    if intent == "CREATE_ORDER":
        merged_qty: Dict[str, int] = {}
        for raw_it in ai_res.get("items") or []:
            sku = str(raw_it.get("sku") or "").strip().upper()
            try:
                qty = int(raw_it.get("quantity") or 0)
            except (TypeError, ValueError):
                qty = 0
            if sku in catalog_by_sku and 0 < qty <= 100000:
                merged_qty[sku] = merged_qty.get(sku, 0) + qty

        if not merged_qty:
            existing_draft = store.get_zalo_order_draft(workspace_id, zalo_user_id, path=path)
            ctx_handled = _resolve_contextual_turn(
                workspace_id, sender_name, zalo_user_id, text, fold_vi(text), catalog, role, path,
                existing_draft, ctx, ai_used=True, ai_model=ai_model,
            )
            if ctx_handled is not None:
                return ctx_handled
            fallback_reply = (ai_res.get("reply_text") or "").strip()
            if not fallback_reply:
                matches = search_skus(text, catalog, limit=4)
                if matches:
                    hint = "; ".join(f"{m['sku']} ({m['product_name']}, còn {m['stock']} {m['unit']})" for m in matches)
                    fallback_reply = f"Dạ mình muốn đặt cụ thể mã nào và số lượng bao nhiêu ạ? Bên em có: {hint}."
                else:
                    fallback_reply = "Dạ mình nhắn rõ tên hàng hoặc mã SKU kèm số lượng giúp em để em lên đơn chính xác nha!"
            return store.log_zalo_message(
                workspace_id,
                sender_name,
                zalo_user_id,
                text,
                "CLARIFY",
                {"intent": "CLARIFY", "ai_used": True, "ai_model": ai_model, "guardrail": "empty_items", "role": role},
                fallback_reply,
                "",
                path=path,
            )

        items = [
            {
                "sku": sku,
                "quantity": qty,
                "product_name": catalog_by_sku[sku]["product_name"],
                "unit": catalog_by_sku[sku]["unit"],
            }
            for sku, qty in merged_qty.items()
        ]
        # Guardrail: merge/verify against deterministic clause parser & pending draft (prevents generic guesses & dropped SKUs)
        clean_for_items = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", text)
        rule_items, text_ambig = analyze_order_clauses(clean_for_items, catalog)
        existing_draft = store.get_zalo_order_draft(workspace_id, zalo_user_id, path=path)
        folded_t = fold_vi(text)
        is_replace = any(k in folded_t for k in ("don cua anh la", "don cua chi la", "don cua em la", "don cua toi la", "doi thanh", "lay lai"))
        ai_by_sku = {it["sku"]: dict(it) for it in items}
        has_slang_qty = bool(re.search(r"\b(?:chuc|ta|nua\s*ta|doi|cap)\b", folded_t))
        for ri in rule_items:
            if ri["sku"] not in ai_by_sku or has_slang_qty:
                ai_by_sku[ri["sku"]] = dict(ri)
        combined_items = list(ai_by_sku.values())
        if existing_draft:
            final_items, final_ambig = _merge_draft_items(
                existing_draft.get("items") or [],
                combined_items,
                text_ambig,
                existing_draft.get("pending_clarify") or [],
                replace_all=is_replace,
            )
        else:
            final_items, final_ambig = _merge_draft_items([], combined_items, text_ambig, [], replace_all=True)

        try:
            dl_hours = float(ai_res.get("deadline_hours") or 4.0)
        except (TypeError, ValueError):
            dl_hours = 4.0
        dl_hours = max(0.5, min(168.0, dl_hours))
        note_str = (ai_res.get("notes") or "").strip()
        return _create_or_collect_zalo_order(
            workspace_id=workspace_id,
            sender_name=sender_name,
            zalo_user_id=zalo_user_id,
            text=text,
            items=final_items,
            dl_hours=dl_hours,
            notes=note_str,
            catalog=catalog,
            role=role,
            path=path,
            extra_phone=str(ai_res.get("customer_phone") or "").strip(),
            extra_address=str(ai_res.get("delivery_address") or "").strip(),
            extra_recipient=str(ai_res.get("recipient_name") or "").strip(),
            ai_used=True,
            ai_model=ai_model,
            existing_draft=existing_draft,
            pending_clarify=final_ambig,
        )

    if intent == "CANCEL_ORDER":
        req_oid = str(ai_res.get("order_id") or "").strip().upper()
        search_pool = orders if role == "ADMIN" else _find_user_orders(orders, zalo_user_id, sender_name)
        target = None
        if req_oid:
            explicit = next((o for o in orders if o["id"].upper() == req_oid), None)
            if explicit:
                allowed, deny_msg = ai_engine.check_rbac_intent("CANCEL_ORDER", role, explicit, zalo_user_id, sender_name)
                if not allowed:
                    return store.log_zalo_message(
                        workspace_id, sender_name, zalo_user_id, text, "RBAC_DENIED",
                        {"intent": "RBAC_DENIED", "requested_intent": "CANCEL_ORDER", "order_id": explicit["id"], "ai_used": True, "ai_model": ai_model, "role": role},
                        deny_msg, "", path=path,
                    )
                target = explicit
        if not target:
            target = next((o for o in search_pool if o["status"] not in ("COMPLETED", "CANCELLED")), None)
        if not target:
            reply = "Dạ hiện em chưa thấy đơn hàng nào đang mở của anh/chị để hủy ạ."
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CANCEL_ORDER",
                {"intent": "CANCEL_ORDER", "cancelled": False, "ai_used": True, "ai_model": ai_model, "role": role},
                reply, "", path=path,
            )
        if target["status"] in ("PICKING", "STAGING", "COMPLETED"):
            stage_label = ORDER_STAGE_LABELS.get(target["status"], target["status"])
            reply = f"Dạ đơn {target['id']} hiện {stage_label} nên em không thể hủy tự động trên Zalo ạ. Anh/chị nhắn giúp nhân viên kho hỗ trợ trực tiếp nhé!"
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CANCEL_ORDER",
                {"intent": "CANCEL_ORDER", "order_id": target["id"], "cancelled": False, "status": target["status"], "ai_used": True, "ai_model": ai_model, "role": role},
                reply, target["id"], path=path,
            )
        if target["status"] == "CANCELLED":
            reply = f"Dạ đơn {target['id']} đã được hủy trước đó rồi ạ. Khi nào cần đặt lại anh/chị nhắn em nhé!"
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CANCEL_ORDER",
                {"intent": "CANCEL_ORDER", "order_id": target["id"], "cancelled": True, "ai_used": True, "ai_model": ai_model, "role": role},
                reply, target["id"], path=path,
            )
        store.update_order_status(workspace_id, target["id"], "CANCELLED", actor="system", path=path)
        items_desc = ", ".join(f"{l['requested_qty']} {l['unit']} {l['product_name']}" for l in target["lines"])
        reply = f"Dạ em đã hủy giúp anh/chị đơn {target['id']} ({items_desc}) rồi ạ. Khi nào cần đặt lại cứ nhắn em nhé!"
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "CANCEL_ORDER",
            {"intent": "CANCEL_ORDER", "order_id": target["id"], "cancelled": True, "ai_used": True, "ai_model": ai_model, "role": role},
            reply, target["id"], path=path,
        )

    if intent == "TRACK_ORDER":
        req_oid = str(ai_res.get("order_id") or "").strip().upper()
        user_orders = _find_user_orders(orders, zalo_user_id, sender_name)
        target = next((o for o in orders if req_oid and o["id"].upper() == req_oid), None)
        if target:
            allowed, deny_msg = ai_engine.check_rbac_intent("TRACK_ORDER", role, target, zalo_user_id, sender_name, message_text=text)
            if not allowed:
                return store.log_zalo_message(
                    workspace_id, sender_name, zalo_user_id, text, "RBAC_DENIED",
                    {"intent": "RBAC_DENIED", "requested_intent": "TRACK_ORDER", "order_id": target["id"], "ai_used": True, "ai_model": ai_model, "role": role},
                    deny_msg, "", path=path,
                )
        if not target:
            ph = ai_engine.extract_phone_from_text(text)
            if ph:
                target = next((o for o in orders if store.phone_matches(o.get("customer_phone", ""), ph)), None)
        if not target:
            target = _pick_user_track_target(user_orders)
        if not target:
            reply = "Dạ hiện chưa thấy đơn hàng nào của anh/chị trên hệ thống ạ. Anh/chị nhắn giúp em mã đơn (VD: DH-...) hoặc tên hàng + số lượng cần đặt để em hỗ trợ ngay nhé!"
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "TRACK_ORDER",
                {"intent": "TRACK_ORDER", "order_found": False, "ai_used": True, "ai_model": ai_model, "role": role},
                reply, "", path=path,
            )
        reply = _format_track_order_reply(target)
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "TRACK_ORDER",
            {"intent": "TRACK_ORDER", "order_id": target["id"], "status": target["status"], "deadline_at": target["deadline_at"], "ai_used": True, "ai_model": ai_model, "role": role},
            reply, target["id"], path=path,
        )

    if intent == "CHECK_STOCK":
        folded_cs = fold_vi(text)
        is_readonly_stock_q = any(
            k in folded_cs
            for k in ("con bao nhieu", "ton kho", "con hang", "kiem tra ton", "con khong", "tra ma", "danh muc", "co loai nao", "hsd", "han su dung")
        )
        if not is_readonly_stock_q:
            clean_cs = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", text)
            cs_items, cs_ambig = analyze_order_clauses(clean_cs, catalog)
            existing_draft = store.get_zalo_order_draft(workspace_id, zalo_user_id, path=path)
            if cs_items or cs_ambig:
                base_items = (existing_draft.get("items") or []) if existing_draft else []
                base_ambig = (existing_draft.get("pending_clarify") or []) if existing_draft else []
                final_items, final_ambig = _merge_draft_items(base_items, cs_items, cs_ambig, base_ambig, replace_all=False)
                return _create_or_collect_zalo_order(
                    workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                    text=text, items=final_items, dl_hours=extract_deadline_hours(text),
                    notes="", catalog=catalog, role=role, path=path,
                    ai_used=True, ai_model=ai_model, existing_draft=existing_draft, pending_clarify=final_ambig,
                )
            ctx_handled = _resolve_contextual_turn(
                workspace_id, sender_name, zalo_user_id, text, folded_cs, catalog, role, path,
                existing_draft, ctx, ai_used=True, ai_model=ai_model,
            )
            if ctx_handled is not None:
                return ctx_handled

        cand_skus = [str(s).strip().upper() for s in (ai_res.get("skus") or []) if str(s).strip().upper() in catalog_by_sku]
        if not cand_skus:
            cand_skus = [str(it.get("sku") or "").strip().upper() for it in (ai_res.get("items") or []) if str(it.get("sku") or "").strip().upper() in catalog_by_sku]
        if len(cand_skus) == 1:
            prod = catalog_by_sku[cand_skus[0]]
            reply, alt_skus = _format_stock_inquiry_reply(prod, catalog)
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
                {"intent": "CHECK_STOCK", "sku": prod["sku"], "stock": prod["stock"], "alt_skus": alt_skus, "ai_used": True, "ai_model": ai_model, "role": role},
                reply, "", path=path,
            )
        if cand_skus:
            prods = [catalog_by_sku[s] for s in cand_skus[:5]]
            reply = f"Dạ em gửi anh/chị tồn kho hiện tại:\n{_format_sku_bullet_lines(prods)}\n\nAnh/chị muốn lấy loại nào nhắn tên kèm số lượng giúp em nhé!"
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
                {"intent": "CHECK_STOCK", "matches": [p["sku"] for p in prods], "ai_used": True, "ai_model": ai_model, "role": role},
                reply, "", path=path,
            )
        matches = search_skus(text, catalog, limit=4)
        if matches:
            reply = f"Dạ em tìm thấy các sản phẩm phù hợp:\n{_format_sku_bullet_lines(matches)}\n\nAnh/chị muốn kiểm tra hay đặt loại nào ạ?"
            return store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
                {"intent": "CHECK_STOCK", "matches": [m["sku"] for m in matches], "ai_used": True, "ai_model": ai_model, "role": role},
                reply, "", path=path,
            )
        if ctx and ctx.get("focus_skus"):
            prod = catalog_by_sku.get(ctx["focus_skus"][0])
            if prod:
                reply, alt_skus = _format_stock_inquiry_reply(prod, catalog)
                return store.log_zalo_message(
                    workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
                    {"intent": "CHECK_STOCK", "sku": prod["sku"], "stock": prod["stock"], "alt_skus": alt_skus, "ai_used": True, "ai_model": ai_model, "role": role},
                    reply, "", path=path,
                )
        reply = (ai_res.get("reply_text") or "").strip() or "Dạ anh/chị nhắn rõ tên mặt hàng hoặc mã sản phẩm (VD: sữa tươi, gạo ST25, HK051) để em kiểm tra tồn kho ngay nhé!"
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
            {"intent": "CHECK_STOCK", "sku": None, "ai_used": True, "ai_model": ai_model, "role": role},
            reply, "", path=path,
        )

    if intent == "LOOKUP_SKU":
        cand_skus = [str(s).strip().upper() for s in (ai_res.get("skus") or []) if str(s).strip().upper() in catalog_by_sku]
        prods = [catalog_by_sku[s] for s in cand_skus[:6]] if cand_skus else search_skus(text, catalog, limit=6)
        if prods:
            reply = f"Dạ bên em hiện có các sản phẩm:\n{_format_sku_bullet_lines(prods)}\n\nAnh/chị muốn đặt loại nào nhắn kèm số lượng giúp em nha!"
        else:
            reply = (ai_res.get("reply_text") or "").strip() or "Dạ mặt hàng này hiện chưa có trong kho bên em ạ. Anh/chị có thể hỏi thử gạo, sữa, mì, cà phê hoặc gia vị nhé!"
        return store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "LOOKUP_SKU",
            {"intent": "LOOKUP_SKU", "matches": [m["sku"] for m in prods], "ai_used": True, "ai_model": ai_model, "role": role},
            reply, "", path=path,
        )

    if intent in ("CLARIFY", "CHAT"):
        if str(ai_res.get("notes") or "").strip().upper() == "HANDOFF":
            return _escalate_to_human(
                workspace_id, sender_name, zalo_user_id, text,
                "Yêu cầu phức tạp / đơn sỉ cần nhân viên kiểm tra", role, path,
                ai_used=True, ai_model=ai_model,
            )
        folded_clar = fold_vi(text)
        if any(k in folded_clar for k in ("con bao nhieu", "ton kho", "con hang", "kiem tra ton", "con khong")):
            matched_p = match_sku(text, catalog)
            if not matched_p and ctx and ctx.get("focus_skus"):
                matched_p = catalog_by_sku.get(ctx["focus_skus"][0])
            if matched_p:
                reply, alt_skus = _format_stock_inquiry_reply(matched_p, catalog)
                return store.log_zalo_message(
                    workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK",
                    {"intent": "CHECK_STOCK", "sku": matched_p["sku"], "stock": matched_p["stock"], "alt_skus": alt_skus, "ai_used": True, "ai_model": ai_model, "role": role},
                    reply, "", path=path,
                )
        clean_for_items = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", text)
        rule_items, text_ambig = analyze_order_clauses(clean_for_items, catalog)
        existing_draft = store.get_zalo_order_draft(workspace_id, zalo_user_id, path=path)
        if text_ambig or (rule_items and not text_ambig):
            base_items = (existing_draft.get("items") or []) if existing_draft else []
            base_ambig = (existing_draft.get("pending_clarify") or []) if existing_draft else []
            final_items, final_ambig = _merge_draft_items(base_items, rule_items, text_ambig, base_ambig, replace_all=False)
            return _create_or_collect_zalo_order(
                workspace_id=workspace_id,
                sender_name=sender_name,
                zalo_user_id=zalo_user_id,
                text=text,
                items=final_items,
                dl_hours=extract_deadline_hours(text),
                notes="",
                catalog=catalog,
                role=role,
                path=path,
                ai_used=True,
                ai_model=ai_model,
                existing_draft=existing_draft,
                pending_clarify=final_ambig,
            )
        ctx_handled = _resolve_contextual_turn(
            workspace_id, sender_name, zalo_user_id, text, folded_clar, catalog, role, path,
            existing_draft, ctx, ai_used=True, ai_model=ai_model,
        )
        if ctx_handled is not None:
            return ctx_handled

    if intent in ("CLARIFY", "HELP", "CHAT"):
        reply = (ai_res.get("reply_text") or "").strip()
        if not reply:
            reply = _help_reply(sender_name)
        return store.log_zalo_message(
            workspace_id,
            sender_name,
            zalo_user_id,
            text,
            intent,
            {"intent": intent, "ai_used": True, "ai_model": ai_model, "role": role},
            reply,
            "",
            path=path,
        )

    return None


def _handle_rule_based(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    raw_message_text: str,
    text: str,
    catalog: List[Dict],
    orders: List[Dict],
    path: Path,
    is_group: bool,
    role: str = "CUSTOMER",
    ctx: Optional[Dict] = None,
) -> Dict:
    folded = fold_vi(text)

    # 0. Greeting / Help command (/start, /help, xin chao, huong dan)
    if folded in ("/start", "/help", "help", "start", "huong dan", "xin chao", "chao", "chao shop", "chao bot", "hi", "hello") or folded.startswith("/help"):
        reply = _help_reply(sender_name)
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "HELP", {"intent": "HELP", "role": role}, reply, "", path=path)

    # 1. Check order status / progress / deadline inquiry
    order_match = re.search(r"\bDH-[A-Z0-9-]+\b", text.upper())
    if order_match or any(k in folded for k in ["tien do", "trang thai", "bao gio", "den dau", "xong chua", "deadline", "don cua"]):
        target = None
        if order_match:
            oid = order_match.group(0)
            target = next((o for o in orders if o["id"] == oid), None)
            if target:
                allowed, deny_msg = ai_engine.check_rbac_intent("TRACK_ORDER", role, target, zalo_user_id, sender_name, message_text=text)
                if not allowed:
                    return store.log_zalo_message(
                        workspace_id, sender_name, zalo_user_id, text, "RBAC_DENIED",
                        {"intent": "RBAC_DENIED", "requested_intent": "TRACK_ORDER", "order_id": target["id"], "role": role},
                        deny_msg, "", path=path,
                    )
        if not target:
            ph = ai_engine.extract_phone_from_text(text)
            if ph:
                target = next((o for o in orders if store.phone_matches(o.get("customer_phone", ""), ph)), None)
        if not target:
            target = _pick_user_track_target(_find_user_orders(orders, zalo_user_id, sender_name))
        if not target:
            reply = "Dạ hiện chưa thấy đơn hàng nào của anh/chị trên hệ thống ạ. Anh/chị nhắn lại mã đơn (VD: DH-...) hoặc gửi tên hàng + số lượng để em hỗ trợ ngay nhé!"
            parsed = {"intent": "TRACK_ORDER", "order_found": False, "role": role}
            return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "TRACK_ORDER", parsed, reply, "", path=path)

        reply = _format_track_order_reply(target)
        parsed = {"intent": "TRACK_ORDER", "order_id": target["id"], "status": target["status"], "deadline_at": target["deadline_at"], "role": role}
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "TRACK_ORDER", parsed, reply, target["id"], path=path)

    # 2. Explicit SKU / catalog lookup ("tra mã", "có loại nào", "tìm", "danh mục")
    if any(k in folded for k in ["tra ma", "tim ma", "ma san pham", "danh muc", "co loai nao", "co nhung gi", "mat hang nao", "co ban"]):
        matches = search_skus(text, catalog, limit=6)
        if matches:
            reply = f"Dạ bên em hiện có các sản phẩm phù hợp:\n{_format_sku_bullet_lines(matches)}\n\nAnh/chị muốn đặt loại nào nhắn kèm số lượng giúp em nha!"
            parsed = {"intent": "LOOKUP_SKU", "matches": [m["sku"] for m in matches], "role": role}
        else:
            reply = "Dạ mặt hàng này hiện chưa có trong kho bên em ạ. Anh/chị có thể hỏi thử gạo, sữa, mì, cà phê hoặc gia vị nhé!"
            parsed = {"intent": "LOOKUP_SKU", "matches": [], "role": role}
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "LOOKUP_SKU", parsed, reply, "", path=path)

    # 3. Stock inquiry for a specific item
    if any(k in folded for k in ["con bao nhieu", "ton kho", "con hang", "kiem tra ton", "con khong"]):
        prod = match_sku(text, catalog)
        if not prod and ctx and ctx.get("focus_skus"):
            catalog_by_sku = {c["sku"]: c for c in catalog}
            prod = catalog_by_sku.get(ctx["focus_skus"][0])
        if prod:
            reply, alt_skus = _format_stock_inquiry_reply(prod, catalog)
            parsed = {"intent": "CHECK_STOCK", "sku": prod["sku"], "stock": prod["stock"], "alt_skus": alt_skus, "role": role}
        else:
            matches = search_skus(text, catalog, limit=4)
            if matches:
                reply = f"Dạ em tìm thấy các sản phẩm gần giống:\n{_format_sku_bullet_lines(matches)}\n\nAnh/chị muốn kiểm tra cụ thể loại nào ạ?"
                parsed = {"intent": "CHECK_STOCK", "matches": [m["sku"] for m in matches], "role": role}
            else:
                if ctx and ctx.get("prev_was_confused"):
                    return _escalate_to_human(
                        workspace_id, sender_name, zalo_user_id, text,
                        "Bot chưa hiểu rõ hoặc chưa tìm thấy sản phẩm qua 2 lượt", role, path,
                        ai_used=False, ai_model="",
                    )
                reply = "Dạ anh/chị nhắn rõ tên mặt hàng hoặc mã sản phẩm (VD: sữa tươi, gạo ST25, HK051) để em kiểm tra tồn kho giúp mình nhé!"
                parsed = {"intent": "CHECK_STOCK", "sku": None, "role": role}
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "CHECK_STOCK", parsed, reply, "", path=path)

    # 4. Order creation via natural language (with ambiguity & stock guardrails)
    clean_for_items = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", text)
    items, ambig_groups = analyze_order_clauses(clean_for_items, catalog)
    if items or ambig_groups:
        dl_hours = extract_deadline_hours(text)
        existing_draft = store.get_zalo_order_draft(workspace_id, zalo_user_id, path=path)
        is_replace = any(k in folded for k in ("don cua anh la", "don cua chi la", "don cua em la", "don cua toi la", "doi thanh", "lay lai"))
        final_items, final_ambig = _merge_draft_items(
            (existing_draft.get("items") or []) if existing_draft else [],
            items,
            ambig_groups,
            (existing_draft.get("pending_clarify") or []) if existing_draft else [],
            replace_all=is_replace,
        )
        return _create_or_collect_zalo_order(
            workspace_id=workspace_id,
            sender_name=sender_name,
            zalo_user_id=zalo_user_id,
            text=text,
            items=final_items,
            dl_hours=dl_hours,
            notes="",
            catalog=catalog,
            role=role,
            path=path,
            ai_used=False,
            existing_draft=existing_draft,
            pending_clarify=final_ambig,
        )

    # 4b. Contextual resolution fallback (e.g. "cho anh 10 túi", "loại đầu", "Chờ nhập")
    existing_draft = store.get_zalo_order_draft(workspace_id, zalo_user_id, path=path)
    ctx_fb = _resolve_contextual_turn(
        workspace_id, sender_name, zalo_user_id, text, folded, catalog, role, path,
        existing_draft, ctx, ai_used=False, ai_model="",
    )
    if ctx_fb is not None:
        return ctx_fb

    # 5. If user typed just a product keyword without an explicit leading quantity
    allow_implicit_lookup = (not is_group) or _is_explicit_bot_trigger(raw_message_text, folded)
    has_qty_prefix = bool(re.search(r"(?:^|[,;\n])\s*\d+\s+", text))
    matches = search_skus(text, catalog, limit=5) if (allow_implicit_lookup and len(folded) >= 2 and not has_qty_prefix) else []
    if matches:
        reply = f"Dạ bên em hiện có:\n{_format_sku_bullet_lines(matches)}\n\nAnh/chị muốn lấy loại nào nhắn kèm số lượng giúp em (VD: 5 {matches[0]['unit']} {matches[0]['sku']}) để em kiểm kho và lên đơn nhé!"
        return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "LOOKUP_SKU", {"intent": "LOOKUP_SKU", "matches": [m["sku"] for m in matches], "role": role}, reply, "", path=path)

    # 6. Warm natural fallback (skip spamming unrelated chatter in group chats unless mentioned)
    if is_group and not _is_explicit_bot_trigger(raw_message_text, folded):
        return {"intent": "IGNORED", "bot_reply": "", "ignored": True}

    if ctx and ctx.get("prev_was_confused"):
        return _escalate_to_human(
            workspace_id, sender_name, zalo_user_id, text,
            "Bot chưa hiểu rõ yêu cầu qua 2 lượt liên tiếp", role, path,
            ai_used=False, ai_model="",
        )

    reply = (
        "Dạ em chưa rõ mặt hàng hoặc số lượng anh/chị cần đặt ạ. "
        "Anh/chị nhắn tên hàng + số lượng (VD: '5 hộp sữa tươi 1L, 10 gói mì gà') hoặc hỏi nhóm hàng cần tìm để em kiểm tra ngay nhé!"
    )
    return store.log_zalo_message(workspace_id, sender_name, zalo_user_id, text, "UNKNOWN", {"intent": "UNKNOWN", "role": role}, reply, "", path=path)


def handle_zalo_message(
    workspace_id: str,
    sender_name: str,
    zalo_user_id: str,
    message_text: str,
    path: Path = store.DEFAULT_DB,
    is_group: bool = False,
    verified_session_role: str = "",
    model_override: str = "",
    bypass_cache: bool = False,
    bypass_router: bool = False,
) -> Dict:
    t0 = time.monotonic()
    text = (message_text or "").strip()
    if not text:
        raise ValueError("Nội dung tin nhắn Zalo không được trống.")

    # Clean leading @Bot mention in group chats (e.g. "@BatchFlow Bot 5 sữa tươi 1L")
    cleaned = re.sub(r"^@(?:bot\s+kho\s+v[aậ]n\s*(?:wms)?|bot\.?[a-z0-9_]*)\s*[:,]?\s*", "", text, flags=re.IGNORECASE).strip()
    if cleaned:
        text = cleaned

    catalog = store.inventory(workspace_id, path=path)
    orders = store.list_orders(workspace_id, path=path)
    folded = fold_vi(text)
    has_bot_trigger = _is_explicit_bot_trigger(message_text, folded)

    pending_draft = store.get_zalo_order_draft(workspace_id, zalo_user_id, path=path)

    # Skip calling AI/telemetry for obvious non-triggered casual group chatter
    if is_group and not has_bot_trigger and not re.search(r"\d|\bhk\d{3}\b|\bdh-", folded):
        draft_reply_kw = bool(
            pending_draft
            and any(k in folded for k in ["tai kho", "nhan tai", "dia chi", "giao", "sdt", "nguoi nhan", "huy", "thoi", "bo qua"])
        )
        if not draft_reply_kw and not search_skus(text, catalog, limit=1) and not any(
            k in folded for k in ["chuc", "ta ", "dat", "don", "ton", "con khong", "huy", "tra ma", "danh muc", "kpi", "bao cao"]
        ):
            return {"intent": "IGNORED", "bot_reply": "", "ignored": True}

    role = ai_engine.resolve_caller_role(workspace_id, zalo_user_id, sender_name, verified_session_role, path=path)
    ws_info = store.workspace_info(workspace_id, path=path)
    revision = int(ws_info.get("revision") or 1)
    settings = store.get_ai_settings(workspace_id, path=path)

    # 1. Prompt Injection Shield (always runs first, even before router/cache/LLM)
    is_inj, inj_reason = ai_engine.detect_prompt_injection(text, sender_name)
    if is_inj:
        reply = (
            "Dạ em chỉ hỗ trợ đặt hàng, kiểm tra tồn kho và theo dõi tiến độ đơn thôi ạ. "
            "Anh/chị cần mua sản phẩm nào hoặc kiểm tra mã đơn nào cứ nhắn em hỗ trợ nha!"
        )
        logged = store.log_zalo_message(
            workspace_id, sender_name, zalo_user_id, text, "BLOCKED",
            {"intent": "BLOCKED", "injection_blocked": True, "reason": inj_reason, "route": "INJECTION_BLOCKED", "role": role},
            reply, "", path=path,
        )
        store.log_ai_telemetry(
            workspace_id, zalo_user_id, role, "INJECTION_BLOCKED", "BLOCKED",
            latency_ms=int((time.monotonic() - t0) * 1000), injection_blocked=True, error=inj_reason, path=path,
        )
        return logged

    # 1b. Self-service 6-digit Zalo account linking (e.g. "LK-482910" or "/lienket 482910")
    link_m = re.match(r"^(?:(?:/lienket|/link)\s+)?(LK-\d{6})\s*$|^(?:/lienket|/link)\s+(\d{6})\s*$", text.strip(), re.IGNORECASE)
    if link_m and not is_group:
        raw_code = link_m.group(1) or link_m.group(2) or ""
        link_res = store.consume_zalo_link_code(workspace_id, raw_code, zalo_user_id, sender_name, path=path)
        if link_res.get("ok"):
            role_txt = {"admin": "Quản lý kho (Admin)", "staff": "Nhân viên kho (Staff)", "viewer": "Giám sát"}.get(
                link_res["role"], link_res["role"]
            )
            reply = (
                f"Dạ liên kết thành công!\n"
                f"Tài khoản @{link_res['username']} ({link_res['full_name']} · {role_txt}) đã được gắn với Zalo này.\n"
                f"Từ giờ anh/chị sẽ nhận thông báo khi được phân công đơn hàng và có thể tra cứu tồn kho / KPI trực tiếp tại đây ạ!"
            )
            logged = store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "LINK_ZALO",
                {"intent": "LINK_ZALO", "ok": True, "username": link_res["username"], "route": "ROUTER_FAST", "role": link_res["role"].upper()},
                reply, "", path=path,
            )
        else:
            reply = (
                f"Dạ {link_res.get('error', 'mã liên kết không hợp lệ')}.\n"
                f"Anh/chị vào mục Hồ sơ trên web bấm 'Lấy mã liên kết Zalo' mới (hiệu lực 10 phút) rồi gửi lại em nhé!"
            )
            logged = store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "LINK_ZALO",
                {"intent": "LINK_ZALO", "ok": False, "route": "ROUTER_FAST", "role": role},
                reply, "", path=path,
            )
        store.log_ai_telemetry(
            workspace_id, zalo_user_id, role, "ROUTER_FAST", "LINK_ZALO",
            latency_ms=int((time.monotonic() - t0) * 1000), path=path,
        )
        return logged

    # 1c. Per-thread Human Handoff Lock (ONLY pauses bot for THIS zalo_user_id; never affects other customers!)
    active_handoff = store.get_zalo_handoff(workspace_id, zalo_user_id, path=path)
    if active_handoff:
        if folded in ("/bot", "/start", "/help", "bat lai bot", "goi bot", "bot oi"):
            store.resolve_zalo_handoff(workspace_id, zalo_user_id, actor=sender_name or zalo_user_id, path=path)
        else:
            if is_group and not has_bot_trigger:
                return {"intent": "IGNORED", "bot_reply": "", "ignored": True}
            reason = active_handoff.get("reason") or "Đang chờ nhân viên xử lý"
            store.set_zalo_handoff(workspace_id, zalo_user_id, sender_name, reason, text, path=path)
            _notify_staff_for_handoff(workspace_id, sender_name, zalo_user_id, f"Khách nhắn thêm ({reason})", text, path)
            logged = store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "HANDOFF_WAIT",
                {"intent": "HANDOFF_WAIT", "handoff": True, "silent": True, "reason": reason, "route": "HANDOFF_PAUSED", "role": role},
                "", "", path=path,
            )
            store.log_ai_telemetry(
                workspace_id, zalo_user_id, role, "HANDOFF_PAUSED", "HANDOFF_WAIT",
                latency_ms=int((time.monotonic() - t0) * 1000), path=path,
            )
            return logged

    # 2. Zero-token Fast Router (greetings, RBAC KPIs, catalog stats, exact DH- tracking, pure SKU code)
    if not bypass_router:
        routed = _route_fast_path(workspace_id, sender_name, zalo_user_id, text, folded, catalog, orders, role, path)
        if routed is not None:
            r_intent = routed.get("intent", "ROUTER_FAST")
            r_route = "RBAC_DENIED" if r_intent == "RBAC_DENIED" else "ROUTER_FAST"
            store.log_ai_telemetry(
                workspace_id, zalo_user_id, role, r_route, r_intent,
                latency_ms=int((time.monotonic() - t0) * 1000), path=path,
            )
            return routed

    # 2a. Escalate large wholesale / SKU-range / B2B / complaint / explicit human requests cleanly BEFORE Groq or parsing
    handoff_reason = _detect_human_handoff_reason(text, folded)
    if handoff_reason:
        store.clear_zalo_order_draft(workspace_id, zalo_user_id, path=path)
        logged = _escalate_to_human(workspace_id, sender_name, zalo_user_id, text, handoff_reason, role, path)
        store.log_ai_telemetry(
            workspace_id, zalo_user_id, role, "HANDOFF_HUMAN", "HANDOFF_HUMAN",
            latency_ms=int((time.monotonic() - t0) * 1000), path=path,
        )
        return logged

    # 2b. Continue pending Zalo order draft (disambiguation, shortage decision, item edits, or customer phone/address)
    if pending_draft and (pending_draft.get("items") or pending_draft.get("pending_clarify")):
        clean_for_items = re.sub(r"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)", " ", text)
        new_items, new_ambig = analyze_order_clauses(clean_for_items, catalog)
        has_dh = bool(re.search(r"\bDH-[A-Z0-9-]+\b", text.upper()))
        is_readonly_q = any(
            k in folded
            for k in ("con bao nhieu", "ton kho", "con hang", "kiem tra ton", "con khong", "tra ma", "danh muc", "co loai nao", "tien do", "trang thai", "xong chua")
        )
        if not has_dh and (
            folded in ("huy", "huy don", "huy gio", "huy don nhap", "thoi", "khong dat nua", "bo qua")
            or ("huy" in folded and not new_items and not new_ambig and not ai_engine.extract_full_phone_from_text(text))
        ):
            store.clear_zalo_order_draft(workspace_id, zalo_user_id, path=path)
            reply = "Dạ em đã hủy giỏ hàng tạm chưa đẩy lên hệ thống kho ạ. Khi nào cần đặt lại anh/chị nhắn em nhé!"
            logged = store.log_zalo_message(
                workspace_id, sender_name, zalo_user_id, text, "CANCEL_DRAFT",
                {"intent": "CANCEL_DRAFT", "route": "ORDER_DRAFT", "role": role}, reply, "", path=path,
            )
            store.log_ai_telemetry(
                workspace_id, zalo_user_id, role, "ORDER_DRAFT", "CANCEL_DRAFT",
                latency_ms=int((time.monotonic() - t0) * 1000), path=path,
            )
            return logged

        if not is_readonly_q:
            catalog_by_sku = {c["sku"]: c for c in catalog}
            cur_items = list(pending_draft.get("items") or [])
            cur_ambig = list(pending_draft.get("pending_clarify") or [])
            cur_shortage_ok = bool(pending_draft.get("shortage_confirmed"))

            # Handle shortage confirmation / cap-to-available replies when items exist and no pending ambiguity
            if cur_items and not cur_ambig:
                _, _, cur_shortages = _stock_checked_lines(cur_items, catalog_by_sku)
                if cur_shortages and not cur_shortage_ok:
                    if any(k in folded for k in ("lay phan con", "lay so con", "lay toi da", "lay duoc nhieu lay", "lay san", "giam ve", "lay con")):
                        adjusted = []
                        for it in cur_items:
                            avail = int(catalog_by_sku.get(it["sku"], {}).get("stock", 0))
                            if avail > 0:
                                adjusted.append({**it, "quantity": min(int(it["quantity"]), avail)})
                        res = _create_or_collect_zalo_order(
                            workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                            text=text, items=adjusted, dl_hours=float(pending_draft.get("deadline_hours") or 4.0),
                            notes=pending_draft.get("notes") or "", catalog=catalog, role=role, path=path,
                            existing_draft=pending_draft, pending_clarify=[], shortage_confirmed=True,
                        )
                        store.log_ai_telemetry(workspace_id, zalo_user_id, role, "ORDER_DRAFT", res.get("intent", "COLLECT_INFO"), latency_ms=int((time.monotonic() - t0) * 1000), path=path)
                        return res
                    if any(k in folded for k in ("van dat", "van lay", "dat du", "cu dat", "dong y", "ok", "oke", "xac nhan")):
                        res = _create_or_collect_zalo_order(
                            workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                            text=text, items=cur_items, dl_hours=float(pending_draft.get("deadline_hours") or 4.0),
                            notes=pending_draft.get("notes") or "", catalog=catalog, role=role, path=path,
                            existing_draft=pending_draft, pending_clarify=[], shortage_confirmed=True,
                        )
                        store.log_ai_telemetry(workspace_id, zalo_user_id, role, "ORDER_DRAFT", res.get("intent", "COLLECT_INFO"), latency_ms=int((time.monotonic() - t0) * 1000), path=path)
                        return res

            # Handle full-order replacement ("đơn của anh là 10 cà phê hòa tan, 5 gạo st25") or subtype pick ("anh dùng gạo st25")
            is_replace = any(k in folded for k in ("don cua anh la", "don cua chi la", "don cua em la", "don cua toi la", "doi thanh", "lay lai"))
            if is_replace and (new_items or new_ambig):
                merged_items, merged_ambig = _merge_draft_items(cur_items, new_items, new_ambig, cur_ambig, replace_all=True)
                res = _create_or_collect_zalo_order(
                    workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                    text=text, items=merged_items, dl_hours=float(pending_draft.get("deadline_hours") or 4.0),
                    notes=pending_draft.get("notes") or "", catalog=catalog, role=role, path=path,
                    existing_draft=pending_draft, pending_clarify=merged_ambig, shortage_confirmed=False,
                )
                store.log_ai_telemetry(workspace_id, zalo_user_id, role, "ORDER_DRAFT", res.get("intent", "COLLECT_INFO"), latency_ms=int((time.monotonic() - t0) * 1000), path=path)
                return res

            # Confirm returning customer's saved contact via "Ok" / "Giữ nguyên"
            if cur_items and not cur_ambig and _is_keep_contact_confirm(folded):
                prior_c = _find_prior_zalo_contact(orders, zalo_user_id)
                if prior_c and not (pending_draft.get("customer_phone") and pending_draft.get("delivery_address")):
                    res = _create_or_collect_zalo_order(
                        workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                        text=text, items=cur_items, dl_hours=float(pending_draft.get("deadline_hours") or 4.0),
                        notes=pending_draft.get("notes") or "", catalog=catalog, role=role, path=path,
                        extra_phone=prior_c["customer_phone"],
                        extra_address=prior_c["delivery_address"],
                        extra_recipient=prior_c["customer_name"],
                        existing_draft=pending_draft, pending_clarify=[], shortage_confirmed=cur_shortage_ok,
                    )
                    store.log_ai_telemetry(workspace_id, zalo_user_id, role, "ORDER_DRAFT", res.get("intent", "CREATE_ORDER"), latency_ms=int((time.monotonic() - t0) * 1000), path=path)
                    return res

            # Subtype choice or ordinal without explicit quantity (e.g. "sữa tươi nhé", "loại đầu", "cái thứ 2")
            if not new_items and not new_ambig:
                ord_i = _extract_ordinal_index(folded)
                chosen = None
                if ord_i is not None and cur_ambig:
                    flat_ambig_skus = [s for amb in cur_ambig for s in (amb.get("skus") or [])]
                    if 0 <= ord_i < len(flat_ambig_skus):
                        chosen = catalog_by_sku.get(flat_ambig_skus[ord_i])
                if not chosen:
                    chosen = _extract_subtype_choice(text, catalog)
                if chosen:
                    grp = _sku_group(chosen["sku"])
                    inferred_qty = 0
                    if grp and any(a["group"] == grp for a in cur_ambig):
                        inferred_qty = int(next((a["quantity"] for a in cur_ambig if a["group"] == grp), 0))
                    elif grp:
                        inferred_qty = int(next((it["quantity"] for it in cur_items if _sku_group(it["sku"]) == grp), 0))
                    if inferred_qty <= 0 and len(cur_ambig) == 1 and not grp:
                        inferred_qty = int(cur_ambig[0].get("quantity") or 0)
                    if inferred_qty > 0:
                        chosen_item = {"sku": chosen["sku"], "quantity": inferred_qty, "product_name": chosen["product_name"], "unit": chosen["unit"]}
                        merged_items, merged_ambig = _merge_draft_items(cur_items, [chosen_item], [], cur_ambig, replace_all=False)
                        res = _create_or_collect_zalo_order(
                            workspace_id=workspace_id, sender_name=sender_name, zalo_user_id=zalo_user_id,
                            text=text, items=merged_items, dl_hours=float(pending_draft.get("deadline_hours") or 4.0),
                            notes=pending_draft.get("notes") or "", catalog=catalog, role=role, path=path,
                            existing_draft=pending_draft, pending_clarify=merged_ambig, shortage_confirmed=False,
                        )
                        store.log_ai_telemetry(workspace_id, zalo_user_id, role, "ORDER_DRAFT", res.get("intent", "COLLECT_INFO"), latency_ms=int((time.monotonic() - t0) * 1000), path=path)
                        return res

            explicit_info = ai_engine.extract_delivery_info(text, allow_bare_address=False)
            bare_info = ai_engine.extract_delivery_info(text, allow_bare_address=True)
            is_contact_turn = bool(
                not cur_ambig
                and (
                    bare_info["phone"]
                    or explicit_info["address"]
                    or bare_info["recipient_name"]
                    or (pending_draft.get("customer_phone") and bare_info["address"] and not new_items and not new_ambig)
                    or (bare_info["address"] and not new_items and not new_ambig and not search_skus(clean_for_items, catalog, limit=1))
                )
            )
            if is_contact_turn:
                merged_items, merged_ambig = _merge_draft_items(cur_items, new_items, new_ambig, cur_ambig, replace_all=False)
                res = _create_or_collect_zalo_order(
                    workspace_id=workspace_id,
                    sender_name=sender_name,
                    zalo_user_id=zalo_user_id,
                    text=text,
                    items=merged_items,
                    dl_hours=float(pending_draft.get("deadline_hours") or 4.0),
                    notes=pending_draft.get("notes") or "",
                    catalog=catalog,
                    role=role,
                    path=path,
                    existing_draft=pending_draft,
                    allow_bare_address=True,
                    pending_clarify=merged_ambig,
                )
                store.log_ai_telemetry(
                    workspace_id, zalo_user_id, role, "ORDER_DRAFT", res.get("intent", "COLLECT_INFO"),
                    latency_ms=int((time.monotonic() - t0) * 1000), path=path,
                )
                return res

    # Load recent thread for multi-turn context & clarify detection
    all_msgs = store.list_zalo_messages(workspace_id, path=path)
    recent_thread = [
        m for m in all_msgs
        if m.get("zalo_user_id") == zalo_user_id and m.get("intent") not in ("IGNORED", "BLOCKED")
    ][:8]
    last_turn_was_clarify = bool(recent_thread and recent_thread[0].get("intent") in ("CLARIFY", "COLLECT_INFO"))
    recent_thread.reverse()
    catalog_by_sku = {c["sku"]: c for c in catalog}
    ctx = _extract_recent_chat_context(recent_thread, catalog_by_sku, pending_draft, orders, zalo_user_id)
    is_contextual_msg = _is_contextual_anaphoric_message(text, folded, catalog)

    # 2c. Deterministic Multi-Turn Context Resolver (short replies like "cho anh 10 túi", "loại đầu", "Chờ nhập", "còn bao nhiêu?")
    ctx_resolved = _resolve_contextual_turn(
        workspace_id, sender_name, zalo_user_id, text, folded, catalog, role, path,
        pending_draft, ctx, ai_used=False, ai_model="",
    )
    if ctx_resolved is not None:
        store.log_ai_telemetry(
            workspace_id, zalo_user_id, role, "CONTEXT_RESOLVER", ctx_resolved.get("intent", "CLARIFY"),
            latency_ms=int((time.monotonic() - t0) * 1000), path=path,
        )
        return ctx_resolved

    # 3. Revision-bound TTL Cache for repeated read-only questions (skip if continuing a CLARIFY/contextual turn)
    cache_ttl = int(settings.get("cache_ttl_sec") if settings.get("cache_ttl_sec") is not None else 300)
    cache_key = ai_engine.build_cache_key(workspace_id, role, revision, text)
    if not bypass_cache and cache_ttl > 0 and not last_turn_was_clarify and not is_contextual_msg:
        cached = store.get_ai_cache(workspace_id, cache_key, revision, path=path)
        if cached:
            try:
                c_obj = json.loads(cached["response_json"])
                c_parsed = dict(c_obj.get("parsed") or {})
                c_parsed["cache_hit"] = True
                c_parsed["route"] = "CACHE_HIT"
                c_intent = c_obj.get("intent") or cached["intent"]
                logged = store.log_zalo_message(
                    workspace_id, sender_name, zalo_user_id, text, c_intent, c_parsed, c_obj.get("reply_text") or "", "", path=path,
                )
                store.log_ai_telemetry(
                    workspace_id, zalo_user_id, role, "CACHE_HIT", c_intent,
                    model=c_parsed.get("ai_model", ""), latency_ms=int((time.monotonic() - t0) * 1000),
                    cache_hit=True, path=path,
                )
                return logged
            except Exception:
                pass

    # 4. RAG + System Prompt + RBAC + Groq LLM
    if (os.environ.get("GROQ_API_KEY") or "").strip():
        msgs, rag_docs_count = _build_groq_messages(
            workspace_id, sender_name, zalo_user_id, text, catalog, orders, role, is_group, has_bot_trigger, settings, recent_thread, path, ctx=ctx
        )
        raw_res = call_groq_structured(msgs, model=model_override)
        if isinstance(raw_res, tuple):
            ai_res, usage, ai_err = raw_res
        else:
            ai_res, usage, ai_err = raw_res, {}, ("" if raw_res else "fallback")

        if ai_res:
            handled = _execute_ai_decision(
                ai_res, workspace_id, sender_name, zalo_user_id, text, catalog, orders, role, is_group, has_bot_trigger, path, ctx=ctx
            )
            if handled is not None:
                h_intent = handled.get("intent", "UNKNOWN")
                if h_intent == "IGNORED":
                    return handled
                h_route = "RBAC_DENIED" if h_intent == "RBAC_DENIED" else "LLM_GROQ"
                p_obj = json.loads(handled.get("parsed_json") or "{}")
                used_model = p_obj.get("ai_model") or model_override or DEFAULT_GROQ_MODEL
                store.log_ai_telemetry(
                    workspace_id, zalo_user_id, role, h_route, h_intent,
                    model=used_model,
                    latency_ms=int((time.monotonic() - t0) * 1000),
                    prompt_tokens=usage.get("prompt_tokens", 0),
                    completion_tokens=usage.get("completion_tokens", 0),
                    total_tokens=usage.get("total_tokens", 0),
                    rag_docs_count=rag_docs_count,
                    path=path,
                )
                if (
                    h_intent in ai_engine.READONLY_CACHEABLE_INTENTS
                    and cache_ttl > 0
                    and not p_obj.get("guardrail")
                    and not last_turn_was_clarify
                    and not is_contextual_msg
                ):
                    store.set_ai_cache(
                        workspace_id, cache_key, role, revision, h_intent,
                        {"intent": h_intent, "reply_text": handled["reply_text"], "parsed": p_obj},
                        ttl_sec=cache_ttl, path=path,
                    )
                return handled
        # Groq error / empty decision falls through to deterministic rule-based fallback below
        fallback_err = ai_err or "llm_failed"
    else:
        rag_docs_count = 0
        fallback_err = ""

    fb = _handle_rule_based(workspace_id, sender_name, zalo_user_id, message_text, text, catalog, orders, path, is_group, role=role, ctx=ctx)
    if fb.get("intent") != "IGNORED":
        fb_intent = fb.get("intent", "UNKNOWN")
        fb_route = "RBAC_DENIED" if fb_intent == "RBAC_DENIED" else "RULE_FALLBACK"
        store.log_ai_telemetry(
            workspace_id, zalo_user_id, role, fb_route, fb_intent,
            latency_ms=int((time.monotonic() - t0) * 1000), rag_docs_count=rag_docs_count, error=fallback_err, path=path,
        )
        if fb_intent in ai_engine.READONLY_CACHEABLE_INTENTS and cache_ttl > 0 and not last_turn_was_clarify and not is_contextual_msg:
            fb_parsed = json.loads(fb.get("parsed_json") or "{}")
            if fb_parsed.get("sku") or fb_parsed.get("matches"):
                store.set_ai_cache(
                    workspace_id, cache_key, role, revision, fb_intent,
                    {"intent": fb_intent, "reply_text": fb["reply_text"], "parsed": fb_parsed},
                    ttl_sec=cache_ttl, path=path,
                )
    return fb


def aggregate_zalo_orders(workspace_id: str, zalo_user_id: str = "", path: Path = store.DEFAULT_DB) -> Dict:
    """Aggregate quantities and SKU types across active Zalo orders (all or filtered by zalo_user_id)."""
    orders = store.list_orders(workspace_id, path=path)
    zalo_orders = [o for o in orders if o["source"] == "ZALO" and o["status"] != "CANCELLED"]
    open_zalo = [o for o in zalo_orders if o["status"] in ("NEW", "CONFIRMED", "PICKING", "STAGING")]
    if zalo_user_id:
        open_zalo = [o for o in open_zalo if o.get("zalo_user_id") == zalo_user_id]

    by_sku: Dict[str, Dict] = {}
    for o in open_zalo:
        for l in o["lines"]:
            entry = by_sku.setdefault(
                l["sku"],
                {"sku": l["sku"], "product_name": l["product_name"], "unit": l["unit"], "total_qty": 0, "order_count": 0},
            )
            entry["total_qty"] += l["requested_qty"]
            entry["order_count"] += 1

    stock_map = {c["sku"]: c["stock"] for c in store.inventory(workspace_id, path=path)}
    items_summary = []
    for sku, info in sorted(by_sku.items()):
        avail = stock_map.get(sku, 0)
        info["available_stock"] = avail
        info["gap"] = max(0, info["total_qty"] - avail)
        items_summary.append(info)

    msgs = store.list_zalo_messages(workspace_id, path=path)
    thread_map: Dict[str, Dict] = {}
    for m in msgs:
        uid = m["zalo_user_id"]
        if uid not in thread_map:
            thread_map[uid] = {
                "zalo_user_id": uid,
                "sender_name": m["sender_name"],
                "last_message": m["message_text"],
                "last_at": m["created_at"],
                "message_count": 0,
            }
        thread_map[uid]["message_count"] += 1

    return {
        "total_zalo_orders": len(zalo_orders),
        "open_zalo_orders": len(open_zalo),
        "distinct_skus": len(items_summary),
        "total_units_ordered": sum(i["total_qty"] for i in items_summary),
        "items": items_summary,
        "orders": open_zalo,
        "threads": list(thread_map.values()),
    }
