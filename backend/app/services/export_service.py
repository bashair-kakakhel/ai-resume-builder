import io
import re
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from jinja2 import Environment, FileSystemLoader, select_autoescape

from app.core.exceptions import AppError
from app.models.entities import Resume
from app.services.resume_service import serialize_settings
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

TEMPLATE_DIR = Path(__file__).resolve().parents[1] / "templates"
env = Environment(loader=FileSystemLoader(str(TEMPLATE_DIR)), autoescape=select_autoescape(["html"]))

TEMPLATE_CLASS = {
    "professional-classic": "classic",
    "modern-executive": "executive",
    "minimal": "minimal",
    "tech-developer": "tech",
    "student": "student",
    "creative-professional": "creative",
}


def safe_filename(resume: Resume, ext: str) -> str:
    personal = (resume.content_json or {}).get("personal") or {}
    name = personal.get("fullName") or resume.title or "Resume"
    role = resume.target_role or "Resume"
    raw = f"{name}_{role}_Resume.{ext}"
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", raw).strip("_")
    return cleaned or f"Resume.{ext}"


def validate_export(resume: Resume) -> list[str]:
    content = resume.content_json or {}
    personal = content.get("personal") or {}
    errors = []
    if not personal.get("fullName"):
        errors.append("Full name is required before export.")
    if not personal.get("email"):
        errors.append("Email address is required before export.")
    if not resume.target_role:
        errors.append("Target role is required before export.")
    return errors


def render_html(resume: Resume) -> str:
    settings = serialize_settings(resume.settings)
    content = resume.content_json or {}
    template = env.get_template("resume.html")
    page_size = "A4" if settings["page_size"].upper() == "A4" else "Letter"
    return template.render(
        resume=resume,
        content=content,
        settings=settings,
        template_id=resume.template_id,
        template_class=TEMPLATE_CLASS.get(resume.template_id, "classic"),
        accent=settings["accent_color"],
        font_family=settings["font_family"],
        font_size=settings["font_size"],
        heading_size=settings["heading_size"],
        line_spacing=settings["line_spacing"],
        margin=settings["page_margin"],
        page_size=page_size,
    )


def _fallback_pdf(resume: Resume) -> bytes:
    content = resume.content_json or {}
    personal = content.get("personal") or {}
    settings = serialize_settings(resume.settings)
    buffer = io.BytesIO()
    pagesize = A4 if settings["page_size"].upper() == "A4" else letter
    document = SimpleDocTemplate(buffer, pagesize=pagesize)
    styles = getSampleStyleSheet()
    story = [
        Paragraph(personal.get("fullName") or resume.title, styles["Title"]),
        Paragraph(personal.get("jobTitle") or resume.target_role, styles["Heading2"]),
        Paragraph(" | ".join(part for part in [personal.get("email"), personal.get("phone")] if part), styles["Normal"]),
        Spacer(1, 12),
    ]
    if content.get("summary"):
        story += [Paragraph("Professional Summary", styles["Heading2"]), Paragraph(content["summary"], styles["Normal"]), Spacer(1, 8)]
    if content.get("skills"):
        story += [Paragraph("Skills", styles["Heading2"]), Paragraph(", ".join(item.get("name", "") for item in content["skills"]), styles["Normal"])]
    document.build(story)
    return buffer.getvalue()


def export_pdf(resume: Resume) -> bytes:
    html = render_html(resume)
    settings = serialize_settings(resume.settings)
    page_format = "A4" if settings["page_size"].upper() == "A4" else "Letter"
    try:
        from playwright.sync_api import sync_playwright

        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            page = browser.new_page()
            page.route("**/*", lambda route: route.continue_() if route.request.url.startswith("data:") or route.request.resource_type in {"document", "stylesheet"} else route.abort())
            page.set_content(html, wait_until="load")
            pdf = page.pdf(
                format=page_format,
                print_background=True,
                margin={"top": f"{settings['page_margin']}mm", "bottom": f"{settings['page_margin']}mm", "left": f"{settings['page_margin']}mm", "right": f"{settings['page_margin']}mm"},
            )
            browser.close()
            return pdf
    except Exception:
        return _fallback_pdf(resume)


def _add_hyperlink(paragraph, text: str, url: str) -> None:
    paragraph.add_run(f"{text}: {url}")


def export_docx(resume: Resume) -> bytes:
    content = resume.content_json or {}
    personal = content.get("personal") or {}
    settings = serialize_settings(resume.settings)
    document = Document()
    section = document.sections[0]
    margin = Inches(settings["page_margin"] / 25.4)
    section.top_margin = margin
    section.bottom_margin = margin
    section.left_margin = margin
    section.right_margin = margin

    heading = document.add_heading(personal.get("fullName") or resume.title, level=0)
    heading.runs[0].font.color.rgb = RGBColor(17, 24, 39)
    subtitle = document.add_paragraph(personal.get("jobTitle") or resume.target_role)
    subtitle.runs[0].italic = True
    contact_bits = [personal.get("email"), personal.get("phone"), " ".join(part for part in [personal.get("city"), personal.get("country")] if part)]
    document.add_paragraph(" | ".join(bit for bit in contact_bits if bit))
    for label, key in [("LinkedIn", "linkedin"), ("GitHub", "github"), ("Portfolio", "portfolio"), ("Website", "website")]:
        if personal.get(key):
            p = document.add_paragraph()
            _add_hyperlink(p, label, personal.get(key))

    def add_heading(text: str) -> None:
        document.add_heading(text, level=1)

    hidden = set(content.get("hiddenSections") or [])
    if "summary" not in hidden and content.get("summary"):
        add_heading("Professional Summary")
        document.add_paragraph(content["summary"])
    if "education" not in hidden and content.get("education"):
        add_heading("Education")
        for item in content["education"]:
            p = document.add_paragraph()
            run = p.add_run(f"{item.get('degree', '')} {item.get('fieldOfStudy', '')}".strip())
            run.bold = True
            document.add_paragraph(f"{item.get('institution', '')} | {item.get('startDate', '')} - {'Present' if item.get('currentlyStudying') else item.get('endDate', '')}")
            if item.get("coursework"):
                document.add_paragraph(f"Coursework: {item['coursework']}")
    if "skills" not in hidden and content.get("skills"):
        add_heading("Skills")
        document.add_paragraph(", ".join(skill.get("name", "") for skill in content["skills"] if skill.get("name")))
    if "projects" not in hidden and content.get("projects"):
        add_heading("Projects")
        for item in content["projects"]:
            p = document.add_paragraph()
            p.add_run(item.get("name", "")).bold = True
            if item.get("technologies"):
                document.add_paragraph(item["technologies"])
            for line in (item.get("description") or "").splitlines() or [item.get("description", "")]:
                if line.strip():
                    document.add_paragraph(line.strip(), style="List Bullet")
            if item.get("githubUrl"):
                document.add_paragraph(item["githubUrl"])
    if "experience" not in hidden and content.get("experience"):
        add_heading("Experience")
        for item in content["experience"]:
            p = document.add_paragraph()
            p.add_run(f"{item.get('jobTitle', '')} — {item.get('company', '')}").bold = True
            document.add_paragraph(f"{item.get('startDate', '')} - {'Present' if item.get('currentlyWorking') else item.get('endDate', '')}")
            for line in (item.get("responsibilities") or "").splitlines():
                if line.strip():
                    document.add_paragraph(line.strip(), style="List Bullet")
    if "internships" not in hidden and content.get("internships"):
        add_heading("Internships")
        for item in content["internships"]:
            document.add_paragraph(f"{item.get('title', '')} — {item.get('organization', '')}")
            if item.get("responsibilities"):
                document.add_paragraph(item["responsibilities"])
    if "certifications" not in hidden and content.get("certifications"):
        add_heading("Certifications")
        for item in content["certifications"]:
            document.add_paragraph(f"{item.get('name', '')} — {item.get('issuer', '')}")
    if "achievements" not in hidden and content.get("achievements"):
        add_heading("Achievements")
        for item in content["achievements"]:
            document.add_paragraph(f"{item.get('title', '')}: {item.get('description', '')}")

    for paragraph in document.paragraphs:
        for run in paragraph.runs:
            run.font.name = settings["font_family"]
            run._element.rPr.rFonts.set(qn("w:eastAsia"), settings["font_family"])
            if run.font.size is None:
                run.font.size = Pt(settings["font_size"])

    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()
