import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getStudentResults } from '../services/examService.js';

function ScoreRing({ marks, max }) {
  const pct   = max > 0 ? Math.min(Math.round((marks / max) * 100), 100) : 0;
  const r     = 15.9;
  const circ  = 2 * Math.PI * r;
  const dash  = (pct / 100) * circ;
  const color = pct >= 75 ? '#34d399' : pct >= 45 ? '#f59e0b' : '#f87171';
  return (
    <div className="relative w-24 h-24">
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="#1f2d47" strokeWidth="2.5" />
        <circle cx="18" cy="18" r={r} fill="none" stroke={color} strokeWidth="2.5"
          strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-white font-bold text-base leading-none">{pct}%</p>
      </div>
    </div>
  );
}

function ConfBar({ score }) {
  const pct   = Math.round((score || 0) * 100);
  const color = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-slate-600 text-xs">{pct}%</span>
    </div>
  );
}

function TagChips({ items, good }) {
  if (!items?.length) return null;
  const cls = good
    ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400'
    : 'bg-red-500/5     border-red-500/20     text-red-400';
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {items.map((t, i) => (
        <span key={i} className={`text-xs px-2 py-0.5 rounded-md border ${cls}`}>
          {good ? '✓' : '✗'} {t}
        </span>
      ))}
    </div>
  );
}

export default function StudentResults() {
  const { examId, paperId } = useParams();
  const navigate = useNavigate();

  const [data, setData]     = useState(null);
  const [loading, setLoad]  = useState(true);
  const [error, setError]   = useState('');

  useEffect(() => {
    getStudentResults(paperId)
      .then(setData)
      .catch((e) => setError(e.response?.data?.error || e.message))
      .finally(() => setLoad(false));
  }, [paperId]);

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <button
        onClick={() => navigate(`/exams/${examId}`)}
        className="text-slate-500 hover:text-slate-300 text-sm flex items-center gap-1 transition-colors mb-6"
      >
        ← Back to Exam
      </button>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm mb-5">
          ⚠️ {error}
        </div>
      )}

      {data && (
        <>
          {/* Score Summary */}
          <div className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6 mb-6 flex items-center gap-6">
            <ScoreRing marks={data.totalMarks} max={data.totalMaxMarks} />
            <div>
              <p className="text-slate-400 text-sm mb-1">{data.paper.student_name}</p>
              <p className="text-3xl font-bold text-white">
                {Number(data.totalMarks)}
                <span className="text-slate-500 text-xl font-normal">/{Number(data.totalMaxMarks)}</span>
              </p>
              <p className="text-slate-500 text-sm mt-1">
                {data.totalMaxMarks > 0
                  ? `${Math.round((data.totalMarks / data.totalMaxMarks) * 100)}%`
                  : '—'}
                {' · '}{data.evaluations.length} questions
              </p>
            </div>
          </div>

          {/* Per-question breakdown */}
          <div className="space-y-4">
            {data.evaluations.map((ev, i) => {
              const awarded  = Number(ev.marks_awarded);
              const maxQ     = Number(ev.max_marks);
              const pct      = maxQ > 0 ? Math.round((awarded / maxQ) * 100) : 0;
              const strengths  = Array.isArray(ev.strengths)      ? ev.strengths      : [];
              const missing    = Array.isArray(ev.missing_points)  ? ev.missing_points : [];

              return (
                <div key={i} className="bg-[#111827] border border-[#1f2d47] rounded-xl p-5 space-y-3">
                  {/* Q header */}
                  <div className="flex items-center justify-between">
                    <span className="text-indigo-400 font-bold text-sm font-mono">{ev.question_no}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold text-sm">{awarded}/{maxQ}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${
                        pct >= 75 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : pct >= 40 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-red-500/10 text-red-400 border-red-500/20'
                      }`}>
                        {pct}%
                      </span>
                    </div>
                  </div>

                  {/* Three-column detail */}
                  <div className="grid grid-cols-1 gap-2.5">
                    {/* Expected Answer */}
                    {ev.expected_answer && (
                      <div className="bg-emerald-500/5 border border-emerald-500/15 rounded-lg p-3">
                        <p className="text-emerald-600 text-xs mb-1 font-medium">Expected Answer</p>
                        <p className="text-slate-300 text-sm leading-relaxed">{ev.expected_answer}</p>
                      </div>
                    )}

                    {/* Student Answer */}
                    <div className="bg-[#0a0f1e] border border-[#1f2d47] rounded-lg p-3">
                      <p className="text-slate-500 text-xs mb-1 font-medium">Student's Answer</p>
                      <p className="text-slate-300 text-sm leading-relaxed">
                        {ev.answer_text || <em className="text-slate-600">No answer provided</em>}
                      </p>
                    </div>
                  </div>

                  {/* Feedback */}
                  {ev.feedback && (
                    <p className="text-slate-400 text-sm leading-relaxed border-l-2 border-indigo-500/40 pl-3">
                      {ev.feedback}
                    </p>
                  )}

                  {/* Tags */}
                  <TagChips items={strengths} good />
                  <TagChips items={missing}   good={false} />

                  {/* AI Confidence */}
                  <div>
                    <p className="text-slate-700 text-xs mb-1">AI Confidence</p>
                    <ConfBar score={Number(ev.confidence_score)} />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
