"""Build normalized supermarket warehouse catalog and initial lots from source zip."""
import csv
import io
import json
import re
import zipfile
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
ZIP_PATH = ROOT / "Warehouse_FIFO_Nhap_Xuat_3D.zip"
DATA_DIR = BASE / "data"

UNIT_MAP = {
    "HK006": "gói", "HK007": "gói", "HK008": "gói", "HK009": "gói", "HK010": "gói",
    "HK015": "gói", "HK018": "ly", "HK020": "gói",
    "HK021": "hộp", "HK022": "hộp", "HK023": "hộp", "HK024": "hộp", "HK025": "hộp",
    "HK026": "hộp", "HK027": "lon", "HK028": "lon", "HK029": "hộp", "HK030": "hộp",
    "HK033": "gói", "HK034": "gói",
    "HK036": "chai", "HK037": "chai", "HK038": "chai", "HK039": "chai", "HK040": "chai",
    "HK042": "gói", "HK045": "gói", "HK047": "thanh", "HK048": "gói", "HK049": "gói",
    "HK050": "gói",
}

NAME_FIXES = {
    "HK009": "Đậu đỏ 500g",
    "HK018": "Mì ly ăn liền",
}


def normalize_name(sku: str, raw_name: str) -> str:
    name = NAME_FIXES.get(sku, raw_name.strip())
    # Normalize spacing before units: "500 g" -> "500g", "5 kg" -> "5kg", "500 ml" -> "500ml", "1 lít" -> "1L"
    name = re.sub(r"\b(\d+)\s+(kg|g|ml)\b", r"\1\2", name, flags=re.IGNORECASE)
    name = re.sub(r"\b1\s*lít\b", "1L", name, flags=re.IGNORECASE)
    return name


def classify_sku(sku: str, category: str, name: str):
    """Assign supermarket layout metadata: weight_class, turnover, lead_time_days, daily_demand, safety_stock."""
    if category == "Gạo, ngũ cốc" or "1L" in name:
        return "Nặng", "Cao", 4, 8, 12
    if category == "Đồ hộp":
        return "Trung bình", "Trung bình", 4, 5, 10
    if category in ("Gia vị", "Gia vị, đồ uống"):
        return "Trung bình", "Cao", 3, 6, 10
    if category in ("Mì, bún, miến", "Sữa & Cà phê"):
        return "Nhẹ", "Cao", 2, 10, 15
    return "Nhẹ", "Trung bình", 3, 5, 10


def layout_position(sku: str, category: str, old_rack: str, old_level: int, old_slot: int):
    """Supermarket layout (<10 racks, 6 racks total):
    - Hàng 1: Sữa, Cà phê, Trà (nhẹ, tần suất cao - gần cửa vào)
    - Hàng 2: Mì, bún, miến (nhẹ, tần suất cao)
    - Hàng 3: Bánh kẹo, Hạt, Đồ ăn khô (nhẹ)
    - Hàng 4: Gia vị, Nước chấm (trung bình; dầu ăn 1L ở tầng 1)
    - Hàng 5: Đồ hộp & Đậu hạt (trung bình)
    - Hàng 6: Gạo túi 5kg/2kg (hàng nặng ở cuối dãy, tầng 1 sát cửa xuất)
    """
    if category == "Gạo, ngũ cốc":
        return "Hàng 6", 1, old_slot
    if category == "Đậu, hạt khô":
        return "Hàng 5", 2, old_slot
    if category == "Đồ hộp":
        if old_level == 1:
            return "Hàng 5", 1, old_slot
        return "Hàng 4", 2, old_slot
    if category == "Gia vị":
        return "Hàng 4", 1, old_slot
    if category == "Gia vị, đồ uống":
        # Heavy 1L oil goes to level 1; bottles on level 2
        lvl = 1 if sku == "HK038" else 2
        slot = old_slot if sku != "HK038" else 5
        return "Hàng 3", lvl, slot
    if category == "Mì, bún, miến":
        # Fast-moving instant noodles at level 1 (lower shelf, easy pick)
        lvl = 1 if old_level == 2 else 2
        return "Hàng 2", lvl, old_slot
    if category in ("Bánh kẹo", "Hạt, trái cây khô", "Đồ ăn khô"):
        if old_level == 1:
            return "Hàng 3", 1, old_slot if old_slot != 5 else 4
        return "Hàng 1", 2, old_slot
    return old_rack, old_level, old_slot


def main():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(ZIP_PATH) as z:
        inv_rows = list(csv.DictReader(io.StringIO(z.read("warehouse_fifo/inventory.csv").decode("utf-8-sig"))))
        raw_lots = json.loads(z.read("warehouse_fifo/initial_lots.json"))

    catalog = []
    seen_positions = set()
    for r in inv_rows:
        sku = r["ma_hang"].strip()
        name = normalize_name(sku, r["ten_mat_hang"])
        category = r["nhom_hang"].strip()
        unit = UNIT_MAP.get(sku, r["don_vi"].strip())
        weight_class, turnover, lead_time, daily_demand, safety_stock = classify_sku(sku, category, name)
        rack, level, slot = layout_position(sku, category, r["hang_ke"], int(r["tang"]), int(r["vi_tri"]))
        # Ensure unique (rack, level, slot) if collisions occur
        while (rack, level, slot) in seen_positions:
            slot = (slot % 5) + 1
            if (rack, level, slot) in seen_positions:
                level = 2 if level == 1 else 1
        seen_positions.add((rack, level, slot))
        min_stock = lead_time * daily_demand + safety_stock
        catalog.append({
            "sku": sku,
            "product_name": name,
            "category": category,
            "rack": rack,
            "level": level,
            "slot": slot,
            "unit": unit,
            "weight_class": weight_class,
            "turnover": turnover,
            "lead_time_days": lead_time,
            "daily_demand": daily_demand,
            "safety_stock": safety_stock,
            "min_stock": min_stock,
            "suggested_qty": int(float(r["so_luong_de_xuat"])),
            "audit_cycle_days": 30,
        })

    # Add 5 essential dairy/coffee SKUs requested by the teacher (Hàng 1 tầng 1 - nhẹ, tần suất cao, gần cửa vào)
    extra_skus = [
        ("HK051", "Sữa tươi tiệt trùng 1L", "Sữa & Cà phê", "Hàng 1", 1, 1, "hộp", "Nhẹ", "Cao", 2, 12, 16, 24, "2027-08-15", 65),
        ("HK052", "Sữa bột dinh dưỡng 400g", "Sữa & Cà phê", "Hàng 1", 1, 2, "lon", "Trung bình", "Cao", 3, 6, 12, 12, "2028-04-20", 42),
        ("HK053", "Cà phê sữa hòa tan hộp 20 gói", "Sữa & Cà phê", "Hàng 1", 1, 3, "hộp", "Nhẹ", "Cao", 2, 10, 15, 20, "2028-01-10", 58),
        ("HK054", "Cà phê rang xay 500g", "Sữa & Cà phê", "Hàng 1", 1, 4, "gói", "Nhẹ", "Cao", 3, 7, 10, 15, "2027-11-30", 48),
        ("HK055", "Trà xanh túi lọc hộp 25 gói", "Sữa & Cà phê", "Hàng 1", 1, 5, "hộp", "Nhẹ", "Trung bình", 3, 5, 10, 12, "2028-06-15", 36),
    ]
    lots_out = []
    name_by_sku = {c["sku"]: c["product_name"] for c in catalog}
    cat_by_sku = {c["sku"]: c["category"] for c in catalog}
    for l in raw_lots:
        sku = l["sku"]
        lots_out.append({
            "sku": sku,
            "product_name": name_by_sku[sku],
            "category": cat_by_sku[sku],
            "lot": l["lot"],
            "quantity": int(l["quantity"]),
            "expiry": l["expiry"],
        })

    for sku, name, cat, rack, lvl, slot, unit, wc, to, lt, dd, ss, sq, exp, qty in extra_skus:
        catalog.append({
            "sku": sku,
            "product_name": name,
            "category": cat,
            "rack": rack,
            "level": lvl,
            "slot": slot,
            "unit": unit,
            "weight_class": wc,
            "turnover": to,
            "lead_time_days": lt,
            "daily_demand": dd,
            "safety_stock": ss,
            "min_stock": lt * dd + ss,
            "suggested_qty": sq,
            "audit_cycle_days": 30,
        })
        lots_out.append({
            "sku": sku,
            "product_name": name,
            "category": cat,
            "lot": "Lô 1",
            "quantity": qty,
            "expiry": exp,
        })

    (DATA_DIR / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / "initial_lots.json").write_text(json.dumps(lots_out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Generated {len(catalog)} SKUs and {len(lots_out)} initial lots.")


if __name__ == "__main__":
    main()
