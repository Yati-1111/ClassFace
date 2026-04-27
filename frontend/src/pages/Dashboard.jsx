import React, { useState, useEffect, useRef } from 'react';
import API from '../api';

// -------- 3 DOTS MENU --------
function SubjectMenu({ sub, isActive, onAction, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const items = [
    { id: 'edit',        label: 'Edit subject',      icon: '✎' },
    { id: 'enroll',      label: 'Enroll students',   icon: '＋' },
    { id: 'history',     label: 'Lecture history',   icon: '⏱' },
    { id: 'export',      label: 'Export CSV',        icon: '↓' },
    ...(isActive ? [{ id: 'markall', label: 'Mark all present', icon: '✓' }] : []),
    { id: 'unenrollall', label: 'Unenroll all',      icon: '−' },
    { id: 'delete',      label: 'Delete subject',    icon: '✕', danger: true },
  ];
  

  return (
    <div
      ref={ref}
      style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, zIndex: 1000, minWidth: 192 }}
      className="bg-white rounded-xl shadow-xl border border-[#e9e9e7] py-1"
    >
      {items.map((item) => (
        <React.Fragment key={item.id}>
          {item.id === 'unenrollall' && <div className="border-t border-[#f1f1ef] my-1" />}
          <button
            onClick={() => { onAction(item.id); onClose(); }}
            className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 border-none bg-transparent cursor-pointer font-sans transition-colors
              ${item.danger ? 'text-red-500 hover:bg-red-50' : 'text-[#1a1a1a] hover:bg-[#f7f7f5]'}`}
          >
            <span className="text-xs w-4 text-center">{item.icon}</span>
            {item.label}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}

// -------- EDIT MODAL --------
function EditModal({ subject, onClose, onSave }) {
  const [form, setForm] = useState({
    name:         subject.name          || '',
    code:         subject.code          || '',
    college_year: subject.college_year  || '',
    semester:     subject.semester      || '',
    division:     subject.division      || '',
    year:         subject.academic_year || '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    try {
      await API.put(`/professor/subjects/${subject.subject_id}`, {
        name:          form.name,
        code:          form.code,
        semester:      form.semester,
        academic_year: form.year,
        college_year:  form.college_year,
        division:      form.division,
      });
      onSave();
      onClose();
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to update');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9e9e7]">
          <h2 className="text-base font-semibold text-[#0a0a0a]">Edit subject</h2>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f1f1ef] border-none bg-transparent cursor-pointer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9b9b9b" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="p-6">
          <div className="grid-2">
            <div>
              <label className="form-label">Subject name</label>
              <input className="form-input" value={form.name} onChange={e => set('name', e.target.value)} />
            </div>
            <div>
              <label className="form-label">Subject code</label>
              <input className="form-input" value={form.code} onChange={e => set('code', e.target.value)} />
            </div>
            <div>
              <label className="form-label">College year</label>
              <select className="form-select" value={form.college_year} onChange={e => set('college_year', e.target.value)}>
                <option value="">Select year</option>
                {['FE', 'SE', 'TE', 'BE'].map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Semester</label>
              <select className="form-select" value={form.semester} onChange={e => set('semester', e.target.value)}>
                <option value="">Select semester</option>
                {form.college_year === 'FE' && <><option>Sem 1</option><option>Sem 2</option></>}
                {form.college_year === 'SE' && <><option>Sem 3</option><option>Sem 4</option></>}
                {form.college_year === 'TE' && <><option>Sem 5</option><option>Sem 6</option></>}
                {form.college_year === 'BE' && <><option>Sem 7</option><option>Sem 8</option></>}
                {!form.college_year && <option disabled>Select year first</option>}
              </select>
            </div>
            <div>
              <label className="form-label">Division</label>
              <select className="form-select" value={form.division} onChange={e => set('division', e.target.value)}>
                <option value="">Select division</option>
                {['A', 'B', 'C', 'D'].map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Academic year</label>
              <input className="form-input" value={form.year} onChange={e => set('year', e.target.value)} placeholder="e.g. 2025-26" />
            </div>
          </div>
          <div className="flex gap-2 mt-2">
            <button className="btn-3d-dark" onClick={save}>
              <span className="button_top">Save changes</span>
            </button>
            <button className="btn-3d" onClick={onClose}>
              <span className="button_top">Cancel</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------- ENROLL MODAL --------
function EnrollModal({ subject, onClose }) {
  const [students, setStudents]         = useState([]);
  const [search, setSearch]             = useState('');
  const [loading, setLoading]           = useState(true);
  const [bulkYear, setBulkYear]         = useState('');
  const [bulkDept, setBulkDept]         = useState('');
  const [bulkDivision, setBulkDivision] = useState('');
  const [enrolling, setEnrolling]       = useState(null);

  useEffect(() => { fetchStudents(); }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await API.get(`/professor/subjects/${subject.subject_id}/enroll`);
      setStudents(res.data.students);
    } catch { setStudents([]); }
    finally { setLoading(false); }
  };

  const toggleEnroll = async (student) => {
    setEnrolling(student.sid);
    try {
      if (student.enrolled) {
        await API.post('/professor/unenroll', { sid: student.sid, subject_id: subject.subject_id });
      } else {
        await API.post('/professor/enroll', { sid: student.sid, subject_id: subject.subject_id });
      }
      fetchStudents();
    } catch (e) {
      alert(e.response?.data?.error || 'Failed');
    } finally { setEnrolling(null); }
  };

  const bulkEnroll = async () => {
    if (!bulkYear && !bulkDept && !bulkDivision) { alert('Select at least one filter'); return; }
    try {
      const res = await API.post('/professor/enroll/bulk', {
        subject_id: subject.subject_id,
        year: bulkYear, department: bulkDept, division: bulkDivision,
      });
      alert(`Enrolled: ${res.data.enrolled} · Skipped: ${res.data.skipped}`);
      fetchStudents();
    } catch (e) {
      alert(e.response?.data?.error || 'Bulk enroll failed');
    }
  };

  const filtered      = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) || s.roll_no.includes(search)
  );
  const enrolledCount = students.filter(s => s.enrolled).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9e9e7]">
          <div>
            <h2 className="text-base font-semibold text-[#0a0a0a]">Enroll students — {subject.name}</h2>
            <p className="text-xs text-[#9b9b9b] mt-0.5">{enrolledCount} of {students.length} enrolled</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f1f1ef] border-none bg-transparent cursor-pointer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9b9b9b" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="px-6 py-3 border-b border-[#e9e9e7] bg-[#f7f7f5]">
          <p className="text-xs font-medium text-[#9b9b9b] mb-2 uppercase tracking-wider">Bulk enroll</p>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <select className="px-3 py-2 text-sm border border-[#e9e9e7] rounded-lg bg-white outline-none"
              value={bulkYear} onChange={e => setBulkYear(e.target.value)}>
              <option value="">All years</option>
              {['FE', 'SE', 'TE', 'BE'].map(y => <option key={y}>{y}</option>)}
            </select>
            <select className="px-3 py-2 text-sm border border-[#e9e9e7] rounded-lg bg-white outline-none"
              value={bulkDept} onChange={e => setBulkDept(e.target.value)}>
              <option value="">All departments</option>
              {['COMPS', 'AIML', 'DS', 'CIVIL', 'IT', 'MECH'].map(d => <option key={d}>{d}</option>)}
            </select>
            <select className="px-3 py-2 text-sm border border-[#e9e9e7] rounded-lg bg-white outline-none"
              value={bulkDivision} onChange={e => setBulkDivision(e.target.value)}>
              <option value="">All divisions</option>
              {['A', 'B', 'C', 'D'].map(d => <option key={d}>{d}</option>)}
            </select>
            <button className="btn-3d-dark" onClick={bulkEnroll}>
              <span className="button_top text-center">Bulk enroll</span>
            </button>
          </div>
        </div>
        <div className="px-6 py-3 border-b border-[#e9e9e7]">
          <input
            className="w-full px-3 py-2 text-sm border border-[#e9e9e7] rounded-lg outline-none bg-white"
            placeholder="Search by name or roll no..."
            value={search} onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="text-center py-8 text-sm text-[#9b9b9b]">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-sm text-[#9b9b9b]">No students found</div>
          ) : filtered.map(s => (
            <div key={s.sid}
              className="flex items-center justify-between px-6 py-3 border-b border-[#f1f1ef] hover:bg-[#f7f7f5] transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#f1f1ef] flex items-center justify-center text-xs font-semibold text-[#555]">
                  {s.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-[#0a0a0a]">{s.name}</p>
                  <p className="text-xs text-[#9b9b9b] font-mono">
                    {s.roll_no} · {s.year} · {s.department} · Div {s.division}
                  </p>
                </div>
              </div>
              <button
                onClick={() => toggleEnroll(s)}
                disabled={enrolling === s.sid}
                className={`text-xs px-3 py-1.5 rounded-lg font-medium border-none cursor-pointer transition-all duration-150
                  ${s.enrolled
                    ? 'bg-[#f1f1ef] text-[#9b9b9b] hover:bg-red-50 hover:text-red-500'
                    : 'bg-[#0a0a0a] text-white hover:bg-black/80'
                  }`}>
                {enrolling === s.sid ? '...' : s.enrolled ? 'Unenroll' : 'Enroll'}
              </button>
            </div>
          ))}
        </div>
        <div className="px-6 py-4 border-t border-[#e9e9e7]">
          <button className="btn-3d w-full" onClick={onClose}>
            <span className="button_top text-center">Done</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// -------- LECTURE HISTORY MODAL --------
function LectureHistoryModal({ subject, onClose }) {
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await API.get(`/professor/subjects/${subject.subject_id}/lectures`);
        setLectures(res.data.lectures);
      } catch { setLectures([]); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9e9e7]">
          <div>
            <h2 className="text-base font-semibold text-[#0a0a0a]">Lecture history — {subject.name}</h2>
            <p className="text-xs text-[#9b9b9b] mt-0.5">{lectures.length} lectures</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f1f1ef] border-none bg-transparent cursor-pointer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9b9b9b" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="text-center py-8 text-sm text-[#9b9b9b]">Loading...</div>
          ) : lectures.length === 0 ? (
            <div className="text-center py-8 text-sm text-[#9b9b9b]">No lectures yet</div>
          ) : lectures.map(l => (
            <div key={l.lecture_id}
              className="flex items-center justify-between px-6 py-3 border-b border-[#f1f1ef]">
              <div>
                <p className="text-sm font-medium text-[#0a0a0a]">{l.date}</p>
                <p className="text-xs text-[#9b9b9b] font-mono mt-0.5">
                  ID: {l.lecture_id} · {l.start_time}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-semibold text-[#0a0a0a]">{l.attendance_count}</p>
                  <p className="text-xs text-[#9b9b9b]">present</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium
                  ${l.is_active ? 'bg-green-50 text-green-700' : 'bg-[#f1f1ef] text-[#9b9b9b]'}`}>
                  {l.is_active ? 'Active' : 'Ended'}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="px-6 py-4 border-t border-[#e9e9e7]">
          <button className="btn-3d w-full" onClick={onClose}>
            <span className="button_top text-center">Close</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// -------- MAIN DASHBOARD --------
export default function Dashboard({ auth, filters }) {
  const [subjects, setSubjects]             = useState([]);
  const [showAdd, setShowAdd]               = useState(false);
  const [form, setForm]                     = useState({
    name: '', code: '', semester: '', year: '', college_year: '', division: '',
  });
  const [starting, setStarting]             = useState(null);
  const [loading, setLoading]               = useState(true);
  const [enrollModal, setEnrollModal]       = useState(null);
  const [historyModal, setHistoryModal]     = useState(null);
  const [editModal, setEditModal]           = useState(null);
  const [activeSubjects, setActiveSubjects] = useState({});
  const [openMenu, setOpenMenu]             = useState(null);
  const [activeLecture, setActiveLecture] = useState(null);
  const [subjectSort, setSubjectSort]       = useState('name');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => { fetchSubjects(); }, [filters]);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters?.collegeYear)  params.append('college_year',  filters.collegeYear);
      if (filters?.semester)     params.append('semester',      filters.semester);
      if (filters?.division)     params.append('division',      filters.division);
      if (filters?.academicYear) params.append('academic_year', filters.academicYear);

      const res = await API.get(`/professor/subjects/${auth.pid}?${params.toString()}`);
      setSubjects(res.data.subjects);

      const actives = {};
      for (const sub of res.data.subjects) {
        try {
          const r = await API.get(`/professor/subjects/${sub.subject_id}/active-lecture`);
          actives[sub.subject_id] = r.data.lecture_id;
        } catch { actives[sub.subject_id] = null; }
      }
      setActiveSubjects(actives);
    } catch {
      setSubjects([]);
    } finally { setLoading(false); }
  };

  const addSubject = async () => {
    if (!form.name.trim() || !form.code.trim()) return;
    try {
      await API.post('/professor/subjects', {
        name: form.name, code: form.code,
        semester: form.semester, academic_year: form.year,
        college_year: form.college_year, division: form.division,
        pid: auth.pid,
      });
      setForm({ name: '', code: '', semester: '', year: '', college_year: '', division: '' });
      setShowAdd(false);
      fetchSubjects();
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to create subject');
    }
  };

  const startLecture = async (sub) => {
  setStarting(sub.subject_id);
  try {
    const res = await API.post('/professor/lecture/start', {
      subject_id: sub.subject_id, pid: auth.pid,
    });
    setActiveLecture({ 
      lectureId: res.data.lecture_id, 
      subjectName: sub.name 
    });
    fetchSubjects();
  } catch (e) {
    alert(e.response?.data?.error || 'Failed');
  } finally { setStarting(null); }
};

  const endLecture = async (sub) => {
    const lectureId = activeSubjects[sub.subject_id];
    if (!lectureId) { alert('No active lecture.'); return; }
    if (!window.confirm(`End lecture for ${sub.name}?`)) return;
    try {
      await API.post('/professor/lecture/end', { lecture_id: lectureId });
      fetchSubjects();
    } catch (e) {
      alert(e.response?.data?.error || 'Failed');
    }
  };

  const deleteAllLectures = async () => {
    if (!window.confirm('Delete ALL lectures and attendance records?')) return;
    try {
      await API.post('/professor/lectures/delete-all', { pid: auth.pid });
      alert('All lectures deleted.');
      fetchSubjects();
    } catch (e) {
      alert(e.response?.data?.error || 'Failed');
    }
  };

  const handleMenuAction = async (action, sub) => {
    const lectureId = activeSubjects[sub.subject_id];
    if (action === 'edit') {
      setEditModal(sub);
    } else if (action === 'enroll') {
      setEnrollModal(sub);
    } else if (action === 'history') {
      setHistoryModal(sub);
    } else if (action === 'export') {
      window.open(`http://localhost:5000/api/attendance/export/${auth.pid}`, '_blank');
    } else if (action === 'markall') {
      if (!lectureId) { alert('No active lecture to mark all present.'); return; }
      if (!window.confirm(`Mark ALL enrolled students present for ${sub.name}?`)) return;
      try {
        const res = await API.post(`/professor/subjects/${sub.subject_id}/mark-all-present`, {
          lecture_id: lectureId,
        });
        alert(`Marked ${res.data.marked} students present.`);
      } catch (e) {
        alert(e.response?.data?.error || 'Failed');
      }
    } else if (action === 'unenrollall') {
      if (!window.confirm(`Unenroll ALL students from ${sub.name}?`)) return;
      try {
        await API.post(`/professor/subjects/${sub.subject_id}/unenroll-all`);
        alert('All students unenrolled.');
        fetchSubjects();
      } catch (e) {
        alert(e.response?.data?.error || 'Failed');
      }
    } else if (action === 'delete') {
      if (!window.confirm(`Delete subject "${sub.name}"? This cannot be undone.`)) return;
      try {
        await API.delete(`/professor/subjects/${sub.subject_id}`);
        fetchSubjects();
      } catch (e) {
        alert(e.response?.data?.error || 'Failed');
      }
    }
  };

  const sortedSubjects = [...subjects].sort((a, b) => {
    if (subjectSort === 'name')     return a.name.localeCompare(b.name);
    if (subjectSort === 'students') return b.student_count - a.student_count;
    if (subjectSort === 'lectures') return b.lecture_count - a.lecture_count;
    return 0;
  });

  const totalStudents = subjects.reduce((a, b) => a + (b.student_count || 0), 0);
  const totalLectures = subjects.reduce((a, b) => a + (b.lecture_count || 0), 0);

  return (
    <div className="min-h-screen"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <div className="page-wrap">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-sub">Welcome back, {auth.name} · {auth.department}</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn-3d" onClick={deleteAllLectures}>
              <span className="button_top text-red-500 text-xs">Delete all lectures</span>
            </button>
            <button className="btn-3d" onClick={() => setShowAdd(!showAdd)}>
              <span className="button_top">{showAdd ? 'Cancel' : '+ New subject'}</span>
            </button>
          </div>
        </div>

        {/* Add subject form */}
        {showAdd && (
          <div className="glass p-6 mb-6">
            <h3 className="text-sm font-medium text-[#0a0a0a] mb-4">Add new subject</h3>
            <div className="grid-2">
              <div>
                <label className="form-label">Subject name</label>
                <input className="form-input" value={form.name}
                  onChange={e => set('name', e.target.value)} placeholder="e.g. Data Structures" />
              </div>
              <div>
                <label className="form-label">Subject code</label>
                <input className="form-input" value={form.code}
                  onChange={e => set('code', e.target.value)} placeholder="e.g. CS301" />
              </div>
              <div>
                <label className="form-label">College year</label>
                <select className="form-select" value={form.college_year}
                  onChange={e => set('college_year', e.target.value)}>
                  <option value="">Select year</option>
                  {['FE', 'SE', 'TE', 'BE'].map(y => <option key={y}>{y}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Semester</label>
                <select className="form-select" value={form.semester}
                  onChange={e => set('semester', e.target.value)}>
                  <option value="">Select semester</option>
                  {form.college_year === 'FE' && <><option>Sem 1</option><option>Sem 2</option></>}
                  {form.college_year === 'SE' && <><option>Sem 3</option><option>Sem 4</option></>}
                  {form.college_year === 'TE' && <><option>Sem 5</option><option>Sem 6</option></>}
                  {form.college_year === 'BE' && <><option>Sem 7</option><option>Sem 8</option></>}
                  {!form.college_year && <option disabled>Select year first</option>}
                </select>
              </div>
              <div>
                <label className="form-label">Division</label>
                <select className="form-select" value={form.division}
                  onChange={e => set('division', e.target.value)}>
                  <option value="">Select division</option>
                  {['A', 'B', 'C', 'D'].map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Academic year</label>
                <input className="form-input" value={form.year}
                  onChange={e => set('year', e.target.value)} placeholder="e.g. 2025-26" />
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <button className="btn-3d-dark" onClick={addSubject}>
                <span className="button_top">Save subject</span>
              </button>
              <button className="btn-3d" onClick={() => setShowAdd(false)}>
                <span className="button_top">Cancel</span>
              </button>
            </div>
          </div>
        )}

        {/* Metrics */}
        <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          {[
            { label: 'Total subjects', val: subjects.length },
            { label: 'Total lectures', val: totalLectures },
          ].map(m => (
            <div key={m.label} className="metric-card">
              <div className="metric-label">{m.label}</div>
              <div className="metric-val">{m.val}</div>
            </div>
          ))}
        </div>

        {/* Subjects header with sort */}
        <div className="flex items-center justify-between mb-3">
          <div className="section-label" style={{ marginBottom: 0 }}>
            Your subjects
            {(filters?.collegeYear || filters?.semester || filters?.division || filters?.academicYear) && (
              <span className="ml-2 text-[#9b9b9b] normal-case font-normal">— filtered</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <span className="text-xs text-[#9b9b9b] mr-1">Sort:</span>
            {[
              { val: 'name',     label: 'Name' },
              { val: 'students', label: 'Students' },
              { val: 'lectures', label: 'Lectures' },
            ].map(o => (
              <button key={o.val}
                onClick={() => setSubjectSort(o.val)}
                className={`text-xs px-2.5 py-1 rounded-lg border-none cursor-pointer font-sans transition-all
                  ${subjectSort === o.val
                    ? 'bg-[#0a0a0a] text-white font-medium'
                    : 'bg-[#f1f1ef] text-[#9b9b9b] hover:bg-[#e9e9e7]'
                  }`}>
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-sm text-[#9b9b9b] py-8 text-center">Loading...</div>
        ) : sortedSubjects.length === 0 ? (
          <div className="glass p-12 text-center">
            <p className="text-sm font-medium text-[#1a1a1a] mb-1">No subjects found</p>
            <p className="text-xs text-[#9b9b9b]">
              {filters?.collegeYear || filters?.semester || filters?.division
                ? 'Try clearing filters or add a new subject'
                : 'Click "+ New subject" to get started'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sortedSubjects.map(sub => {
              const isActive = !!activeSubjects[sub.subject_id];
              return (
               <div key={sub.subject_id} className="glass px-5 py-4" style={{ 
  overflow: 'visible',
  position: 'relative',
  zIndex: openMenu === sub.subject_id ? 10 : 1,
}}>

                  {/* Top row */}
                  <div className="flex items-center justify-between mb-3">
                    {/* Left: icon + name */}
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#f1f1ef] flex items-center justify-center text-xs font-semibold text-[#555] font-mono flex-shrink-0">
                        {sub.code.slice(0, 2)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-[#0a0a0a]">{sub.name}</p>
                          {isActive && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-700 font-medium">
                              Live
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <p className="text-xs text-[#9b9b9b] font-mono">{sub.code}</p>
                          {sub.college_year  && <span className="text-xs text-[#9b9b9b]">· {sub.college_year}</span>}
                          {sub.semester      && <span className="text-xs text-[#9b9b9b]">· {sub.semester}</span>}
                          {sub.division      && <span className="text-xs text-[#9b9b9b]">· Div {sub.division}</span>}
                          {sub.academic_year && <span className="text-xs text-[#9b9b9b]">· {sub.academic_year}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Right: stats + menu */}
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-[#0a0a0a]">{sub.student_count}</p>
                        <p className="text-xs text-[#c0c0bb]">students</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-[#0a0a0a]">{sub.lecture_count}</p>
                        <p className="text-xs text-[#c0c0bb]">lectures</p>
                      </div>

                      {/* 3 dots menu */}
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenu(openMenu === sub.subject_id ? null : sub.subject_id);
                          }}
                          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f1f1ef] border-none bg-transparent cursor-pointer transition-colors">
                          <svg width="4" height="16" viewBox="0 0 4 16" fill="#9b9b9b">
                            <circle cx="2" cy="2"  r="1.5"/>
                            <circle cx="2" cy="8"  r="1.5"/>
                            <circle cx="2" cy="14" r="1.5"/>
                          </svg>
                        </button>
                        {openMenu === sub.subject_id && (
                          <SubjectMenu
                            sub={sub}
                            isActive={isActive}
                            onAction={(action) => handleMenuAction(action, sub)}
                            onClose={() => setOpenMenu(null)}
                          />
                        )}
                      </div>
                    </div>
                  </div>{/* end top row */}

                  {/* Bottom row — primary action */}
                  <div className="flex items-center gap-2">
                    {!isActive ? (
                      <button className="btn-3d-dark"
                        onClick={() => startLecture(sub)}
                        disabled={starting === sub.subject_id}>
                        <span className="button_top" style={{ minWidth: 90, textAlign: 'center' }}>
                          {starting === sub.subject_id ? 'Starting...' : 'Start lecture'}
                        </span>
                      </button>
                    ) : (
                      <button className="btn-3d" onClick={() => endLecture(sub)}>
                        <span className="button_top text-red-500" style={{ minWidth: 90, textAlign: 'center' }}>
                          End lecture
                        </span>
                      </button>
                    )}
                  </div>

                </div> // end card
              );
            })}
          </div>
        )}

      </div>

      {/* Modals */}
      {enrollModal && (
        <EnrollModal subject={enrollModal}
          onClose={() => { setEnrollModal(null); fetchSubjects(); }} />
      )}
      {historyModal && (
        <LectureHistoryModal subject={historyModal}
          onClose={() => setHistoryModal(null)} />
      )}
      {editModal && (
        <EditModal subject={editModal}
          onClose={() => setEditModal(null)}
          onSave={() => fetchSubjects()} />
      )}


{/* QR Modal */}
{activeLecture && (
  <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
    style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm text-center p-8">
      <h2 className="text-base font-semibold text-[#0a0a0a] mb-1">
        Lecture started
      </h2>
      <p className="text-sm text-[#9b9b9b] mb-2">{activeLecture.subjectName}</p>
      <p className="text-xs text-[#9b9b9b] mb-6">
        Students can scan this QR or enter Lecture ID:
        <span className="font-mono font-semibold text-[#0a0a0a] ml-1">
          {activeLecture.lectureId}
        </span>
      </p>

      {/* QR Image */}
      <div className="flex items-center justify-center mb-6">
        <img
          src={`http://localhost:5000/api/qr/generate/${activeLecture.lectureId}`}
          alt="QR Code"
          className="w-48 h-48 rounded-xl border border-[#e9e9e7]"
        />
      </div>

      <div className="flex gap-2">
        <button className="btn-3d flex-1"
          onClick={() => window.open(`http://localhost:5000/api/qr/generate/${activeLecture.lectureId}`, '_blank')}>
          <span className="button_top text-center text-xs">Download QR</span>
        </button>
        <button className="btn-3d-dark flex-1"
          onClick={() => setActiveLecture(null)}>
          <span className="button_top text-center">Done</span>
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
}
