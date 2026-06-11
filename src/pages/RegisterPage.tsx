import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

export default function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName]                   = useState('');
  const [email, setEmail]                 = useState('');
  const [password, setPassword]           = useState('');
  const [confirmPassword, setConfirm]     = useState('');
  const [phoneDigits, setPhoneDigits]     = useState('');
  const [error, setError]                 = useState('');
  const [loading, setLoading]             = useState(false);

  function validatePhone(digits: string): boolean {
    return /^\d{9}$/.test(digits);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!validatePhone(phoneDigits)) {
      setError('Phone number must be exactly 9 digits after +44.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/auth/register', {
        name,
        email,
        password,
        confirmPassword,
        phone: `+44${phoneDigits}`,
      });
      navigate('/login');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-100 px-4 py-10">
      <div className="w-full max-w-md bg-white border border-stone-200 shadow-2xl rounded-2xl overflow-hidden">
        {/* Header banner */}
        <div className="bg-red-900 px-8 py-6 text-center">
          <h1 className="text-3xl font-black tracking-widest text-amber-400">STEAKZ</h1>
          <p className="text-amber-200 text-sm mt-1">Create your dining account</p>
        </div>

        <div className="p-8">
          <h2 className="text-xl font-bold text-stone-800 mb-6 text-center">Register</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded text-sm font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Full Name</label>
              <input
                type="text"
                placeholder="John Smith"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-stone-300 p-2.5 rounded-lg bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-800"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Email Address</label>
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-stone-300 p-2.5 rounded-lg bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-800"
                required
              />
            </div>

            {/* UK phone: hardcoded +44 prefix, user enters 9 digits */}
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Contact Phone (UK)</label>
              <div className="flex">
                <span className="inline-flex items-center px-3 border border-r-0 border-stone-300 bg-stone-100 text-stone-600 font-semibold rounded-l-lg text-sm select-none">
                  +44
                </span>
                <input
                  type="tel"
                  placeholder="711234567"
                  value={phoneDigits}
                  onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 9))}
                  maxLength={9}
                  className="flex-1 border border-stone-300 p-2.5 rounded-r-lg bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-800"
                  required
                />
              </div>
              <p className="text-xs text-stone-500 mt-1">Enter exactly 9 digits after +44</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-stone-300 p-2.5 rounded-lg bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-800"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Confirm Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirm(e.target.value)}
                className={`w-full border p-2.5 rounded-lg bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-800 ${
                  confirmPassword && confirmPassword !== password
                    ? 'border-red-400'
                    : 'border-stone-300'
                }`}
                required
              />
              {confirmPassword && confirmPassword !== password && (
                <p className="text-xs text-red-500 mt-1">Passwords do not match.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 px-4 py-2.5 bg-red-900 hover:bg-red-800 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold rounded-lg transition"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            Already have an account?{' '}
            <Link to="/login" className="text-red-800 hover:text-red-600 font-semibold">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
