from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session as DbSession

from app.core.deps import get_current_user
from app.core.exceptions import AppError, NotFoundError
from app.database.session import get_db
from app.models.entities import Resume, ResumeVersion, User
from app.schemas.resume import ResumeCreate, ResumeUpdate, VersionCreate
from app.services import resume_service
from app.services.export_service import export_docx, export_pdf, safe_filename, validate_export

router = APIRouter(prefix="/resumes", tags=["resumes"])


@router.get("")
def list_resumes(
    q: str = "",
    status: str = "",
    sort: str = "updated",
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    db: DbSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Resume).filter(Resume.user_id == user.id)
    if q:
        query = query.filter(Resume.title.ilike(f"%{q}%") | Resume.target_role.ilike(f"%{q}%"))
    if status:
        query = query.filter(Resume.status == status)
    if sort == "title":
        query = query.order_by(Resume.title.asc())
    elif sort == "score":
        query = query.order_by(Resume.quality_score.desc())
    else:
        query = query.order_by(Resume.updated_at.desc())
    total = query.count()
    rows = query.offset((page - 1) * page_size).limit(page_size).all()
    return {"total": total, "page": page, "page_size": page_size, "items": [resume_service.serialize_resume(item) for item in rows]}


@router.post("")
def create_resume(payload: ResumeCreate, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.create_resume(db, user, payload)
    return resume_service.serialize_resume(resume)


@router.get("/{resume_id}")
def get_resume(resume_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    return resume_service.serialize_resume(resume)


@router.patch("/{resume_id}")
def patch_resume(resume_id: str, payload: ResumeUpdate, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    resume = resume_service.update_resume(db, resume, payload)
    return resume_service.serialize_resume(resume)


@router.delete("/{resume_id}")
def delete_resume(resume_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    db.delete(resume)
    db.commit()
    return {"ok": True}


@router.post("/{resume_id}/duplicate")
def duplicate(resume_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    clone = resume_service.duplicate_resume(db, user, resume)
    return resume_service.serialize_resume(clone)


@router.get("/{resume_id}/sections")
def get_sections(resume_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    return {"content": resume.content_json, "sections": [
        {"id": item.id, "section_key": item.section_key, "title": item.title, "position": item.position, "is_visible": item.is_visible, "is_collapsed": item.is_collapsed}
        for item in sorted(resume.sections, key=lambda row: row.position)
    ]}


@router.post("/{resume_id}/sections")
def add_section_item(resume_id: str, payload: dict, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    content = resume.content_json or {}
    key = payload.get("section")
    item = payload.get("item") or {}
    collection_map = {
        "education": "education",
        "skills": "skills",
        "projects": "projects",
        "experience": "experience",
        "internships": "internships",
        "certifications": "certifications",
        "achievements": "achievements",
        "languages": "languages",
        "volunteer": "volunteer",
        "leadership": "leadership",
        "publications": "publications",
        "workshops": "workshops",
        "conferences": "conferences",
        "references": "references",
        "interests": "interests",
        "custom": "customSections",
    }
    collection = collection_map.get(key)
    if not collection:
        raise AppError("Unknown section")
    content.setdefault(collection, []).append(item)
    resume_service.update_resume(db, resume, ResumeUpdate(content=content))
    return resume_service.serialize_resume(resume)


@router.patch("/{resume_id}/sections/{section_id}")
def update_section(resume_id: str, section_id: str, payload: dict, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    section = next((item for item in resume.sections if item.id == section_id), None)
    if not section:
        raise NotFoundError("Section not found")
    if "is_visible" in payload:
        section.is_visible = bool(payload["is_visible"])
    if "is_collapsed" in payload:
        section.is_collapsed = bool(payload["is_collapsed"])
    if "title" in payload:
        section.title = payload["title"]
    db.commit()
    return {"ok": True}


@router.delete("/{resume_id}/sections/{section_id}")
def delete_section_item(resume_id: str, section_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    content = resume.content_json or {}
    for key in ["education", "skills", "projects", "experience", "internships", "certifications", "achievements", "languages", "volunteer"]:
        items = content.get(key) or []
        content[key] = [item for item in items if item.get("id") != section_id]
    resume_service.update_resume(db, resume, ResumeUpdate(content=content))
    return resume_service.serialize_resume(resume)


@router.put("/{resume_id}/sections/reorder")
def reorder_sections(resume_id: str, payload: dict, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    content = resume.content_json or {}
    content["sectionOrder"] = payload.get("section_order") or content.get("sectionOrder")
    resume_service.update_resume(db, resume, ResumeUpdate(content=content))
    return resume_service.serialize_resume(resume)


@router.get("/{resume_id}/versions")
def list_versions(resume_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    rows = db.query(ResumeVersion).filter(ResumeVersion.resume_id == resume.id).order_by(ResumeVersion.created_at.desc()).all()
    return [{"id": item.id, "label": item.label, "created_at": item.created_at} for item in rows]


@router.post("/{resume_id}/versions")
def create_version(resume_id: str, payload: VersionCreate, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    version = resume_service.save_version(db, resume, payload.label)
    return {"id": version.id, "label": version.label, "created_at": version.created_at}


@router.get("/{resume_id}/versions/{version_id}")
def get_version(resume_id: str, version_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume_service.get_owned_resume(db, user, resume_id)
    version = db.get(ResumeVersion, version_id)
    if not version or version.resume_id != resume_id:
        raise NotFoundError("Version not found")
    return {"id": version.id, "label": version.label, "created_at": version.created_at, "snapshot": version.snapshot}


@router.post("/{resume_id}/versions/{version_id}/restore")
def restore_version(resume_id: str, version_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    version = db.get(ResumeVersion, version_id)
    if not version or version.resume_id != resume_id:
        raise NotFoundError("Version not found")
    resume = resume_service.restore_version(db, resume, version)
    return resume_service.serialize_resume(resume)


@router.delete("/{resume_id}/versions/{version_id}")
def delete_version(resume_id: str, version_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume_service.get_owned_resume(db, user, resume_id)
    version = db.get(ResumeVersion, version_id)
    if not version or version.resume_id != resume_id:
        raise NotFoundError("Version not found")
    db.delete(version)
    db.commit()
    return {"ok": True}


@router.post("/{resume_id}/export/pdf")
def download_pdf(resume_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    errors = validate_export(resume)
    if errors:
        raise AppError("; ".join(errors), 422, "export_validation")
    pdf = export_pdf(resume)
    filename = safe_filename(resume, "pdf")
    resume_service.record_export(db, resume, user, "pdf", filename)
    return Response(content=pdf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{filename}"'})


@router.post("/{resume_id}/export/docx")
def download_docx(resume_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    errors = validate_export(resume)
    if errors:
        raise AppError("; ".join(errors), 422, "export_validation")
    data = export_docx(resume)
    filename = safe_filename(resume, "docx")
    resume_service.record_export(db, resume, user, "docx", filename)
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{resume_id}/export-history")
def export_history(resume_id: str, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = resume_service.get_owned_resume(db, user, resume_id)
    return [
        {"id": item.id, "format": item.format, "filename": item.filename, "template_id": item.template_id, "created_at": item.created_at}
        for item in resume.exports
    ]
