from sqlalchemy.orm import Session as DbSession

from app.ai.analysis import detect_missing, score_resume
from app.ai.provider import LLMProvider
from app.ai.recommender import recommender
from app.ai.writing import factual_summary, grammar_suggestions, improve_bullets
from app.models.entities import Resume, User


class AIEngine:
    def __init__(self) -> None:
        self.provider = LLMProvider()

    def _consent(self, user: User) -> bool:
        return bool(user.profile and user.profile.external_ai_consent)

    def generate_summary(self, db: DbSession, user: User, resume: Resume, style: str) -> dict:
        local = factual_summary(resume.content_json or {}, resume.target_role, style)
        source = "local"
        text = local
        if self.provider.available() and self._consent(user):
            prompt = (
                f"Write a {style} professional summary of 40 to 80 words using only these facts.\n"
                f"Target role: {resume.target_role}\nResume JSON: {resume.content_json}\n"
                "Do not invent facts."
            )
            generated = self.provider.complete(prompt, True)
            if generated:
                text = generated
                source = "generative"
        if not text:
            return {
                "text": "",
                "source": "local",
                "needs_more_information": True,
                "message": "Add education, skills, projects, or experience before generating a factual summary.",
            }
        return {"text": text, "source": source, "needs_more_information": False, "style": style}

    def improve_summary(self, user: User, resume: Resume, text: str) -> dict:
        original = text or resume.summary or (resume.content_json or {}).get("summary", "")
        local = factual_summary(resume.content_json or {}, resume.target_role, "professional") or original
        source = "local"
        suggested = local
        if self.provider.available() and self._consent(user) and original:
            generated = self.provider.complete(
                f"Improve this resume summary using only facts already present. Original: {original}\nFacts: {resume.content_json}",
                True,
            )
            if generated:
                suggested = generated
                source = "generative"
        return {"original": original, "suggested": suggested, "source": source, "reason": "Rewritten from existing resume facts only."}

    def generate_bullets(self, user: User, text: str) -> dict:
        local = improve_bullets(text)
        source = "local"
        bullets = local
        if self.provider.available() and self._consent(user) and text:
            generated = self.provider.complete(
                "Convert the following notes into professional bullet points. Do not add metrics or facts that are not present.\n" + text,
                True,
            )
            if generated:
                bullets = [line.lstrip("-• ").strip() for line in generated.splitlines() if line.strip()]
                source = "generative"
        return {"original": text, "bullets": bullets, "source": source}

    def improve_project(self, user: User, text: str) -> dict:
        return self.generate_bullets(user, text)

    def recommend_skills(self, db: DbSession, resume: Resume, target_role: str | None) -> dict:
        if not recommender.fitted:
            recommender.fit_from_db(db)
        return recommender.recommend(resume.content_json or {}, target_role or resume.target_role)

    def check_grammar(self, user: User, text: str) -> dict:
        local = grammar_suggestions(text)
        source = "local"
        suggestions = local
        if self.provider.available() and self._consent(user) and text:
            generated = self.provider.complete_json(
                "Return JSON {\"suggestions\":[{\"original\":\"\",\"suggested\":\"\",\"reason\":\"\"}]} for grammar and clarity. "
                "Do not add facts. Text:\n" + text,
                True,
            )
            if generated and isinstance(generated.get("suggestions"), list):
                suggestions = generated["suggestions"]
                source = "generative"
        return {"suggestions": suggestions, "source": source}

    def analyze(self, resume: Resume) -> dict:
        return score_resume(resume.content_json or {}, resume.experience_level, resume.target_role)

    def missing(self, resume: Resume) -> dict:
        issues = detect_missing(resume.content_json or {}, resume.experience_level, resume.target_role)
        return {"issues": issues}


ai_engine = AIEngine()
