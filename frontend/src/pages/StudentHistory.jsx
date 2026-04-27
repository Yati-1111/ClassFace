import React, { useState, useEffect } from 'react';
import API from '../api';

export default function StudentHistory({ auth }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary');

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const res = await API.get(`/attendance/student/${auth.sid}`);
        setData(res.data);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <p className="text-sm text-[#9b9b9b]">Loading...</p>
    </div>
  );

  if (!data) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <p className="text-sm text-[#9b9b9b]">No attendance data found.</p>
    </div>
  );

  const overallPct = data.subjects.length > 0
    ? Math.round(data.subjects.reduce((a, b) => a + b.percentage, 0) / data.subjects.length)
    : 0;

  const lowCount = data.subjects.filter(s => s.low_attendance).length;

  return (
    <div className="min-h-screen"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <div className="page-wrap">

        {/* Header */}
        <div className="mb-8">
          <h1 className="page-title">My attendance</h1>
          <p className="page-sub">
            {auth.name} · {auth.roll_no} · {auth.year} · {auth.department}
          </p>
        </div>

        {/* Metrics */}
        <div className="metrics-grid">
          {[
            { label: 'Overall %', val: `${overallPct}%` },
            { label: 'Subjects', val: data.subjects.length },
            { label: 'Low attendance', val: lowCount },
          ].map(m => (
            <div key={m.label} className="metric-card">
              <div className="metric-label">{m.label}</div>
              <div className={`metric-val ${m.label === 'Low attendance' && lowCount > 0 ? 'text-red-500' : ''}`}>
                {m.val}
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="tab-bar">
          <button
            className={`tab ${activeTab === 'summary' ? 'active' : 'inactive'}`}
            onClick={() => setActiveTab('summary')}
          >
            Subject summary
          </button>
          <button
            className={`tab ${activeTab === 'recent' ? 'active' : 'inactive'}`}
            onClick={() => setActiveTab('recent')}
          >
            Recent activity
          </button>
        </div>

        {/* Summary tab */}
        {activeTab === 'summary' && (
          <div className="flex flex-col gap-3">
            {data.subjects.length === 0 ? (
              <div className="glass p-12 text-center">
                <p className="text-sm text-[#9b9b9b]">
                  Not enrolled in any subjects yet
                </p>
              </div>
            ) : (
              data.subjects.map((sub, i) => (
                <div key={i} className="glass px-5 py-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-sm font-medium text-[#0a0a0a]">{sub.subject}</p>
                      <p className="text-xs text-[#9b9b9b] font-mono mt-0.5">{sub.code}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-[#0a0a0a]">
                          {sub.attended}/{sub.total_lectures}
                        </p>
                        <p className="text-xs text-[#9b9b9b]">lectures</p>
                      </div>
                      <div className={`text-right min-w-12`}>
                        <p className={`text-lg font-semibold ${
                          sub.low_attendance ? 'text-red-500' : 'text-green-600'
                        }`}>
                          {sub.percentage}%
                        </p>
                        <p className="text-xs text-[#9b9b9b]">attendance</p>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-[#f1f1ef] rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all duration-500 ${
                        sub.low_attendance ? 'bg-red-400' : 'bg-green-500'
                      }`}
                      style={{ width: `${sub.percentage}%` }}
                    />
                  </div>

                  {sub.low_attendance && (
                    <div className="flex items-center gap-1.5 mt-2">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                        stroke="#ef4444" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="8" x2="12" y2="12"/>
                        <line x1="12" y1="16" x2="12.01" y2="16"/>
                      </svg>
                      <p className="text-xs text-red-500 font-medium">
                        Below 75% — attendance shortage
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Recent activity tab */}
        {activeTab === 'recent' && (
          <div className="glass overflow-hidden" style={{ padding: 0 }}>
            <table className="att-table">
              <thead>
                <tr>
                  {['Subject', 'Date', 'Time', 'Method'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.recent.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-12 text-[#9b9b9b] text-sm">
                      No recent activity
                    </td>
                  </tr>
                ) : (
                  data.recent.map((r, i) => (
                    <tr key={i}>
                      <td className="font-medium text-[#0a0a0a]">{r.subject}</td>
                      <td className="mono">{r.date}</td>
                      <td className="mono">{r.time}</td>
                      <td>
                        <span className={r.method === 'face' ? 'badge-face' : 'badge-otp'}>
                          {r.method}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}