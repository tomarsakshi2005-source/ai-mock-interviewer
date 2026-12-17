export interface User {
  id: number;
  name: string;
  email: string;
  target_role: string;
}

export interface SessionStartResponse {
  session_id: number;
  role: string;
  difficulty: string;
  first_question: string;
}

export interface EvaluationResponse {
  response_id: number;
  technical_score: number;
  communication_score: number;
  confidence_score: number;
  filler_count: number;
  eye_contact_pct: number;
  strengths: string[];
  improvements: string[];
  ideal_answer: string;
  follow_up_question: string;
}

export interface SessionHistoryItem {
  id: number;
  role: string;
  difficulty: string;
  overall_score: number | null;
  created_at: string;
}
export interface ResponseDetail {
  id: number;
  question: string;
  transcript: string;
  technical_score: number;
  communication_score: number;
  confidence_score: number;
  eye_contact_pct: number;
  filler_count: number;
  feedback: string;
}

export interface SessionDetailResponse extends SessionHistoryItem {
  responses: ResponseDetail[];
}