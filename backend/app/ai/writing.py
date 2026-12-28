import re

from app.ai.text_preprocess import normalize_whitespace

ACTION_VERBS = [
    "Developed",
    "Implemented",
    "Designed",
    "Integrated",
    "Coordinated",
    "Analyzed",
    "Managed",
    "Tested",
    "Automated",
    "Built",
    "Created",
    "Improved",
    "Documented",
    "Collaborated",
]

WEAK_STARTS = ("i ", "we ", "my ", "responsible for", "worked on", "helped with", "did ")
WEAK_VERBS = {"did", "made", "got", "went", "helped", "worked"}


def factual_summary(content: dict, target_role: str, style: str = "professional") -> str:
    personal = content.get("personal") or {}
    name = personal.get("fullName") or "This candidate"
    title = personal.get("jobTitle") or target_role or "professional"
    education = content.get("education") or []
    skills = [item.get("name") for item in content.get("skills") or [] if isinstance(item, dict) and item.get("name")]
    projects = content.get("projects") or []
    experience = content.get("experience") or []
    internships = content.get("internships") or []
    certifications = content.get("certifications") or []

    bits: list[str] = []
    if style == "academic":
        bits.append(f"{name} is preparing an academic profile focused on {title}.")
    elif style == "technical":
        bits.append(f"{title} with hands-on technical work across documented projects and coursework.")
    elif style == "entry-level":
        bits.append(f"Entry-level {title} building practical skills through education and applied projects.")
    elif style == "experienced":
        bits.append(f"{title} with professional experience recorded on this resume.")
    elif style == "concise":
        bits.append(f"{title} seeking to apply documented skills in {target_role or title}.")
    else:
        bits.append(f"{title} with a background documented through education, skills, and applied work.")

    if education:
        first = education[0]
        degree = " ".join(part for part in [first.get("degree"), first.get("fieldOfStudy")] if part)
        school = first.get("institution")
        if degree or school:
            bits.append(f"Education includes {degree or 'completed study'}{f' at {school}' if school else ''}.")
    if skills:
        bits.append("Technical skills include " + ", ".join(skills[:8]) + ".")
    if projects:
        names = [item.get("name") for item in projects if item.get("name")]
        if names:
            bits.append("Project work includes " + ", ".join(names[:3]) + ".")
    if experience:
        roles = [f"{item.get('jobTitle')} at {item.get('company')}".strip() for item in experience if item.get("jobTitle") or item.get("company")]
        if roles:
            bits.append("Experience includes " + "; ".join(roles[:2]) + ".")
    elif internships:
        bits.append("Internship experience is included and can be used to demonstrate applied practice.")
    if certifications:
        cert_names = [item.get("name") for item in certifications if item.get("name")]
        if cert_names:
            bits.append("Certifications include " + ", ".join(cert_names[:3]) + ".")

    summary = normalize_whitespace(" ".join(bits))
    words = summary.split()
    if len(words) > 80:
        summary = " ".join(words[:80])
    if len(words) < 20 and not skills and not education:
        return ""
    return summary


def improve_bullets(text: str) -> list[str]:
    raw_lines = [normalize_whitespace(line.lstrip("-• ")) for line in re.split(r"[\n;]+", text or "") if normalize_whitespace(line)]
    if not raw_lines and text:
        raw_lines = [normalize_whitespace(text)]
    bullets: list[str] = []
    for line in raw_lines:
        sentence = line[0].upper() + line[1:] if line else line
        lowered = sentence.lower()
        for prefix in WEAK_STARTS:
            if lowered.startswith(prefix):
                sentence = sentence[len(prefix) :].strip()
                sentence = sentence[0].upper() + sentence[1:] if sentence else sentence
                break
        first = sentence.split(" ", 1)[0].lower().rstrip(".,")
        if first in WEAK_VERBS or first in {"i", "we"}:
            rest = sentence.split(" ", 1)[1] if " " in sentence else sentence
            sentence = f"Developed {rest[0].lower() + rest[1:] if rest else rest}"
        elif first not in {verb.lower() for verb in ACTION_VERBS} and not sentence.lower().startswith(tuple(v.lower() for v in ACTION_VERBS)):
            sentence = f"Implemented {sentence[0].lower() + sentence[1:]}"
        if not sentence.endswith("."):
            sentence += "."
        bullets.append(sentence)
    return bullets


def grammar_suggestions(text: str) -> list[dict]:
    suggestions: list[dict] = []
    original = text or ""
    if not original.strip():
        return suggestions
    cleaned = original.replace("  ", " ")
    if cleaned != original:
        suggestions.append({
            "original": original,
            "suggested": cleaned,
            "reason": "Removed repeated spaces to improve readability.",
        })
    sentences = re.split(r"(?<=[.!?])\s+", original.strip())
    for sentence in sentences:
        words = sentence.split()
        if len(words) > 35:
            suggestions.append({
                "original": sentence,
                "suggested": sentence,
                "reason": "This sentence is long. Consider splitting it into two clearer statements.",
            })
        first = words[0].lower().strip(".,") if words else ""
        if first in WEAK_VERBS or sentence.lower().startswith("i "):
            improved = improve_bullets(sentence)[0]
            suggestions.append({
                "original": sentence,
                "suggested": improved,
                "reason": "Replaced informal or weak wording with a clearer professional statement without adding new facts.",
            })
    lowered = original.lower()
    for verb in ["very", "really", "just"]:
        if f" {verb} " in f" {lowered} ":
            suggestions.append({
                "original": original,
                "suggested": re.sub(rf"\b{verb}\b", "", original, flags=re.IGNORECASE).replace("  ", " ").strip(),
                "reason": f"Removed the filler word '{verb}' to make the wording more professional.",
            })
            break
    # de-duplicate
    unique = []
    seen = set()
    for item in suggestions:
        key = (item["original"], item["suggested"], item["reason"])
        if key not in seen:
            seen.add(key)
            unique.append(item)
    return unique[:8]
