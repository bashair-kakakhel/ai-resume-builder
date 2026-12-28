TARGET_ROLES = [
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

ROLE_SKILL_SEEDS: dict[str, dict[str, list[str]]] = {
    "Frontend Developer": {
        "core": ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Git", "Responsive Design", "REST APIs"],
        "supporting": ["Accessibility", "Testing", "Next.js", "Tailwind CSS", "Figma"],
    },
    "Backend Developer": {
        "core": ["Python", "SQL", "REST APIs", "Git", "PostgreSQL", "Authentication", "Docker"],
        "supporting": ["Redis", "Linux", "Testing", "FastAPI", "System Design"],
    },
    "Full-Stack Developer": {
        "core": ["JavaScript", "React", "Node.js", "SQL", "REST APIs", "Git", "HTML", "CSS"],
        "supporting": ["TypeScript", "Docker", "PostgreSQL", "Testing", "Authentication"],
    },
    "Software Engineer": {
        "core": ["Data Structures", "Algorithms", "Git", "SQL", "Testing", "OOP", "Problem Solving"],
        "supporting": ["Python", "Java", "System Design", "REST APIs", "Linux"],
    },
    "Python Developer": {
        "core": ["Python", "SQL", "Git", "REST APIs", "OOP", "Testing", "Linux"],
        "supporting": ["Django", "FastAPI", "Pandas", "Docker", "PostgreSQL"],
    },
    "Data Analyst": {
        "core": ["SQL", "Excel", "Python", "Pandas", "Data Visualization", "Statistics"],
        "supporting": ["Power BI", "Tableau", "Communication", "Data Cleaning"],
    },
    "Data Scientist": {
        "core": ["Python", "Statistics", "Pandas", "Machine Learning", "SQL", "Data Visualization"],
        "supporting": ["Scikit-learn", "NumPy", "Experiment Design", "Communication"],
    },
    "Machine Learning Engineer": {
        "core": ["Python", "Machine Learning", "Scikit-learn", "SQL", "Git", "Model Evaluation"],
        "supporting": ["TensorFlow", "PyTorch", "Docker", "MLOps", "Pandas"],
    },
    "AI Engineer": {
        "core": ["Python", "Machine Learning", "NLP", "REST APIs", "Git", "Prompt Design"],
        "supporting": ["PyTorch", "Vector Search", "Docker", "Evaluation", "SQL"],
    },
    "Cybersecurity Analyst": {
        "core": ["Network Security", "Linux", "SIEM", "Incident Response", "Risk Assessment"],
        "supporting": ["Python", "Vulnerability Assessment", "Firewalls", "Documentation"],
    },
    "Cloud Engineer": {
        "core": ["AWS", "Linux", "Networking", "Docker", "Infrastructure as Code", "Git"],
        "supporting": ["Kubernetes", "Terraform", "Monitoring", "Python"],
    },
    "DevOps Engineer": {
        "core": ["Linux", "Docker", "CI/CD", "Git", "Monitoring", "Scripting"],
        "supporting": ["Kubernetes", "AWS", "Terraform", "Python", "Networking"],
    },
    "Mobile Application Developer": {
        "core": ["Mobile UI", "REST APIs", "Git", "Debugging", "App Lifecycle"],
        "supporting": ["React Native", "Flutter", "Kotlin", "Swift", "Testing"],
    },
    "UI/UX Designer": {
        "core": ["Figma", "Wireframing", "Prototyping", "User Research", "Visual Design"],
        "supporting": ["Accessibility", "Design Systems", "Usability Testing", "Communication"],
    },
    "Graphic Designer": {
        "core": ["Adobe Photoshop", "Adobe Illustrator", "Typography", "Layout Design", "Branding"],
        "supporting": ["Figma", "Color Theory", "Print Design", "Portfolio Presentation"],
    },
    "Network Engineer": {
        "core": ["TCP/IP", "Routing", "Switching", "Network Security", "Troubleshooting"],
        "supporting": ["Linux", "Firewalls", "Wireless Networks", "Documentation"],
    },
    "Database Administrator": {
        "core": ["SQL", "PostgreSQL", "Backup and Recovery", "Performance Tuning", "Security"],
        "supporting": ["Linux", "Monitoring", "Replication", "Python"],
    },
    "Project Manager": {
        "core": ["Planning", "Stakeholder Communication", "Risk Management", "Scheduling", "Documentation"],
        "supporting": ["Agile", "Jira", "Budget Tracking", "Facilitation"],
    },
    "Digital Marketing Specialist": {
        "core": ["SEO", "Content Marketing", "Analytics", "Social Media", "Campaign Planning"],
        "supporting": ["Google Analytics", "Copywriting", "Email Marketing", "A/B Testing"],
    },
    "Business Analyst": {
        "core": ["Requirements Analysis", "SQL", "Documentation", "Stakeholder Communication", "Process Mapping"],
        "supporting": ["Excel", "Data Visualization", "User Stories", "Workshop Facilitation"],
    },
}


def normalize_role(role: str) -> str:
    cleaned = " ".join((role or "").split())
    for item in TARGET_ROLES:
        if item.lower() == cleaned.lower():
            return item
        if cleaned.lower() in item.lower() or item.lower() in cleaned.lower():
            return item
    return cleaned or "Software Engineer"
