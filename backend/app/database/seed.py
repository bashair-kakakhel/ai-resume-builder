from sqlalchemy.orm import Session as DbSession

from app.ai.recommender import recommender
from app.ai.role_catalog import ROLE_SKILL_SEEDS, TARGET_ROLES
from app.core.config import settings
from app.core.security import hash_password
from app.models.entities import DatasetProfile, RoleSkill, Skill, TargetRole, Template, User, UserProfile

TEMPLATES = [
    ("professional-classic", "Professional Classic", "Single-column, text-first professional layout.", "single", True, "#111827"),
    ("modern-executive", "Modern Executive", "Two-column layout with a professional sidebar.", "two-column", False, "#4F46E5"),
    ("minimal", "Minimal", "Clean typography, thin dividers, and balanced whitespace.", "single", True, "#0F172A"),
    ("tech-developer", "Tech Developer", "Project and skills focused layout for technical roles.", "single", True, "#4F46E5"),
    ("student", "Student", "Education-first layout for academic and internship applications.", "single", True, "#0F172A"),
    ("creative-professional", "Creative Professional", "Controlled color accents with optional photo and portfolio emphasis.", "single", False, "#7C3AED"),
]


def seed_templates(db: DbSession) -> None:
    for item in TEMPLATES:
        if not db.get(Template, item[0]):
            db.add(Template(id=item[0], name=item[1], slug=item[0], description=item[2], layout=item[3], is_ats_friendly=item[4], preview_accent=item[5]))
    db.commit()


def seed_roles(db: DbSession) -> None:
    for role_name in TARGET_ROLES:
        role = db.query(TargetRole).filter(TargetRole.name == role_name).first()
        if not role:
            role = TargetRole(name=role_name, slug=role_name.lower().replace(" ", "-").replace("/", "-"), description=f"Target role: {role_name}")
            db.add(role)
            db.flush()
        seeds = ROLE_SKILL_SEEDS[role_name]
        for skill_name in seeds["core"] + seeds["supporting"]:
            if not db.query(Skill).filter(Skill.name == skill_name).first():
                db.add(Skill(name=skill_name, category="technical" if skill_name in seeds["core"] else "supporting"))
            existing = db.query(RoleSkill).filter(RoleSkill.role_id == role.id, RoleSkill.skill_name == skill_name).first()
            if not existing:
                db.add(RoleSkill(role_id=role.id, skill_name=skill_name, category="core" if skill_name in seeds["core"] else "supporting", frequency=1, importance=0.8 if skill_name in seeds["core"] else 0.4))
    db.commit()


def seed_demo_user(db: DbSession) -> None:
    if settings.app_env == "production":
        return
    email = settings.demo_email.lower()
    if db.query(User).filter(User.email == email).first():
        return
    user = User(email=email, password_hash=hash_password(settings.demo_password), full_name="Demo Candidate", email_verified=True)
    db.add(user)
    db.flush()
    db.add(UserProfile(user_id=user.id, headline="Computer Science Student", city="Lahore", country="Pakistan"))
    db.commit()


def _dataset_path():
    from pathlib import Path
    import os

    from app.core.config import BACKEND_DIR, ROOT_DIR

    dataset_env = os.getenv("DATASET_PATH", "").strip()
    candidates = [
        Path(dataset_env) if dataset_env else None,
        BACKEND_DIR / "datasets" / "processed" / "cleaned_profiles.json",
        ROOT_DIR / "datasets" / "processed" / "cleaned_profiles.json",
    ]
    for path in candidates:
        if path and path.exists():
            return path
    return None


def seed_dataset_if_present(db: DbSession) -> None:
    if db.query(DatasetProfile).count() > 0:
        recommender.fit_from_db(db)
        return
    import json

    path = _dataset_path()
    if path is None:
        recommender.fit_from_records([])
        return
    records = json.loads(path.read_text(encoding="utf-8"))
    db.add_all(
        [
            DatasetProfile(
                profile_code=record["profile_id"],
                split=record.get("split", "development"),
                full_name=record["full_name"],
                target_role=record["target_role"],
                experience_level=record["experience_level"],
                education=record.get("education", ""),
                degree=record.get("degree", ""),
                field_of_study=record.get("field_of_study", ""),
                technical_skills=record.get("technical_skills", []),
                soft_skills=record.get("soft_skills", []),
                projects=record.get("projects", []),
                internships=record.get("internships", []),
                work_experience=record.get("work_experience", []),
                certifications=record.get("certifications", []),
                achievements=record.get("achievements", []),
                languages=record.get("languages", []),
                professional_summary=record.get("professional_summary", ""),
                profile_text=record.get("profile_text", ""),
            )
            for record in records
        ]
    )
    db.commit()
    recommender.fit_from_db(db)


def run_seed(db: DbSession) -> None:
    seed_templates(db)
    seed_roles(db)
    seed_demo_user(db)
    seed_dataset_if_present(db)
