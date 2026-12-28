from app.ai.role_catalog import ROLE_SKILL_SEEDS, normalize_role
from app.ai.text_preprocess import unique_skills
from app.ai.validation import is_valid_date, is_valid_email, is_valid_url, dates_in_order


def detect_missing(content: dict, experience_level: str, target_role: str) -> list[dict]:
    personal = content.get("personal") or {}
    issues: list[dict] = []
    student_like = experience_level in {"student", "internship", "fresh-graduate", "entry"}

    def add(code: str, section: str, message: str, severity: str = "warning"):
        issues.append({"code": code, "section": section, "message": message, "severity": severity})

    if not personal.get("fullName"):
        add("missing_name", "personal", "Add your full name.", "error")
    if not personal.get("email") or not is_valid_email(personal.get("email", "")):
        add("missing_email", "personal", "Add a valid email address.", "error")
    if not personal.get("phone"):
        add("missing_phone", "personal", "Add a phone number so employers can contact you.")
    if not target_role:
        add("missing_role", "personal", "Select a target job role.")
    if not (content.get("summary") or "").strip():
        add("missing_summary", "summary", "Add a professional summary based on your actual background.")
    if not content.get("education"):
        add("missing_education", "education", "Add at least one education record.")
    skills = content.get("skills") or []
    if not skills:
        add("missing_skills", "skills", "Add technical or role-relevant skills.")
    names = [str(item.get("name", "")).strip().lower() for item in skills if isinstance(item, dict)]
    duplicates = {name for name in names if name and names.count(name) > 1}
    if duplicates:
        add("duplicate_skills", "skills", "Remove duplicate skills: " + ", ".join(sorted(duplicates)))
    if not content.get("projects") and student_like:
        add("missing_projects", "projects", "Students and early-career applicants should include academic or personal projects.")
    if not student_like and not content.get("experience") and not content.get("projects"):
        add("missing_experience", "experience", "Add professional experience or substantial projects.")
    if not content.get("experience") and student_like:
        add("student_experience_ok", "experience", "Professional employment is optional for students. Projects, coursework, internships, and volunteering are suitable alternatives.", "info")

    for key in ["linkedin", "github", "portfolio", "website"]:
        value = personal.get(key) or ""
        if value and not is_valid_url(value):
            add("invalid_url", "personal", f"The {key} URL is not valid.")

    for collection, section, start_key, end_key, current_key in [
        ("education", "education", "startDate", "endDate", "currentlyStudying"),
        ("experience", "experience", "startDate", "endDate", "currentlyWorking"),
        ("projects", "projects", "startDate", "endDate", None),
    ]:
        for item in content.get(collection) or []:
            start = item.get(start_key, "")
            end = item.get(end_key, "")
            current = bool(item.get(current_key)) if current_key else False
            if start and not is_valid_date(start) or end and not is_valid_date(end):
                add("invalid_dates", section, f"Check dates in the {section} section.")
            if not dates_in_order(start, end, current):
                add("date_order", section, f"An end date occurs before a start date in {section}.")
            description = item.get("description") or item.get("responsibilities") or ""
            if collection == "experience" and item.get("company") and len(description.split()) < 8:
                add("incomplete_experience", "experience", "Expand an experience description with clear responsibilities.")
            if len(description) > 900:
                add("long_paragraph", section, "Shorten a long paragraph into concise bullet points.")

    for section in ["certifications", "achievements", "internships", "volunteer"]:
        if section in (content.get("hiddenSections") or []):
            continue
    empty_optional = [key for key in ["certifications", "achievements"] if not content.get(key)]
    if empty_optional:
        add("empty_optional", empty_optional[0], "Optional sections can stay empty. Add items only if they are factual.", "info")
    return issues


def score_resume(content: dict, experience_level: str, target_role: str) -> dict:
    personal = content.get("personal") or {}
    skills = unique_skills([item.get("name", "") for item in content.get("skills") or [] if isinstance(item, dict)])
    role = normalize_role(target_role)
    role_skills = ROLE_SKILL_SEEDS.get(role, ROLE_SKILL_SEEDS["Software Engineer"])
    expected = unique_skills(role_skills["core"] + role_skills["supporting"])
    overlap = [skill for skill in skills if skill.lower() in {item.lower() for item in expected}]

    completeness = 0
    completeness += 4 if personal.get("fullName") else 0
    completeness += 4 if personal.get("email") else 0
    completeness += 3 if content.get("summary") else 0
    completeness += 3 if content.get("education") else 0
    completeness += 3 if skills else 0
    completeness += 3 if content.get("projects") or content.get("experience") else 0

    skill_score = min(20, int(round(20 * (len(overlap) / max(len(role_skills["core"]), 1)))))
    if skills:
        skill_score = max(skill_score, min(12, len(skills)))

    summary = content.get("summary") or ""
    content_quality = 8 if 40 <= len(summary.split()) <= 90 else (5 if summary else 0)
    bullet_sources = []
    for item in (content.get("projects") or []) + (content.get("experience") or []):
        bullet_sources.append(item.get("description") or item.get("responsibilities") or "")
    if any(len(text.split()) >= 12 for text in bullet_sources):
        content_quality += 8
    elif bullet_sources:
        content_quality += 4
    content_quality = min(20, content_quality + (4 if len(summary) < 700 else 0))

    student_like = experience_level in {"student", "internship", "fresh-graduate", "entry"}
    if student_like:
        evidence = 8 if content.get("projects") else 0
        evidence += 4 if content.get("internships") else 0
        evidence += 3 if content.get("education") else 0
    else:
        evidence = 8 if content.get("experience") else 0
        evidence += 4 if content.get("projects") else 0
        evidence += 3 if content.get("internships") or content.get("certifications") else 0
    evidence = min(15, evidence)

    education_score = 0
    if content.get("education"):
        education_score = 6
        first = content["education"][0]
        if first.get("degree") and first.get("institution"):
            education_score = 10

    formatting = 6
    if len(summary) > 900:
        formatting -= 2
    if any(len((item.get("description") or "")) > 1200 for item in content.get("projects") or []):
        formatting -= 2
    formatting = max(4, min(10, formatting + (2 if skills else 0)))

    contact = 0
    contact += 2 if personal.get("email") and is_valid_email(personal.get("email", "")) else 0
    contact += 1 if personal.get("phone") else 0
    contact += 1 if personal.get("city") or personal.get("country") else 0
    contact += 1 if personal.get("linkedin") or personal.get("github") or personal.get("portfolio") else 0

    breakdown = {
        "completeness": {"score": completeness, "max": 20, "label": "Profile Completeness"},
        "skills": {"score": skill_score, "max": 20, "label": "Role-Relevant Skills"},
        "content": {"score": content_quality, "max": 20, "label": "Content Quality"},
        "evidence": {"score": evidence, "max": 15, "label": "Relevant Experience or Projects"},
        "education": {"score": education_score, "max": 10, "label": "Education"},
        "formatting": {"score": formatting, "max": 10, "label": "Formatting and Readability"},
        "contact": {"score": contact, "max": 5, "label": "Contact Information"},
    }
    overall = sum(item["score"] for item in breakdown.values())
    missing = detect_missing(content, experience_level, target_role)
    strengths = []
    if skills:
        strengths.append("Skills are listed and can be matched against the target role.")
    if content.get("projects"):
        strengths.append("Project work provides evidence of applied ability.")
    if content.get("education"):
        strengths.append("Education details are present.")
    if personal.get("email"):
        strengths.append("Contact email is available.")
    recommendations = [
        {"section": item["section"], "message": item["message"]}
        for item in missing
        if item["severity"] != "info"
    ]
    keywords = expected[:10]
    warnings = [item["message"] for item in missing if item["code"] in {"invalid_url", "invalid_dates", "long_paragraph", "duplicate_skills"}]
    return {
        "overall_score": overall,
        "label": "Internal resume quality and readability estimate",
        "disclaimer": "This score does not guarantee ATS acceptance, interviews, or employment.",
        "breakdown": breakdown,
        "strengths": strengths,
        "missing": missing,
        "recommendations": recommendations,
        "keywords": keywords,
        "warnings": warnings,
        "checklist": recommendations,
    }
