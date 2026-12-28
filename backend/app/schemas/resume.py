from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


DEFAULT_SECTION_ORDER = [
    "personal",
    "summary",
    "education",
    "skills",
    "projects",
    "experience",
    "internships",
    "certifications",
    "achievements",
    "languages",
    "volunteer",
    "leadership",
    "publications",
    "workshops",
    "conferences",
    "references",
    "interests",
    "custom",
]


def empty_resume_content() -> dict[str, Any]:
    return {
        "personal": {
            "fullName": "",
            "jobTitle": "",
            "email": "",
            "phone": "",
            "city": "",
            "country": "",
            "linkedin": "",
            "github": "",
            "portfolio": "",
            "website": "",
            "photoUrl": "",
        },
        "summary": "",
        "education": [],
        "skills": [],
        "projects": [],
        "experience": [],
        "internships": [],
        "certifications": [],
        "achievements": [],
        "languages": [],
        "volunteer": [],
        "leadership": [],
        "publications": [],
        "workshops": [],
        "conferences": [],
        "references": [],
        "interests": [],
        "customSections": [],
        "sectionOrder": DEFAULT_SECTION_ORDER.copy(),
        "hiddenSections": [],
        "collapsedSections": [],
    }


class ResumeCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    target_role: str = ""
    experience_level: str = "student"
    preferred_industry: str = ""
    resume_type: str = "student"
    template_id: str = "professional-classic"


class ResumeUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    target_role: Optional[str] = None
    experience_level: Optional[str] = None
    preferred_industry: Optional[str] = None
    resume_type: Optional[str] = None
    template_id: Optional[str] = None
    status: Optional[str] = None
    content: Optional[dict[str, Any]] = None
    summary: Optional[str] = None


class ResumeSettingsUpdate(BaseModel):
    font_family: Optional[str] = None
    font_size: Optional[int] = None
    heading_size: Optional[int] = None
    accent_color: Optional[str] = None
    line_spacing: Optional[float] = None
    page_margin: Optional[int] = None
    page_size: Optional[str] = None
    show_photo: Optional[bool] = None
    section_order: Optional[list[str]] = None
    hidden_sections: Optional[list[str]] = None


class ResumeListItem(BaseModel):
    id: str
    title: str
    target_role: str
    template_id: str
    template_name: str
    status: str
    completion_percent: int
    quality_score: Optional[float]
    updated_at: datetime
    created_at: datetime


class VersionCreate(BaseModel):
    label: str = "Saved version"


class AISummaryRequest(BaseModel):
    resume_id: str
    style: str = "professional"


class AITextRequest(BaseModel):
    resume_id: str
    text: str = ""
    section: str = "summary"


class AISkillsRequest(BaseModel):
    resume_id: str
    target_role: Optional[str] = None


class AIAnalyzeRequest(BaseModel):
    resume_id: str


class ExportRequest(BaseModel):
    confirm: bool = True
