import { useNavigate } from 'react-router-dom';
import React, { useState } from 'react';
import API from '../api';

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [role, setRole] = useState('professor');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!name.trim() || !password.trim()) {
      setErr('Please fill all fields.');
      return;
    }
    setErr('');
    setLoading(true);
    try {
      const res = await API.post('/auth/login', { role, name, password });
      onLogin(res.data);
    } catch (e) {
      setErr(e.response?.data?.error || 'Login failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>

      {/* Subtle background blobs */}
      <div className="fixed top-0 right-0 w-96 h-96 rounded-full opacity-30 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #e8e8e4 0%, transparent 70%)', filter: 'blur(60px)' }} />
      <div className="fixed bottom-0 left-0 w-80 h-80 rounded-full opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #ddddd8 0%, transparent 70%)', filter: 'blur(60px)' }} />

      <div className="w-full max-w-sm relative">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0a0a0a] mb-4">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="white" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0a0a0a]">
            ClassFace
          </h1>
          <p className="text-sm text-[#9b9b9b] mt-1">
            Attendance management system
          </p>
        </div>

        {/* Card */}
        <div className="glass p-6">

          {/* Role toggle */}
          <div className="flex gap-1 p-1 bg-[#f1f1ef] rounded-lg mb-5">
            {['professor', 'student'].map(r => (
              <button
                key={r}
                onClick={() => { setRole(r); setErr(''); }}
                className={`flex-1 py-2 text-sm rounded-md transition-all duration-150 capitalize border-none cursor-pointer font-sans
                  ${role === r
                    ? 'bg-white text-[#0a0a0a] font-medium shadow-sm'
                    : 'bg-transparent text-[#9b9b9b] hover:text-[#1a1a1a]'
                  }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Name */}
          <label className="form-label">Name</label>
          <input
            className="form-input"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your name"
            autoFocus
          />

          {/* Password */}
          <label className="form-label">Password</label>
          <input
            className="form-input"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            onKeyDown={e => e.key === 'Enter' && handle()}
          />

          {/* Error */}
          {err && (
            <p className="text-xs text-red-500 mb-3 -mt-1">{err}</p>
          )}

          {/* Submit */}
          <button
            className="btn-3d-dark w-full mt-1"
            onClick={handle}
            disabled={loading}
          >
            <span className="button_top flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Signing in...
                </>
              ) : 'Sign in →'}
            </span>
          </button>

        </div>
      </div>
    </div>
  );
}