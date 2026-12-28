# Architecture

ResumeForge AI uses a modular client-server architecture.

```mermaid
flowchart LR
  Browser[React SPA] --> API[FastAPI /api/v1]
  API --> Auth[Session and CSRF]
  API --> DB[(SQLite locally or Neon Postgres on Vercel)]
  API --> AI[Hybrid AI Engine]
  API --> Docs[PDF and DOCX Export]
  AI --> Dataset[Synthetic Knowledge Base]
  AI --> LLM[Optional Generative Provider]
```

## Layers

- Presentation: React pages, editor, live preview, templates
- API: FastAPI routers with validation and OpenAPI
- Services: authentication, resume persistence, export
- AI: preprocessing, recommendation, writing, scoring
- Persistence: SQLAlchemy models and Alembic migrations
- Hosting: Vercel serves the Vite SPA and FastAPI together; Neon stores production data

## Resume document model

The editor works with a structured JSON resume document. On save, the backend also synchronizes normalized tables required by the academic schema.

## AI fallback

If `AI_API_KEY` is empty or the user has not granted consent, the application uses local templates, rules, and dataset similarity.
