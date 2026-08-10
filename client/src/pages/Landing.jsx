import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { toast, Toaster } from 'react-hot-toast';
import { auth } from '../firebase';
import Logo from '../components/Logo';
import Antigravity from '../components/effects/Antigravity';
import { ANTIGRAVITY_CONFIG } from '../components/effects/antigravityConfig';

export default function Landing() {
  const { login, mockLogin } = useAuth();
  const [loading, setLoading] = useState(false);

  // Mock Mode States
  const [mockName, setMockName] = useState('');
  const [mockEmail, setMockEmail] = useState('');

  const isFirebaseConfigured = 
    auth && 
    auth.app && 
    auth.app.options && 
    auth.app.options.apiKey && 
    auth.app.options.apiKey !== "YOUR_API_KEY";

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await login();
      toast.success("Successfully logged in!");
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleMockLoginSubmit = async (e) => {
    e.preventDefault();
    if (!mockName.trim()) {
      toast.error('Name is required');
      return;
    }
    
    setLoading(true);
    try {
      const email = mockEmail.trim() || `${mockName.trim().toLowerCase().replace(/\s+/g, '-')}@example.com`;
      await mockLogin(mockName.trim(), email);
      toast.success(`Welcome to FlowMate, ${mockName}!`);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-text-primary font-sans">
      <Toaster position="bottom-right" />

      {/* Left half — sign in, white/grey minimal */}
      <div className="w-full md:w-1/2 flex flex-col justify-between px-10 py-8 md:px-16 overflow-y-auto">
        <div className="flex items-center">
          <Logo size="large" />
        </div>

        <div className="max-w-md w-full mx-auto my-auto py-12">
          <p className="text-xs font-semibold tracking-widest text-text-muted uppercase mb-4">
            Vibe2Ship Hackathon
          </p>
          <h1 className="text-4xl md:text-5xl font-bold text-text-primary mb-4 leading-tight">
            Stop missing
            <br />deadlines.
          </h1>
          <p className="text-text-secondary text-sm md:text-base mb-10 leading-relaxed">
            FlowMate's AI actively intervenes before you fail — organizing tasks, blocking time, and rescuing your schedule automatically.
          </p>

          {/* Dev mode notice — restyled minimal */}
          <div className={`border rounded-lg px-4 py-3 mb-6 text-xs flex items-start gap-2.5 ${
            isFirebaseConfigured 
              ? 'bg-green-50/50 border-green-100 text-green-700' 
              : 'bg-gray-50 border-gray-200 text-text-secondary'
          }`}>
            {isFirebaseConfigured ? (
              <>
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Firebase Authentication is active and configured.</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Running in developer mode — sign in with mock details below.</span>
              </>
            )}
          </div>

          {/* Render Google Sign-In or Mock forms */}
          {isFirebaseConfigured ? (
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full bg-[#1f1f1f] dark:bg-white text-white dark:text-ink rounded-full py-3 font-semibold hover:opacity-90 transition active:scale-98 flex items-center justify-center space-x-3 shadow-sm"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <svg className="w-4 h-4 shrink-0 fill-white" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.22-.66-.35-1.36-.35-2.09z"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                  <span>Sign in with Google</span>
                </>
              )}
            </button>
          ) : (
            <form onSubmit={handleMockLoginSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">Your Name</label>
                <input
                  type="text"
                  placeholder="e.g., Navneet"
                  value={mockName}
                  onChange={(e) => setMockName(e.target.value)}
                  className="w-full mt-1.5 border border-border-default bg-white text-text-primary rounded-lg px-4 py-3 text-sm outline-none focus:border-text-primary transition-colors"
                  required
                  disabled={loading}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">Email Address</label>
                <input
                  type="email"
                  placeholder="e.g., navneet@example.com"
                  value={mockEmail}
                  onChange={(e) => setMockEmail(e.target.value)}
                  className="w-full mt-1.5 border border-border-default bg-white text-text-primary rounded-lg px-4 py-3 text-sm outline-none focus:border-text-primary transition-colors"
                  disabled={loading}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#1f1f1f] dark:bg-white text-white dark:text-ink rounded-full py-3.5 font-bold hover:opacity-90 transition-colors"
              >
                {loading ? 'Entering Sandbox...' : 'Start Collaborating'}
              </button>
            </form>
          )}

          <p className="text-center text-xs text-text-muted mt-6">
            Built for teams who ship faster.
          </p>
        </div>

        <p className="text-xs text-text-muted">
          © 2026 FlowMate — Vibe2Ship Hackathon by Coding Ninjas x Google for Developers
        </p>
      </div>

      {/* Right half — Antigravity effect on near-black, minimal */}
      <div className="hidden md:block w-1/2 relative bg-[#0A0A0F] overflow-hidden">
        <Antigravity
          {...ANTIGRAVITY_CONFIG}
          className="absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 flex items-center justify-center text-center pointer-events-none p-12 z-10">
          <p className="text-white/90 text-xl md:text-2xl font-light leading-relaxed max-w-lg select-none drop-shadow-md">
            "An AI agent that doesn't just remind you —
            <br />it actively intervenes before you fail."
          </p>
        </div>
      </div>
    </div>
  );
}
