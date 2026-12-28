# Requirements Traceability Matrix

| ID | Requirement | Implementation | API | Frontend | Test | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | Synthetic dataset | `datasets/`, `backend/scripts/` | seed loader | recommendations | dataset scripts | Complete | `datasets/DATASET.md` |
| P2 | UI and editor | `frontend/src` | `/resumes` | editor, dashboard | landing test | Complete | running app |
| P3 | Login and signup | `backend/app/api/auth.py` | `/auth/*` | auth pages | `test_signup_login_and_protected_dashboard` | Complete | pytest |
| P4 | CV editing | resume service + editor | `/resumes/{id}` | `ResumeEditorPage` | `test_resume_ai_and_export` | Complete | pytest |
| P5 | AI assistance | `backend/app/ai` | `/ai/*` | editor and assistant | AI tests | Complete | evaluation JSON |
| P6 | Export and testing | export service | `/export/pdf`, `/export/docx` | download buttons | export test | Complete | pytest PDF/DOCX |
| P7 | Git and docs | repository files | n/a | n/a | n/a | Partial | local git history; GitHub URL pending owner authorization |
