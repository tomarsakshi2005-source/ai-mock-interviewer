import re
from google import genai
from google.genai import types
from app.core.config import settings
from app.schemas.interview import EvaluationSchema

client = genai.Client(api_key=settings.GEMINI_API_KEY)
MODEL_ID = "gemini-3.5-flash-lite"


def count_filler_words(transcript: str) -> int:
    fillers = re.findall(r"\b(um|uh|like|basically|actually|you know|sort of)\b", transcript.lower())
    return len(fillers)


def generate_first_question(role: str, difficulty: str, resume_text: str | None = None) -> str:
    resume_context = (
        f"\nCandidate Resume Excerpt:\n{resume_text}\nTailor the question to a specific project or skill from this resume."
        if resume_text
        else ""
    )
    prompt = (
        f"You are a senior interviewer hiring for a {role} position. "
        f"Generate ONE concise, realistic {difficulty}-level interview question.{resume_context}\n"
        "Return ONLY the question text without any greeting or preamble."
    )
    response = client.models.generate_content(model=MODEL_ID, contents=prompt)
    return response.text.strip()


def evaluate_answer(
    role: str,
    question: str,
    transcript: str,
    eye_contact_pct: float,
    filler_count: int,
) -> EvaluationSchema:
    prompt = f"""
    You are an expert technical and behavioral interviewer for a {role} role.
    Evaluate the candidate's response objectively.

    Question: {question}
    Candidate Transcript: "{transcript}"
    Non-Verbal Telemetry:
    - Eye Contact Maintained: {eye_contact_pct:.1f}%
    - Filler Words Count: {filler_count}

    Score technical_score, communication_score, and confidence_score from 0 to 100.
    Provide 2 concise strengths, 2 actionable improvements, a brief ideal_answer (2-3 sentences),
    and 1 logical follow_up_question.
    """
    response = client.models.generate_content(
        model=MODEL_ID,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=EvaluationSchema,
        ),
    )
    return EvaluationSchema.model_validate_json(response.text)