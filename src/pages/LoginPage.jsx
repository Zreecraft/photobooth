import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Sparkles, LogIn, UserPlus, ArrowRight } from 'lucide-react';
import { api } from '../services/apiService';

export function LoginPage() {
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('photobrut_token')) navigate('/templates', { replace: true });
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const body = isRegister ? { username, email, password } : { email, password };
      const result = await api.post(endpoint, body);
      api.setToken(result.access_token);
      localStorage.setItem('photobrut_user', JSON.stringify(result.user));
      navigate('/templates', { replace: true });
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f4f8] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black text-[#0D7592] tracking-tight" style={{ fontFamily: "'Inter', sans-serif" }}>
            PHOTOBRUT
          </h1>
          <p className="text-xs tracking-[0.25em] text-gray-400 mt-1 font-medium">AI FRAME GENERATOR</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <div className="flex border-b border-gray-150 mb-6">
            <button
              onClick={() => { setIsRegister(false); setError(''); }}
              className={`flex-1 pb-3 text-sm font-bold transition-all duration-200 border-b-2 ${
                !isRegister
                  ? 'border-[#0D7592] text-[#0D7592]'
                  : 'border-transparent text-gray-400 hover:text-gray-650'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => { setIsRegister(true); setError(''); }}
              className={`flex-1 pb-3 text-sm font-bold transition-all duration-200 border-b-2 ${
                isRegister
                  ? 'border-[#0D7592] text-[#0D7592]'
                  : 'border-transparent text-gray-400 hover:text-gray-650'
              }`}
            >
              Register
            </button>
          </div>

          <h2 className="text-lg font-bold text-gray-900 mb-1">
            {isRegister ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p className="text-sm text-gray-400 mb-6">
            {isRegister ? 'Daftar untuk mulai membuat frame.' : 'Masuk ke akun kamu.'}
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0D7592]/30 focus:border-[#0D7592] outline-none transition-all"
                  placeholder="Masukkan username"
                />
              </div>
            )}

            <div>
              <label className="block text-[13px] font-semibold text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0D7592]/30 focus:border-[#0D7592] outline-none transition-all"
                placeholder="Masukkan email"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-gray-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0D7592]/30 focus:border-[#0D7592] outline-none transition-all"
                  placeholder="Masukkan password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0D7592] text-white rounded-xl text-sm font-bold hover:bg-[#095a6f] transition-all disabled:opacity-50"
            >
              {loading ? 'Loading...' : isRegister ? 'Register' : 'Login'}
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              onClick={() => navigate('/templates', { replace: true })}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Lanjutkan tanpa akun →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
