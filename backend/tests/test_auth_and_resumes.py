from tests.conftest import csrf_headers


def signup(client, email="student@example.com"):
    headers = csrf_headers(client)
    response = client.post(
        "/api/v1/auth/signup",
        json={
            "full_name": "Test Student",
            "email": email,
            "password": "Password123",
            "confirm_password": "Password123",
            "accept_terms": True,
        },
        headers=headers,
    )
    return response


def test_health(client):
    assert client.get("/health").json()["status"] == "ok"


def test_signup_login_and_protected_dashboard(client):
    created = signup(client)
    assert created.status_code == 200
    assert "password" not in created.text
    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    stats = client.get("/api/v1/dashboard/statistics")
    assert stats.status_code == 200
    assert stats.json()["total_resumes"] == 0


def test_duplicate_email(client):
    assert signup(client).status_code == 200
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": client.cookies.get("rf_csrf")})
    again = signup(client)
    assert again.status_code == 409


def test_invalid_login(client):
    signup(client)
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": client.cookies.get("rf_csrf")})
    headers = csrf_headers(client)
    response = client.post("/api/v1/auth/login", json={"email": "student@example.com", "password": "WrongPass1"}, headers=headers)
    assert response.status_code == 401


def test_resume_isolation(client):
    signup(client, "one@example.com")
    resume = client.post("/api/v1/resumes", json={"title": "One", "target_role": "Frontend Developer"}, headers={"X-CSRF-Token": client.cookies.get("rf_csrf")})
    resume_id = resume.json()["id"]
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": client.cookies.get("rf_csrf")})
    signup(client, "two@example.com")
    stolen = client.get(f"/api/v1/resumes/{resume_id}")
    assert stolen.status_code == 403


def test_resume_ai_and_export(client):
    signup(client)
    headers = {"X-CSRF-Token": client.cookies.get("rf_csrf")}
    resume = client.post("/api/v1/resumes", json={"title": "Frontend Resume", "target_role": "Frontend Developer"}, headers=headers).json()
    content = resume["content"]
    content["personal"]["fullName"] = "Test Student"
    content["personal"]["email"] = "student@example.com"
    content["summary"] = "Computer science student building accessible interfaces with HTML, CSS, JavaScript, and React."
    content["education"] = [{"institution": "City College", "degree": "BS", "fieldOfStudy": "Computer Science", "startDate": "2023", "endDate": "", "currentlyStudying": True, "gpa": "", "location": "", "coursework": "Web Engineering", "description": ""}]
    content["skills"] = [{"name": "HTML", "category": "technical"}, {"name": "CSS", "category": "technical"}, {"name": "JavaScript", "category": "technical"}]
    content["projects"] = [{"name": "Attendance App", "role": "Developer", "startDate": "2025", "endDate": "2025", "technologies": "React, Python", "description": "I made a website for managing student attendance using React and Python.", "contributions": "", "githubUrl": "", "liveUrl": ""}]
    updated = client.patch(f"/api/v1/resumes/{resume['id']}", json={"content": content}, headers=headers)
    assert updated.status_code == 200
    skills = client.post("/api/v1/ai/recommend-skills", json={"resume_id": resume["id"]}, headers=headers)
    assert skills.status_code == 200
    assert skills.json()["recommended"]
    analysis = client.post("/api/v1/ai/analyze-resume", json={"resume_id": resume["id"]}, headers=headers)
    assert analysis.json()["overall_score"] > 0
    bullets = client.post("/api/v1/ai/generate-bullets", json={"resume_id": resume["id"], "text": content["projects"][0]["description"]}, headers=headers)
    assert bullets.json()["bullets"]
    version = client.post(f"/api/v1/resumes/{resume['id']}/versions", json={"label": "Checkpoint"}, headers=headers)
    assert version.status_code == 200
    pdf = client.post(f"/api/v1/resumes/{resume['id']}/export/pdf", headers=headers)
    assert pdf.status_code == 200
    assert pdf.content[:4] == b"%PDF"
    docx = client.post(f"/api/v1/resumes/{resume['id']}/export/docx", headers=headers)
    assert docx.status_code == 200
    assert docx.content[:2] == b"PK"


def test_unauthorized(client):
    assert client.get("/api/v1/dashboard/statistics").status_code == 401
