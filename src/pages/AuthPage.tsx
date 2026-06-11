import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

type Tab = 'login' | 'register';

// ── shared input style ─────────────────────────────────────────────────────────
const inputCls =
  'w-full bg-zinc-800 border border-zinc-700 text-white placeholder:text-zinc-500 px-4 py-3 rounded-lg focus:outline-none focus:border-red-500 transition text-sm';

const labelCls = 'block text-zinc-400 text-[10px] font-bold tracking-[0.18em] uppercase mb-1.5';

// ── Social icons ───────────────────────────────────────────────────────────────
function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden>
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

// ── Login form ─────────────────────────────────────────────────────────────────
function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { login }  = useAuth();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/login', { email, password });
      login(res.data.user, res.data.accessToken);
      onSuccess();
    } catch {
      setError('Invalid credentials or account is inactive.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 w-full max-w-sm mx-auto pt-2">
      <div>
        <h2 className="text-white text-3xl font-bold">Welcome Back</h2>
        <p className="text-zinc-400 text-sm mt-1.5">Sign in to manage your reservations and loyalty points.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-900/30 border border-red-800/60 text-red-400 rounded-lg text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>Email Address</label>
          <input
            type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }}
            placeholder="chef@steakz.com" className={inputCls} required
          />
        </div>
        <div>
          <label className={labelCls}>Password</label>
          <input
            type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }}
            placeholder="••••••••" className={inputCls} required
          />
          <div className="text-right mt-1.5">
            <button type="button" className="text-zinc-500 hover:text-red-400 text-xs transition">Forgot password?</button>
          </div>
        </div>

        <button
          type="submit" disabled={loading}
          className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg uppercase tracking-widest text-sm transition"
        >
          {loading ? (
            <span className="inline-flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Signing in…
            </span>
          ) : 'Sign In'}
        </button>
      </form>

      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-zinc-800" />
        <span className="text-zinc-600 text-[10px] tracking-widest uppercase whitespace-nowrap">Or continue with</span>
        <div className="flex-1 h-px bg-zinc-800" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => alert('Apple Sign-In not available.')}
          className="flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-lg text-sm font-medium transition"
        >
          <AppleIcon /> Apple
        </button>
        <button
          type="button"
          onClick={() => alert('Google Sign-In not available.')}
          className="flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-lg text-sm font-medium transition"
        >
          <GoogleIcon /> Google
        </button>
      </div>
    </div>
  );
}

// ── Register form ──────────────────────────────────────────────────────────────
function RegisterForm({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  const [name, setName]               = useState('');
  const [email, setEmail]             = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [password, setPassword]       = useState('');
  const [confirm, setConfirm]         = useState('');
  const [error, setError]             = useState('');
  const [loading, setLoading]         = useState(false);
  const [success, setSuccess]         = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (!/^\d{9}$/.test(phoneDigits)) { setError('Phone must be exactly 9 digits after +44.'); return; }
    setLoading(true);
    try {
      await api.post('/api/auth/register', { name, email, password, confirmPassword: confirm, phone: `+44${phoneDigits}` });
      setSuccess(true);
      setTimeout(() => { onDone(); navigate('/'); }, 1500);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="w-full max-w-sm mx-auto pt-2 flex flex-col items-center gap-4 py-16">
        <div className="w-14 h-14 rounded-full bg-green-600 flex items-center justify-center text-white text-2xl font-black">✓</div>
        <p className="text-white text-lg font-bold">Account created!</p>
        <p className="text-zinc-400 text-sm">Signing you in…</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 w-full max-w-sm mx-auto pt-2">
      <div>
        <h2 className="text-white text-3xl font-bold">Create Account</h2>
        <p className="text-zinc-400 text-sm mt-1.5">Join Steakz to book tables and order online.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-900/30 border border-red-800/60 text-red-400 rounded-lg text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>Full Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="John Smith" className={inputCls} required />
        </div>

        <div>
          <label className={labelCls}>Email Address</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={inputCls} required />
        </div>

        <div>
          <label className={labelCls}>Contact Phone (UK)</label>
          <div className="flex">
            <span className="inline-flex items-center px-3 bg-zinc-700 border border-zinc-600 border-r-0 text-zinc-300 text-sm font-semibold rounded-l-lg select-none">+44</span>
            <input
              type="tel" value={phoneDigits}
              onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 9))}
              placeholder="711234567" maxLength={9}
              className="flex-1 bg-zinc-800 border border-zinc-700 border-l-0 text-white placeholder:text-zinc-500 px-4 py-3 rounded-r-lg focus:outline-none focus:border-red-500 transition text-sm"
              required
            />
          </div>
          <p className="text-zinc-600 text-xs mt-1">9 digits after +44</p>
        </div>

        <div>
          <label className={labelCls}>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={inputCls} required />
        </div>

        <div>
          <label className={labelCls}>Confirm Password</label>
          <input
            type="password" value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="••••••••"
            className={`${inputCls} ${confirm && confirm !== password ? 'border-red-500' : ''}`}
            required
          />
          {confirm && confirm !== password && (
            <p className="text-red-400 text-xs mt-1">Passwords do not match.</p>
          )}
        </div>

        <button
          type="submit" disabled={loading}
          className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg uppercase tracking-widest text-sm transition"
        >
          {loading ? 'Creating Account…' : 'Create Account'}
        </button>
      </form>
    </div>
  );
}

// ── Main AuthPage ──────────────────────────────────────────────────────────────
export default function AuthPage() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const [tab, setTab] = useState<Tab>(location.pathname === '/register' ? 'register' : 'login');

  function handleTabChange(next: Tab) {
    setTab(next);
    navigate(next === 'login' ? '/login' : '/register', { replace: true });
  }

  return (
    <div className="min-h-screen flex bg-black">

      {/* ── Left: restaurant background + branding ── */}
      <div className="hidden lg:flex flex-col justify-end relative flex-1 overflow-hidden">
        <img
          src="/steakz-bg.webp"
          alt="Steakz restaurant"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/65" />
        <div className="relative z-10 p-14 pb-18 space-y-4">
          <h1
            className="text-[88px] leading-none text-[#d9856a]"
            style={{ fontFamily: "'Playfair Display', serif", fontStyle: 'italic', fontWeight: 700 }}
          >
            Steakz
          </h1>
          <p className="text-white/80 text-xl font-light max-w-xs leading-relaxed">
            The apex of the modern steakhouse experience.
          </p>
          <div className="flex items-center gap-4 pt-2">
            <div className="w-10 h-[2px] bg-amber-400" />
            <span className="text-amber-400 text-xs tracking-[0.25em] uppercase font-semibold">Est. 1924</span>
          </div>
        </div>
      </div>

      {/* ── Right: auth form panel ── */}
      <div className="w-full lg:w-[42%] xl:w-[38%] bg-[#0c0c0c] flex flex-col min-h-screen">

        {/* Tab bar */}
        <div className="flex border-b border-zinc-800/80 px-10 pt-10">
          {(['login', 'register'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => handleTabChange(t)}
              className={`pb-4 px-3 mr-2 text-xs font-bold tracking-[0.2em] uppercase transition border-b-2 ${
                tab === t
                  ? 'text-white border-red-500'
                  : 'text-zinc-500 border-transparent hover:text-zinc-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Form */}
        <div className="flex-1 px-10 py-8 overflow-y-auto">
          {tab === 'login'
            ? <LoginForm onSuccess={() => navigate('/')} />
            : <RegisterForm onDone={() => setTab('login')} />
          }
        </div>

        {/* Footer */}
        <div className="px-10 py-5 text-center border-t border-zinc-900">
          <p className="text-zinc-700 text-xs">© 2024 Steakz Group. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
