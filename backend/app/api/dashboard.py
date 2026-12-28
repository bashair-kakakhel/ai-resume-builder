from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session as DbSession

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.entities import Resume, User
from app.services.resume_service import TEMPLATE_NAMES

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/statistics")
def statistics(db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resumes = db.query(Resume).filter(Resume.user_id == user.id).all()
    scores = [item.quality_score for item in resumes if item.quality_score is not None]
    return {
        "total_resumes": len(resumes),
        "completed_resumes": len([item for item in resumes if item.status == "completed"]),
        "draft_resumes": len([item for item in resumes if item.status != "completed"]),
        "average_quality_score": round(sum(scores) / len(scores), 1) if scores else 0,
        "total_downloads": sum(item.download_count for item in resumes),
    }


@router.get("/recent-resumes")
def recent_resumes(db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (
        db.query(Resume)
        .filter(Resume.user_id == user.id)
        .order_by(Resume.updated_at.desc())
        .limit(8)
        .all()
    )
    return [
        {
            "id": item.id,
            "title": item.title,
            "target_role": item.target_role,
            "template_id": item.template_id,
            "template_name": TEMPLATE_NAMES.get(item.template_id, item.template_id),
            "status": item.status,
            "completion_percent": item.completion_percent,
            "quality_score": item.quality_score,
            "updated_at": item.updated_at,
        }
        for item in rows
    ]
