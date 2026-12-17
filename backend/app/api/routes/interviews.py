import json
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.api.routes.auth import get_current_user
from app.db.database import get_db
from app.db.models import InterviewSession, Response, User
from app.schemas.interview import (
    AnswerEvaluationResponse,
    AnswerSubmitRequest,
    SessionHistoryItem,
    SessionStartResponse,
)
from app.services.llm_service import count_filler_words, evaluate_answer, generate_first_question
from app.services.resume_parser import extract_text_from_pdf

router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.post("/start", response_model=SessionStartResponse)
async def start_interview(
    role: str = Form(...),
    difficulty: str = Form("Medium"),
    resume: UploadFile | None = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume_text = None
    if resume is not None:
        if not resume.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF resumes are supported")
        file_bytes = await resume.read()
        resume_text = extract_text_from_pdf(file_bytes)

    session = InterviewSession(user_id=current_user.id, role=role, difficulty=difficulty)
    db.add(session)
    db.commit()
    db.refresh(session)

    first_question = generate_first_question(role, difficulty, resume_text)
    return SessionStartResponse(
        session_id=session.id,
        role=session.role,
        difficulty=session.difficulty,
        first_question=first_question,
    )


@router.post("/{session_id}/evaluate", response_model=AnswerEvaluationResponse)
def submit_and_evaluate(
    session_id: int,
    payload: AnswerSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")

    filler_count = count_filler_words(payload.transcript)
    evaluation = evaluate_answer(
        role=session.role,
        question=payload.question,
        transcript=payload.transcript,
        eye_contact_pct=payload.eye_contact_pct,
        filler_count=filler_count,
    )

    db_response = Response(
        session_id=session.id,
        question=payload.question,
        transcript=payload.transcript,
        technical_score=evaluation.technical_score,
        communication_score=evaluation.communication_score,
        confidence_score=evaluation.confidence_score,
        eye_contact_pct=payload.eye_contact_pct,
        filler_count=filler_count,
        feedback=json.dumps(evaluation.model_dump()),
    )
    db.add(db_response)
    db.flush()

    # Calculate true average across all answered questions in this session
    all_responses = db.query(Response).filter(Response.session_id == session.id).all()
    session.overall_score = round(
        sum(
            (r.technical_score + r.communication_score + r.confidence_score) / 3
            for r in all_responses
        )
        / len(all_responses),
        1,
    )
    db.commit()
    db.refresh(db_response)

    # Update session's overall average score
    avg_score = round(
        (evaluation.technical_score + evaluation.communication_score + evaluation.confidence_score) / 3,
        1,
    )
    session.overall_score = avg_score
    db.commit()
    db.refresh(db_response)

    return AnswerEvaluationResponse(
        response_id=db_response.id,
        filler_count=filler_count,
        eye_contact_pct=payload.eye_contact_pct,
        **evaluation.model_dump(),
    )


@router.get("/history", response_model=list[SessionHistoryItem])
def get_interview_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )
from app.schemas.interview import (
    AnswerEvaluationResponse,
    AnswerSubmitRequest,
    SessionDetailResponse,
    SessionHistoryItem,
    SessionStartResponse,
)
@router.get("/{session_id}", response_model=SessionDetailResponse)
def get_session_detail(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return session