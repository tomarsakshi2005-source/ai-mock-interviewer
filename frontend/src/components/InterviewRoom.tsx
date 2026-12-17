import { useRef, useState } from 'react';
import { Mic, MicOff, Send, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../api/client';
import { WebcamTracker } from './WebcamTracker';
import type { EvaluationResponse, SessionStartResponse } from '../types';

interface InterviewRoomProps {
  session: SessionStartResponse;
  onFinish: () => void;
}

export function InterviewRoom({ session, onFinish }: InterviewRoomProps) {
  const [currentQuestion, setCurrentQuestion] = useState(session.first_question);
  const [transcript, setTranscript] = useState('');
  const [eyeContactPct, setEyeContactPct] = useState(85);
  const [isRecording, setIsRecording] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef<any>(null);

  const toggleRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Speech recognition is not supported in this browser. Please type your answer.');
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    setError('');
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let newText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          newText += event.results[i][0].transcript;
        }
      }
      if (newText.trim()) {
        setTranscript((prev) => `${prev} ${newText}`.trim());
      }
    };

    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  };

  const handleSubmitAnswer = async () => {
    if (!transcript.trim()) return;
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.post<EvaluationResponse>(
        `/interviews/${session.session_id}/evaluate`,
        {
          question: currentQuestion,
          transcript: transcript.trim(),
          eye_contact_pct: eyeContactPct,
        }
      );
      setEvaluation(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Evaluation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleNextQuestion = () => {
    if (!evaluation) return;
    setCurrentQuestion(evaluation.follow_up_question);
    setTranscript('');
    setEvaluation(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            {session.role} • {session.difficulty}
          </span>
          <h2 className="text-xl font-bold text-slate-900">Active Interview Session</h2>
        </div>
        <button
          onClick={onFinish}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg"
        >
          End Session
        </button>
      </div>

      {/* Live Webcam & Eye-Contact Telemetry */}
      <WebcamTracker onEyeContactUpdate={setEyeContactPct} />

      {/* Question Card */}
      <div className="bg-indigo-50 border border-indigo-200 p-6 rounded-2xl">
        <p className="text-xs font-semibold uppercase text-indigo-600 mb-2">Interviewer Question</p>
        <p className="text-lg font-medium text-slate-900 leading-relaxed">{currentQuestion}</p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
          {error}
        </div>
      )}

      {/* Answer Input */}
      {!evaluation && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700">Your Answer</label>
            <button
              type="button"
              onClick={toggleRecording}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                isRecording
                  ? 'bg-red-100 text-red-700 hover:bg-red-200'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {isRecording ? 'Stop Recording' : 'Speak Answer'}
            </button>
          </div>

          <textarea
            rows={6}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Click 'Speak Answer' to use your microphone, or type your response here..."
            className="w-full p-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
          />

          <button
            onClick={handleSubmitAnswer}
            disabled={loading || !transcript.trim()}
            className="flex items-center justify-center gap-2 w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {loading ? 'Evaluating with Gemini...' : 'Submit Answer'}
          </button>
        </div>
      )}

      {/* Evaluation Results */}
      {evaluation && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 text-center">
              <p className="text-xs text-slate-500">Technical</p>
              <p className="text-xl font-bold text-indigo-600">{evaluation.technical_score}%</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 text-center">
              <p className="text-xs text-slate-500">Communication</p>
              <p className="text-xl font-bold text-indigo-600">{evaluation.communication_score}%</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 text-center">
              <p className="text-xs text-slate-500">Confidence</p>
              <p className="text-xl font-bold text-indigo-600">{evaluation.confidence_score}%</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 text-center">
              <p className="text-xs text-slate-500">Eye Contact</p>
              <p className="text-xl font-bold text-emerald-600">{Math.round(evaluation.eye_contact_pct)}%</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 text-center col-span-2 sm:col-span-1">
              <p className="text-xs text-slate-500">Filler Words</p>
              <p className="text-xl font-bold text-amber-600">{evaluation.filler_count}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm mb-2">
                <CheckCircle2 className="w-4 h-4" /> Strengths
              </div>
              <ul className="list-disc list-inside text-sm text-emerald-900 space-y-1">
                {evaluation.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm mb-2">
                <AlertCircle className="w-4 h-4" /> Improvements
              </div>
              <ul className="list-disc list-inside text-sm text-amber-900 space-y-1">
                {evaluation.improvements.map((imp, i) => (
                  <li key={i}>{imp}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold uppercase text-slate-500 mb-1">Ideal Answer</p>
            <p className="text-sm text-slate-800 leading-relaxed">{evaluation.ideal_answer}</p>
          </div>

          <button
            onClick={handleNextQuestion}
            className="flex items-center justify-center gap-2 w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition"
          >
            Continue to Follow-Up Question
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}