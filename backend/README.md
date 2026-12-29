# MyMenu Backend (FastAPI + SQLite + SQLAlchemy)

> **Note:** Drizzle ORM is JavaScript/TypeScript-only, so this Python FastAPI backend uses **SQLAlchemy** with SQLite.

## Folder Structure
- `main.py` — FastAPI app, CORS, `/uploads` static mount, and read/preview API routes
- `database/db.py` — SQLite connection (`backend/database/mymenu.db`)
- `database/models.py` — ORM tables matching the ChartDB diagram (`o_user`, `businesses`, `menu_sections`, `menu_items`, `business_review`)
- `database/seed.py` — Seeds initial data from the frontend mock data (runs automatically on startup if empty)
- `helper/images.py` — Builds image URLs served from `/uploads/`
- `helper/formatters.py` — Converts DB rows into the JSON structure the frontend expects
- `uploads/` — All images served at `http://localhost:8000/uploads/...`

## Run Locally
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API docs: `http://localhost:8000/docs`
