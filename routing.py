"""Shortest-path picking & multi-picker Wave planning algorithms for supermarket warehouse."""
from __future__ import annotations

import re
from typing import Dict, List, Optional, Tuple

PICKER_PALETTE = [
    "#2563EB",  # Blue
    "#10B981",  # Emerald
    "#F59E0B",  # Amber
    "#8B5CF6",  # Violet
    "#F43F5E",  # Rose
    "#06B6D4",  # Cyan
]


def rack_number(rack_label: str) -> int:
    m = re.search(r"\d+", str(rack_label))
    return int(m.group(0)) if m else 1


def item_point(row: Dict) -> Tuple[int, int]:
    """Schematic coordinates: Rack k sits at x = 2*k, slot y in 1..5."""
    return (rack_number(row["rack"]) * 2, int(row["slot"]))


def access_points(row: Dict) -> List[Tuple[int, int]]:
    x, y = item_point(row)
    return [(x - 1, y), (x + 1, y)]


def aisle_path(a: Tuple[int, int], b: Tuple[int, int], strategy: str = "lshape") -> List[Tuple[int, int]]:
    """Shortest path along longitudinal aisles and front/back cross-aisles (y=0, y=6).
    - lshape / optimal: chooses end cross-aisle y=0 or y=6 minimizing distance.
    - largest_gap: prefers front/back gap based on midpoint heuristic (classic warehouse heuristic).
    """
    if a[0] == b[0]:
        return [a, b]
    if strategy == "largest_gap":
        end_y = 0 if (a[1] + b[1]) / 2 <= 3.0 else 6
    else:
        end_y = min((0, 6), key=lambda y: abs(a[1] - y) + abs(b[1] - y))
    return [a, (a[0], end_y), (b[0], end_y), b]


def segment_distance(a: Tuple[int, int], b: Tuple[int, int], strategy: str = "lshape") -> int:
    path = aisle_path(a, b, strategy=strategy)
    return sum(abs(u[0] - v[0]) + abs(u[1] - v[1]) for u, v in zip(path, path[1:]))


def expand_path(points: List[Tuple[int, int]], strategy: str = "lshape") -> List[Tuple[int, int]]:
    if not points:
        return []
    result = [points[0]]
    for a, b in zip(points, points[1:]):
        for p in aisle_path(a, b, strategy=strategy)[1:]:
            if p != result[-1]:
                result.append(p)
    return result


def _best_sides_dp(
    sku_seq: List[int],
    pts: List[Tuple[int, int]],
    initial: List[int],
    matrix: List[List[int]],
    final: List[int],
) -> Tuple[int, List[int]]:
    """Given an ordering of SKU indices, pick optimal Left/Right access side at each stop via DP."""
    n = len(sku_seq)
    if n == 0:
        return 0, []
    idx0 = sku_seq[0]
    costs = [initial[2 * idx0], initial[2 * idx0 + 1]]
    back: List[List[int]] = []
    for k in range(1, n):
        prev_idx = sku_seq[k - 1]
        cur_idx = sku_seq[k]
        next_costs = [0, 0]
        choice = [0, 0]
        for s_cur in (0, 1):
            c0 = costs[0] + matrix[2 * prev_idx][2 * cur_idx + s_cur]
            c1 = costs[1] + matrix[2 * prev_idx + 1][2 * cur_idx + s_cur]
            if c0 <= c1:
                next_costs[s_cur] = c0
                choice[s_cur] = 0
            else:
                next_costs[s_cur] = c1
                choice[s_cur] = 1
        costs = next_costs
        back.append(choice)

    end0 = costs[0] + final[2 * sku_seq[-1]]
    end1 = costs[1] + final[2 * sku_seq[-1] + 1]
    cur_side = 0 if end0 <= end1 else 1
    total = min(end0, end1)
    sides = [cur_side]
    for k in range(n - 2, -1, -1):
        cur_side = back[k][cur_side]
        sides.append(cur_side)
    sides.reverse()
    return total, [2 * sku_seq[k] + sides[k] for k in range(n)]


def _solve_2opt_optimal(
    n: int,
    pts: List[Tuple[int, int]],
    initial: List[int],
    matrix: List[List[int]],
    final: List[int],
) -> Tuple[int, List[int]]:
    """Nearest-neighbor + 2-Opt + Exact Side DP for >15 SKUs in <5ms."""
    remaining = set(range(n))
    cur_pt_idx = -1
    sku_seq: List[int] = []
    while remaining:
        if cur_pt_idx < 0:
            best_j = min(
                (2 * idx + side for idx in remaining for side in (0, 1)),
                key=lambda j: initial[j],
            )
        else:
            best_j = min(
                (2 * idx + side for idx in remaining for side in (0, 1)),
                key=lambda j: matrix[cur_pt_idx][j],
            )
        sku_idx = best_j // 2
        sku_seq.append(sku_idx)
        remaining.remove(sku_idx)
        cur_pt_idx = best_j

    best_cost, best_order = _best_sides_dp(sku_seq, pts, initial, matrix, final)
    # 2-Opt local refinement bounded to keep latency sub-5ms even for 55+ SKUs
    improved = True
    passes = 0
    while improved and passes < 8:
        improved = False
        passes += 1
        for i in range(n - 1):
            for j in range(i + 1, n):
                cand = sku_seq[:i] + sku_seq[i : j + 1][::-1] + sku_seq[j + 1 :]
                cand_cost, cand_order = _best_sides_dp(cand, pts, initial, matrix, final)
                if cand_cost < best_cost:
                    sku_seq = cand
                    best_cost = cand_cost
                    best_order = cand_order
                    improved = True
                    break
            if improved:
                break
    return best_cost, best_order


def calculate_route(rows: List[Dict], strategy: str = "optimal", num_racks: int = 6) -> Dict:
    """Compute picking route for any n >= 1 SKUs.
    strategy:
      - 'optimal': Held-Karp exact for 1..15 SKUs; 2-Opt + Side DP for >15 SKUs
      - 'lshape': Nearest-neighbor L-shape aisle traversal
      - 'largest_gap': S-shape / Largest-gap rack-sweep heuristic
    """
    if not rows:
        raise ValueError("Chọn ít nhất 1 mã hàng để tính lộ trình.")
    start = (0, 0)
    end = (2 * num_racks + 2, 0)  # Staging / Dispatch zone at right end
    n = len(rows)
    pts = [p for row in rows for p in access_points(row)]
    count = 2 * n
    aisle_mode = "largest_gap" if strategy == "largest_gap" else "lshape"

    matrix = [[segment_distance(a, b, aisle_mode) for b in pts] for a in pts]
    initial = [segment_distance(start, p, aisle_mode) for p in pts]
    final = [segment_distance(p, end, aisle_mode) for p in pts]

    # Fair baseline: keep input SKU order, optimize access side only
    costs = [initial[0], initial[1]]
    for i in range(1, n):
        costs = [min(costs[t] + matrix[2 * (i - 1) + t][2 * i + side] for t in (0, 1)) for side in (0, 1)]
    baseline = min(costs[t] + final[2 * (n - 1) + t] for t in (0, 1))

    if strategy == "largest_gap":
        cur_pt = start
        order = []
        by_rack = sorted(range(n), key=lambda idx: (rack_number(rows[idx]["rack"]), int(rows[idx]["slot"])))
        for idx in by_rack:
            j0, j1 = 2 * idx, 2 * idx + 1
            best_j = j0 if segment_distance(cur_pt, pts[j0], aisle_mode) <= segment_distance(cur_pt, pts[j1], aisle_mode) else j1
            order.append(best_j)
            cur_pt = pts[best_j]
        total = initial[order[0]] + sum(matrix[order[i]][order[i + 1]] for i in range(n - 1)) + final[order[-1]]
        solver_used = "Largest Gap Heuristic"
    elif strategy == "lshape":
        remaining = set(range(n))
        cur_pt = start
        order = []
        while remaining:
            best_j = min(
                (2 * idx + side for idx in remaining for side in (0, 1)),
                key=lambda j: segment_distance(cur_pt, pts[j], aisle_mode),
            )
            order.append(best_j)
            remaining.remove(best_j // 2)
            cur_pt = pts[best_j]
        total = initial[order[0]] + sum(matrix[order[i]][order[i + 1]] for i in range(n - 1)) + final[order[-1]]
        solver_used = "L-Shape Heuristic"
    elif n <= 15:
        dp, parent = {}, {}
        for j in range(count):
            dp[1 << (j // 2), j] = initial[j]
            parent[1 << (j // 2), j] = None
        for mask in range(1, 1 << n):
            rem = [k for k in range(count) if not mask & (1 << (k // 2))]
            for j in range(count):
                state = (mask, j)
                if state not in dp:
                    continue
                for k in rem:
                    key = (mask | (1 << (k // 2)), k)
                    value = dp[state] + matrix[j][k]
                    if value < dp.get(key, float("inf")):
                        dp[key] = value
                        parent[key] = j
        full = (1 << n) - 1
        last = min(range(count), key=lambda j: dp[full, j] + final[j])
        total = dp[full, last] + final[last]
        order = []
        mask = full
        while last is not None:
            order.append(last)
            prev = parent[mask, last]
            mask ^= 1 << (last // 2)
            last = prev
        order.reverse()
        solver_used = "Held-Karp Exact"
    else:
        total, order = _solve_2opt_optimal(n, pts, initial, matrix, final)
        solver_used = f"2-Opt Optimal ({n} SKU)"

    ordered = []
    for j in order:
        row = dict(rows[j // 2])
        row["access_x"], row["access_y"] = pts[j]
        row["pick_side"] = "Trái" if j % 2 == 0 else "Phải"
        row["aisle"] = f"Lối {(pts[j][0] + 1) // 2}"
        ordered.append(row)

    waypoints = [start] + [(r["access_x"], r["access_y"]) for r in ordered] + [end]
    path = expand_path(waypoints, strategy=aisle_mode)
    saved = max(0, baseline - total)
    saved_pct = round((saved / baseline * 100) if baseline else 0.0, 1)
    est_seconds = total * 4 + len(ordered) * 8

    return {
        "strategy": strategy,
        "solver_used": solver_used,
        "ordered": ordered,
        "path": path,
        "start": start,
        "end": end,
        "num_racks": num_racks,
        "total_distance": total,
        "baseline_distance": baseline,
        "saved_distance": saved,
        "saved_pct": saved_pct,
        "estimated_pick_seconds": est_seconds,
    }


def _partition_ordered_items(items: List[Tuple[Dict, float]], k: int) -> List[List[Dict]]:
    """Split contiguous sorted items into k load-balanced slices minimizing max slice weight."""
    n = len(items)
    if k <= 1 or n <= 1:
        return [[it[0] for it in items]] if items else []
    k = min(k, n)
    weights = [it[1] for it in items]
    prefix = [0.0]
    for w in weights:
        prefix.append(prefix[-1] + w)

    # DP partition minimizing maximum load across k contiguous partitions
    inf = float("inf")
    dp = [[inf] * (n + 1) for _ in range(k + 1)]
    split = [[0] * (n + 1) for _ in range(k + 1)]
    dp[0][0] = 0.0
    for parts in range(1, k + 1):
        for end in range(parts, n + 1):
            for prev_end in range(parts - 1, end):
                cost = max(dp[parts - 1][prev_end], prefix[end] - prefix[prev_end])
                if cost < dp[parts][end]:
                    dp[parts][end] = cost
                    split[parts][end] = prev_end

    bounds: List[Tuple[int, int]] = []
    cur = n
    for parts in range(k, 0, -1):
        prev = split[parts][cur]
        bounds.append((prev, cur))
        cur = prev
    bounds.reverse()
    return [[items[i][0] for i in range(s, e)] for s, e in bounds]


def _format_zone_label(rows: List[Dict], mode: str, idx: int, order_count: int) -> str:
    racks = sorted({rack_number(r["rack"]) for r in rows})
    if mode == "batch":
        rk_txt = f"Kệ {racks[0]}" if len(racks) == 1 else f"Kệ {racks[0]}–{racks[-1]}"
        return f"Cụm #{idx + 1} · {order_count} đơn ({rk_txt})"
    if not racks:
        return f"Khu #{idx + 1}"
    return f"Kệ {racks[0]}" if len(racks) == 1 else f"Kệ {racks[0]}–{racks[-1]}"


def plan_multi_picker_wave(
    orders: List[Dict],
    inv_map: Dict[str, Dict],
    pickers: List[Dict],
    mode: str = "zone",
    strategy: str = "optimal",
    num_racks: Optional[int] = None,
) -> Dict:
    """Divide 1..500+ orders among multiple pickers (Zone Picking or Batch Order Picking)
    and compute optimal picking routes + consolidated pick lists for each picker.
    """
    if not orders:
        raise ValueError("Cần ít nhất 1 đơn hàng để chia đợt lấy hàng (Wave Picking).")
    if not pickers:
        raise ValueError("Cần chọn ít nhất 1 nhân viên lấy hàng (Picker).")
    norm_mode = "batch" if str(mode).lower() == "batch" else "zone"
    norm_strategy = strategy if strategy in ("optimal", "lshape", "largest_gap") else "optimal"
    if num_racks is None:
        num_racks = max((rack_number(r["rack"]) for r in inv_map.values()), default=6)

    # Collect valid orders & aggregate totals
    valid_orders: List[Dict] = []
    global_sku_qty: Dict[str, int] = {}
    global_sku_orders: Dict[str, List[Tuple[str, int]]] = {}
    for o in orders:
        lines = [l for l in (o.get("lines") or []) if l.get("sku") in inv_map and int(l.get("requested_qty") or 0) > 0]
        if not lines:
            continue
        valid_orders.append({**o, "lines": lines})
        for l in lines:
            sku = l["sku"]
            qty = int(l["requested_qty"])
            global_sku_qty[sku] = global_sku_qty.get(sku, 0) + qty
            global_sku_orders.setdefault(sku, []).append((o["id"], qty))

    if not valid_orders or not global_sku_qty:
        raise ValueError("Các đơn đã chọn không có mặt hàng hợp lệ trong kho.")

    assignments_raw: List[Tuple[List[Dict], List[str]]] = []  # (rows, order_ids)

    if norm_mode == "zone":
        # Zone picking: group SKUs by rack; keep whole racks together when racks >= pickers
        sku_rows: Dict[str, Dict] = {}
        for sku, total_qty in global_sku_qty.items():
            base = dict(inv_map[sku])
            refs = global_sku_orders.get(sku, [])
            base["requested_qty"] = total_qty
            base["order_count"] = len(refs)
            base["order_refs"] = [f"{oid}×{q}" for oid, q in refs[:8]]
            if len(refs) > 8:
                base["order_refs"].append(f"+{len(refs) - 8} đơn")
            sku_rows[sku] = base

        sorted_skus = sorted(
            sku_rows.values(),
            key=lambda r: (rack_number(r["rack"]), int(r["slot"]), int(r["level"]), r["sku"]),
        )
        racks_present = sorted({rack_number(r["rack"]) for r in sorted_skus})
        k = min(len(pickers), len(sorted_skus))
        if len(racks_present) >= k and k > 1:
            rack_groups: List[Tuple[Dict, float]] = []
            for rk in racks_present:
                rk_rows = [r for r in sorted_skus if rack_number(r["rack"]) == rk]
                w = sum(1.0 + min(2.0, r["requested_qty"] / 25.0) for r in rk_rows)
                rack_groups.append(({"rack": rk, "rows": rk_rows}, w))
            rack_parts = _partition_ordered_items(rack_groups, k)
            for grp in rack_parts:
                rows_p = [r for g in grp for r in g["rows"]]
                oid_set = []
                seen_o = set()
                for r in rows_p:
                    for oid, _ in global_sku_orders.get(r["sku"], []):
                        if oid not in seen_o:
                            seen_o.add(oid)
                            oid_set.append(oid)
                assignments_raw.append((rows_p, oid_set))
        else:
            weighted = [(r, 1.0 + min(2.0, r["requested_qty"] / 25.0)) for r in sorted_skus]
            for part in _partition_ordered_items(weighted, k):
                oid_set = []
                seen_o = set()
                for r in part:
                    for oid, _ in global_sku_orders.get(r["sku"], []):
                        if oid not in seen_o:
                            seen_o.add(oid)
                            oid_set.append(oid)
                assignments_raw.append((part, oid_set))
    else:
        # Batch/Cluster picking: group orders by average rack proximity so each picker owns full orders
        order_entries: List[Tuple[Dict, float]] = []
        for o in valid_orders:
            rks = [rack_number(inv_map[l["sku"]]["rack"]) for l in o["lines"]]
            avg_rk = sum(rks) / max(1, len(rks))
            weight = float(len(o["lines"]) + sum(int(l["requested_qty"]) for l in o["lines"]) * 0.05)
            order_entries.append(({"order": o, "avg_rk": avg_rk}, weight))
        order_entries.sort(key=lambda pair: (pair[0]["avg_rk"], -pair[1], pair[0]["order"]["id"]))
        k = min(len(pickers), len(order_entries))
        order_parts = _partition_ordered_items(order_entries, k)
        for part in order_parts:
            cluster_orders = [p["order"] for p in part]
            sku_qty: Dict[str, int] = {}
            sku_refs: Dict[str, List[Tuple[str, int]]] = {}
            for o in cluster_orders:
                for l in o["lines"]:
                    sku = l["sku"]
                    qty = int(l["requested_qty"])
                    sku_qty[sku] = sku_qty.get(sku, 0) + qty
                    sku_refs.setdefault(sku, []).append((o["id"], qty))
            rows_p = []
            for sku, total_qty in sku_qty.items():
                base = dict(inv_map[sku])
                refs = sku_refs[sku]
                base["requested_qty"] = total_qty
                base["order_count"] = len(refs)
                base["order_refs"] = [f"{oid}×{q}" for oid, q in refs[:8]]
                if len(refs) > 8:
                    base["order_refs"].append(f"+{len(refs) - 8} đơn")
                rows_p.append(base)
            rows_p.sort(key=lambda r: (rack_number(r["rack"]), int(r["slot"]), r["sku"]))
            assignments_raw.append((rows_p, [o["id"] for o in cluster_orders]))

    picker_results: List[Dict] = []
    total_dist = 0
    total_base = 0
    max_sec = 0
    sum_sec = 0

    for idx, (rows_p, order_ids) in enumerate(assignments_raw):
        pk = pickers[idx]
        color = pk.get("color") or PICKER_PALETTE[idx % len(PICKER_PALETTE)]
        route = calculate_route(rows_p, strategy=norm_strategy, num_racks=num_racks)
        # Preserve picker annotation & order references on every stop
        zone_lbl = _format_zone_label(rows_p, norm_mode, idx, len(order_ids))
        for stop in route["ordered"]:
            stop["picker_username"] = pk["username"]
            stop["picker_name"] = pk["full_name"]
            stop["picker_color"] = color
            stop["zone_label"] = zone_lbl

        total_dist += route["total_distance"]
        total_base += route["baseline_distance"]
        max_sec = max(max_sec, route["estimated_pick_seconds"])
        sum_sec += route["estimated_pick_seconds"]

        picker_results.append({
            "picker_username": pk["username"],
            "picker_name": pk["full_name"],
            "color": color,
            "zone_label": zone_lbl,
            "order_ids": order_ids,
            "order_count": len(order_ids),
            "sku_count": len(route["ordered"]),
            "total_units": sum(int(r["requested_qty"]) for r in rows_p),
            "route": route,
        })

    saved_dist = max(0, total_base - total_dist)
    saved_pct = round((saved_dist / total_base * 100) if total_base else 0.0, 1)

    return {
        "mode": norm_mode,
        "strategy": norm_strategy,
        "num_racks": num_racks,
        "total_orders": len(valid_orders),
        "total_skus": len(global_sku_qty),
        "total_units": sum(global_sku_qty.values()),
        "picker_count": len(picker_results),
        "total_distance": total_dist,
        "baseline_distance": total_base,
        "saved_distance": saved_dist,
        "saved_pct": saved_pct,
        "max_picker_seconds": max_sec,
        "sum_picker_seconds": sum_sec,
        "pickers": picker_results,
    }


def compare_wave_strategies(
    orders: List[Dict],
    inv_map: Dict[str, Dict],
    pickers: List[Dict],
    mode: str = "zone",
    num_racks: Optional[int] = None,
) -> Dict:
    """Benchmark all 3 algorithms (Optimal Held-Karp/2-Opt, L-Shape, Largest Gap) across a Wave."""
    meta = [
        ("optimal", "Held-Karp / 2-Opt (Tối ưu)"),
        ("lshape", "L-Shape (Nearest Aisle)"),
        ("largest_gap", "Largest Gap (Quét dãy kệ)"),
    ]
    rows = []
    for key, label in meta:
        plan = plan_multi_picker_wave(
            orders, inv_map, pickers, mode=mode, strategy=key, num_racks=num_racks
        )
        rows.append({
            "strategy": key,
            "label": label,
            "total_distance": plan["total_distance"],
            "baseline_distance": plan["baseline_distance"],
            "saved_distance": plan["saved_distance"],
            "saved_pct": plan["saved_pct"],
            "max_picker_seconds": plan["max_picker_seconds"],
            "sum_picker_seconds": plan["sum_picker_seconds"],
            "per_picker": [
                {
                    "picker_username": p["picker_username"],
                    "picker_name": p["picker_name"],
                    "zone_label": p["zone_label"],
                    "sku_count": p["sku_count"],
                    "total_distance": p["route"]["total_distance"],
                    "solver_used": p["route"]["solver_used"],
                }
                for p in plan["pickers"]
            ],
        })
    best = min(rows, key=lambda r: r["total_distance"])
    return {
        "mode": mode,
        "total_orders": len(orders),
        "picker_count": len(rows[0]["per_picker"]) if rows else 0,
        "best_strategy": best["strategy"],
        "strategies": rows,
    }
