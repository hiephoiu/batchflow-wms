"""Google Sheets 4-table database export (pure stdlib .xlsx) & Apps Script integration blueprint."""
from __future__ import annotations

import io
import zipfile
from pathlib import Path
from typing import Dict, List
from xml.sax.saxutils import escape

import store


def _col_letter(idx: int) -> str:
    res = ""
    while idx > 0:
        idx, rem = divmod(idx - 1, 26)
        res = chr(65 + rem) + res
    return res


def _sheet_xml(rows: List[List]) -> bytes:
    lines = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
        "<sheetData>",
    ]
    for r_idx, row in enumerate(rows, 1):
        lines.append(f'<row r="{r_idx}">')
        for c_idx, val in enumerate(row, 1):
            ref = f"{_col_letter(c_idx)}{r_idx}"
            if isinstance(val, (int, float)) and not isinstance(val, bool):
                lines.append(f'<c r="{ref}"><v>{val}</v></c>')
            else:
                text = "" if val is None else str(val)
                lines.append(f'<c r="{ref}" t="inlineStr"><is><t>{escape(text)}</t></is></c>')
        lines.append("</row>")
    lines.append("</sheetData></worksheet>")
    return "".join(lines).encode("utf-8")


def _build_xlsx(sheets: List[tuple]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        ct_overrides = "".join(
            f'<Override PartName="/xl/worksheets/sheet{i}.xml" '
            'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            for i in range(1, len(sheets) + 1)
        )
        zf.writestr(
            "[Content_Types].xml",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Override PartName="/xl/workbook.xml" '
            'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            f"{ct_overrides}</Types>",
        )
        zf.writestr(
            "_rels/.rels",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
            'Target="xl/workbook.xml"/>'
            "</Relationships>",
        )
        sheet_tags = "".join(
            f'<sheet name="{escape(name)}" sheetId="{i}" r:id="rId{i}"/>'
            for i, (name, _) in enumerate(sheets, 1)
        )
        zf.writestr(
            "xl/workbook.xml",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            f"<sheets>{sheet_tags}</sheets></workbook>",
        )
        rel_tags = "".join(
            f'<Relationship Id="rId{i}" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" '
            f'Target="worksheets/sheet{i}.xml"/>'
            for i in range(1, len(sheets) + 1)
        )
        zf.writestr(
            "xl/_rels/workbook.xml.rels",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            f"{rel_tags}</Relationships>",
        )
        for i, (_, rows) in enumerate(sheets, 1):
            zf.writestr(f"xl/worksheets/sheet{i}.xml", _sheet_xml(rows))
    return buf.getvalue()


def export_google_sheets_workbook(workspace_id: str, path: Path = store.DEFAULT_DB) -> bytes:
    """Export an Excel (.xlsx) ready to import directly into Google Sheets with 5 normalized tabs."""
    sku_rows = [[
        "Ma_SKU", "Ten_Hang", "SKU_Hien_Thi", "Nhom_Hang", "Ke", "Tang", "Vi_Tri", "Don_Vi",
        "Phan_Loai_Trong_Luong", "Tan_Suat", "Lead_Time_Ngay", "Nhu_Cau_Ngay",
        "Ton_An_Toan", "Diem_Dat_Lai_Min", "Ton_Kha_Dung", "Can_Nhap_Them",
    ]]
    for r in store.inventory(workspace_id, path=path):
        sku_display = f"{r['sku']} - {r['product_name']}"
        sku_rows.append([
            r["sku"], r["product_name"], sku_display, r["category"], r["rack"], r["level"], r["slot"], r["unit"],
            r["weight_class"], r["turnover"], r["lead_time_days"], r["daily_demand"],
            r["safety_stock"], r["min_stock"], r["stock"], r["suggested_restock_qty"],
        ])

    lot_rows = [[
        "Lot_ID", "Ma_SKU", "Ten_Hang", "Lo", "Thu_Tu_FIFO", "Han_SuDung",
        "Trang_Thai_HSD", "Ton_Ban_Dau", "Ton_Con_Lai", "Ngay_Nhap", "Nha_Cung_Cap",
    ]]
    for l in store.lot_inventory(workspace_id, path=path):
        lot_rows.append([
            l["id"], l["sku"], l["product_name"], l["lot"], l["fifo_order"], l["expiry"],
            l["expiry_status"], l["initial_qty"], l["quantity"], l["received_at"] or "Đầu kỳ", l["supplier"],
        ])

    cust_rows = [["ID_Khach_Hang", "Ten_Khach_Hang", "Khach_Hang_Hien_Thi", "So_Dien_Thoai", "Zalo_ID", "Dia_Chi", "Ngay_Tao"]]
    for c in store.list_customers(workspace_id, path=path):
        display_name = f"{c['name']} ({c['id']})"
        cust_rows.append([c["id"], c["name"], display_name, c["phone"], c["zalo_id"], c["address"], c["created_at"]])

    ord_rows = [[
        "Ma_Don", "Nguon", "Khach_Hang", "Trang_Thai", "Nguoi_Xu_Ly", "Ngay_Tao", "Bat_Dau_Picking",
        "Hoan_Tat", "Deadline", "Thieu_Hang", "Ma_Hoa_Don", "Chi_Tiet_Mat_Hang",
    ]]
    order_item_rows = [[
        "ID_Dong", "Ma_Don", "Ma_SKU", "Ten_Hang", "So_Luong", "Don_Vi",
    ]]

    for o in store.list_orders(workspace_id, path=path):
        detail = "; ".join(f"{l['sku']} x{l['requested_qty']} {l['unit']}" for l in o["lines"])
        ord_rows.append([
            o["id"], o["source"], o["customer_name"], o["status"], o.get("assigned_to") or "", o["created_at"],
            o["picking_started_at"] or "", o["completed_at"] or "", o["deadline_at"],
            "Có" if o["shortage_flag"] else "Không", o["invoice_id"], detail,
        ])
        for l in o["lines"]:
            line_id = f"{o['id']}-{l['line_no']}"
            order_item_rows.append([
                line_id, o["id"], l["sku"], l["product_name"], l["requested_qty"], l["unit"],
            ])

    return _build_xlsx([
        ("Vat_Tu_SKU", sku_rows),
        ("Ton_Kho_Lo_FIFO", lot_rows),
        ("Khach_Hang", cust_rows),
        ("Don_Hang_WMS", ord_rows),
        ("Chi_Tiet_Don_Hang", order_item_rows),
    ])


def integration_blueprint(base_url: str) -> Dict:
    return {
        "pipeline": [
            "1. Kho (Layout siêu thị 6 kệ, FIFO, Restock = Lead Time, Kiểm kê 30 ngày)",
            "2. Database (SQLite OCC Revision + Google Sheets 4 bảng chuẩn)",
            "3. AppSheet / WMS UI (Cập nhật trạng thái New -> Confirmed -> Picking -> Staging -> Completed)",
            "4. REST / Webhook (/api/webhook/zalo, /api/webhook/appsheet)",
            "5. Python + AI Agent (Bóc tách đơn tiếng Việt, tổng hợp số lượng/mặt hàng, kiểm tra tồn FIFO)",
            "6. Zalo (Tự động phản hồi tiến độ, deadline, xác nhận đơn)",
            "7. KPI (Thời gian xử lý đơn, tỷ lệ đúng hạn, thời gian picking, tỷ lệ thiếu hàng)",
        ],
        "appsheet_webhook_url": f"{base_url}/api/webhook/appsheet",
        "zalo_webhook_url": f"{base_url}/api/webhook/zalo",
        "zalo_bot_webhook_url": f"{base_url}/api/webhook/zalo-bot",
        "sheets_export_url": f"{base_url}/api/sheets/export.xlsx",
    }
