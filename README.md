# BatchFlow WMS

**FIFO inventory, wave picking, and Google Sheets / AppSheet sync in a single self-hosted Python + SQLite web app.**

- **Live Demo:** https://batchflow-wms-production.up.railway.app
- **Portfolio:** https://hiephoiu.github.io/

Small food and retail warehouses often lose near-expiry batches when stock lives across disconnected spreadsheets and chat threads. BatchFlow WMS enforces **First-In, First-Out (FIFO)** expiry allocation inside SQLite ACID transactions, calculates shortest aisle pick paths on a **3D rack map**, and syncs orders two ways with Google Sheets / AppSheet via webhooks.

![BatchFlow WMS Inventory & FIFO Expiry Tracking](docs/screen-inventory.png)

---

## Demo Accounts (Live App)

Open https://batchflow-wms-production.up.railway.app and click any demo chip below the Sign In button (all demo accounts are enabled with `DEMO_MODE=1`):

| Username | Password | Role | Scope |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | Warehouse Admin | Full catalog, inbound/outbound, waves, KPIs, webhooks |
| `nhanvien` | `staff123` | Staff | Order dispatch, inbound receiving, route planning |
| `picker1` | `staff123` | Wave Picker | Assigned pick waves and aisle tasks |
| `picker2` | `staff123` | Wave Picker | Assigned pick waves and aisle tasks |
| `picker3` | `staff123` | Wave Picker | Assigned pick waves and aisle tasks |
| `xem` | `view123` | Viewer | Read-only inventory and KPI reports |
| `branch_admin` | `branch123` | South Hub Admin | Separate workspace (`South Distribution Hub`) |

Multi-language UI supports **English (`EN`)**, **Vietnamese (`VI`)**, **Chinese (`ZH`)**, and **French (`FR`)** via the top-bar selector.

<details>
<summary>Login screen and 3D Held-Karp routing screenshots</summary>

![BatchFlow Login Screen](docs/screen-login.png)

![BatchFlow 3D Warehouse Map & Held-Karp Pick Route](docs/screen-3d-routing.png)

</details>

---

## Architecture & Core Flows

```mermaid
flowchart LR
  UI["Web UI (Vanilla JS + Three.js 3D)"] --> API["app.py (Python stdlib HTTP + Argon2id)"]
  Sheet["Google Sheets / AppSheet (5 tables)"] <-->|"Apps Script Webhook (/api/webhook/appsheet)"| API
  Bot["Chat Bot Webhook (/api/webhook/zalo-bot)"] <-->|"Groq 3-model failover + handoff"| API
  API --> Store["store.py (SQLite ACID + FIFO lots)"]
  API --> Route["routing.py (Held-Karp / 2-Opt aisles)"]
  API --> KPI["kpi.py (Turnover & Expiry Alerts)"]
```

### Key Implemented Capabilities

- **FIFO Lot Allocation (`store.py`):** Tracks 55 sample SKUs across lot batches and expiry dates (`Healthy`, expiring-soon alerts, reorder thresholds). Outbound issues deduct earliest-expiring lots atomically with optimistic concurrency control (`expected_revision`).
- **Wave Picking & 3D Route Optimization (`routing.py`, `static/`):** Assigns multi-order waves across `picker1..3`, computes exact Held-Karp routes (or 2-Opt for 15+ SKUs), and plots step-by-step shelf stops on an interactive Three.js 3D warehouse floor.
- **Google AppSheet & Apps Script Sync (`appsheet/`, `sheets_bridge.py`):** Includes a ready-to-paste `apps_script_sync.js` script, 5-table `appsheet_schema.json`, Excel template (`Google_Sheets_WMS_AppSheet_Template.xlsx`), and `/api/sheets/export.xlsx` export.
- **Customer Support Bot Handler (`agent_zalo.py`, `ai_engine.py`):** Parses natural-language stock/order queries, suggests in-stock substitutes, triggers human handoff on bulk orders or complaints, and fails over across 3 Groq models when rate-limited.
- **Zero Framework Bloat:** Backend runs on Python 3.12 standard library + SQLite + a single dependency (`argon2-cffi>=23.1.0`).

---

## Local Setup & Tests

```bash
git clone https://github.com/hiephoiu/batchflow-wms.git
cd batchflow-wms
pip install -r requirements.txt

# Run locally with demo accounts enabled
DEMO_MODE=1 python3 app.py
```

Open `http://127.0.0.1:5050` in your browser.

### Run Automated Test Suite

```bash
python3 -m unittest discover -s tests -v
```

Covers 30 unit and end-to-end API tests (authentication, workspace isolation, FIFO inbound/outbound deductions, wave picking, routing, CSV/Excel export, and webhook handlers).

---

## Environment Variables (Optional)

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `5050` | HTTP server listen port |
| `DEMO_MODE` | `0` | Set `1` to expose one-click demo accounts |
| `PRODUCTION_MODE` | `0` | Enforces `RESET` confirmation on warehouse reset |
| `INIT_ADMIN_PASSWORD` | random | Initial `admin` password when `DEMO_MODE=0` |
| `GROQ_API_KEY` | empty | Enables Groq LLM failover inside bot handler |
| `ZALO_BOT_TOKEN` | empty | Connects live Zalo Bot Platform webhook |

## License & Contact

Built by **Ho Sy Hiep** (`hiepgavyvien@gmail.com` · https://hiephoiu.github.io/).
