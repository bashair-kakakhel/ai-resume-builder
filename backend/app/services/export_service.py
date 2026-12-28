import io
import os
import re
from pathlib import Path
from xml.sax.saxutils import escape

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from jinja2 import Environment, FileSystemLoader, select_autoescape
from reportlab.lib.colors import Color, HexColor, white
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.core.config import settings as app_settings
from app.core.exceptions import AppError
from app.models.entities import Resume
from app.services.resume_service import serialize_settings
from app.templates.catalog import TEMPLATE_CLASS, get_template_theme, section_order_for

TEMPLATE_DIR = Path(__file__).resolve().parents[1] / "templates"
env = Environment(loader=FileSystemLoader(str(TEMPLATE_DIR)), autoescape=select_autoescape(["html"]))

SECTION_LABELS = {
    "summary": "Professional Summary",
    "education": "Education",
    "skills": "Skills",
    "projects": "Projects",
    "experience": "Experience",
    "internships": "Internships",
    "certifications": "Certifications",
    "achievements": "Achievements",
    "languages": "Languages",
    "volunteer": "Volunteer Experience",
    "leadership": "Leadership",
    "publications": "Publications",
    "workshops": "Workshops",
    "conferences": "Conferences",
    "references": "References",
    "interests": "Interests",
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


def _hidden_sections(resume: Resume, content: dict, settings: dict) -> set[str]:
    return set(content.get("hiddenSections") or []) | set(settings.get("hidden_sections") or [])


def render_html(resume: Resume) -> str:
    settings = serialize_settings(resume.settings)
    content = resume.content_json or {}
    theme = get_template_theme(resume.template_id)
    template = env.get_template("resume.html")
    page_size = "A4" if settings["page_size"].upper() == "A4" else "Letter"
    return template.render(
        resume=resume,
        content=content,
        settings=settings,
        theme=theme,
        hidden=_hidden_sections(resume, content, settings),
        section_order=section_order_for(resume.template_id, content, settings),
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


def _text(value: object) -> str:
    return escape(str(value or "")).replace("\n", "<br/>")


def _hex_color(value: str, fallback: str = "#1D4E89") -> HexColor:
    raw = (value or fallback).strip()
    if not re.fullmatch(r"#?[0-9A-Fa-f]{6}", raw):
        raw = fallback
    if not raw.startswith("#"):
        raw = f"#{raw}"
    return HexColor(raw)


def _rgb(value: str, fallback: str = "#1D4E89") -> RGBColor:
    color = _hex_color(value, fallback)
    return RGBColor(int(color.red * 255), int(color.green * 255), int(color.blue * 255))


def _pdf_font(family: str, serif: bool) -> tuple[str, str]:
    name = (family or "Inter").lower()
    if serif or name in {"georgia", "garamond", "times new roman"}:
        return "Times-Roman", "Times-Bold"
    return "Helvetica", "Helvetica-Bold"


def _dates(item: dict, current_key: str | None = None) -> str:
    start = item.get("startDate") or ""
    current = bool(current_key and item.get(current_key))
    end = "Present" if current else (item.get("endDate") or "")
    if not start and not end:
        return item.get("duration") or item.get("date") or ""
    return f"{start} – {end}".strip(" –")


def _item_line(item: dict) -> str:
    title = item.get("name") or item.get("title") or item.get("role") or item.get("organization") or ""
    extras = [
        item.get("proficiency"),
        item.get("role") if item.get("role") != title else "",
        item.get("organization") if item.get("organization") != title else "",
        item.get("publisher"),
        item.get("date") or item.get("duration"),
        item.get("email"),
        item.get("phone"),
        item.get("url"),
        item.get("description") or item.get("responsibilities"),
    ]
    detail = " · ".join(str(part) for part in extras if part)
    return f"{title}: {detail}" if title and detail else (title or detail)


def _contact_bits(personal: dict) -> list[str]:
    return [
        part
        for part in [
            personal.get("email"),
            personal.get("phone"),
            " ".join(bit for bit in [personal.get("city"), personal.get("country")] if bit),
            personal.get("linkedin"),
            personal.get("github"),
            personal.get("portfolio"),
            personal.get("website"),
        ]
        if part
    ]


def _pdf_styles(settings: dict, theme: dict) -> dict:
    base = getSampleStyleSheet()
    regular, bold = _pdf_font(settings["font_family"], theme["serif"])
    accent = _hex_color(settings["accent_color"])
    heading_color = HexColor("#111827") if theme["heading"] == "plain" else accent
    title_color = white if theme["header"] == "banner" else (accent if theme["header"] in {"creative", "centered", "academic"} else HexColor("#111827"))
    leading = settings["font_size"] * float(settings["line_spacing"] or 1.35)
    return {
        "title": ParagraphStyle("RFTitle", parent=base["Title"], fontName=bold, fontSize=settings["heading_size"] + 8, textColor=title_color, leading=settings["heading_size"] + 12, alignment=1 if theme["header"] in {"centered", "academic"} else 0),
        "subtitle": ParagraphStyle("RFSubtitle", parent=base["Normal"], fontName=regular, fontSize=settings["font_size"] + 1, textColor=HexColor("#4B5563"), alignment=1 if theme["header"] in {"centered", "academic"} else 0),
        "contact": ParagraphStyle("RFContact", parent=base["Normal"], fontName=regular, fontSize=max(settings["font_size"] - 1, 9), textColor=HexColor("#4B5563"), leading=leading, alignment=1 if theme["header"] in {"centered", "academic"} else 0),
        "heading": ParagraphStyle("RFHeading", parent=base["Heading2"], fontName=bold, fontSize=settings["heading_size"] - (1 if theme["compact"] else 0), textColor=heading_color, spaceBefore=8, spaceAfter=4),
        "body": ParagraphStyle("RFBody", parent=base["Normal"], fontName=regular, fontSize=settings["font_size"], leading=leading, textColor=HexColor("#111827")),
        "strong": ParagraphStyle("RFStrong", parent=base["Normal"], fontName=bold, fontSize=settings["font_size"], leading=leading, textColor=HexColor("#111827")),
        "muted": ParagraphStyle("RFMuted", parent=base["Normal"], fontName=regular, fontSize=max(settings["font_size"] - 1, 9), leading=leading, textColor=HexColor("#4B5563")),
        "sidebar": ParagraphStyle("RFSidebar", parent=base["Normal"], fontName=regular, fontSize=max(settings["font_size"] - 1, 9), leading=leading, textColor=white if theme["sidebar"] == "dark" else HexColor("#111827")),
        "sidebar_title": ParagraphStyle("RFSidebarTitle", parent=base["Title"], fontName=bold, fontSize=16, textColor=white if theme["sidebar"] == "dark" else HexColor("#111827"), leading=20),
        "sidebar_heading": ParagraphStyle("RFSidebarHeading", parent=base["Heading2"], fontName=bold, fontSize=11, textColor=white if theme["sidebar"] == "dark" else accent),
        "banner_title": ParagraphStyle("RFBannerTitle", parent=base["Title"], fontName=bold, fontSize=settings["heading_size"] + 8, textColor=white, leading=settings["heading_size"] + 12),
        "banner_text": ParagraphStyle("RFBannerText", parent=base["Normal"], fontName=regular, fontSize=settings["font_size"], textColor=white, leading=leading),
        "kicker": ParagraphStyle("RFKicker", parent=base["Normal"], fontName=bold, fontSize=8, textColor=accent, tracking=1),
    }


def _append_section_pdf(story: list, styles: dict, key: str, content: dict, hidden: set[str], theme: dict) -> None:
    if key in hidden:
        return
    if key == "summary" and content.get("summary"):
        story.append(Paragraph("PROFESSIONAL SUMMARY" if theme["heading"] == "uppercase" else "Professional Summary", styles["heading"]))
        story.append(Paragraph(_text(content["summary"]), styles["body"]))
        return
    if key == "education" and content.get("education"):
        story.append(Paragraph("EDUCATION" if theme["heading"] == "uppercase" else "Education", styles["heading"]))
        for item in content["education"]:
            heading = " ".join(part for part in [item.get("degree"), item.get("fieldOfStudy")] if part)
            story.append(Paragraph(_text(heading or item.get("institution", "")), styles["strong"]))
            story.append(Paragraph(_text(" · ".join(part for part in [item.get("institution"), _dates(item, "currentlyStudying"), item.get("location"), item.get("gpa")] if part)), styles["muted"]))
            if item.get("coursework"):
                story.append(Paragraph(_text(f"Coursework: {item['coursework']}"), styles["body"]))
            if item.get("description"):
                story.append(Paragraph(_text(item["description"]), styles["body"]))
            story.append(Spacer(1, 6))
        return
    if key == "skills" and theme["layout"] != "two-column" and content.get("skills"):
        story.append(Paragraph("SKILLS" if theme["heading"] == "uppercase" else "Skills", styles["heading"]))
        names = [
            f"{item.get('name', '')} ({item.get('proficiency')})" if item.get("proficiency") else item.get("name", "")
            for item in content["skills"]
            if item.get("name")
        ]
        joiner = " · " if theme["compact"] else ", "
        story.append(Paragraph(_text(joiner.join(names)), styles["body"]))
        return
    if key == "projects" and content.get("projects"):
        story.append(Paragraph("PROJECTS" if theme["heading"] == "uppercase" else "Projects", styles["heading"]))
        for item in content["projects"]:
            story.append(Paragraph(_text(item.get("name", "")), styles["strong"]))
            meta = " · ".join(part for part in [item.get("role"), item.get("technologies"), _dates(item)] if part)
            if meta:
                story.append(Paragraph(_text(meta), styles["muted"]))
            if item.get("description"):
                story.append(Paragraph(_text(item["description"]), styles["body"]))
            if item.get("contributions"):
                story.append(Paragraph(_text(item["contributions"]), styles["body"]))
            links = " · ".join(part for part in [item.get("githubUrl"), item.get("liveUrl")] if part)
            if links:
                story.append(Paragraph(_text(links), styles["muted"]))
            story.append(Spacer(1, 6))
        return
    if key == "experience" and content.get("experience"):
        story.append(Paragraph("EXPERIENCE" if theme["heading"] == "uppercase" else "Experience", styles["heading"]))
        for item in content["experience"]:
            story.append(Paragraph(_text(f"{item.get('jobTitle', '')} · {item.get('company', '')}".strip(" ·")), styles["strong"]))
            story.append(Paragraph(_text(" · ".join(part for part in [_dates(item, "currentlyWorking"), item.get("employmentType"), item.get("location")] if part)), styles["muted"]))
            if item.get("responsibilities"):
                story.append(Paragraph(_text(item["responsibilities"]), styles["body"]))
            if item.get("achievements"):
                story.append(Paragraph(_text(item["achievements"]), styles["body"]))
            story.append(Spacer(1, 6))
        return
    if key == "internships" and content.get("internships"):
        visible = [item for item in content["internships"] if item.get("title") or item.get("organization") or item.get("responsibilities")]
        if not visible:
            return
        story.append(Paragraph("INTERNSHIPS" if theme["heading"] == "uppercase" else "Internships", styles["heading"]))
        for item in visible:
            story.append(Paragraph(_text(f"{item.get('title', '')} · {item.get('organization', '')}".strip(" ·")), styles["strong"]))
            if item.get("duration") or item.get("technologies"):
                story.append(Paragraph(_text(" · ".join(part for part in [item.get("duration"), item.get("technologies")] if part)), styles["muted"]))
            if item.get("responsibilities"):
                story.append(Paragraph(_text(item["responsibilities"]), styles["body"]))
            story.append(Spacer(1, 6))
        return
    if key == "certifications" and content.get("certifications"):
        story.append(Paragraph("CERTIFICATIONS" if theme["heading"] == "uppercase" else "Certifications", styles["heading"]))
        for item in content["certifications"]:
            if item.get("name") or item.get("issuer"):
                story.append(Paragraph(_text(" · ".join(part for part in [item.get("name"), item.get("issuer"), item.get("issueDate")] if part)), styles["body"]))
        return
    if key == "achievements" and content.get("achievements"):
        story.append(Paragraph("ACHIEVEMENTS" if theme["heading"] == "uppercase" else "Achievements", styles["heading"]))
        for item in content["achievements"]:
            if item.get("title") or item.get("description"):
                story.append(Paragraph(_text(item.get("title", "")), styles["strong"]))
                if item.get("organization") or item.get("description"):
                    story.append(Paragraph(_text(" · ".join(part for part in [item.get("organization"), item.get("description")] if part)), styles["body"]))
        return
    if key in {"languages", "volunteer", "leadership", "publications", "workshops", "conferences", "references", "interests"} and content.get(key):
        label = SECTION_LABELS[key]
        story.append(Paragraph(label.upper() if theme["heading"] == "uppercase" else label, styles["heading"]))
        for item in content[key]:
            story.append(Paragraph(_text(_item_line(item if isinstance(item, dict) else {"name": item})), styles["body"]))
        story.append(Spacer(1, 6))
        return
    if key == "custom":
        for section in content.get("customSections") or []:
            if section.get("title") or section.get("content"):
                story.append(Paragraph(_text(section.get("title") or "Custom section"), styles["heading"]))
                story.append(Paragraph(_text(section.get("content") or ""), styles["body"]))
                story.append(Spacer(1, 6))


def _fallback_pdf(resume: Resume) -> bytes:
    content = resume.content_json or {}
    personal = content.get("personal") or {}
    settings = serialize_settings(resume.settings)
    theme = get_template_theme(resume.template_id)
    hidden = _hidden_sections(resume, content, settings)
    order = section_order_for(resume.template_id, content, settings)
    buffer = io.BytesIO()
    pagesize = A4 if settings["page_size"].upper() == "A4" else letter
    margin = max(settings["page_margin"], 12)
    document = SimpleDocTemplate(buffer, pagesize=pagesize, leftMargin=margin, rightMargin=margin, topMargin=margin, bottomMargin=margin)
    styles = _pdf_styles(settings, theme)
    accent = _hex_color(settings["accent_color"])
    name = personal.get("fullName") or resume.title
    role = personal.get("jobTitle") or resume.target_role
    contact = " · ".join(_contact_bits(personal))
    story: list = []

    body: list = []
    for key in order:
        _append_section_pdf(body, styles, key, content, hidden, theme)

    if theme["layout"] == "two-column":
        sidebar = [
            Paragraph(_text(name), styles["sidebar_title"]),
            Paragraph(_text(role), styles["sidebar"]),
            Spacer(1, 8),
        ]
        for bit in _contact_bits(personal):
            sidebar.append(Paragraph(_text(bit), styles["sidebar"]))
        if "skills" not in hidden and content.get("skills"):
            sidebar.append(Spacer(1, 8))
            sidebar.append(Paragraph("Skills", styles["sidebar_heading"]))
            for skill in content["skills"]:
                if skill.get("name"):
                    sidebar.append(Paragraph(_text(skill["name"]), styles["sidebar"]))
        usable = pagesize[0] - (2 * margin)
        table = Table([[sidebar, body]], colWidths=[usable * 0.32, usable * 0.68])
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (0, 0), accent if theme["sidebar"] == "dark" else Color(accent.red, accent.green, accent.blue, alpha=0.12)),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (0, 0), 8),
                    ("RIGHTPADDING", (0, 0), (0, 0), 8),
                    ("LEFTPADDING", (1, 0), (1, 0), 10),
                    ("RIGHTPADDING", (1, 0), (1, 0), 4),
                    ("TOPPADDING", (0, 0), (-1, -1), 8),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ]
            )
        )
        story.append(table)
    else:
        if theme["header"] == "student":
            story.append(Paragraph("STUDENT RESUME", styles["kicker"]))
        if theme["header"] == "banner":
            banner = Table(
                [[
                    [
                        Paragraph(_text(name), styles["banner_title"]),
                        Paragraph(_text(role), styles["banner_text"]),
                        Paragraph(_text(contact), styles["banner_text"]),
                    ]
                ]],
                colWidths=[pagesize[0] - (2 * margin)],
            )
            banner.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), accent),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ]))
            story.append(banner)
            story.append(Spacer(1, 12))
        else:
            story.extend([
                Paragraph(_text(name), styles["title"]),
                Paragraph(_text(role), styles["subtitle"]),
                Paragraph(_text(contact), styles["contact"]),
                Spacer(1, 12),
            ])
        story.extend(body)

    document.build(story)
    return buffer.getvalue()


def export_pdf(resume: Resume) -> bytes:
    if app_settings.on_vercel or os.getenv("PDF_ENGINE", "").lower() == "reportlab":
        return _fallback_pdf(resume)
    html = render_html(resume)
    settings = serialize_settings(resume.settings)
    page_format = "A4" if settings["page_size"].upper() == "A4" else "Letter"
    try:
        from playwright.sync_api import sync_playwright

        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            page = browser.new_page()
            page.route(
                "**/*",
                lambda route: route.continue_()
                if route.request.url.startswith("data:") or route.request.resource_type in {"document", "stylesheet", "image", "font"}
                else route.abort(),
            )
            page.set_content(html, wait_until="load")
            pdf = page.pdf(
                format=page_format,
                print_background=True,
                margin={"top": "0", "bottom": "0", "left": "0", "right": "0"},
            )
            browser.close()
            return pdf
    except Exception:
        return _fallback_pdf(resume)


def _shade_cell(cell, hex_color: str) -> None:
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), hex_color.replace("#", ""))
    shd.set(qn("w:val"), "clear")
    tc_pr.append(shd)


def _set_run_font(run, family: str, size: int, color: RGBColor | None = None, bold: bool = False) -> None:
    run.font.name = family
    run._element.rPr.rFonts.set(qn("w:eastAsia"), family)
    run.font.size = Pt(size)
    run.bold = bold
    if color is not None:
        run.font.color.rgb = color


def _add_heading_docx(document: Document, text: str, settings: dict, theme: dict) -> None:
    paragraph = document.add_paragraph()
    run = paragraph.add_run(text.upper() if theme["heading"] == "uppercase" else text)
    color = RGBColor(17, 24, 39) if theme["heading"] == "plain" else _rgb(settings["accent_color"])
    family = "Georgia" if theme["serif"] and settings["font_family"] == "Inter" else settings["font_family"]
    _set_run_font(run, family, settings["heading_size"], color, True)


def _add_body_docx(document: Document, text: str, settings: dict, theme: dict, *, bold: bool = False, muted: bool = False) -> None:
    if not text:
        return
    paragraph = document.add_paragraph()
    run = paragraph.add_run(text)
    family = "Georgia" if theme["serif"] and settings["font_family"] == "Inter" else settings["font_family"]
    color = RGBColor(75, 85, 99) if muted else RGBColor(17, 24, 39)
    _set_run_font(run, family, settings["font_size"], color, bold)


def export_docx(resume: Resume) -> bytes:
    content = resume.content_json or {}
    personal = content.get("personal") or {}
    settings = serialize_settings(resume.settings)
    theme = get_template_theme(resume.template_id)
    hidden = _hidden_sections(resume, content, settings)
    order = section_order_for(resume.template_id, content, settings)
    document = Document()
    section = document.sections[0]
    margin = Inches(settings["page_margin"] / 25.4)
    section.top_margin = margin
    section.bottom_margin = margin
    section.left_margin = margin
    section.right_margin = margin
    family = "Georgia" if theme["serif"] and settings["font_family"] == "Inter" else settings["font_family"]
    accent = _rgb(settings["accent_color"])
    name = personal.get("fullName") or resume.title
    role = personal.get("jobTitle") or resume.target_role or ""

    def write_header(container) -> None:
        if theme["header"] == "student":
            p = container.add_paragraph()
            run = p.add_run("STUDENT RESUME")
            _set_run_font(run, family, 9, accent, True)
        heading = container.add_paragraph()
        if theme["header"] in {"centered", "academic"}:
            heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
        title_color = RGBColor(255, 255, 255) if theme["header"] == "banner" else (accent if theme["header"] in {"creative", "centered", "academic"} else RGBColor(17, 24, 39))
        run = heading.add_run(name)
        _set_run_font(run, family, settings["heading_size"] + 8, title_color, True)
        subtitle = container.add_paragraph()
        if theme["header"] in {"centered", "academic"}:
            subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
        sub = subtitle.add_run(role)
        _set_run_font(sub, family, settings["font_size"] + 1, RGBColor(255, 255, 255) if theme["header"] == "banner" else RGBColor(75, 85, 99), False)
        contact = container.add_paragraph()
        if theme["header"] in {"centered", "academic"}:
            contact.alignment = WD_ALIGN_PARAGRAPH.CENTER
        contact_run = contact.add_run(" · ".join(_contact_bits(personal)))
        _set_run_font(contact_run, family, max(settings["font_size"] - 1, 9), RGBColor(255, 255, 255) if theme["header"] == "banner" else RGBColor(75, 85, 99))

    def write_sections(container) -> None:
        for key in order:
            if key in hidden:
                continue
            if key == "summary" and content.get("summary"):
                _add_heading_docx(container, "Professional Summary", settings, theme)
                _add_body_docx(container, content["summary"], settings, theme)
            elif key == "education" and content.get("education"):
                _add_heading_docx(container, "Education", settings, theme)
                for item in content["education"]:
                    _add_body_docx(container, f"{item.get('degree', '')} {item.get('fieldOfStudy', '')}".strip(), settings, theme, bold=True)
                    _add_body_docx(container, f"{item.get('institution', '')} | {_dates(item, 'currentlyStudying')}", settings, theme, muted=True)
                    if item.get("coursework"):
                        _add_body_docx(container, f"Coursework: {item['coursework']}", settings, theme)
            elif key == "skills" and theme["layout"] != "two-column" and content.get("skills"):
                _add_heading_docx(container, "Skills", settings, theme)
                joiner = " · " if theme["compact"] else ", "
                _add_body_docx(container, joiner.join(skill.get("name", "") for skill in content["skills"] if skill.get("name")), settings, theme)
            elif key == "projects" and content.get("projects"):
                _add_heading_docx(container, "Projects", settings, theme)
                for item in content["projects"]:
                    _add_body_docx(container, item.get("name", ""), settings, theme, bold=True)
                    _add_body_docx(container, " · ".join(part for part in [item.get("role"), item.get("technologies")] if part), settings, theme, muted=True)
                    _add_body_docx(container, item.get("description") or "", settings, theme)
                    if item.get("githubUrl"):
                        _add_body_docx(container, item["githubUrl"], settings, theme, muted=True)
            elif key == "experience" and content.get("experience"):
                _add_heading_docx(container, "Experience", settings, theme)
                for item in content["experience"]:
                    _add_body_docx(container, f"{item.get('jobTitle', '')} — {item.get('company', '')}", settings, theme, bold=True)
                    _add_body_docx(container, _dates(item, "currentlyWorking"), settings, theme, muted=True)
                    _add_body_docx(container, item.get("responsibilities") or "", settings, theme)
            elif key == "internships" and content.get("internships"):
                visible = [item for item in content["internships"] if item.get("title") or item.get("organization") or item.get("responsibilities")]
                if visible:
                    _add_heading_docx(container, "Internships", settings, theme)
                    for item in visible:
                        _add_body_docx(container, f"{item.get('title', '')} — {item.get('organization', '')}", settings, theme, bold=True)
                        _add_body_docx(container, item.get("responsibilities") or "", settings, theme)
            elif key == "certifications" and content.get("certifications"):
                _add_heading_docx(container, "Certifications", settings, theme)
                for item in content["certifications"]:
                    _add_body_docx(container, f"{item.get('name', '')} — {item.get('issuer', '')}", settings, theme)
            elif key == "achievements" and content.get("achievements"):
                _add_heading_docx(container, "Achievements", settings, theme)
                for item in content["achievements"]:
                    _add_body_docx(container, f"{item.get('title', '')}: {item.get('description', '')}", settings, theme)
            elif key in {"languages", "volunteer", "leadership", "publications", "workshops", "conferences", "references", "interests"} and content.get(key):
                _add_heading_docx(container, SECTION_LABELS[key], settings, theme)
                for item in content[key]:
                    _add_body_docx(container, _item_line(item if isinstance(item, dict) else {"name": item}), settings, theme)
            elif key == "custom":
                for custom in content.get("customSections") or []:
                    if custom.get("title") or custom.get("content"):
                        _add_heading_docx(container, custom.get("title") or "Custom section", settings, theme)
                        _add_body_docx(container, custom.get("content") or "", settings, theme)

    if theme["layout"] == "two-column":
        table = document.add_table(rows=1, cols=2)
        table.autofit = True
        left, right = table.rows[0].cells
        _shade_cell(left, settings["accent_color"] if theme["sidebar"] == "dark" else settings["accent_color"])
        if theme["sidebar"] != "dark":
            _shade_cell(left, "E8EEF6")
        left.paragraphs[0].clear()
        name_run = left.paragraphs[0].add_run(name)
        _set_run_font(name_run, family, 16, RGBColor(255, 255, 255) if theme["sidebar"] == "dark" else RGBColor(17, 24, 39), True)
        role_p = left.add_paragraph()
        role_run = role_p.add_run(role)
        _set_run_font(role_run, family, settings["font_size"], RGBColor(255, 255, 255) if theme["sidebar"] == "dark" else RGBColor(75, 85, 99))
        for bit in _contact_bits(personal):
            p = left.add_paragraph()
            run = p.add_run(bit)
            _set_run_font(run, family, max(settings["font_size"] - 1, 9), RGBColor(255, 255, 255) if theme["sidebar"] == "dark" else RGBColor(17, 24, 39))
        if "skills" not in hidden and content.get("skills"):
            skill_h = left.add_paragraph()
            skill_run = skill_h.add_run("Skills")
            _set_run_font(skill_run, family, 11, RGBColor(255, 255, 255) if theme["sidebar"] == "dark" else accent, True)
            for skill in content["skills"]:
                if skill.get("name"):
                    p = left.add_paragraph()
                    run = p.add_run(skill["name"])
                    _set_run_font(run, family, settings["font_size"], RGBColor(255, 255, 255) if theme["sidebar"] == "dark" else RGBColor(17, 24, 39))
        right.paragraphs[0].clear()
        write_sections(right)
    else:
        if theme["header"] == "banner":
            table = document.add_table(rows=1, cols=1)
            cell = table.rows[0].cells[0]
            _shade_cell(cell, settings["accent_color"])
            cell.paragraphs[0].clear()
            write_header(cell)
        else:
            write_header(document)
        write_sections(document)

    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()
