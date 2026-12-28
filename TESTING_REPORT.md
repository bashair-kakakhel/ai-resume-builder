# Testing Report

## Automated tests executed

Backend pytest: 10 passed, 0 failed.

Frontend Vitest: 1 passed, 0 failed.

Frontend TypeScript: `tsc -b` completed with no errors after the test file was excluded from the app tsconfig.

## Covered cases

- Health check
- Signup, login, protected dashboard
- Duplicate email
- Invalid login
- Unauthorized access
- Resume isolation between users
- Resume update, skill recommendation, analysis, bullets, version save, PDF export, DOCX export
- Factual summary and bullet constraints
- Student scoring behavior

## AI evaluation (computed)

From `docs/testing/ai_evaluation.json`:

- Profiles evaluated: 48
- Precision@5: 0.5542
- Recall@5: 0.9861
- Duplicate recommendation rate: 0.0

These results were computed on held-out synthetic profiles. They do not measure hiring success.

## Limitations

End-to-end Playwright browser tests for every page were not added as a separate suite. Manual browser verification was used for the landing page and primary navigation after the Tailwind fix. GitHub publication and collaborator invitation remain pending owner authorization.
