"""Create five academic test resumes and export PDF/DOCX samples."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from fastapi.testclient import TestClient

from app.main import app

OUT = ROOT / "docs" / "sample-resumes"
OUT.mkdir(parents=True, exist_ok=True)

PROFILES = [
    {
        "email": "case1.student@example.com",
        "name": "Amina Student",
        "title": "Student Frontend Resume",
        "role": "Frontend Developer",
        "level": "student",
        "type": "student",
        "summary": "Computer science student building accessible interfaces with HTML, CSS, JavaScript, and React.",
        "skills": ["HTML", "CSS", "JavaScript", "React"],
        "education": [{"institution": "City College", "degree": "BS", "fieldOfStudy": "Computer Science", "startDate": "2023", "endDate": "", "currentlyStudying": True, "gpa": "", "location": "Lahore", "coursework": "Web Engineering", "description": ""}],
        "projects": [{"name": "Campus Portal", "role": "Developer", "startDate": "2025", "endDate": "2025", "technologies": "React, CSS", "description": "Developed a campus event listing interface using React.", "contributions": "", "githubUrl": "", "liveUrl": ""}],
        "experience": [],
        "internships": [],
        "certifications": [],
    },
    {
        "email": "case2.graduate@example.com",
        "name": "Hassan Graduate",
        "title": "Graduate Software Engineer Resume",
        "role": "Software Engineer",
        "level": "fresh-graduate",
        "type": "fresh-graduate",
        "summary": "Software engineering graduate with internship experience, academic projects, and documented certifications.",
        "skills": ["Python", "SQL", "Git", "Testing"],
        "education": [{"institution": "National University of Technology", "degree": "BS", "fieldOfStudy": "Software Engineering", "startDate": "2021", "endDate": "2025", "currentlyStudying": False, "gpa": "3.4", "location": "", "coursework": "", "description": ""}],
        "projects": [{"name": "Library API", "role": "Developer", "startDate": "2024", "endDate": "2025", "technologies": "Python, FastAPI", "description": "Implemented a library catalog API using Python and FastAPI.", "contributions": "", "githubUrl": "", "liveUrl": ""}],
        "experience": [],
        "internships": [{"organization": "Northwind Labs", "title": "Software Intern", "duration": "3 months", "location": "", "responsibilities": "Supported API testing and documentation.", "technologies": "Python", "learningOutcomes": "Practiced code review."}],
        "certifications": [{"name": "Python Fundamentals", "issuer": "Campus Academy", "issueDate": "2024", "expiryDate": "", "credentialId": "", "credentialUrl": ""}],
    },
    {
        "email": "case3.senior@example.com",
        "name": "Sara Backend",
        "title": "Senior Backend Resume",
        "role": "Backend Developer",
        "level": "experienced",
        "type": "professional",
        "summary": "Backend developer with multiple employment records, SQL experience, and documented certifications.",
        "skills": ["Python", "SQL", "PostgreSQL", "Docker", "REST APIs"],
        "education": [{"institution": "Metro Institute", "degree": "BS", "fieldOfStudy": "Computer Science", "startDate": "2014", "endDate": "2018", "currentlyStudying": False, "gpa": "", "location": "", "coursework": "", "description": ""}],
        "projects": [],
        "experience": [
            {"company": "Cedar Analytics", "jobTitle": "Backend Developer", "employmentType": "Full-time", "location": "", "startDate": "2019", "endDate": "2022", "currentlyWorking": False, "responsibilities": "Implemented REST APIs and maintained PostgreSQL schemas.", "achievements": ""},
            {"company": "Summit Digital", "jobTitle": "Senior Backend Developer", "employmentType": "Full-time", "location": "", "startDate": "2022", "endDate": "", "currentlyWorking": True, "responsibilities": "Designed authenticated backend services with Python.", "achievements": ""},
        ],
        "internships": [],
        "certifications": [{"name": "Cloud Practitioner", "issuer": "Training Partner", "issueDate": "2023", "expiryDate": "", "credentialId": "", "credentialUrl": ""}],
    },
    {
        "email": "case4.designer@example.com",
        "name": "Lina Designer",
        "title": "Graphic Designer Resume",
        "role": "Graphic Designer",
        "level": "junior",
        "type": "professional",
        "summary": "Graphic designer with portfolio projects and freelance layout work.",
        "skills": ["Adobe Photoshop", "Adobe Illustrator", "Typography", "Branding"],
        "education": [{"institution": "Metro Institute of Design", "degree": "BDes", "fieldOfStudy": "Graphic Design", "startDate": "2019", "endDate": "2023", "currentlyStudying": False, "gpa": "", "location": "", "coursework": "", "description": ""}],
        "projects": [{"name": "Cafe Identity", "role": "Designer", "startDate": "2024", "endDate": "2024", "technologies": "Illustrator", "description": "Designed a cafe brand identity including logo and menu layout.", "contributions": "", "githubUrl": "", "liveUrl": "https://example.com/portfolio"}],
        "experience": [{"company": "Freelance", "jobTitle": "Graphic Designer", "employmentType": "Freelance", "location": "", "startDate": "2023", "endDate": "", "currentlyWorking": True, "responsibilities": "Created layout and branding assets for small business clients.", "achievements": ""}],
        "internships": [],
        "certifications": [],
    },
    {
        "email": "case5.incomplete@example.com",
        "name": "Complex Profile",
        "title": "Incomplete Complex Resume",
        "role": "Data Analyst",
        "level": "junior",
        "type": "professional",
        "summary": "Analyst working with SQL and spreadsheets. Description includes special characters: café, naïve, 日本語.",
        "skills": ["SQL", "SQL", "Excel", "Python"],
        "education": [{"institution": "City College", "degree": "BS", "fieldOfStudy": "Statistics", "startDate": "2024", "endDate": "2020", "currentlyStudying": False, "gpa": "", "location": "", "coursework": "", "description": "Long description " * 40}],
        "projects": [{"name": "Survey Dashboard", "role": "Analyst", "startDate": "2025", "endDate": "2025", "technologies": "Excel", "description": "Analyzed survey responses and prepared charts for a class presentation.", "contributions": "", "githubUrl": "", "liveUrl": ""}],
        "experience": [],
        "internships": [],
        "certifications": [],
    },
]


def csrf(client: TestClient) -> dict[str, str]:
    token = client.get("/api/v1/auth/csrf").json()["csrf_token"]
    return {"X-CSRF-Token": token}


def main() -> None:
    results = []
    with TestClient(app) as client:
        for index, profile in enumerate(PROFILES, start=1):
            headers = csrf(client)
            signup = client.post("/api/v1/auth/signup", json={"full_name": profile["name"], "email": profile["email"], "password": "Password123", "confirm_password": "Password123", "accept_terms": True}, headers=headers)
            if signup.status_code == 409:
                headers = csrf(client)
                client.post("/api/v1/auth/login", json={"email": profile["email"], "password": "Password123"}, headers=headers)
            headers = {"X-CSRF-Token": client.cookies.get("rf_csrf")}
            resume = client.post("/api/v1/resumes", json={"title": profile["title"], "target_role": profile["role"], "experience_level": profile["level"], "resume_type": profile["type"], "template_id": "professional-classic"}, headers=headers).json()
            content = resume["content"]
            content["personal"]["fullName"] = profile["name"]
            content["personal"]["email"] = profile["email"]
            content["personal"]["city"] = "Lahore"
            content["personal"]["country"] = "Pakistan"
            content["summary"] = profile["summary"]
            content["skills"] = [{"name": skill, "category": "technical"} for skill in profile["skills"]]
            content["education"] = profile["education"]
            content["projects"] = profile["projects"]
            content["experience"] = profile["experience"]
            content["internships"] = profile["internships"]
            content["certifications"] = profile["certifications"]
            if index == 5:
                missing = client.post("/api/v1/ai/detect-missing-sections", json={"resume_id": resume["id"]}, headers=headers).json()
                content["skills"] = [{"name": "SQL", "category": "technical"}, {"name": "Excel", "category": "technical"}, {"name": "Python", "category": "technical"}]
                content["education"][0]["startDate"] = "2020"
                content["education"][0]["endDate"] = "2024"
                content["personal"]["phone"] = "+92 300 1111111"
            else:
                missing = client.post("/api/v1/ai/detect-missing-sections", json={"resume_id": resume["id"]}, headers=headers).json()
            client.patch(f"/api/v1/resumes/{resume['id']}", json={"content": content, "summary": content["summary"]}, headers=headers)
            recs = client.post("/api/v1/ai/recommend-skills", json={"resume_id": resume["id"]}, headers=headers).json()
            analysis = client.post("/api/v1/ai/analyze-resume", json={"resume_id": resume["id"]}, headers=headers).json()
            client.post(f"/api/v1/resumes/{resume['id']}/versions", json={"label": f"Case {index} snapshot"}, headers=headers)
            pdf = client.post(f"/api/v1/resumes/{resume['id']}/export/pdf", headers=headers)
            docx = client.post(f"/api/v1/resumes/{resume['id']}/export/docx", headers=headers)
            pdf_name = f"case{index}.pdf"
            docx_name = f"case{index}.docx"
            (OUT / pdf_name).write_bytes(pdf.content)
            (OUT / docx_name).write_bytes(docx.content)
            results.append({
                "case": index,
                "resume_id": resume["id"],
                "pdf_status": pdf.status_code,
                "docx_status": docx.status_code,
                "pdf_header": pdf.content[:4].decode("latin1", errors="ignore"),
                "docx_header": docx.content[:2].decode("latin1", errors="ignore"),
                "score": analysis.get("overall_score"),
                "recommendations": len(recs.get("recommended") or []),
                "missing_issues": len(missing.get("issues") or []),
            })
            client.post("/api/v1/auth/logout", headers=headers)
    report = ROOT / "docs" / "testing" / "sample_resume_results.json"
    report.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
