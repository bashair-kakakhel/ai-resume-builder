from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session as DbSession

from app.ai.engine import ai_engine
from app.core.deps import get_current_user
from app.core.rate_limit import enforce_rate_limit
from app.database.session import get_db
from app.models.entities import User
from app.schemas.resume import AIAnalyzeRequest, AISkillsRequest, AISummaryRequest, AITextRequest
from app.services.resume_service import get_owned_resume, store_analysis

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/generate-summary")
def generate_summary(payload: AISummaryRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    enforce_rate_limit(f"ai:{user.id}", 40, 60)
    resume = get_owned_resume(db, user, payload.resume_id)
    return ai_engine.generate_summary(db, user, resume, payload.style)


@router.post("/improve-summary")
def improve_summary(payload: AITextRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = get_owned_resume(db, user, payload.resume_id)
    return ai_engine.improve_summary(user, resume, payload.text)


@router.post("/generate-bullets")
def generate_bullets(payload: AITextRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    get_owned_resume(db, user, payload.resume_id)
    return ai_engine.generate_bullets(user, payload.text)


@router.post("/improve-project")
def improve_project(payload: AITextRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    get_owned_resume(db, user, payload.resume_id)
    return ai_engine.improve_project(user, payload.text)


@router.post("/recommend-skills")
def recommend_skills(payload: AISkillsRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = get_owned_resume(db, user, payload.resume_id)
    return ai_engine.recommend_skills(db, resume, payload.target_role)


@router.post("/check-grammar")
def check_grammar(payload: AITextRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    get_owned_resume(db, user, payload.resume_id)
    return ai_engine.check_grammar(user, payload.text)


@router.post("/analyze-resume")
def analyze_resume(payload: AIAnalyzeRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = get_owned_resume(db, user, payload.resume_id)
    analysis = ai_engine.analyze(resume)
    store_analysis(db, resume, analysis)
    return analysis


@router.post("/detect-missing-sections")
def detect_missing(payload: AIAnalyzeRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    resume = get_owned_resume(db, user, payload.resume_id)
    return ai_engine.missing(resume)
