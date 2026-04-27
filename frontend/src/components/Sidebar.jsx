import React, { useState } from 'react';

const ACADEMIC_YEARS = ['2025-26', '2024-25', '2023-24', '2022-23'];
const COLLEGE_YEARS  = ['FE', 'SE', 'TE', 'BE'];
const SEMESTERS = {
  FE: ['Sem 1', 'Sem 2'],
  SE: ['Sem 3', 'Sem 4'],
  TE: ['Sem 5', 'Sem 6'],
  BE: ['Sem 7', 'Sem 8'],
};
const DIVISIONS = ['A', 'B', 'C', 'D'];
const SORT_OPTIONS = [
  { val: 'date',       label: 'Date' },
  { val: 'name',       label: 'Name' },
  { val: 'percentage', label: 'Attendance %' },
  { val: 'roll',       label: 'Roll No' },
];

export default function Sidebar({ filters, setFilters }) {
  const [collapsed, setCollapsed] = useState(false);

  const set = (k, v) => setFilters(f => ({
    ...f,
    [k]: f[k] === v ? '' : v,
    ...(k === 'collegeYear' ? { semester: '' } : {}),
  }));

  const clearAll = () => setFilters({
    academicYear: '',
    collegeYear:  '',
    semester:     '',
    division:     '',
    sortBy:       'date',
  });

  const hasFilters = filters.academicYear || filters.collegeYear ||
    filters.semester || filters.division;

  if (collapsed) return (
    <div
      className="flex flex-col items-center py-4 border-r border-[#e9e9e7] bg-[#f7f7f5] cursor-pointer"
      style={{ width: 40 }}
      onClick={() => setCollapsed(false)}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
        stroke="#9b9b9b" strokeWidth="2">
        <line x1="3" y1="6"  x2="21" y2="6"/>
        <line x1="3" y1="12" x2="21" y2="12"/>
        <line x1="3" y1="18" x2="21" y2="18"/>
      </svg>
    </div>
  );

  return (
    <div className="border-r border-[#e9e9e7] bg-[#f7f7f5] flex flex-col"
      style={{ width: 200, minHeight: 'calc(100vh - 52px)', flexShrink: 0 }}>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e9e9e7]">
        <span className="text-xs font-medium text-[#9b9b9b] uppercase tracking-wider">
          Filters
        </span>
        <div className="flex items-center gap-2">
          {hasFilters && (
            <button onClick={clearAll}
              className="text-xs text-[#9b9b9b] hover:text-[#1a1a1a] border-none bg-transparent cursor-pointer font-sans">
              Clear
            </button>
          )}
          <button onClick={() => setCollapsed(true)}
            className="text-[#9b9b9b] hover:text-[#1a1a1a] border-none bg-transparent cursor-pointer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">

        {/* Academic Year */}
        <div className="mb-5">
          <p className="text-xs font-medium text-[#9b9b9b] uppercase tracking-wider mb-2 px-1">
            Academic Year
          </p>
          {ACADEMIC_YEARS.map(y => (
            <button key={y} onClick={() => set('academicYear', y)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm mb-0.5 border-none cursor-pointer font-sans transition-all duration-100
                ${filters.academicYear === y
                  ? 'bg-[#0a0a0a] text-white font-medium'
                  : 'bg-transparent text-[#444] hover:bg-[#ededea]'
                }`}>
              {y}
            </button>
          ))}
        </div>

        {/* College Year */}
        <div className="mb-5">
          <p className="text-xs font-medium text-[#9b9b9b] uppercase tracking-wider mb-2 px-1">
            College Year
          </p>
          {COLLEGE_YEARS.map(y => (
            <button key={y} onClick={() => set('collegeYear', y)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm mb-0.5 border-none cursor-pointer font-sans transition-all duration-100
                ${filters.collegeYear === y
                  ? 'bg-[#0a0a0a] text-white font-medium'
                  : 'bg-transparent text-[#444] hover:bg-[#ededea]'
                }`}>
              {y}
            </button>
          ))}
        </div>

        {/* Semester — only show if college year selected */}
        {filters.collegeYear && (
          <div className="mb-5">
            <p className="text-xs font-medium text-[#9b9b9b] uppercase tracking-wider mb-2 px-1">
              Semester
            </p>
            {SEMESTERS[filters.collegeYear].map(s => (
              <button key={s} onClick={() => set('semester', s)}
                className={`w-full text-left px-3 py-1.5 rounded-lg text-sm mb-0.5 border-none cursor-pointer font-sans transition-all duration-100
                  ${filters.semester === s
                    ? 'bg-[#0a0a0a] text-white font-medium'
                    : 'bg-transparent text-[#444] hover:bg-[#ededea]'
                  }`}>
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Division */}
        <div className="mb-5">
          <p className="text-xs font-medium text-[#9b9b9b] uppercase tracking-wider mb-2 px-1">
            Division
          </p>
          {DIVISIONS.map(d => (
            <button key={d} onClick={() => set('division', d)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm mb-0.5 border-none cursor-pointer font-sans transition-all duration-100
                ${filters.division === d
                  ? 'bg-[#0a0a0a] text-white font-medium'
                  : 'bg-transparent text-[#444] hover:bg-[#ededea]'
                }`}>
              Div {d}
            </button>
          ))}
        </div>

        <div className="border-t border-[#e9e9e7] my-3" />

        {/* Sort by — only for attendance records */}
<div className="mb-4">
  <p className="text-xs font-medium text-[#9b9b9b] uppercase tracking-wider mb-1 px-1">
    Sort records by
  </p>
  <p className="text-xs text-[#c0c0bb] px-1 mb-2">Applies to attendance page</p>
  {SORT_OPTIONS.map(o => (
    <button key={o.val}
      onClick={() => setFilters(f => ({ ...f, sortBy: o.val }))}
      className={`w-full text-left px-3 py-1.5 rounded-lg text-sm mb-0.5 border-none cursor-pointer font-sans transition-all duration-100
        ${filters.sortBy === o.val
          ? 'bg-[#0a0a0a] text-white font-medium'
          : 'bg-transparent text-[#444] hover:bg-[#ededea]'
        }`}>
      <div className="flex items-center gap-2">
        {filters.sortBy === o.val && (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="3">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        )}
        <span className={filters.sortBy === o.val ? '' : 'ml-4'}>{o.label}</span>
      </div>
    </button>
  ))}
</div>

      </div>

      {/* Active filters summary */}
      {hasFilters && (
        <div className="px-3 py-3 border-t border-[#e9e9e7]">
          <p className="text-xs text-[#9b9b9b] mb-2">Active filters:</p>
          <div className="flex flex-wrap gap-1">
            {filters.academicYear && (
              <span className="text-xs px-2 py-0.5 bg-[#0a0a0a] text-white rounded-full">
                {filters.academicYear}
              </span>
            )}
            {filters.collegeYear && (
              <span className="text-xs px-2 py-0.5 bg-[#0a0a0a] text-white rounded-full">
                {filters.collegeYear}
              </span>
            )}
            {filters.semester && (
              <span className="text-xs px-2 py-0.5 bg-[#0a0a0a] text-white rounded-full">
                {filters.semester}
              </span>
            )}
            {filters.division && (
              <span className="text-xs px-2 py-0.5 bg-[#0a0a0a] text-white rounded-full">
                Div {filters.division}
              </span>
            )}
          </div>
        </div>
      )}

    </div>
  );
}