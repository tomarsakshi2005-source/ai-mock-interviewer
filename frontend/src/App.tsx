import { useEffect, useState } from 'react';
import { LogOut, Sparkles } from 'lucide-react';
import { api } from './api/client';
import { AuthForm } from './components/AuthForm';
import { SetupInterview } from './components/SetupInterview';
import { InterviewRoom } from './components/InterviewRoom';
import type { SessionStartResponse, User } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeSession, setActiveSession] = useState<SessionStartResponse | null>(null);

  const fetchUser = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    try {
      const res = await api.get<User>('/auth/me');
      setUser(res.data);
    } catch {
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setCheckingAuth(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setActiveSession(null);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg text-indigo-600">
            <Sparkles className="w-5 h-5" />
            AI Mock Interviewer
          </div>
          {user && (
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-600">Hi, {user.name}</span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-600 transition"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-10">
        {!user ? (
          <AuthForm onAuthSuccess={fetchUser} />
        ) : activeSession ? (
          <InterviewRoom
            session={activeSession}
            onFinish={() => setActiveSession(null)}
          />
        ) : (
          <SetupInterview
            defaultRole={user.target_role}
            onSessionStarted={(session) => setActiveSession(session)}
          />
        )}
      </main>
    </div>
  );
}