from datetime import datetime
from pydantic import BaseModel, Field


class EvaluationSchema(BaseModel):
    technical_score: int = Field(ge=0, le=100)
    communication_score: int = Field(ge=0, le=100)
    confidence_score: int = Field(ge=0, le=100)
    strengths: list[str]
    improvements: list[str]
    ideal_answer: str
    follow_up_question: str


class SessionStartResponse(BaseModel):
    session_id: int
    role: str
    difficulty: str
    first_question: str


class AnswerSubmitRequest(BaseModel):
    question: str
    transcript: str
    eye_contact_pct: float = Field(ge=0.0, le=100.0, default=0.0)


class AnswerEvaluationResponse(EvaluationSchema):
    response_id: int
    filler_count: int
    eye_contact_pct: float


class SessionHistoryItem(BaseModel):
    id: int
    role: str
    difficulty: str
    overall_score: float | None
    created_at: datetime

    model_config = {"from_attributes": True}
class ResponseDetail(BaseModel):
        id: int
        question: str
        transcript: str
        technical_score: int
        communication_score: int
        confidence_score: int
        eye_contact_pct: float
        filler_count: int
        feedback: str

        model_config = {"from_attributes": True}


class SessionDetailResponse(SessionHistoryItem):
    responses: list[ResponseDetail]