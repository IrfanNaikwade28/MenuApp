# MyMenu

A full-stack digital menu application with a **FastAPI + SQLite (SQLAlchemy)** backend and a **React + Vite + Tailwind CSS** frontend.

## Project Structure

```text
mymenu/
├── backend/                  # FastAPI API server, SQLite DB, and local image uploads
│   ├── main.py               # App entrypoint, CORS, /uploads mount, API routes
│   ├── requirements.txt      # Python dependencies (includes Pillow for WebP conversion)
│   ├── database/
│   │   ├── db.py             # SQLite connection (backend/database/mymenu.db)
│   │   ├── models.py         # SQLAlchemy ORM models
│   │   └── seed.py           # Auto-seeds sample data on first startup
│   ├── helper/
│   │   ├── formatters.py     # Response formatters
│   │   └── images.py         # Image validation, WebP conversion, upload storage
│   └── uploads/              # Local image storage served at /uploads/...
└── frontend/                 # React + Vite web app
    ├── package.json          # Scripts: dev, build, lint, preview
    └── src/                  # Pages, components, API clients, context
```

---

## Prerequisites

- **Python** 3.10+ (and `pip` or [`uv`](https://docs.astral.sh/uv/))
- **Node.js** 18+ (with `npm` or `pnpm`)

---

## 1. Run the Backend (FastAPI)

Open a terminal and navigate to `backend/`:

```bash
cd backend
```

### Create a virtual environment and install dependencies

**Option A — Using `pip` (standard):**

```bash
python3 -m venv .venv
source .venv/bin/activate      # Linux / macOS
# .venv\Scripts\activate       # Windows (PowerShell)
pip install -r requirements.txt
```

**Option B — Using `uv` (faster):**

```bash
uv venv .venv
uv pip install --python .venv/bin/python -r requirements.txt
```

### Start the backend server

```bash
# If the venv is activated:
uvicorn main:app --reload --port 8000

# Or directly without activating:
.venv/bin/uvicorn main:app --reload --port 8000
```

- **API base URL:** `http://localhost:8000`
- **Interactive Swagger docs:** `http://localhost:8000/docs`
- **Uploaded images:** `http://localhost:8000/uploads/<path>`
- **Database:** `backend/database/mymenu.db` (created and seeded automatically on first startup if empty)

---

## 2. Run the Frontend (React + Vite)

Open a **second terminal** and navigate to `frontend/`:

```bash
cd frontend
```

### Install dependencies

```bash
npm install
# or: pnpm install
```

### Configure the API URL (optional)

By default, the frontend calls `http://localhost:8000`. To point it to a different backend URL, create `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000
```

### Start the dev server

```bash
npm run dev
# or: pnpm dev
```

Vite runs with `--host`, so it will print both a local URL (typically `http://localhost:5173`) and a network URL for testing on mobile devices.

### Other frontend scripts

```bash
npm run build     # Production build into frontend/dist/
npm run preview   # Preview the production build locally
npm run lint      # Run ESLint across frontend/
```

---

## 3. Running Both Together (Quick Reference)

| Service | Directory | Command | Default URL |
| :--- | :--- | :--- | :--- |
| Backend | `backend/` | `.venv/bin/uvicorn main:app --reload --port 8000` | `http://localhost:8000` |
| API Docs | — | — | `http://localhost:8000/docs` |
| Frontend | `frontend/` | `npm run dev` | `http://localhost:5173` |

Keep both terminals running while developing.

---

## Image Uploads & Limits

Uploaded images are stored locally inside `backend/uploads/` using an S3/R2-ready per-business layout:

```text
backend/uploads/<business_uid>/
├── businesses/<uuid>.webp    # Business cover / display image
├── categories/<uuid>.webp    # Menu section photos
└── items/<uuid>.webp         # Today's Special dish images
```

Active validation rules:
- **Allowed input formats:** `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`
- **Output format:** Automatically converted to **WebP** using Pillow (`quality=85`)
- **Max image size:** **500 KB** (enforced on both frontend and backend)
- **Max section images:** **5** per menu section
- **Max Today's Special items:** **5** per business

---

## Troubleshooting

- **`ModuleNotFoundError: No module named 'PIL'`**: Reinstall backend dependencies so `Pillow` is present (`pip install -r requirements.txt` or `uv pip install --python .venv/bin/python -r requirements.txt`).
- **Port `8000` or `5173` already in use**: Stop the existing process or pass a different port (`uvicorn main:app --reload --port 8001` and update `VITE_API_URL` in `frontend/.env`, or `npm run dev -- --port 5174`).
- **Frontend cannot reach backend**: Confirm the backend is running at `http://localhost:8000` and that `VITE_API_URL` (if set) has no trailing slash.
- **Reset sample database**: Stop the backend, delete `backend/database/mymenu.db`, and restart the backend — tables and seed data will be recreated automatically.
- **Missing venv `pip` binary**: If the virtual environment was created with `uv`, use `uv pip install --python .venv/bin/python -r requirements.txt`.
