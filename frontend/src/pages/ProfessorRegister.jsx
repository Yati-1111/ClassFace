import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

export default function ProfessorRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', department: '', password: '', confirm: '',
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [success, setSuccess] = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handle = async () => {
    if (!form.name || !form.department || !form.password || !form.confirm) {
      setErr('All fields required.'); return;
    }
    if (form.password !== form.confirm) {
      setErr('Passwords do not match.'); return;
    }
    if (form.password.length < 6) {
      setErr('Password must be at least 6 characters.'); return;
    }
    setErr('');
    setLoading(true);
    try {
      const res = await API.post('/professor/register', {
        name: form.name,
        department: form.department,
        password: form.password,
      });
      setSuccess(res.data);
    } catch (e) {
      setErr(e.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  if (success) return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <div className="glass p-8 w-full max-w-sm text-center">
        <div className="success-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="#15803d" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-[#0a0a0a] mb-1">
          Professor registered
        </h2>
        <p className="text-sm text-[#9b9b9b] mb-6">
          Account created successfully
        </p>

        <div className="bg-[#f7f7f5] rounded-xl p-4 text-left mb-6">
          {[
            { label: 'PID', val: success.pid },
            { label: 'Name', val: success.name },
            { label: 'Department', val: success.department },
          ].map(r => (
            <div key={r.label}
              className="flex justify-between items-center mb-2.5 last:mb-0">
              <span className="text-xs text-[#9b9b9b] font-medium">{r.label}</span>
              <span className="text-xs font-mono font-medium text-[#0a0a0a]">{r.val}</span>
            </div>
          ))}
        </div>

        <button className="btn-3d-dark w-full" onClick={() => navigate('/')}>
          <span className="button_top">Go to login →</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>

      <div className="w-full max-w-sm">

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
            Professor registration
          </h1>
          <p className="text-sm text-[#9b9b9b] mt-1">
            Create your ClassFace account
          </p>
        </div>

        <div className="glass p-6">

          <label className="form-label">Full name</label>
          <input
            className="form-input"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="Dr. John Smith"
            autoFocus
          />

          <label className="form-label">Department</label>
          <select
            className="form-select"
            value={form.department}
            onChange={e => set('department', e.target.value)}
          >
            <option value="">Select department</option>
            {['COMPS', 'AIML', 'DS', 'CIVIL', 'IT', 'MECH'].map(d => (
              <option key={d}>{d}</option>
            ))}
          </select>

          <label className="form-label">Password</label>
          <input
            className="form-input"
            type="password"
            value={form.password}
            onChange={e => set('password', e.target.value)}
            placeholder="Min 6 characters"
          />

          <label className="form-label">Confirm password</label>
          <input
            className="form-input"
            type="password"
            value={form.confirm}
            onChange={e => set('confirm', e.target.value)}
            placeholder="Repeat password"
            onKeyDown={e => e.key === 'Enter' && handle()}
          />

          {err && (
            <p className="text-xs text-red-500 mb-3 -mt-1">{err}</p>
          )}

          <button
            className="btn-3d-dark w-full mt-1"
            onClick={handle}
            disabled={loading}
          >
            <span className="button_top flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10"
                      stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Registering...
                </>
              ) : 'Create account →'}
            </span>
          </button>

          <button
            className="w-full mt-3 text-sm text-[#9b9b9b] hover:text-[#1a1a1a] border-none bg-transparent cursor-pointer font-sans transition-colors"
            onClick={() => navigate('/')}
          >
            Already have an account? Sign in
          </button>

        </div>
      </div>
    </div>
  );
}