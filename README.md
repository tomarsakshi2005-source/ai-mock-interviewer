# AI Mock Interviewer

A full-stack AI-powered mock interview platform that parses candidate PDF resumes, generates tailored technical and behavioral questions using Google Gemini, captures live spoken responses and webcam eye-contact telemetry in the browser, and delivers structured performance evaluations.

## Key Features
- **Secure Authentication:** JWT bearer token authentication with Argon2 password hashing (`pwdlib` + `PyJWT`).
- **Resume-Aware Question Generation:** Extracts text from uploaded PDF resumes via `PyMuPDF` to tailor questions to the candidate's actual projects and tech stack.
- **Structured AI Grading:** Uses `google-genai` (`gemini-3.5-flash-lite`) with strict Pydantic JSON schemas to score Technical accuracy, Communication, and Confidence alongside strengths, improvements, an ideal answer, and adaptive follow-up questions.
- **Multimodal Browser Telemetry:** Real-time speech-to-text transcription via the Web Speech API, filler-word frequency detection, and on-device webcam eye-contact tracking using MediaPipe Face Landmarker.
- **Session Analytics & History:** Persists sessions and per-question evaluations in SQLite via SQLAlchemy for post-interview review.

## Tech Stack
- **Backend:** Python, FastAPI, SQLAlchemy, SQLite, Pydantic v2, PyMuPDF, Google GenAI SDK
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Axios, MediaPipe Tasks Vision, Lucide Icons

## Local Setup

### 1. Backend
```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Add your GEMINI_API_KEY and SECRET_KEY inside backend/.env
uvicorn app.main:app --reload