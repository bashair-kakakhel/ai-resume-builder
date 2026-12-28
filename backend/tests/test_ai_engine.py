from app.ai.analysis import score_resume
from app.ai.writing import factual_summary, improve_bullets
from app.schemas.resume import empty_resume_content


def test_summary_does_not_invent_metrics():
    content = empty_resume_content()
    content["personal"]["fullName"] = "Amina Khan"
    content["personal"]["jobTitle"] = "Frontend Developer"
    content["skills"] = [{"name": "React", "category": "technical"}]
    content["projects"] = [{"name": "Portfolio Site"}]
    summary = factual_summary(content, "Frontend Developer", "professional")
    assert "React" in summary
    assert "%" not in summary


def test_bullets_keep_user_facts():
    bullets = improve_bullets("I made a website for managing student attendance using React and Python.")
    assert bullets
    assert "React" in bullets[0]
    assert "Python" in bullets[0]
    assert "%" not in bullets[0]


def test_student_not_penalized_for_missing_jobs():
    content = empty_resume_content()
    content["personal"]["fullName"] = "Amina Khan"
    content["personal"]["email"] = "amina@example.com"
    content["education"] = [{"institution": "City College", "degree": "BS"}]
    content["projects"] = [{"name": "Campus App", "description": "Built a campus information app for students."}]
    content["skills"] = [{"name": "HTML"}, {"name": "CSS"}]
    result = score_resume(content, "student", "Frontend Developer")
    assert result["overall_score"] > 0
    assert any("optional" in item["message"].lower() or "alternative" in item["message"].lower() or item["severity"] == "info" for item in result["missing"])
