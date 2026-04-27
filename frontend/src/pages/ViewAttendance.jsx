import React, { useState, useEffect } from 'react';
import API from '../api';

export default function ViewAttendance({ auth, filters }) {
  const [records, setRecords]                     = useState([]);
  const [subjects, setSubjects]                   = useState(['all']);
  const [subject, setSubject]                     = useState('all');
  const [search, setSearch]                       = useState('');
  const [loading, setLoading]                     = useState(true);
  const [activeTab, setActiveTab]                 = useState('records');
  const [selectedSubject, setSelectedSubject]     = useState(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [summary, setSummary]                     = useState(null);
  const [summaryLoading, setSummaryLoading]       = useState(false);
  const [subjectMap, setSubjectMap]               = useState({});

  useEffect(() => { fetchRecords(); }, []);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const [recordsRes, subjectsRes] = await Promise.all([
        API.get(`/attendance/records/${auth.pid}`),
        API.get(`/professor/subjects/${auth.pid}`),
      ]);

      setRecords(recordsRes.data.records);

      const map = {};
      subjectsRes.data.subjects.forEach(s => {
        map[s.name] = s.subject_id;
      });
      setSubjectMap(map);

      const fromAttendance = new Set(recordsRes.data.records.map(r => r.subject));
      const fromSubjects   = subjectsRes.data.subjects.map(s => s.name);
      const allSubjects    = ['all', ...new Set([...fromSubjects, ...fromAttendance])];
      setSubjects(allSubjects);

    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async (subName, subId) => {
    if (!subId) return;
    setSelectedSubject(subName);
    setSelectedSubjectId(subId);
    setSummaryLoading(true);
    setSummary(null);
    try {
      const res = await API.get(`/professor/subjects/${subId}/attendance-summary`);
      setSummary(res.data);
    } catch {
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  };

  const exportAll = () => {
    window.open(`http://localhost:5000/api/attendance/export/${auth.pid}`, '_blank');
  };

  const exportSubject = () => {
    window.open(`http://localhost:5000/api/attendance/export/${auth.pid}/subject/${selectedSubjectId}`, '_blank');
  };

  // Apply filters
  let filtered = records
    .filter(r => subject === 'all' || r.subject === subject)
    .filter(r =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.roll_no.includes(search)
    );

  if (filters?.academicYear)
    filtered = filtered.filter(r => r.academic_year === filters.academicYear);
  if (filters?.collegeYear)
    filtered = filtered.filter(r => r.year === filters.collegeYear);
  if (filters?.semester)
    filtered = filtered.filter(r => r.semester === filters.semester);
  if (filters?.division)
    filtered = filtered.filter(r => r.division === filters.division);

  if (filters?.sortBy) {
    filtered = [...filtered].sort((a, b) => {
      if (filters.sortBy === 'name') return a.name.localeCompare(b.name);
      if (filters.sortBy === 'roll') return a.roll_no.localeCompare(b.roll_no);
      if (filters.sortBy === 'date') return new Date(b.date) - new Date(a.date);
      return 0;
    });
  }

  const faceCount = filtered.filter(r => r.method === 'face').length;
  const otpCount  = filtered.filter(r => r.method === 'otp').length;

  const sortedSummary = summary ? [...summary.students].sort((a, b) => {
    if (filters?.sortBy === 'name')       return a.name.localeCompare(b.name);
    if (filters?.sortBy === 'roll')       return a.roll_no.localeCompare(b.roll_no);
    if (filters?.sortBy === 'percentage') return a.percentage - b.percentage;
    return b.percentage - a.percentage;
  }) : [];

  return (
    <div className="min-h-screen"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <div className="page-wrap">

        {/* Header */}
        <div className="mb-8">
          <h1 className="page-title">Attendance records</h1>
          <p className="page-sub">{filtered.length} entries</p>
        </div>

        {/* Metrics */}
        <div className="metrics-grid">
          {[
            { label: 'Total present', val: filtered.length },
            { label: 'Via face',      val: faceCount },
            { label: 'Via OTP',       val: otpCount },
          ].map(m => (
            <div key={m.label} className="metric-card">
              <div className="metric-label">{m.label}</div>
              <div className="metric-val">{m.val}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="tab-bar">
          <button
            className={`tab ${activeTab === 'records' ? 'active' : 'inactive'}`}
            onClick={() => setActiveTab('records')}
          >
            Attendance log
          </button>
          <button
            className={`tab ${activeTab === 'summary' ? 'active' : 'inactive'}`}
            onClick={() => setActiveTab('summary')}
          >
            Student summary
          </button>
        </div>

        {/* ── RECORDS TAB ── */}
        {activeTab === 'records' && (
          <>
            {/* Filters + search + export */}
            <div className="flex items-center gap-3 mb-5 flex-wrap">
              <div className="flex gap-2 flex-wrap flex-1">
                {subjects.map(sub => (
                  <button
                    key={sub}
                    className={`filter-pill ${subject === sub ? 'active' : 'inactive'}`}
                    onClick={() => setSubject(sub)}
                  >
                    {sub === 'all' ? 'All subjects' : sub}
                  </button>
                ))}
              </div>
              <input
                className="form-input"
                style={{ width: 200, marginBottom: 0 }}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search name or roll..."
              />
              <button className="btn-3d" onClick={exportAll}>
                <span className="button_top text-xs">Export CSV</span>
              </button>
            </div>

            {/* Table */}
            <div className="glass overflow-hidden" style={{ padding: 0 }}>
              <table className="att-table">
                <thead>
                  <tr>
                    {['Student', 'Roll', 'Year', 'Div', 'Subject', 'Date', 'Time', 'Method'].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-[#9b9b9b] text-sm">
                        Loading...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <div className="text-center py-12">
                          <p className="text-sm font-medium text-[#1a1a1a] mb-1">No records found</p>
                          <p className="text-xs text-[#9b9b9b]">Try adjusting filters or search</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((r, i) => (
                      <tr key={i}>
                        <td className="font-medium text-[#0a0a0a]">{r.name}</td>
                        <td className="mono">{r.roll_no}</td>
                        <td className="mono">{r.year}</td>
                        <td className="mono">{r.division}</td>
                        <td className="text-[#9b9b9b]">{r.subject}</td>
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
          </>
        )}

        {/* ── SUMMARY TAB ── */}
        {activeTab === 'summary' && (
          <div>

            {/* Subject pills + export button on same row */}
            <div className="flex items-center gap-2 flex-wrap mb-5">
              {subjects.filter(s => s !== 'all').map(sub => (
                <button
                  key={sub}
                  className={`filter-pill ${selectedSubject === sub ? 'active' : 'inactive'}`}
                  onClick={() => fetchSummary(sub, subjectMap[sub])}
                >
                  {sub}
                </button>
              ))}
              {selectedSubject && selectedSubjectId && (
                <button className="btn-3d ml-auto" onClick={exportSubject}>
                  <span className="button_top text-xs">Export this subject</span>
                </button>
              )}
            </div>

            {!selectedSubject ? (
              <div className="glass p-12 text-center">
                <p className="text-sm text-[#9b9b9b]">
                  Select a subject above to view attendance summary
                </p>
              </div>
            ) : summaryLoading ? (
              <div className="text-center py-8 text-sm text-[#9b9b9b]">Loading...</div>
            ) : !summary ? (
              <div className="text-center py-8 text-sm text-[#9b9b9b]">
                Failed to load summary
              </div>
            ) : (
              <>
                {/* Summary metrics */}
                <div className="metrics-grid mb-5">
                  {[
                    { label: 'Total students', val: summary.students.length },
                    { label: 'Total lectures', val: summary.total_lectures },
                    { label: 'Below 75%',
                      val: summary.students.filter(s => s.low_attendance).length },
                  ].map(m => (
                    <div key={m.label} className="metric-card">
                      <div className="metric-label">{m.label}</div>
                      <div className={`metric-val ${
                        m.label === 'Below 75%' && m.val > 0 ? 'text-red-500' : ''
                      }`}>
                        {m.val}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary table */}
                <div className="glass overflow-hidden" style={{ padding: 0 }}>
                  <table className="att-table">
                    <thead>
                      <tr>
                        {['Student', 'Roll', 'Year', 'Div', 'Dept',
                          'Attended', 'Total', 'Percentage'].map(h => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sortedSummary.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-8 text-[#9b9b9b] text-sm">
                            No enrolled students
                          </td>
                        </tr>
                      ) : (
                        sortedSummary.map((s, i) => (
                          <tr key={i}>
                            <td className="font-medium text-[#0a0a0a]">{s.name}</td>
                            <td className="mono">{s.roll_no}</td>
                            <td className="mono">{s.year}</td>
                            <td className="mono">{s.division}</td>
                            <td className="mono">{s.department}</td>
                            <td className="mono">{s.attended}</td>
                            <td className="mono">{s.total}</td>
                            <td>
                              <div className="flex items-center gap-2">
                                <div className="w-16 bg-[#f1f1ef] rounded-full h-1.5">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      s.low_attendance ? 'bg-red-400' : 'bg-green-500'
                                    }`}
                                    style={{ width: `${s.percentage}%` }}
                                  />
                                </div>
                                <span className={`text-xs font-medium ${
                                  s.low_attendance ? 'text-red-500' : 'text-green-600'
                                }`}>
                                  {s.percentage}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

      </div>
    </div>
  );
}