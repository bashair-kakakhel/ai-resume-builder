import base64
from io import BytesIO
from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import FileResponse
from PIL import Image
from sqlalchemy.orm import Session as DbSession

from app.core.config import settings
from app.core.deps import get_current_session, get_current_user
from app.core.exceptions import AppError, AuthError, ConflictError, NotFoundError
from app.core.security import hash_password, verify_password
from app.database.session import get_db
from app.models.entities import Session, User, UserProfile
from app.schemas.auth import ChangePasswordRequest, ProfileUpdate, SessionPublic
from app.services.auth_service import destroy_all_sessions, profile_payload

router = APIRouter(prefix="/profile", tags=["profile"])
ALLOWED_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


@router.get("")
def get_profile(user: User = Depends(get_current_user)):
    return profile_payload(user)


@router.patch("")
def update_profile(payload: ProfileUpdate, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    data = payload.model_dump(exclude_unset=True)
    if "full_name" in data and data["full_name"]:
        user.full_name = data.pop("full_name")
    if "email" in data and data["email"]:
        email = str(data.pop("email")).lower()
        existing = db.query(User).filter(User.email == email, User.id != user.id).first()
        if existing:
            raise ConflictError("An account with this email already exists")
        user.email = email
    profile = user.profile or UserProfile(user_id=user.id)
    for key, value in data.items():
        if hasattr(profile, key) and value is not None:
            setattr(profile, key, value)
    db.add(profile)
    db.commit()
    db.refresh(user)
    return profile_payload(user)


def _processed_avatar(data: bytes) -> bytes:
    try:
        with Image.open(BytesIO(data)) as image:
            image.verify()
        with Image.open(BytesIO(data)) as image:
            image = image.convert("RGB")
            image.thumbnail((512, 512))
            buffer = BytesIO()
            image.save(buffer, format="JPEG", quality=85)
            return buffer.getvalue()
    except Exception as exc:
        raise AppError("The uploaded file is not a valid image.") from exc


@router.post("/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    db: DbSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if file.content_type not in ALLOWED_TYPES:
        raise AppError("Upload a JPEG, PNG, or WebP image.")
    data = await file.read()
    if len(data) > settings.max_upload_mb * 1024 * 1024:
        raise AppError("Image exceeds the maximum upload size.")
    processed = _processed_avatar(data)
    profile = user.profile or UserProfile(user_id=user.id)
    profile.avatar_data = "data:image/jpeg;base64," + base64.b64encode(processed).decode("ascii")
    profile.avatar_path = ""
    if not settings.on_vercel:
        try:
            upload_dir = Path(settings.upload_dir)
            upload_dir.mkdir(parents=True, exist_ok=True)
            filename = f"{user.id}.jpg"
            (upload_dir / filename).write_bytes(processed)
            profile.avatar_path = filename
        except OSError:
            profile.avatar_path = ""
    db.add(profile)
    db.commit()
    db.refresh(user)
    return profile_payload(user)


@router.get("/avatar-file/{filename}")
def avatar_file(filename: str, user: User = Depends(get_current_user)):
    if filename != (user.profile.avatar_path if user.profile else ""):
        raise NotFoundError("Avatar not found")
    path = Path(settings.upload_dir) / filename
    if not path.exists():
        raise NotFoundError("Avatar not found")
    return FileResponse(path)


@router.delete("/avatar")
def delete_avatar(db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    if user.profile:
        if user.profile.avatar_path:
            path = Path(settings.upload_dir) / user.profile.avatar_path
            if path.exists():
                path.unlink()
        user.profile.avatar_path = ""
        user.profile.avatar_data = ""
        db.commit()
    return profile_payload(user)


@router.post("/change-password")
def change_password(payload: ChangePasswordRequest, db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    if not verify_password(payload.current_password, user.password_hash):
        raise AuthError("Current password is incorrect")
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"ok": True}


@router.get("/sessions")
def list_sessions(
    db: DbSession = Depends(get_db),
    user: User = Depends(get_current_user),
    current: Session = Depends(get_current_session),
):
    rows = db.query(Session).filter(Session.user_id == user.id).all()
    return [
        SessionPublic(
            id=row.id,
            user_agent=row.user_agent,
            ip_address=row.ip_address,
            created_at=row.created_at,
            last_seen_at=row.last_seen_at,
            expires_at=row.expires_at,
            current=row.id == current.id,
        )
        for row in rows
    ]


@router.post("/logout-all")
def logout_all(db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    destroy_all_sessions(db, user.id)
    return {"ok": True}


@router.get("/export-data")
def export_personal_data(user: User = Depends(get_current_user)):
    return {
        "profile": profile_payload(user),
        "resumes": [{"id": resume.id, "title": resume.title, "content": resume.content_json} for resume in user.resumes],
    }


@router.delete("/account")
def delete_account(db: DbSession = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(user)
    db.commit()
    return {"ok": True}
