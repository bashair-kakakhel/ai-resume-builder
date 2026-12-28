# Installation

## Prerequisites

- Python 3.12+
- Node.js 22+
- Git

## Manual local setup

1. Copy environment variables:

```powershell
copy .env.example .env
```

2. Install backend dependencies and Chromium:

```powershell
python -m pip install -r backend/requirements-dev.txt
python -m playwright install chromium
```

3. Generate and clean the dataset:

```powershell
python backend/scripts/generate_dataset.py
python backend/scripts/preprocess_dataset.py
```

4. Install frontend dependencies:

```powershell
cd frontend
npm install
```

5. Start the application:

```powershell
.\scripts\start-local.ps1
```

Or start services separately:

```powershell
$env:PYTHONPATH = "backend"
python -m uvicorn app.main:app --app-dir backend --reload --port 8000
cd frontend
npm run dev
```

## Docker

```powershell
copy .env.example .env
docker compose up --build
```

PostgreSQL is used in Compose. Local manual setup uses SQLite. Production deploys to Vercel with Neon; see `DEPLOYMENT.md`.

## Tests

```powershell
$env:PYTHONPATH = "backend"
python -m pytest backend/tests -q
cd frontend
npm test
npm run typecheck
```
