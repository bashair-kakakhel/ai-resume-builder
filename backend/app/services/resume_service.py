from copy import deepcopy
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session as DbSession

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.entities import (
    Achievement,
    Certification,
    CustomSection,
    Education,
    ExportHistory,
    Internship,
    Language,
    Project,
    Resume,
    ResumeAnalysis,
    ResumePersonalInformation,
    ResumeSection,
    ResumeSettings,
    ResumeSkill,
    ResumeVersion,
    Template,
    User,
    VolunteerExperience,
    WorkExperience,
)
from app.schemas.resume import DEFAULT_SECTION_ORDER, ResumeCreate, ResumeSettingsUpdate, ResumeUpdate, empty_resume_content
from app.ai.analysis import score_resume


TEMPLATE_NAMES = {
    "professional-classic": "Professional Classic",
    "modern-executive": "Modern Executive",
    "minimal": "Minimal",
    "tech-developer": "Tech Developer",
    "student": "Student",
    "creative-professional": "Creative Professional",
}


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def get_owned_resume(db: DbSession, user: User, resume_id: str) -> Resume:
    resume = db.get(Resume, resume_id)
    if not resume:
        raise NotFoundError("Resume not found")
    if resume.user_id != user.id:
        raise ForbiddenError()
    return resume


def completion_percent(content: dict[str, Any]) -> int:
    personal = content.get("personal") or {}
    checks = [
        bool(personal.get("fullName")),
        bool(personal.get("email")),
        bool(content.get("summary")),
        bool(content.get("education")),
        bool(content.get("skills")),
        bool(content.get("projects") or content.get("experience") or content.get("internships")),
    ]
    return int(round(100 * sum(1 for item in checks if item) / len(checks)))


def default_settings(resume_id: str) -> ResumeSettings:
    return ResumeSettings(resume_id=resume_id, section_order=DEFAULT_SECTION_ORDER.copy(), hidden_sections=[])


def serialize_settings(settings: ResumeSettings | None) -> dict[str, Any]:
    if not settings:
        return {
            "font_family": "Inter",
            "font_size": 11,
            "heading_size": 14,
            "accent_color": "#4F46E5",
            "line_spacing": 1.35,
            "page_margin": 16,
            "page_size": "A4",
            "show_photo": False,
            "section_order": DEFAULT_SECTION_ORDER.copy(),
            "hidden_sections": [],
        }
    return {
        "font_family": settings.font_family,
        "font_size": settings.font_size,
        "heading_size": settings.heading_size,
        "accent_color": settings.accent_color,
        "line_spacing": settings.line_spacing,
        "page_margin": settings.page_margin,
        "page_size": settings.page_size,
        "show_photo": settings.show_photo,
        "section_order": settings.section_order or DEFAULT_SECTION_ORDER.copy(),
        "hidden_sections": settings.hidden_sections or [],
    }


def serialize_resume(resume: Resume) -> dict[str, Any]:
    return {
        "id": resume.id,
        "title": resume.title,
        "target_role": resume.target_role,
        "experience_level": resume.experience_level,
        "preferred_industry": resume.preferred_industry,
        "resume_type": resume.resume_type,
        "template_id": resume.template_id,
        "template_name": TEMPLATE_NAMES.get(resume.template_id, resume.template_id),
        "status": resume.status,
        "completion_percent": resume.completion_percent,
        "quality_score": resume.quality_score,
        "download_count": resume.download_count,
        "summary": resume.summary,
        "content": resume.content_json or empty_resume_content(),
        "settings": serialize_settings(resume.settings),
        "updated_at": resume.updated_at,
        "created_at": resume.created_at,
        "last_saved_at": resume.last_saved_at,
    }


def _sync_normalized(db: DbSession, resume: Resume, content: dict[str, Any]) -> None:
    personal = content.get("personal") or {}
    if resume.personal is None:
        resume.personal = ResumePersonalInformation(resume_id=resume.id)
        db.add(resume.personal)
    mapping = {
        "full_name": personal.get("fullName", ""),
        "job_title": personal.get("jobTitle", ""),
        "email": personal.get("email", ""),
        "phone": personal.get("phone", ""),
        "city": personal.get("city", ""),
        "country": personal.get("country", ""),
        "linkedin_url": personal.get("linkedin", ""),
        "github_url": personal.get("github", ""),
        "portfolio_url": personal.get("portfolio", ""),
        "website_url": personal.get("website", ""),
        "photo_path": personal.get("photoUrl", ""),
    }
    for key, value in mapping.items():
        setattr(resume.personal, key, value or "")

    for model in [Education, WorkExperience, Internship, Project, ResumeSkill, Certification, Achievement, Language, VolunteerExperience, CustomSection, ResumeSection]:
        db.query(model).filter(model.resume_id == resume.id).delete()

    for index, item in enumerate(content.get("education") or []):
        db.add(Education(resume_id=resume.id, institution=item.get("institution", ""), degree=item.get("degree", ""), field_of_study=item.get("fieldOfStudy", ""), start_date=item.get("startDate", ""), end_date=item.get("endDate", ""), currently_studying=bool(item.get("currentlyStudying")), gpa=item.get("gpa", ""), location=item.get("location", ""), coursework=item.get("coursework", ""), description=item.get("description", ""), position=index))
    for index, item in enumerate(content.get("experience") or []):
        db.add(WorkExperience(resume_id=resume.id, company=item.get("company", ""), job_title=item.get("jobTitle", ""), employment_type=item.get("employmentType", ""), location=item.get("location", ""), start_date=item.get("startDate", ""), end_date=item.get("endDate", ""), currently_working=bool(item.get("currentlyWorking")), responsibilities=item.get("responsibilities", ""), achievements=item.get("achievements", ""), position=index))
    for index, item in enumerate(content.get("internships") or []):
        db.add(Internship(resume_id=resume.id, organization=item.get("organization", ""), title=item.get("title", ""), duration=item.get("duration", ""), location=item.get("location", ""), responsibilities=item.get("responsibilities", ""), technologies=item.get("technologies", ""), learning_outcomes=item.get("learningOutcomes", ""), position=index))
    for index, item in enumerate(content.get("projects") or []):
        db.add(Project(resume_id=resume.id, name=item.get("name", ""), role=item.get("role", ""), start_date=item.get("startDate", ""), end_date=item.get("endDate", ""), technologies=item.get("technologies", ""), description=item.get("description", ""), contributions=item.get("contributions", ""), github_url=item.get("githubUrl", ""), live_url=item.get("liveUrl", ""), position=index))
    for index, item in enumerate(content.get("skills") or []):
        db.add(ResumeSkill(resume_id=resume.id, name=item.get("name", ""), category=item.get("category", "technical"), proficiency=item.get("proficiency", ""), position=index))
    for index, item in enumerate(content.get("certifications") or []):
        db.add(Certification(resume_id=resume.id, name=item.get("name", ""), issuer=item.get("issuer", ""), issue_date=item.get("issueDate", ""), expiry_date=item.get("expiryDate", ""), credential_id=item.get("credentialId", ""), credential_url=item.get("credentialUrl", ""), position=index))
    for index, item in enumerate(content.get("achievements") or []):
        db.add(Achievement(resume_id=resume.id, title=item.get("title", ""), organization=item.get("organization", ""), date=item.get("date", ""), description=item.get("description", ""), position=index))
    for index, item in enumerate(content.get("languages") or []):
        db.add(Language(resume_id=resume.id, name=item.get("name", ""), proficiency=item.get("proficiency", ""), position=index))
    for index, item in enumerate(content.get("volunteer") or []):
        db.add(VolunteerExperience(resume_id=resume.id, organization=item.get("organization", ""), role=item.get("role", ""), start_date=item.get("startDate", ""), end_date=item.get("endDate", ""), description=item.get("description", ""), position=index))
    extra_map = {
        "leadership": content.get("leadership") or [],
        "publications": content.get("publications") or [],
        "workshops": content.get("workshops") or [],
        "conferences": content.get("conferences") or [],
        "references": content.get("references") or [],
        "interests": content.get("interests") or [],
        "custom": content.get("customSections") or [],
    }
    position = 0
    for section_type, items in extra_map.items():
        db.add(CustomSection(resume_id=resume.id, section_type=section_type, title=section_type.title(), items=items, content="", position=position))
        position += 1
    hidden = set(content.get("hiddenSections") or [])
    collapsed = set(content.get("collapsedSections") or [])
    order = content.get("sectionOrder") or DEFAULT_SECTION_ORDER
    for index, key in enumerate(order):
        db.add(ResumeSection(resume_id=resume.id, section_key=key, title=key.replace("-", " ").title(), position=index, is_visible=key not in hidden, is_collapsed=key in collapsed))


def create_resume(db: DbSession, user: User, payload: ResumeCreate) -> Resume:
    content = empty_resume_content()
    if user.profile:
        content["personal"]["fullName"] = user.full_name
        content["personal"]["email"] = user.email
        content["personal"]["phone"] = user.profile.phone
        content["personal"]["city"] = user.profile.city
        content["personal"]["country"] = user.profile.country
        content["personal"]["linkedin"] = user.profile.linkedin_url
        content["personal"]["github"] = user.profile.github_url
        content["personal"]["portfolio"] = user.profile.portfolio_url
        content["personal"]["website"] = user.profile.website_url
        content["personal"]["jobTitle"] = payload.target_role
    resume = Resume(
        user_id=user.id,
        title=payload.title,
        target_role=payload.target_role,
        experience_level=payload.experience_level,
        preferred_industry=payload.preferred_industry,
        resume_type=payload.resume_type,
        template_id=payload.template_id or (user.profile.default_template_id if user.profile else "professional-classic"),
        content_json=content,
        summary="",
        completion_percent=completion_percent(content),
    )
    db.add(resume)
    db.flush()
    settings = default_settings(resume.id)
    if user.profile:
        settings.font_family = user.profile.default_font
        settings.page_size = user.profile.default_page_size
        settings.accent_color = user.profile.default_accent_color
    db.add(settings)
    db.flush()
    _sync_normalized(db, resume, content)
    db.commit()
    db.refresh(resume)
    return resume


def update_resume(db: DbSession, resume: Resume, payload: ResumeUpdate) -> Resume:
    data = payload.model_dump(exclude_unset=True)
    content = data.pop("content", None)
    for key, value in data.items():
        setattr(resume, key, value)
    if content is not None:
        merged = empty_resume_content()
        merged.update(resume.content_json or {})
        merged.update(content)
        resume.content_json = merged
        resume.summary = merged.get("summary", resume.summary)
        resume.completion_percent = completion_percent(merged)
        analysis = score_resume(merged, resume.experience_level, resume.target_role)
        resume.quality_score = analysis["overall_score"]
        resume.status = "completed" if resume.completion_percent >= 80 else "draft"
        _sync_normalized(db, resume, merged)
        if resume.settings:
            resume.settings.section_order = merged.get("sectionOrder") or resume.settings.section_order
            resume.settings.hidden_sections = merged.get("hiddenSections") or []
    resume.last_saved_at = utcnow()
    db.commit()
    db.refresh(resume)
    return resume


def duplicate_resume(db: DbSession, user: User, resume: Resume) -> Resume:
    clone = Resume(
        user_id=user.id,
        title=f"{resume.title} (Copy)",
        target_role=resume.target_role,
        experience_level=resume.experience_level,
        preferred_industry=resume.preferred_industry,
        resume_type=resume.resume_type,
        template_id=resume.template_id,
        status=resume.status,
        completion_percent=resume.completion_percent,
        quality_score=resume.quality_score,
        summary=resume.summary,
        content_json=deepcopy(resume.content_json or empty_resume_content()),
    )
    db.add(clone)
    db.flush()
    settings = serialize_settings(resume.settings)
    db.add(ResumeSettings(resume_id=clone.id, **{k: settings[k] for k in settings}))
    _sync_normalized(db, clone, clone.content_json)
    db.commit()
    db.refresh(clone)
    return clone


def snapshot_resume(resume: Resume) -> dict[str, Any]:
    return {
        "title": resume.title,
        "target_role": resume.target_role,
        "experience_level": resume.experience_level,
        "preferred_industry": resume.preferred_industry,
        "resume_type": resume.resume_type,
        "template_id": resume.template_id,
        "summary": resume.summary,
        "content": deepcopy(resume.content_json or {}),
        "settings": serialize_settings(resume.settings),
    }


def save_version(db: DbSession, resume: Resume, label: str) -> ResumeVersion:
    version = ResumeVersion(resume_id=resume.id, label=label or "Saved version", snapshot=snapshot_resume(resume))
    db.add(version)
    db.commit()
    db.refresh(version)
    return version


def restore_version(db: DbSession, resume: Resume, version: ResumeVersion) -> Resume:
    save_version(db, resume, "Auto snapshot before restore")
    snap = version.snapshot or {}
    resume.title = snap.get("title", resume.title)
    resume.target_role = snap.get("target_role", resume.target_role)
    resume.experience_level = snap.get("experience_level", resume.experience_level)
    resume.preferred_industry = snap.get("preferred_industry", resume.preferred_industry)
    resume.resume_type = snap.get("resume_type", resume.resume_type)
    resume.template_id = snap.get("template_id", resume.template_id)
    resume.summary = snap.get("summary", "")
    resume.content_json = snap.get("content") or empty_resume_content()
    resume.completion_percent = completion_percent(resume.content_json)
    if resume.settings and snap.get("settings"):
        for key, value in snap["settings"].items():
            if hasattr(resume.settings, key):
                setattr(resume.settings, key, value)
    _sync_normalized(db, resume, resume.content_json)
    resume.last_saved_at = utcnow()
    db.commit()
    db.refresh(resume)
    return resume


def update_settings(db: DbSession, resume: Resume, payload: ResumeSettingsUpdate) -> Resume:
    if resume.settings is None:
        resume.settings = default_settings(resume.id)
        db.add(resume.settings)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(resume.settings, key, value)
    content = resume.content_json or empty_resume_content()
    if payload.section_order is not None:
        content["sectionOrder"] = payload.section_order
    if payload.hidden_sections is not None:
        content["hiddenSections"] = payload.hidden_sections
    resume.content_json = content
    db.commit()
    db.refresh(resume)
    return resume


def store_analysis(db: DbSession, resume: Resume, analysis: dict[str, Any]) -> ResumeAnalysis:
    record = ResumeAnalysis(
        resume_id=resume.id,
        overall_score=analysis["overall_score"],
        breakdown=analysis["breakdown"],
        strengths=analysis["strengths"],
        missing=analysis["missing"],
        recommendations=analysis["recommendations"],
        keywords=analysis["keywords"],
        warnings=analysis["warnings"],
    )
    resume.quality_score = analysis["overall_score"]
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def record_export(db: DbSession, resume: Resume, user: User, fmt: str, filename: str) -> None:
    resume.download_count += 1
    db.add(ExportHistory(resume_id=resume.id, user_id=user.id, format=fmt, filename=filename, template_id=resume.template_id))
    db.commit()


def list_templates(db: DbSession) -> list[Template]:
    return db.query(Template).all()
