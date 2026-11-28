"""Real-time KPI computation for warehouse operations."""
from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Dict, List

import store


def _minutes_between(start_iso: str | None, end_iso: str | None) -> float | None:
    if not start_iso or not end_iso:
        return None
    try:
        t0 = datetime.fromisoformat(start_iso)
        t1 = datetime.fromisoformat(end_iso)
        return max(0.0, (t1 - t0).total_seconds() / 60.0)
    except ValueError:
        return None


def compute_kpis(workspace_id: str, path: Path = store.DEFAULT_DB) -> Dict:
    orders = store.list_orders(workspace_id, path=path)
    inv = store.inventory(workspace_id, path=path)
    lots = store.lot_inventory(workspace_id, path=path)
    hist = store.history(workspace_id, path=path)

    active_orders = [o for o in orders if o["status"] != "CANCELLED"]
    completed = [o for o in active_orders if o["status"] == "COMPLETED"]

    # 1. Average Order Processing Time (created_at -> completed_at) in minutes
    proc_times = [m for o in completed if (m := _minutes_between(o["created_at"], o["completed_at"])) is not None]
    avg_processing_min = round(sum(proc_times) / len(proc_times), 1) if proc_times else 0.0

    # 2. On-Time Completion Rate (completed_at <= deadline_at)
    on_time_count = 0
    for o in completed:
        if o["completed_at"] and o["deadline_at"]:
            try:
                if datetime.fromisoformat(o["completed_at"]) <= datetime.fromisoformat(o["deadline_at"]):
                    on_time_count += 1
            except ValueError:
                pass
    on_time_rate = round((on_time_count / len(completed) * 100), 1) if completed else 100.0

    # 3. Average Picking Time (picking_started_at -> staged_at or completed_at) in minutes
    pick_times = []
    for o in completed:
        end_pick = o["staged_at"] or o["completed_at"]
        m = _minutes_between(o["picking_started_at"], end_pick)
        if m is not None:
            pick_times.append(m)
    avg_picking_min = round(sum(pick_times) / len(pick_times), 1) if pick_times else 0.0

    # 4. Shortage / Stockout Rate across orders + inventory health
    shortage_orders = sum(1 for o in active_orders if o["shortage_flag"])
    shortage_rate = round((shortage_orders / len(active_orders) * 100), 1) if active_orders else 0.0

    restock_needed = [c for c in inv if c["needs_restock"]]
    zero_stock = [c for c in inv if c["stock"] == 0]
    expiring_lots = [l for l in lots if l["quantity"] > 0 and l["expiry_status"] == "EXPIRING_SOON"]
    expired_lots = [l for l in lots if l["quantity"] > 0 and l["expiry_status"] == "EXPIRED"]
    audit_due = [c for c in inv if c["audit_due"]]

    total_in_units = sum(h["total"] for h in hist if h["kind"] == "Nhập" and h["status"] == "ACTIVE")
    total_out_units = sum(h["total"] for h in hist if h["kind"] == "Xuất" and h["status"] == "ACTIVE")

    # Stage breakdown for live WMS pipeline
    stage_counts = {
        s: sum(1 for o in orders if o["status"] == s)
        for s in ("NEW", "CONFIRMED", "PICKING", "STAGING", "COMPLETED", "CANCELLED")
    }
    source_counts = {
        src: sum(1 for o in active_orders if o["source"] == src)
        for src in ("ZALO", "APPSHEET", "WEB")
    }

    return {
        "avg_processing_min": avg_processing_min,
        "on_time_rate_pct": on_time_rate,
        "avg_picking_min": avg_picking_min,
        "shortage_rate_pct": shortage_rate,
        "total_orders": len(active_orders),
        "completed_orders": len(completed),
        "total_skus": len(inv),
        "total_stock_units": sum(c["stock"] for c in inv),
        "restock_alert_count": len(restock_needed),
        "zero_stock_count": len(zero_stock),
        "expiring_soon_lots": len(expiring_lots),
        "expired_lots": len(expired_lots),
        "audit_due_count": len(audit_due),
        "total_in_units": total_in_units,
        "total_out_units": total_out_units,
        "stage_counts": stage_counts,
        "source_counts": source_counts,
        "restock_items": [
            {
                "sku": c["sku"],
                "product_name": c["product_name"],
                "stock": c["stock"],
                "min_stock": c["min_stock"],
                "lead_time_days": c["lead_time_days"],
                "daily_demand": c["daily_demand"],
                "suggested_restock_qty": c["suggested_restock_qty"],
                "unit": c["unit"],
            }
            for c in restock_needed
        ],
    }
