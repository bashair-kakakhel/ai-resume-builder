# ResumeForge AI Project Report

## Chapter 1: Introduction

Students and graduates often struggle to present factual experience clearly. ResumeForge AI provides a guided editor, role-based recommendations, and document export without inventing credentials.

Objectives: authenticated resume creation, AI assistance, templates, analysis, export, and version history.

## Chapter 2: Requirements Analysis

Functional requirements cover accounts, resume CRUD, AI, templates, export, and versions. Non-functional requirements cover security, responsiveness, and local operation without a paid AI key.

## Chapter 3: System Design

See `ARCHITECTURE.md` and `docs/architecture/erd.mmd`.

## Chapter 4: Dataset

240 synthetic profiles, 20 roles, CC BY 4.0. Cleaning is implemented with Pandas. See `datasets/DATASET.md`.

## Chapter 5: Artificial Intelligence Implementation

The hybrid engine uses normalization, TF-IDF, cosine similarity, rules, and optional generative AI. See `AI_METHODOLOGY.md`.

## Chapter 6: Application Implementation

The React frontend talks to FastAPI. Sessions use HTTP-only cookies. PDF export uses Playwright with a ReportLab fallback. DOCX export uses python-docx.

## Chapter 7: Testing and Results

See `TESTING_REPORT.md`. Backend tests passed. Recommendation metrics were computed, not fabricated.

## Chapter 8: Conclusion

The application supports the required academic workflow. Remaining items are GitHub publication, collaborator invitation, and broader end-to-end browser automation.
