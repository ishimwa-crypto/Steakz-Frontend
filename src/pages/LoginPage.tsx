import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login }   = useAuth();
  const navigate    = useNavigate();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', { email, password });
      login(res.data.user, res.data.accessToken);
      navigate('/dashboard');
    } catch {
      setError('Invalid credentials or account is inactive.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-100 px-4 py-10">
      <div className="w-full max-w-md bg-white border border-stone-200 shadow-2xl rounded-2xl overflow-hidden">
        {/* Header banner */}
        <div className="bg-red-900 px-8 py-6 text-center">
          <h1 className="text-3xl font-black tracking-widest text-amber-400">STEAKZ</h1>
          <p className="text-amber-200 text-sm mt-1">Premium Steakhouse</p>
        </div>

        <div className="p-8">
          <h2 className="text-xl font-bold text-stone-800 mb-6 text-center">Sign In</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded text-sm font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setError('')}
                placeholder="name@example.com"
                className="w-full border border-stone-300 p-2.5 rounded-lg bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-800"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setError('')}
                placeholder="••••••••"
                className="w-full border border-stone-300 p-2.5 rounded-lg bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-800"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 px-4 py-2.5 bg-red-900 hover:bg-red-800 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold rounded-lg transition"
            >
              {loading ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/60 border-t-white" />
                  Signing in...
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            New to Steakz?{' '}
            <Link to="/register" className="text-red-800 hover:text-red-600 font-semibold">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
