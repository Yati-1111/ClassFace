import React, { useState, useRef, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import API from '../api';

export default function MarkAttendance({ auth, preloadedLectureId }) {
  const [tab, setTab] = useState('face');
  const [scanStatus, setScanStatus] = useState('idle');
  const [rollNo, setRollNo] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [lectureId, setLectureId] = useState(preloadedLectureId || '');
  const [lectureInfo, setLectureInfo] = useState(null);
  const [lectureErr, setLectureErr] = useState('');
  const [inputMode, setInputMode] = useState('manual'); // 'manual' or 'qr'
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const qrScannerRef = useRef(null);

  useEffect(() => {
    if (preloadedLectureId) {
      fetchLecture(preloadedLectureId);
    }
  }, [preloadedLectureId]);

  // Start QR scanner when mode switches to qr
  useEffect(() => {
    if (inputMode === 'qr' && !lectureInfo) {
      startQrScanner();
    }
    return () => stopQrScanner();
  }, [inputMode]);

  const startQrScanner = () => {
    setTimeout(() => {
      if (document.getElementById('qr-reader')) {
        const scanner = new Html5QrcodeScanner('qr-reader', {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        }, false);

        scanner.render(
          (decodedText) => {
            // QR contains http://localhost:3000/mark?lecture_id=X
            stopQrScanner();
            try {
              const url = new URL(decodedText);
              const lid = url.searchParams.get('lecture_id');
              if (lid) {
                setLectureId(lid);
                fetchLecture(lid);
                setInputMode('manual');
              } else {
                setLectureErr('Invalid QR code.');
              }
            } catch {
              // Maybe it's just the lecture ID directly
              setLectureId(decodedText);
              fetchLecture(decodedText);
              setInputMode('manual');
            }
          },
          (error) => {
            // scanning errors are normal, ignore
          }
        );
        qrScannerRef.current = scanner;
      }
    }, 100);
  };

  const stopQrScanner = () => {
    if (qrScannerRef.current) {
      try {
        qrScannerRef.current.clear();
      } catch {}
      qrScannerRef.current = null;
    }
  };

  const stopCamera = () => {
    if (streamRef.current)
      streamRef.current.getTracks().forEach(t => t.stop());
  };

  const fetchLecture = async (id) => {
    const lid = id || lectureId;
    if (!lid) { setLectureErr('Enter a lecture ID.'); return; }
    setLectureErr('');
    setLoading(true);
    try {
      const res = await API.get(`/attendance/lecture/id/${lid}`);
      setLectureInfo(res.data.lecture);
    } catch (e) {
      setLectureErr(e.response?.data?.error || 'Lecture not found.');
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    setScanStatus('starting');
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setScanStatus('live');
    } catch {
      setScanStatus('error');
      setErr('Camera access denied.');
    }
  };

  const scanFace = async () => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    stopCamera();
    setScanStatus('scanning');
    setErr('');
    setLoading(true);
    try {
      const res = await API.post('/attendance/face', {
        image:      imageData,
        lecture_id: lectureInfo.lecture_id,
        subject_id: lectureInfo.subject_id,
      });
      setResult(res.data);
    } catch (e) {
      setScanStatus('idle');
      setErr(e.response?.data?.error || 'Face not recognized. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const requestOtp = async () => {
    if (!rollNo.trim()) { setErr('Enter your roll number.'); return; }
    setErr('');
    setLoading(true);
    try {
      const res = await API.post('/attendance/otp/generate', {
        roll_no:    rollNo,
        lecture_id: lectureInfo.lecture_id,
      });
      setOtpSent(true);
      alert(`OTP for ${res.data.name}: ${res.data.otp}\n(In production this goes via SMS)`);
    } catch (e) {
      setErr(e.response?.data?.error || 'Failed to generate OTP.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) { setErr('Enter a valid 6-digit OTP.'); return; }
    setErr('');
    setLoading(true);
    try {
      const res = await API.post('/attendance/otp/verify', {
        roll_no:    rollNo,
        otp,
        lecture_id: lectureInfo.lecture_id,
      });
      setResult(res.data);
    } catch (e) {
      setErr(e.response?.data?.error || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    stopCamera();
    stopQrScanner();
    setScanStatus('idle');
    setRollNo('');
    setOtp('');
    setOtpSent(false);
    setResult(null);
    setErr('');
    setTab('face');
    setInputMode('manual');
    if (!preloadedLectureId) {
      setLectureInfo(null);
      setLectureId('');
    }
  };

  // Success screen
  if (result) return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <div className="glass p-8 w-full max-w-sm text-center">
        <div className="success-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="#15803d" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-[#0a0a0a] mb-1">Attendance marked</h2>
        <p className="text-sm text-[#9b9b9b] mb-6">via {result.method}</p>
        <div className="bg-[#f7f7f5] rounded-xl p-4 text-left mb-6">
          {[
            { label: 'Name',    val: result.name,    mono: false },
            { label: 'Roll no', val: result.roll_no, mono: true  },
            { label: 'Time',    val: result.time,    mono: true  },
            { label: 'Method',  val: result.method,  mono: false },
          ].map(r => (
            <div key={r.label} className="flex justify-between items-center mb-2.5 last:mb-0">
              <span className="text-xs text-[#9b9b9b] font-medium">{r.label}</span>
              <span className={`text-xs font-medium text-[#0a0a0a] capitalize ${r.mono ? 'font-mono' : ''}`}>
                {r.val}
              </span>
            </div>
          ))}
        </div>
        <button className="btn-3d-dark w-full" onClick={reset}>
          <span className="button_top">Done</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen"
      style={{ background: 'linear-gradient(135deg, #f7f7f5 0%, #ededea 100%)' }}>
      <div className="page-wrap-sm">

        <div className="mb-6">
          <h1 className="page-title">Mark attendance</h1>
          <p className="page-sub">Face recognition · OTP fallback</p>
        </div>

        {/* Lecture input — skip if preloaded from QR */}
        {!lectureInfo ? (
          <div className="glass p-6">

            {preloadedLectureId && loading ? (
              <div className="text-center py-4">
                <p className="text-sm text-[#9b9b9b]">Loading lecture...</p>
              </div>
            ) : (
              <>
                {/* Mode toggle */}
                <div className="tab-bar mb-5">
                  <button
                    className={`tab ${inputMode === 'manual' ? 'active' : 'inactive'}`}
                    onClick={() => { stopQrScanner(); setInputMode('manual'); }}
                  >
                    Enter ID
                  </button>
                  <button
                    className={`tab ${inputMode === 'qr' ? 'active' : 'inactive'}`}
                    onClick={() => setInputMode('qr')}
                  >
                    Scan QR
                  </button>
                </div>

                {/* Manual input */}
                {inputMode === 'manual' && (
                  <>
                    <p className="text-sm text-[#9b9b9b] mb-4">
                      Enter the lecture ID given by your professor
                    </p>
                    <label className="form-label">Lecture ID</label>
                    <input
                      className="form-input"
                      value={lectureId}
                      onChange={e => setLectureId(e.target.value)}
                      placeholder="e.g. 1"
                      onKeyDown={e => e.key === 'Enter' && fetchLecture()}
                    />
                    {lectureErr && (
                      <p className="text-xs text-red-500 mb-3 -mt-1">{lectureErr}</p>
                    )}
                    <button className="btn-3d-dark w-full" onClick={() => fetchLecture()}>
                      <span className="button_top">Continue →</span>
                    </button>
                  </>
                )}

                {/* QR Scanner */}
                {inputMode === 'qr' && (
                  <>
                    <p className="text-sm text-[#9b9b9b] mb-4">
                      Point your camera at the QR code shown by your professor
                    </p>
                    <div id="qr-reader" className="w-full rounded-xl overflow-hidden" />
                    {lectureErr && (
                      <p className="text-xs text-red-500 mt-3">{lectureErr}</p>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        ) : (
          <>
            {/* Lecture info card */}
            <div className="glass p-4 mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#0a0a0a]">
                  {lectureInfo.subject_name}
                  <span className="text-xs font-mono text-[#9b9b9b] ml-2">
                    {lectureInfo.code}
                  </span>
                </p>
                <p className="text-xs text-[#9b9b9b] mt-0.5">
                  {lectureInfo.professor_name} · {lectureInfo.date}
                </p>
              </div>
              <span className="text-xs px-2 py-1 rounded-full bg-green-50 text-green-700 font-medium">
                Active
              </span>
            </div>

            {/* Tab bar */}
            <div className="tab-bar">
              {[
                { id: 'face', label: 'Face scan' },
                { id: 'otp',  label: 'OTP fallback' },
              ].map(t => (
                <button
                  key={t.id}
                  className={`tab ${tab === t.id ? 'active' : 'inactive'}`}
                  onClick={() => { setTab(t.id); setErr(''); }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="glass p-6">

              {/* Face tab */}
              {tab === 'face' && (
                <>
                  <div className="rounded-xl overflow-hidden mb-4 bg-[#f1f1ef] border border-dashed border-[#e9e9e7] flex items-center justify-center"
                    style={{ aspectRatio: '4/3' }}>
                    {scanStatus === 'idle' && (
                      <div className="text-center">
                        <div className="w-10 h-10 rounded-xl bg-[#e9e9e7] flex items-center justify-center mx-auto mb-2">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="#9b9b9b" strokeWidth="1.5">
                            <circle cx="12" cy="8" r="4"/>
                            <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                          </svg>
                        </div>
                        <p className="text-xs text-[#9b9b9b]">Press start camera</p>
                      </div>
                    )}
                    {scanStatus === 'starting' && (
                      <p className="text-sm text-[#9b9b9b]">Starting camera...</p>
                    )}
                    {scanStatus === 'scanning' && (
                      <div className="text-center">
                        <svg className="animate-spin w-6 h-6 text-[#9b9b9b] mx-auto mb-2"
                          viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10"
                            stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                        </svg>
                        <p className="text-sm text-[#9b9b9b] font-medium">Scanning face...</p>
                      </div>
                    )}
                    {scanStatus === 'error' && (
                      <p className="text-sm text-red-500">Camera error</p>
                    )}
                    <video
                      ref={videoRef}
                      autoPlay playsInline muted
                      className="w-full h-full object-cover"
                      style={{ display: scanStatus === 'live' ? 'block' : 'none' }}
                    />
                  </div>

                  <canvas ref={canvasRef} className="hidden" />

                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <button className="btn-3d w-full"
                      onClick={startCamera}
                      disabled={scanStatus === 'live' || scanStatus === 'scanning'}>
                      <span className="button_top text-center">Start camera</span>
                    </button>
                    <button
                      className={scanStatus === 'live' ? 'btn-3d-dark w-full' : 'btn-3d w-full'}
                      onClick={scanFace}
                      disabled={scanStatus !== 'live'}>
                      <span className="button_top text-center">Scan face</span>
                    </button>
                  </div>

                  {err && <p className="text-xs text-red-500 mb-2">{err}</p>}

                  <button className="btn-3d w-full mt-1"
                    onClick={() => { stopCamera(); setTab('otp'); setScanStatus('idle'); setErr(''); }}>
                    <span className="button_top text-center text-[#9b9b9b] text-xs">
                      Face not working? Use OTP
                    </span>
                  </button>
                </>
              )}

              {/* OTP tab */}
              {tab === 'otp' && (
                <>
                  <p className="text-sm text-[#9b9b9b] mb-4">
                    Enter your roll number to receive a one-time password
                  </p>

                  <label className="form-label">Roll number</label>
                  <input
                    className="form-input"
                    value={rollNo}
                    onChange={e => setRollNo(e.target.value)}
                    placeholder="77"
                    disabled={otpSent}
                  />

                  {!otpSent ? (
                    <button className="btn-3d-dark w-full" onClick={requestOtp} disabled={loading}>
                      <span className="button_top flex items-center justify-center gap-2">
                        {loading ? 'Sending...' : 'Request OTP'}
                      </span>
                    </button>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg mb-4">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                          stroke="#15803d" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span className="text-xs text-green-700 font-medium">
                          OTP generated — valid for 3 minutes
                        </span>
                      </div>

                      <label className="form-label">Enter OTP</label>
                      <input
                        className="form-input text-center font-mono tracking-widest"
                        style={{ fontSize: 22, letterSpacing: '0.3em' }}
                        value={otp}
                        onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        maxLength={6}
                      />

                      <p className="text-xs text-[#9b9b9b] mb-4 -mt-1">
                        OTP expires in 3 minutes
                      </p>

                      <button
                        className="btn-3d-dark w-full mb-2"
                        onClick={verifyOtp}
                        disabled={otp.length !== 6 || loading}
                      >
                        <span className="button_top flex items-center justify-center gap-2">
                          {loading ? 'Verifying...' : 'Verify OTP'}
                        </span>
                      </button>

                      <button className="btn-3d w-full"
                        onClick={() => { setOtpSent(false); setOtp(''); setRollNo(''); setErr(''); }}>
                        <span className="button_top text-center text-[#9b9b9b] text-xs">
                          Use different roll number
                        </span>
                      </button>
                    </>
                  )}

                  {err && <p className="text-xs text-red-500 mt-2">{err}</p>}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}