# Deploy ResumeForge AI on Vercel with Neon

This project is set up as one Vercel project with two services:

- `frontend`: Vite React SPA
- `backend`: FastAPI Python function

Production data lives in Neon Postgres. Local development can keep using SQLite.

## What Vercel and Neon provide

Vercel builds the frontend, runs FastAPI as a Python function, and routes:

- `/api/*`, `/health`, `/docs`, `/redoc`, and `/openapi.json` to FastAPI
- every other path to the React app, including client-side routes such as `/app/resumes`

The browser stays on one origin, so session cookies and CSRF keep working with `SameSite=Lax`.

Neon stores users, resumes, sessions, avatars, and the synthetic recommendation dataset. The app uses the pooled `DATABASE_URL`. Alembic uses the direct `DATABASE_URL_UNPOOLED` connection.

Vercel functions cannot keep uploaded files or Chromium. Avatars are stored in Neon, and PDF export uses ReportLab on Vercel.

## Required accounts

- A Vercel account
- A Neon account, or the Neon integration from the Vercel Marketplace

Do not commit `.env` or database passwords.

## 1. Create the Neon database

1. Create a Neon project in the same region as your Vercel functions. The default Vercel region is `iad1` (`us-east-1`).
2. Copy both connection strings:
   - pooled: `DATABASE_URL` with `-pooler` in the host
   - direct: `DATABASE_URL_UNPOOLED`
3. Keep `sslmode=require` on both URLs.

You can also add Neon from the Vercel project Storage tab. That integration injects `DATABASE_URL` and `DATABASE_URL_UNPOOLED` automatically.

## 2. Import the repository into Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Vercel, choose **Add New Project** and import the repository.
3. Leave the root directory as the repository root so `vercel.json` can see `frontend/` and `backend/`.
4. Framework detection can stay automatic. The service config already sets Vite and FastAPI.

## 3. Set environment variables

Add these for Production and Preview:

| Name | Value |
| --- | --- |
| `SECRET_KEY` | A long random string |
| `DATABASE_URL` | Neon pooled URL |
| `DATABASE_URL_UNPOOLED` | Neon direct URL |
| `APP_ENV` | `production` |
| `COOKIE_SECURE` | `true` |
| `AI_API_KEY` | Optional. Leave empty to use the local AI fallback |

`FRONTEND_URL` can stay unset. On Vercel the API allows the deployment URL automatically.

Never use the development `SECRET_KEY` values in production. Startup refuses to boot if they are still set.

## 4. Deploy

Deploy from the Vercel dashboard or with:

```powershell
npx vercel
```

The first request after a cold start creates missing tables and seeds templates, target roles, and the bundled dataset. Demo login is skipped in production.

Optional schema migration from a machine that has the unpooled URL:

```powershell
$env:DATABASE_URL_UNPOOLED = "postgresql://..."
$env:PYTHONPATH = "backend"
cd backend
alembic upgrade head
```

## 5. Verify the deployment

Open these URLs on the Vercel domain:

- `/` landing page
- `/health` should return `"status": "ok"` and `"database": "ok"`
- `/signup` create an account, then `/app`

Create a resume, refresh the editor, and export PDF or DOCX.

## Local development after this change

Local setup still uses SQLite. Install the development extras when you want Playwright PDFs and tests:

```powershell
python -m pip install -r backend/requirements-dev.txt
python -m playwright install chromium
```

The Vercel runtime uses `backend/requirements.txt`, which leaves out Playwright, Pandas, and pytest so the function stays within size limits.

## Preview deployments

If the Neon Vercel integration is connected with preview branching, each preview can receive its own database branch. Startup `create_all` plus seed will initialize an empty preview database.

## Limits

- PDF files on Vercel use the ReportLab renderer, not Chromium.
- Uploaded avatars are stored in Postgres because the function filesystem is temporary.
- Generative AI stays optional. Without `AI_API_KEY`, writing help and recommendations use the local engine.
