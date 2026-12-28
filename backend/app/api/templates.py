from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session as DbSession

from app.core.deps import get_current_user
from app.core.exceptions import NotFoundError
from app.database.session import get_db
from app.models.entities import Template, User
from app.schemas.resume import ResumeSettingsUpdate
from app.services.resume_service import get_owned_resume, serialize_resume, update_settings

router = APIRouter(tags=["templates"])


@router.get("/templates")
def list_templates(db: DbSession = Depends(get_db)):
    rows = db.query(Template).all()
    return [
        {
            "id": row.id,
            "name": row.name,
            "slug": row.slug,
            "description": row.description,
            "layout": row.layout,
            "is_ats_friendly": row.is_ats_friendly,
            "preview_accent": row.preview_accent,
        }
        for row in rows
    ]


@router.get("/templates/{template_id}")
def get_template(template_id: str, db: DbSession = Depends(get_db)):
    row = db.get(Template, template_id)
    if not row:
        raise NotFoundError("Template not found")
    return {
        "id": row.id,
        "name": row.name,
        "slug": row.slug,
        "description": row.description,
        "layout": row.layout,
        "is_ats_friendly": row.is_ats_friendly,
        "preview_accent": row.preview_accent,
    }


@router.patch("/resumes/{resume_id}/template")
def change_template(resume_id: str, payload: dict, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = get_owned_resume(db, user, resume_id)
    template_id = payload.get("template_id")
    if not db.get(Template, template_id):
        raise NotFoundError("Template not found")
    resume.template_id = template_id
    db.commit()
    db.refresh(resume)
    return serialize_resume(resume)


@router.patch("/resumes/{resume_id}/settings")
def change_settings(
    resume_id: str,
    payload: ResumeSettingsUpdate,
    db: DbSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    resume = get_owned_resume(db, user, resume_id)
    resume = update_settings(db, resume, payload)
    return serialize_resume(resume)
