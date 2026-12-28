"""Generate a reproducible synthetic resume knowledge base."""

from __future__ import annotations

import csv
import json
import random
from pathlib import Path

SEED = 42
ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT / "datasets" / "raw"
RAW_DIR.mkdir(parents=True, exist_ok=True)

ROLES = [
    "Frontend Developer",
    "Backend Developer",
    "Full-Stack Developer",
    "Software Engineer",
    "Python Developer",
    "Data Analyst",
    "Data Scientist",
    "Machine Learning Engineer",
    "AI Engineer",
    "Cybersecurity Analyst",
    "Cloud Engineer",
    "DevOps Engineer",
    "Mobile Application Developer",
    "UI/UX Designer",
    "Graphic Designer",
    "Network Engineer",
    "Database Administrator",
    "Project Manager",
    "Digital Marketing Specialist",
    "Business Analyst",
]

ROLE_SKILLS = {
    "Frontend Developer": ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Git", "Responsive Design", "REST APIs", "Accessibility"],
    "Backend Developer": ["Python", "SQL", "REST APIs", "Git", "PostgreSQL", "Docker", "Authentication", "Linux"],
    "Full-Stack Developer": ["JavaScript", "React", "Node.js", "SQL", "HTML", "CSS", "Git", "REST APIs"],
    "Software Engineer": ["Python", "Data Structures", "Algorithms", "Git", "SQL", "Testing", "OOP"],
    "Python Developer": ["Python", "SQL", "Git", "FastAPI", "Testing", "Linux", "OOP"],
    "Data Analyst": ["SQL", "Excel", "Python", "Pandas", "Data Visualization", "Statistics"],
    "Data Scientist": ["Python", "Statistics", "Pandas", "Machine Learning", "SQL", "NumPy"],
    "Machine Learning Engineer": ["Python", "Machine Learning", "Scikit-learn", "Pandas", "Git", "SQL"],
    "AI Engineer": ["Python", "Machine Learning", "NLP", "REST APIs", "Git", "PyTorch"],
    "Cybersecurity Analyst": ["Network Security", "Linux", "SIEM", "Incident Response", "Risk Assessment"],
    "Cloud Engineer": ["AWS", "Linux", "Docker", "Networking", "Git", "Terraform"],
    "DevOps Engineer": ["Linux", "Docker", "CI/CD", "Git", "Monitoring", "Python"],
    "Mobile Application Developer": ["React Native", "REST APIs", "Git", "JavaScript", "Mobile UI"],
    "UI/UX Designer": ["Figma", "Wireframing", "Prototyping", "User Research", "Visual Design"],
    "Graphic Designer": ["Adobe Photoshop", "Adobe Illustrator", "Typography", "Layout Design", "Branding"],
    "Network Engineer": ["TCP/IP", "Routing", "Switching", "Network Security", "Troubleshooting"],
    "Database Administrator": ["SQL", "PostgreSQL", "Backup and Recovery", "Performance Tuning", "Linux"],
    "Project Manager": ["Planning", "Stakeholder Communication", "Risk Management", "Agile", "Documentation"],
    "Digital Marketing Specialist": ["SEO", "Content Marketing", "Analytics", "Social Media", "Copywriting"],
    "Business Analyst": ["Requirements Analysis", "SQL", "Documentation", "Excel", "Process Mapping"],
}

SOFT = ["Communication", "Teamwork", "Problem Solving", "Time Management", "Adaptability", "Attention to Detail"]
LEVELS = ["student", "internship", "fresh-graduate", "junior", "experienced"]
FIRST = ["Amina", "Hassan", "Sara", "Omar", "Lina", "Yusuf", "Noor", "Ali", "Hira", "Zain", "Maya", "Ibrahim", "Fatima", "Rayan", "Sana"]
LAST = ["Khan", "Ahmed", "Malik", "Shah", "Raza", "Iqbal", "Hussain", "Farooq", "Qureshi", "Siddiqui"]
INSTITUTIONS = ["National University of Technology", "City College of Computing", "Metro Institute of Design", "Horizon Business School"]
DEGREES = {
    "student": ("Bachelor of Science", "in progress"),
    "internship": ("Bachelor of Science", "in progress"),
    "fresh-graduate": ("Bachelor of Science", "completed"),
    "junior": ("Bachelor of Science", "completed"),
    "experienced": ("Master of Science", "completed"),
}


def profile_for(index: int, role: str, rng: random.Random) -> dict:
    level = LEVELS[index % len(LEVELS)]
    name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
    skills = ROLE_SKILLS[role][:]
    rng.shuffle(skills)
    keep = 4 + (index % 4)
    technical = skills[:keep]
    field = "Computer Science" if "Designer" not in role and "Marketing" not in role and "Business" not in role and "Project" not in role else (
        "Graphic Design" if "Graphic" in role else "Business Administration" if role in {"Project Manager", "Business Analyst", "Digital Marketing Specialist"} else "Design"
    )
    degree, status = DEGREES[level]
    projects = [
        {
            "name": f"{role.split()[0]} Practice Project {index % 7 + 1}",
            "description": f"Built a documented {role.lower()} project using {', '.join(technical[:3])}.",
            "technologies": technical[:3],
        }
    ]
    internships = []
    work = []
    if level in {"internship", "fresh-graduate", "junior", "experienced"}:
        internships.append({"organization": "Northwind Labs", "title": f"{role} Intern", "responsibilities": f"Supported {role.lower()} tasks using {technical[0]}."})
    if level in {"junior", "experienced"}:
        work.append({"company": "Cedar Analytics", "job_title": role, "responsibilities": f"Delivered {role.lower()} work with {technical[0]} and {technical[1]}."})
    if level == "experienced":
        work.append({"company": "Summit Digital", "job_title": f"Senior {role}", "responsibilities": f"Led documented {role.lower()} assignments."})
    summary = f"{level.replace('-', ' ').title()} pursuing {role} work with skills in {', '.join(technical[:4])}."
    split = "evaluation" if index % 5 == 0 else "development"
    return {
        "profile_id": f"SYN-{index:04d}",
        "full_name": name,
        "target_role": role,
        "experience_level": level,
        "education": f"{degree} {field}, {rng.choice(INSTITUTIONS)} ({status})",
        "degree": degree,
        "field_of_study": field,
        "technical_skills": technical,
        "soft_skills": rng.sample(SOFT, 3),
        "projects": projects,
        "project_descriptions": [item["description"] for item in projects],
        "internships": internships,
        "work_experience": work,
        "certifications": [{"name": f"{technical[0]} Fundamentals"}] if index % 3 == 0 else [],
        "achievements": [{"title": "Department project showcase"}] if index % 4 == 0 else [],
        "languages": ["English", "Urdu"] if index % 2 == 0 else ["English"],
        "professional_summary": summary,
        "split": split,
        "synthetic": True,
    }


def main() -> None:
    rng = random.Random(SEED)
    records = []
    index = 1
    for role in ROLES:
        for _ in range(12):
            records.append(profile_for(index, role, rng))
            index += 1
    json_path = RAW_DIR / "synthetic_profiles.json"
    csv_path = RAW_DIR / "synthetic_profiles.csv"
    json_path.write_text(json.dumps(records, indent=2), encoding="utf-8")
    (ROOT / "datasets" / "synthetic_profiles.json").write_text(json.dumps(records, indent=2), encoding="utf-8")
    fieldnames = list(records[0].keys())
    with csv_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        for record in records:
            row = record.copy()
            for key, value in row.items():
                if isinstance(value, (list, dict)):
                    row[key] = json.dumps(value)
            writer.writerow(row)
    (ROOT / "datasets" / "synthetic_profiles.csv").write_text(csv_path.read_text(encoding="utf-8"), encoding="utf-8")
    role_skills = {role: ROLE_SKILLS[role] for role in ROLES}
    (ROOT / "datasets" / "role_skills.json").write_text(json.dumps(role_skills, indent=2), encoding="utf-8")
    print(f"Generated {len(records)} synthetic profiles")


if __name__ == "__main__":
    main()
