from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session as DbSession

from app.ai.role_catalog import ROLE_SKILL_SEEDS, TARGET_ROLES, normalize_role
from app.ai.text_preprocess import normalize_skill, resume_to_text, tokenize, unique_skills
from app.models.entities import DatasetProfile

ROOT = Path(__file__).resolve().parents[3]


class SkillRecommender:
    def __init__(self) -> None:
        self.vectorizer = TfidfVectorizer(tokenizer=tokenize, preprocessor=lambda x: x, token_pattern=None, min_df=1)
        self.profile_texts: list[str] = []
        self.profile_roles: list[str] = []
        self.profile_skills: list[list[str]] = []
        self.matrix = None
        self.role_frequency: dict[str, Counter] = defaultdict(Counter)
        self.fitted = False

    def fit_from_records(self, records: list[dict]) -> None:
        self.profile_texts = []
        self.profile_roles = []
        self.profile_skills = []
        self.role_frequency = defaultdict(Counter)
        for record in records:
            skills = unique_skills(record.get("technical_skills") or [])
            text = " ".join(
                [
                    record.get("target_role", ""),
                    record.get("professional_summary", ""),
                    " ".join(skills),
                    " ".join(record.get("soft_skills") or []),
                    record.get("education", ""),
                ]
            )
            self.profile_texts.append(text)
            role = normalize_role(record.get("target_role", ""))
            self.profile_roles.append(role)
            self.profile_skills.append(skills)
            for skill in skills:
                self.role_frequency[role][normalize_skill(skill)] += 1
        if not self.profile_texts:
            self._fit_from_seeds()
            return
        self.matrix = self.vectorizer.fit_transform(self.profile_texts)
        self.fitted = True

    def _fit_from_seeds(self) -> None:
        records = []
        for role, groups in ROLE_SKILL_SEEDS.items():
            records.append(
                {
                    "target_role": role,
                    "professional_summary": f"Synthetic seed profile for {role}",
                    "technical_skills": groups["core"] + groups["supporting"],
                    "soft_skills": ["Communication"],
                    "education": "Bachelor degree",
                }
            )
        self.fit_from_records(records)

    def fit_from_db(self, db: DbSession) -> None:
        rows = db.query(DatasetProfile).all()
        records = [
            {
                "target_role": row.target_role,
                "professional_summary": row.professional_summary,
                "technical_skills": row.technical_skills or [],
                "soft_skills": row.soft_skills or [],
                "education": row.education,
            }
            for row in rows
        ]
        self.fit_from_records(records)

    def recommend(self, content: dict, target_role: str, top_k: int = 8) -> dict:
        if not self.fitted:
            self._fit_from_seeds()
        role = normalize_role(target_role)
        existing = unique_skills(
            [item.get("name", "") for item in content.get("skills") or [] if isinstance(item, dict)]
        )
        existing_lower = {item.lower() for item in existing}
        query = resume_to_text(content, role)
        query_vec = self.vectorizer.transform([query or role])
        similarities = cosine_similarity(query_vec, self.matrix)[0]
        role_indices = [index for index, item in enumerate(self.profile_roles) if item == role]
        if not role_indices:
            role_indices = list(range(len(self.profile_roles)))
        ranked_indices = sorted(role_indices, key=lambda index: similarities[index], reverse=True)[:12]
        neighbor_skills: Counter = Counter()
        for index in ranked_indices:
            weight = float(similarities[index]) + 0.05
            for skill in self.profile_skills[index]:
                neighbor_skills[normalize_skill(skill)] += weight

        seed = ROLE_SKILL_SEEDS.get(role, ROLE_SKILL_SEEDS["Software Engineer"])
        scored: list[tuple[str, float, str]] = []
        candidates = unique_skills(list(self.role_frequency[role].keys()) + seed["core"] + seed["supporting"])
        max_freq = max(self.role_frequency[role].values() or [1])
        for skill in candidates:
            if skill.lower() in existing_lower:
                continue
            freq = self.role_frequency[role][skill] / max_freq
            neighbor = neighbor_skills[skill]
            seed_bonus = 0.25 if skill in seed["core"] else 0.1 if skill in seed["supporting"] else 0
            score = (0.5 * freq) + (0.35 * min(neighbor, 1.5) / 1.5) + seed_bonus
            reason = (
                f"{skill} appears frequently in {role} profiles in the synthetic knowledge base"
                f" and is missing from the current resume."
            )
            if neighbor > 0.2:
                reason = (
                    f"{skill} is common among similar {role} profiles "
                    f"(TF-IDF cosine similarity) and is not yet listed on this resume."
                )
            scored.append((skill, score, reason))
        scored.sort(key=lambda item: item[1], reverse=True)
        recommended = [
            {"skill": skill, "score": round(score, 3), "reason": reason, "category": "recommended"}
            for skill, score, reason in scored[:top_k]
        ]
        learn = [
            {"skill": skill, "score": round(score, 3), "reason": reason, "category": "learn"}
            for skill, score, reason in scored[top_k : top_k + 5]
        ]
        supporting = [
            {
                "skill": skill,
                "score": 0.4,
                "reason": f"{skill} is a supporting skill often useful for {role} roles.",
                "category": "supporting",
            }
            for skill in seed["supporting"]
            if skill.lower() not in existing_lower and skill not in {item["skill"] for item in recommended}
        ][:5]
        existing_relevant = [
            {
                "skill": skill,
                "reason": f"{skill} is already listed and is relevant to {role}.",
                "category": "existing",
            }
            for skill in existing
            if skill.lower() in {item.lower() for item in seed["core"] + seed["supporting"] + list(self.role_frequency[role].keys())}
        ]
        return {
            "target_role": role,
            "source": "local-dataset",
            "existing_relevant": existing_relevant,
            "recommended": recommended,
            "skills_to_learn": learn,
            "supporting": supporting,
            "explanations": [
                "Recommendations use the cleaned synthetic dataset, role frequency tables, TF-IDF vectors, and cosine similarity.",
                "Skills are never added automatically. Confirm each skill before inserting it into the resume.",
            ],
        }


recommender = SkillRecommender()


def evaluate_precision_recall(records: list[dict], k: int = 5) -> dict:
    engine = SkillRecommender()
    development = [item for item in records if item.get("split") != "evaluation"]
    evaluation = [item for item in records if item.get("split") == "evaluation"]
    engine.fit_from_records(development or records)
    if not evaluation:
        evaluation = records[-max(1, len(records) // 5) :]
    precisions = []
    recalls = []
    duplicate_rates = []
    for record in evaluation:
        true_skills = unique_skills(record.get("technical_skills") or [])
        if len(true_skills) < 3:
            continue
        held_out = true_skills[len(true_skills) // 2 :]
        visible = true_skills[: max(1, len(true_skills) // 2)]
        content = {"skills": [{"name": skill} for skill in visible], "summary": record.get("professional_summary", ""), "projects": [], "education": [], "experience": [], "internships": [], "personal": {}}
        result = engine.recommend(content, record.get("target_role", ""), top_k=k)
        predicted = [item["skill"] for item in result["recommended"]]
        duplicate_rates.append(1 - (len(set(predicted)) / max(len(predicted), 1)))
        hit = [skill for skill in predicted if skill.lower() in {item.lower() for item in held_out}]
        precisions.append(len(hit) / max(len(predicted), 1))
        recalls.append(len(hit) / max(len(held_out), 1))
    return {
        "k": k,
        "profiles_evaluated": len(precisions),
        "precision_at_k": round(float(np.mean(precisions)) if precisions else 0.0, 4),
        "recall_at_k": round(float(np.mean(recalls)) if recalls else 0.0, 4),
        "duplicate_recommendation_rate": round(float(np.mean(duplicate_rates)) if duplicate_rates else 0.0, 4),
        "limitations": "Evaluation uses held-out synthetic profiles created for this project. Scores measure internal consistency of the recommendation method, not hiring outcomes.",
    }
