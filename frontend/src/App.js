import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RegisterStudent from './pages/RegisterStudent';
import MarkAttendance from './pages/MarkAttendance';
import ViewAttendance from './pages/ViewAttendance';
import StudentHistory from './pages/StudentHistory';
import ProfessorRegister from './pages/ProfessorRegister';

// Wrapper to pass lecture_id from URL to MarkAttendance
function MarkAttendanceWrapper({ auth }) {
  const [searchParams] = useSearchParams();
  const lectureId = searchParams.get('lecture_id');
  return <MarkAttendance auth={auth} preloadedLectureId={lectureId} />;
}

export default function App() {
  const [auth, setAuth] = useState(null);
  const [filters, setFilters] = useState({
    academicYear: '',
    collegeYear:  '',
    semester:     '',
    division:     '',
    sortBy:       'date',
  });

  const handleLogin  = (data) => setAuth(data);
  const handleLogout = () => setAuth(null);

  if (!auth) return (
    <BrowserRouter>
      <Routes>
        <Route path="/register-professor" element={<ProfessorRegister />} />
        <Route path="*" element={<Login onLogin={handleLogin} />} />
      </Routes>
    </BrowserRouter>
  );

  return (
    <BrowserRouter>
      <div className="flex flex-col min-h-screen">
        <Navbar auth={auth} onLogout={handleLogout} />
        <div className="flex flex-1">
          {auth.role === 'professor' && (
            <Sidebar filters={filters} setFilters={setFilters} />
          )}
          <main className="flex-1 overflow-auto">
            <Routes>
              {auth.role === 'professor' ? (
                <>
                  <Route path="/"          element={<Dashboard auth={auth} filters={filters} />} />
                  <Route path="/register"  element={<RegisterStudent auth={auth} />} />
                  <Route path="/attendance" element={<ViewAttendance auth={auth} filters={filters} />} />
                  <Route path="*"          element={<Navigate to="/" />} />
                </>
              ) : (
                <>
                  <Route path="/"       element={<MarkAttendanceWrapper auth={auth} />} />
                  <Route path="/mark"   element={<MarkAttendanceWrapper auth={auth} />} />
                  <Route path="/history" element={<StudentHistory auth={auth} />} />
                  <Route path="*"       element={<Navigate to="/" />} />
                </>
              )}
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}