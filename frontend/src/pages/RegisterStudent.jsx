import React, { useState, useRef } from 'react';
import API from '../api';

export default function RegisterStudent({ auth }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: '', studentId: '', rollNo: '',
    division: '', year: '', department: '', password: '',
  });
  const [faceStatus, setFaceStatus] = useState('idle');
  const [capturedImage, setCapturedImage] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const step1Valid = Object.values(form).every(v => v.trim());

  const startCamera = async () => {
    setFaceStatus('starting');
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setFaceStatus('live');
    } catch {
      setFaceStatus('error');
      setErr('Camera access denied. Check browser permissions.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current)
      streamRef.current.getTracks().forEach(t => t.stop());
  };

  const capture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedImage(imageData);
    stopCamera();
    setFaceStatus('captured');
  };

  const register = async () => {
    if (!capturedImage) return;
    setLoading(true);
    setErr('');
    try {
      const res = await API.post('/student/register', {
        name: form.name,
        student_id: form.studentId,
        roll_no: form.rollNo,
        division: form.division,
        year: form.year,
        department: form.department,
        password: form.password,
        image: capturedImage,
      });
      setSuccess(res.data);
    } catch (e) {
      setErr(e.response?.data?.error || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setForm({ name: '', studentId: '', rollNo: '', division: '', year: '', department: '', password: '' });
    setStep(1);
    setFaceStatus('idle');
    setCapturedImage(null);
    setSuccess(null);
    setErr('');
  };

  // Success screen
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
        <h2 className="text-lg font-semibold text-[#0a0a0a] mb-1">Student registered</h2>
        <p className="text-sm text-[#9b9b9b] mb-6">{form.name} added successfully</p>

        <div className="bg-[#f7f7f5] rounded-xl p-4 text-left mb-6">
          {[
            { label: 'SID', val: success.sid },
            { label: 'Student ID', val: form.studentId },
            { label: 'Roll no', val: form.rollNo },
            { label: 'Year', val: form.year },
            { label: 'Department', val: form.department },
          ].map(r => (
            <div key={r.label} className="flex justify-between items-center mb-2.5 last:mb-0">
              <span className="text-xs text-[#9b9b9b] font-medium">{r.label}</span>
              <span className="text-xs font-mono font-medium text-[#0a0a0a]">{r.val}</span>
            </div>
          ))}
        </div>

        <button className="btn-3d-dark w-full" onClick={reset}>
          <span className="button_top">Register another student</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <div className="page-wrap-sm">

        {/* Header */}
        <div className="mb-6">
          <h1 className="page-title">Register student</h1>
          <p className="page-sub">
            Step {step} of 2 — {step === 1 ? 'Student details' : 'Face capture'}
          </p>
        </div>

        {/* Progress */}
        <div className="progress-bar">
          {[1, 2].map(n => (
            <div key={n} className="progress-seg"
              style={{ background: step >= n ? '#0a0a0a' : '#e9e9e7' }} />
          ))}
        </div>

        <div className="glass p-6">

          {/* Step 1 — Details */}
          {step === 1 && (
            <>
              <div className="grid-2">
                <div>
                  <label className="form-label">Full name</label>
                  <input className="form-input" value={form.name}
                    onChange={e => set('name', e.target.value)}
                    placeholder="Yati Singh" />
                </div>
                <div>
                  <label className="form-label">Student ID</label>
                  <input className="form-input" value={form.studentId}
                    onChange={e => set('studentId', e.target.value)}
                    placeholder="24102006" />
                </div>
                <div>
                  <label className="form-label">Roll number</label>
                  <input className="form-input" value={form.rollNo}
                    onChange={e => set('rollNo', e.target.value)}
                    placeholder="60" />
                </div>
                <div>
                  <label className="form-label">Division</label>
                  <input className="form-input" value={form.division}
                    onChange={e => set('division', e.target.value)}
                    placeholder="A" />
                </div>
                <div>
                  <label className="form-label">Year</label>
                  <select className="form-select" value={form.year}
                    onChange={e => set('year', e.target.value)}>
                    <option value="">Select year</option>
                    {['FE', 'SE', 'TE', 'BE'].map(y => <option key={y}>{y}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Department</label>
                  <select className="form-select" value={form.department}
                    onChange={e => set('department', e.target.value)}>
                    <option value="">Select department</option>
                    {['COMPS', 'AIML', 'DS', 'CIVIL', 'IT', 'MECH'].map(d => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">Password</label>
                <input className="form-input" type="password"
                  value={form.password}
                  onChange={e => set('password', e.target.value)}
                  placeholder="Set a password" />
              </div>
              <button
                className="btn-3d-dark w-full mt-1"
                onClick={() => step1Valid && setStep(2)}
                disabled={!step1Valid}
              >
                <span className="button_top">Continue to face capture →</span>
              </button>
            </>
          )}

          {/* Step 2 — Face capture */}
          {step === 2 && (
            <>
              <p className="text-sm text-[#9b9b9b] mb-4">
                Position face clearly in frame then capture
              </p>

              {/* Camera box */}
              <div className="rounded-xl overflow-hidden mb-4 bg-[#f1f1ef] border border-dashed border-[#e9e9e7] flex items-center justify-center"
                style={{ aspectRatio: '4/3', position: 'relative' }}>
                {faceStatus === 'idle' && (
                  <div className="text-center">
                    <div className="w-10 h-10 rounded-xl bg-[#e9e9e7] flex items-center justify-center mx-auto mb-2">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                        stroke="#9b9b9b" strokeWidth="1.5">
                        <circle cx="12" cy="8" r="4"/>
                        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                      </svg>
                    </div>
                    <p className="text-xs text-[#9b9b9b]">Camera not started</p>
                  </div>
                )}
                {faceStatus === 'starting' && (
                  <p className="text-sm text-[#9b9b9b]">Starting camera...</p>
                )}
                {faceStatus === 'error' && (
                  <p className="text-sm text-red-500 text-center px-4">{err}</p>
                )}
                {faceStatus === 'captured' && capturedImage && (
                  <img src={capturedImage} alt="captured"
                    className="w-full h-full object-cover" />
                )}
                <video
                  ref={videoRef}
                  autoPlay playsInline muted
                  className="w-full h-full object-cover"
                  style={{ display: faceStatus === 'live' ? 'block' : 'none' }}
                />
                {faceStatus === 'captured' && (
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-green-50 text-green-700 text-xs font-medium px-2.5 py-1 rounded-full">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Captured
                  </div>
                )}
              </div>

              {/* Hidden canvas for capture */}
              <canvas ref={canvasRef} className="hidden" />

              {err && faceStatus !== 'error' && (
                <p className="text-xs text-red-500 mb-3">{err}</p>
              )}

              {/* Controls */}
              <div className="grid grid-cols-2 gap-2 mb-2">
                <button className="btn-3d w-full"
                  onClick={startCamera}
                  disabled={faceStatus === 'live' || faceStatus === 'starting'}>
                  <span className="button_top text-center">Start camera</span>
                </button>
                <button
                  className={faceStatus === 'live' ? 'btn-3d-dark w-full' : 'btn-3d w-full'}
                  onClick={capture}
                  disabled={faceStatus !== 'live'}>
                  <span className="button_top text-center">Capture face</span>
                </button>
              </div>

              {faceStatus === 'captured' && (
                <button className="btn-3d-dark w-full mb-2"
                  onClick={register} disabled={loading}>
                  <span className="button_top flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10"
                            stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                        </svg>
                        Registering...
                      </>
                    ) : 'Register student'}
                  </span>
                </button>
              )}

              <button className="btn-3d w-full"
                onClick={() => { stopCamera(); setStep(1); setFaceStatus('idle'); setErr(''); }}>
                <span className="button_top text-center text-[#9b9b9b]">← Back</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}