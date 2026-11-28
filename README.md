# BatchFlow WMS

Lightweight warehouse and FIFO expiry-dispatch web portal built with Python, SQLite ACID transactions, Google Sheets / AppSheet webhook templates, and multi-language UI (English, Vietnamese, Chinese, French).

## Core Features

- **FIFO Batch Dispatch:** Allocates outbound stock from earliest-expiring lots first, preventing near-expiry spoilage.
- **SQLite ACID Storage:** Runs on Python stdlib HTTP server + SQLite + Argon2id password hashing (`requirements.txt` has 1 dependency).
- **AppSheet & Google Sheets Sync:** Includes webhook endpoints (`/api/webhook/appsheet`), Apps Script sync template (`appsheet/apps_script_sync.js`), and schema JSON (`appsheet/appsheet_schema.json`).
- **Wave Picking & Routing:** Multi-picker wave assignment, 2-Opt aisle routing, 3D shelf layout visualization, and printable PDF invoices.
- **Zalo / Bot Webhook Integration:** Optional chatbot webhook handler with Groq multi-model failover and human handoff.

## Quick Local Run

```bash
pip install -r requirements.txt
DEMO_MODE=1 python3 app.py
```

Open `http://127.0.0.1:5050` (English by default, switchable to VI / ZH / FR).

## Tests

```bash
python3 -m unittest discover -s tests -v
```
