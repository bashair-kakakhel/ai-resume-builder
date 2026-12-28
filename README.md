# ResumeForge AI

ResumeForge AI is a full-stack web application that helps university students, fresh graduates, and professionals create factual, role-specific CVs and resumes.

The system never invents qualifications, employment history, achievements, or skills. Local NLP, TF-IDF similarity, and optional generative AI are used only to improve wording and recommendations based on information the user actually entered.

## Stack

- Frontend: React, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Zustand, React Hook Form, Zod, dnd-kit, Axios, Framer Motion, Lucide
- Backend: FastAPI, SQLAlchemy, Pydantic, Alembic, Uvicorn
- Database: SQLite for local development, Neon Postgres on Vercel
- AI: NumPy, Scikit-learn, TF-IDF, cosine similarity, optional OpenAI-compatible API, local rule fallback
- Documents: Jinja2, Playwright Chromium locally, ReportLab on Vercel, python-docx
- Auth: Argon2id, HTTP-only session cookies, CSRF tokens

## Local URLs

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/health

## Quick start (Windows)

```powershell
copy .env.example .env
python -m pip install -r backend/requirements-dev.txt
python -m playwright install chromium
python backend/scripts/generate_dataset.py
python backend/scripts/preprocess_dataset.py
cd frontend
npm install
cd ..
.\scripts\start-local.ps1
```

Demo account (development only):

- Email: value of `DEMO_EMAIL` in `.env` (default `demo@resumeforge.local`)
- Password: value of `DEMO_PASSWORD` in `.env`

Do not commit `.env`.

## Documentation

See `INSTALLATION.md`, `DEPLOYMENT.md`, `ARCHITECTURE.md`, `DATABASE.md`, `datasets/DATASET.md`, `AI_METHODOLOGY.md`, `API_DOCUMENTATION.md`, `TESTING_REPORT.md`, `USER_MANUAL.md`, `PROJECT_REPORT.md`, `DEMONSTRATION_GUIDE.md`, and `REQUIREMENTS_TRACEABILITY.md`.

## Deploy on Vercel with Neon

The repository includes `vercel.json` for a Vite frontend and FastAPI backend on one Vercel project. Production uses Neon Postgres. Follow `DEPLOYMENT.md` to create the database, set `SECRET_KEY` and the Neon URLs, and deploy.
