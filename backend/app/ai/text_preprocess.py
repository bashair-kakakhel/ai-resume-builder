import re
from typing import Iterable

SKILL_ALIASES = {
    "js": "JavaScript",
    "javascript": "JavaScript",
    "ts": "TypeScript",
    "typescript": "TypeScript",
    "py": "Python",
    "python": "Python",
    "reactjs": "React",
    "react.js": "React",
    "react": "React",
    "nodejs": "Node.js",
    "node": "Node.js",
    "node.js": "Node.js",
    "nextjs": "Next.js",
    "next.js": "Next.js",
    "vuejs": "Vue.js",
    "vue": "Vue.js",
    "c++": "C++",
    "cpp": "C++",
    "c#": "C#",
    "csharp": "C#",
    ".net": ".NET",
    "dotnet": ".NET",
    "postgres": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "mongo": "MongoDB",
    "mongodb": "MongoDB",
    "k8s": "Kubernetes",
    "kubernetes": "Kubernetes",
    "tf": "TensorFlow",
    "tensorflow": "TensorFlow",
    "sklearn": "Scikit-learn",
    "scikit learn": "Scikit-learn",
    "scikit-learn": "Scikit-learn",
    "ml": "Machine Learning",
    "ai": "Artificial Intelligence",
    "html5": "HTML",
    "html": "HTML",
    "css3": "CSS",
    "css": "CSS",
    "git": "Git",
    "github": "GitHub",
    "rest": "REST APIs",
    "rest api": "REST APIs",
    "rest apis": "REST APIs",
    "api": "REST APIs",
    "aws": "AWS",
    "azure": "Azure",
    "gcp": "Google Cloud",
    "docker": "Docker",
    "linux": "Linux",
    "sql": "SQL",
    "figma": "Figma",
    "ui/ux": "UI/UX Design",
    "ux": "UX Design",
}

PROTECTED_TOKENS = ["C++", "C#", ".NET", "Node.js", "Next.js", "Vue.js", "CI/CD", "UI/UX"]


def normalize_whitespace(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip())


def normalize_skill(name: str) -> str:
    cleaned = normalize_whitespace(name)
    key = cleaned.lower()
    return SKILL_ALIASES.get(key, cleaned)


def unique_skills(skills: Iterable[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for skill in skills:
        normalized = normalize_skill(skill)
        marker = normalized.lower()
        if normalized and marker not in seen:
            seen.add(marker)
            result.append(normalized)
    return result


def tokenize(text: str) -> list[str]:
    working = text or ""
    replacements: dict[str, str] = {}
    for index, token in enumerate(PROTECTED_TOKENS):
        placeholder = f" PROT{index} "
        if token.lower() in working.lower():
            pattern = re.compile(re.escape(token), re.IGNORECASE)
            working = pattern.sub(placeholder, working)
            replacements[placeholder.strip()] = token
    working = working.lower()
    raw_tokens = re.findall(r"[a-z0-9+.#/-]+", working)
    tokens: list[str] = []
    for token in raw_tokens:
        restored = replacements.get(token, token)
        tokens.append(restored)
    return tokens


def resume_to_text(content: dict, target_role: str = "") -> str:
    personal = content.get("personal") or {}
    parts = [
        target_role,
        personal.get("jobTitle", ""),
        content.get("summary", ""),
        " ".join(skill.get("name", "") if isinstance(skill, dict) else str(skill) for skill in content.get("skills") or []),
    ]
    for edu in content.get("education") or []:
        parts.extend([edu.get("degree", ""), edu.get("fieldOfStudy", ""), edu.get("coursework", ""), edu.get("description", "")])
    for project in content.get("projects") or []:
        parts.extend([project.get("name", ""), project.get("technologies", ""), project.get("description", ""), project.get("contributions", "")])
    for job in content.get("experience") or []:
        parts.extend([job.get("jobTitle", ""), job.get("responsibilities", ""), job.get("achievements", "")])
    for intern in content.get("internships") or []:
        parts.extend([intern.get("title", ""), intern.get("responsibilities", ""), intern.get("technologies", "")])
    return normalize_whitespace(" ".join(str(part) for part in parts if part))
