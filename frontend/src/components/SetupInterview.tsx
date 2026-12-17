import { useEffect, useState } from 'react';
import { Upload, Play, History, X } from 'lucide-react';
import { api } from '../api/client';
import type {
  EvaluationResponse,
  SessionDetailResponse,
  SessionHistoryItem,
  SessionStartResponse,
} from '../types';

interface SetupInterviewProps {
  defaultRole: string;
  onSessionStarted: (session: SessionStartResponse) => void;
}

export function SetupInterview({ defaultRole, onSessionStarted }: SetupInterviewProps) {
  const [role, setRole] = useState(defaultRole);
  const [difficulty, setDifficulty] = useState('Medium');
  const [resume, setResume] = useState<File | null>(null);
  const [history, setHistory] = useState<SessionHistoryItem[]>([]);
  const [selectedSession, setSelectedSession] = useState<SessionDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<SessionHistoryItem[]>('/interviews/history')
      .then((res) => setHistory(res.data))
      .catch(() => {});
  }, []);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('role', role);
      formData.append('difficulty', difficulty);
      if (resume) {
        formData.append('resume', resume);
      }

      const res = await api.post<SessionStartResponse>('/interviews/start', formData);
      onSessionStarted(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to start interview.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSession = async (sessionId: number) => {
    try {
      const res = await api.get<SessionDetailResponse>(`/interviews/${sessionId}`);
      setSelectedSession(res.data);
    } catch {
      setError('Could not load session details.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Start Interview Card */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-1">Start a New Mock Interview</h2>
          <p className="text-sm text-slate-500 mb-6">
            Upload your PDF resume for personalized questions based on your projects.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleStart} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Target Role</label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="e.g. AI Engineer, Frontend Developer"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Resume (PDF, Optional)
              </label>
              <label className="flex items-center justify-center gap-2 w-full p-4 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-indigo-400 transition">
                <Upload className="w-5 h-5 text-slate-400" />
                <span className="text-sm text-slate-600">
                  {resume ? resume.name : 'Click to upload your PDF resume'}
                </span>
                <input
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => setResume(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {loading ? 'Generating tailored question...' : 'Start Interview'}
            </button>
          </form>
        </div>

        {/* History Card */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-900">Recent Sessions</h3>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-slate-500">No interviews completed yet.</p>
          ) : (
            <div className="space-y-3">
              {history.slice(0, 6).map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => handleOpenSession(item.id)}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 flex items-center justify-between transition"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{item.role}</p>
                    <p className="text-xs text-slate-500">
                      {item.difficulty} • {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-indigo-600">
                    {item.overall_score !== null ? `${item.overall_score}%` : '—'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Selected Past Session Report */}
      {selectedSession && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Session Report: {selectedSession.role} ({selectedSession.difficulty})
              </h3>
              <p className="text-xs text-slate-500">
                {new Date(selectedSession.created_at).toLocaleString()}
              </p>
            </div>
            <button
              onClick={() => setSelectedSession(null)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {selectedSession.responses.length === 0 ? (
            <p className="text-sm text-slate-500">No evaluated answers recorded in this session.</p>
          ) : (
            <div className="space-y-4">
              {selectedSession.responses.map((resp, index) => {
                let parsed: Partial<EvaluationResponse> = {};
                try {
                  parsed = JSON.parse(resp.feedback);
                } catch {
                  parsed = {};
                }
                return (
                  <div key={resp.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs font-semibold uppercase text-indigo-600">
                      Question {index + 1}
                    </p>
                    <p className="text-sm font-medium text-slate-900">{resp.question}</p>
                    <p className="text-sm text-slate-600 italic">"{resp.transcript}"</p>
                    <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-slate-700">
                      <span>Technical: {resp.technical_score}%</span>
                      <span>• Communication: {resp.communication_score}%</span>
                      <span>• Confidence: {resp.confidence_score}%</span>
                      <span>• Eye Contact: {Math.round(resp.eye_contact_pct)}%</span>
                      <span>• Fillers: {resp.filler_count}</span>
                    </div>
                    {parsed.ideal_answer && (
                      <p className="text-xs text-slate-700 pt-1">
                        <span className="font-semibold">Ideal Answer:</span> {parsed.ideal_answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}