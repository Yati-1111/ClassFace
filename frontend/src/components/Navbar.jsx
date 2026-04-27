import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Navbar({ auth, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  const profLinks = [
    { path: '/', label: 'Dashboard' },
    { path: '/register', label: 'Register Student' },
    { path: '/attendance', label: 'Attendance' },
  ];

  const stuLinks = [
    { path: '/', label: 'Mark Attendance' },
    { path: '/history', label: 'My Attendance' },
  ];

  const links = auth.role === 'professor' ? profLinks : stuLinks;

  return (
    <nav className="sticky top-0 z-50 bg-[#0a0a0a] border-b border-white/10">
      <div className="px-6 flex items-center justify-between" style={{ height: 52 }}>

        {/* Left */}
        <div className="flex items-center gap-8">
          <span
            className="text-white font-semibold text-sm tracking-tight cursor-pointer"
            onClick={() => navigate('/')}
          >
            ClassFace
          </span>
          <div className="flex items-center gap-0.5">
            {links.map(l => {
              const active = location.pathname === l.path;
              return (
                <button
                  key={l.path}
                  onClick={() => navigate(l.path)}
                  className={`px-3 py-1.5 rounded-md text-sm transition-all duration-150 border-none cursor-pointer font-sans
                    ${active
                      ? 'bg-white/10 text-white font-medium'
                      : 'bg-transparent text-white/40 hover:text-white/70 hover:bg-white/5'
                    }`}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-3">
          <span className="text-sm text-white/40">{auth.name}</span>
          <span
            className="text-xs px-2.5 py-1 rounded-md font-medium capitalize"
            style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.55)' }}
          >
            {auth.role}
          </span>
          <button
            onClick={onLogout}
            className="text-sm text-white/30 hover:text-white/60 transition-colors border-none bg-transparent cursor-pointer font-sans"
          >
            Sign out
          </button>
        </div>

      </div>
    </nav>
  );
}