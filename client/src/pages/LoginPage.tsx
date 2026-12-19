import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, LogIn, AlertCircle, ShieldCheck } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = (type: 'citizen' | 'admin') => {
    if (type === 'citizen') {
      setEmail('citizen@yojana.gov.in');
      setPassword('Citizen@123');
    } else {
      setEmail('admin@yojana.gov.in');
      setPassword('Admin@123');
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 bg-white rounded-xl border border-stone-200 overflow-hidden">
        {/* Left: Civic Dossier Panel */}
        <div className="md:col-span-5 bg-[#0F2942] text-white p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="w-9 h-9 rounded-lg bg-amber-600 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
              CITIZEN & ADMIN PORTAL
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight leading-snug">
              Sign in to YojanaSahayak AI
            </h1>
            <p className="text-xs text-stone-300 leading-relaxed">
              Access your saved welfare profile, AES-256-GCM encrypted document vault, and live application tracker.
            </p>
          </div>

          <div className="pt-6 border-t border-white/15 flex items-start space-x-2 text-[11px] text-stone-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>Protected by JWT authentication, bcrypt hashing, and owner-scoped authorization.</span>
          </div>
        </div>

        {/* Right: Form */}
        <div className="md:col-span-7 p-8 sm:p-10 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-stone-950">Account Credentials</h2>
            <p className="text-xs text-stone-500 mt-1">Enter your registered email and password.</p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start space-x-2 text-rose-800 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kalyan@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#0F2942] text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#0F2942] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-sm font-bold text-white bg-[#0F2942] hover:bg-[#163a5c] disabled:opacity-50 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-stone-200 space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
              Quick-Fill Demo Accounts
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleFillDemo('citizen')}
                className="py-1.5 px-3 rounded-md border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
              >
                Demo Citizen
              </button>
              <button
                type="button"
                onClick={() => handleFillDemo('admin')}
                className="py-1.5 px-3 rounded-md border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
              >
                Demo Admin
              </button>
            </div>
            <p className="text-xs text-stone-500 pt-1">
              New citizen?{' '}
              <Link to="/register" className="font-bold text-[#0F2942] hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
