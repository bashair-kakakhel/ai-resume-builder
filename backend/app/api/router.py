from fastapi import APIRouter

from app.api import ai, auth, dashboard, profile, resumes, templates

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(profile.router)
api_router.include_router(dashboard.router)
api_router.include_router(resumes.router)
api_router.include_router(templates.router)
api_router.include_router(ai.router)
