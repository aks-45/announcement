# Institute Announcement Management System

Professional institute-wide announcement platform built with React, Node.js, PostgreSQL, and Python.

## Modules

- `backend/` - Node.js Express API for authentication, announcements, queue management, settings, and PostgreSQL integration.
- `frontend/` - React dashboard for administrators and authorized staff.
- `python-service/` - Windows announcement engine using Microsoft Edge TTS and default audio playback.
- `database/` - PostgreSQL schema definitions and migration scripts.

## Core Workflow

1. Authorized staff log in to the React dashboard.
2. Staff submit Batch Number, Batch Timing, Classroom Number, and Floor Number.
3. Backend validates the request, creates a polite announcement message, stores it in PostgreSQL, and marks it `pending`.
4. Python service polls the backend, claims the next pending announcement, generates voice output, plays it sequentially, and updates the announcement status.
5. Administrators review announcement history and configure voice settings and polling behavior.

## Requirements

- Node.js 20+
- PostgreSQL 14+
- Python 3.11+
- Windows machine with amplifier-connected audio output for the Python service

## Database Setup

Use a local PostgreSQL instance for this project. Create a local database and run the schema script:

```powershell
psql -U postgres -d institute_announcements -f database/schema.sql
```

## Backend Setup

1. Copy environment variables:

```powershell
cd backend
copy .env.example .env
```

2. Optional: use individual PostgreSQL env vars instead of `DATABASE_URL`:

```powershell
setx PGHOST localhost
setx PGPORT 5432
setx PGUSER postgres
setx PGPASSWORD "Aks@#$2230"
setx PGDATABASE 2026
```

3. Create the PostgreSQL schema before seeding the admin user. The project includes a Node-based initializer so `psql` is not required:

```powershell
npm install
npm run db:init
npm run seed:admin
```

The `db:init` script runs `node scripts/initDb.js` which reads `database/schema.sql` and applies it using the configured DB connection (`DATABASE_URL` or `PG*` env vars). Use pgAdmin or `psql` only if you prefer a GUI or already have `psql` installed.

3. Start the backend server:

```powershell
npm run dev
```

The backend listens on `http://localhost:4000` by default.

## Frontend Setup

1. Copy environment variables:

```powershell
cd frontend
copy .env.example .env
```

2. Install dependencies and start the dashboard:

```powershell
npm install
npm run dev
```

Open the application at `http://localhost:5173`.

## Python Announcement Service

1. Create a Python virtual environment:

```powershell
cd python-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

2. Install service dependencies:

```powershell
pip install -r requirements.txt
```

3. Copy environment variables:

```powershell
copy .env.example .env
```

4. Run the service:

```powershell
python announcement_service.py
```

This service uses `BACKEND_SERVICE_API_KEY` to authenticate with the backend and will poll for pending announcements.

## Production Deployment (aaPanel)

1. In `frontend/`, verify `frontend/.env.production` contains:

```env
VITE_API_URL=/api
```

2. Build the frontend:

```powershell
cd frontend
npm install
npm run build
```

3. Copy the generated `frontend/dist` folder into the backend repo location so `backend/src/app.js` can serve the static files in production.

4. Create `backend/.env` from `backend/.env.example`, then set production values:

```powershell
cd backend
copy .env.example .env
```

5. In production, set at minimum:

- `NODE_ENV=production`
- `PORT=4000`
- `SERVICE_API_KEY` (matches `BACKEND_SERVICE_API_KEY` in the Python service)
- `JWT_SECRET`
- `SESSION_SECRET`
- `COOKIE_SECURE=true` when using HTTPS

6. Start the backend in aaPanel using Node.js and ensure the app can reach the built frontend assets.

7. Keep the `python-service` running on the local Windows machine. Configure its `.env` with `BACKEND_SERVICE_API_KEY`, and set `BACKEND_BASE_URL` to the public backend URL if needed.

## Notes

- The backend uses secure cookie-based session auth for staff and admin access.
- The Python service claims announcements atomically to ensure sequential playback.
- Use strong values for `JWT_SECRET` and `SERVICE_API_KEY` in production.
- Keep the Python service running on the amplifier-connected Windows machine.
