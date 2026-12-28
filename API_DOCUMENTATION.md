# API Documentation

Base path: `/api/v1`

Interactive docs: `http://localhost:8000/docs`

## Authentication

- `POST /auth/signup`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /auth/me`
- `GET /auth/csrf`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

Authenticated requests use the HTTP-only `rf_session` cookie. Mutating requests require `X-CSRF-Token`.

## Main resources

- Profile: `/profile`
- Dashboard: `/dashboard/statistics`, `/dashboard/recent-resumes`
- Resumes: `/resumes`, `/resumes/{id}`, duplicate, sections, versions, export
- Templates: `/templates`
- AI: `/ai/generate-summary`, `/ai/improve-summary`, `/ai/generate-bullets`, `/ai/improve-project`, `/ai/recommend-skills`, `/ai/check-grammar`, `/ai/analyze-resume`, `/ai/detect-missing-sections`

All resume, AI, export, and version routes enforce ownership.
