# Database

Local development uses SQLite. Production on Vercel uses Neon Postgres through the pooled `DATABASE_URL`. Alembic uses `DATABASE_URL_UNPOOLED`.

## Tables

users, user_profiles, sessions, password_reset_tokens, resumes, resume_personal_information, education, work_experiences, internships, projects, skills, resume_skills, certifications, achievements, languages, volunteer_experiences, custom_sections, resume_sections, templates, resume_settings, resume_versions, ai_suggestions, resume_analysis, export_history, target_roles, role_skills, dataset_profiles.

## Ownership

Every resume query is filtered by the authenticated user. Cross-user access returns HTTP 403.

## Migrations

Alembic revision `0001_initial` creates the current schema from SQLAlchemy metadata. Revision `0002_avatar_data` stores profile images in the database so they survive serverless deploys. Application startup also calls `create_all` and adds `avatar_data` when needed.

## ERD

See `docs/architecture/erd.mmd`.
