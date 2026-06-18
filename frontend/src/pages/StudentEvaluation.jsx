import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getStudentEvaluation, evaluateStudent } from '../services/examService.js';

function ScoreRing({ marks, max }) {
  const pct   = max > 0 ? Math.min(Math.round((marks / max) * 100), 100) : 0;
  const color = pct >= 75 ? '#34d399' : pct >= 45 ? '#f59e0b' : '#f87171';
  const r     = 15.9;
  const circ  = 2 * Math.PI * r;
  const dash  = (pct / 100) * circ;
  return (
    <div className="relative w-20 h-20">
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="#1f2d47" strokeWidth="3" />
        <circle
          cx="18" cy="18" r={r} fill="none"
          stroke={color} strokeWidth="3"
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-white font-bold text-sm leading-none">{marks}</p>
        <p className="text-slate-500 text-xs">/{max}</p>
      </div>
    </div>
  );
}

function ConfidenceBar({ score }) {
  const pct   = Math.round((score || 0) * 100);
  const color = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-slate-500 text-xs w-8 text-right">{pct}%</span>
    </div>
  );
}

function TagList({ items, variant }) {
  const cls = variant === 'good'
    ? 'bg-emerald-500/5 border-emerald-500/15 text-emerald-400'
    : 'bg-red-500/5 border-red-500/15 text-red-400';
  const icon = variant === 'good' ? '✓' : '✗';

  if (!items || items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <span key={i} className={`flex items-center gap-1 border rounded-lg px-2.5 py-1 text-xs ${cls}`}>
          <span className="shrink-0">{icon}</span>
          {item}
        </span>
      ))}
    </div>
  );
}

export default function StudentEvaluation() {
  const { examId, paperId } = useParams();
  const navigate = useNavigate();

  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(false);
  const [error, setError]     = useState('');

  const load = () => {
    setLoading(true);
    getStudentEvaluation(paperId)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [paperId]);

  const handleGrade = async () => {
    setGrading(true);
    setError('');
    try {
      await evaluateStudent(paperId);
      load();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setGrading(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <button
        onClick={() => navigate(`/exams/${examId}/evaluation`)}
        className="flex items-center gap-1 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
      >
        ← Back to Evaluation Dashboard
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Student Evaluation</h1>
          <p className="text-slate-500 text-sm">
            Paper <span className="text-indigo-400 font-mono">#{paperId}</span>
          </p>
        </div>
        <button
          id="btn-re-evaluate"
          onClick={handleGrade}
          disabled={grading}
          className="text-xs px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-400 rounded-lg transition-colors flex items-center gap-1.5"
        >
          {grading
            ? <span className="w-3 h-3 border border-indigo-400 border-t-transparent rounded-full animate-spin" />
            : '⚡'}
          {grading ? 'Re-evaluating...' : 'Re-evaluate'}
        </button>
      </div>

      {error && (
        <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-slate-500">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading evaluation...
        </div>
      ) : !data ? null : (
        <>
          {/* Total Score Card */}
          <div className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6 mb-6 flex items-center gap-6">
            <ScoreRing marks={Number(data.totalMarks)} max={Number(data.totalMaxMarks)} />
            <div>
              <p className="text-3xl font-bold text-white">
                {Number(data.totalMarks)}
                <span className="text-slate-500 text-xl font-normal">/{Number(data.totalMaxMarks)}</span>
              </p>
              <p className="text-slate-400 text-sm mt-1">
                {data.totalMaxMarks > 0
                  ? `${Math.round((data.totalMarks / data.totalMaxMarks) * 100)}% · `
                  : ''}
                {data.evaluations.length} questions graded
              </p>
            </div>
          </div>

          {/* Per-question breakdown */}
          <div className="space-y-4">
            {data.evaluations.map((ev, i) => {
              const awarded  = Number(ev.marks_awarded);
              const maxQ     = Number(ev.max_marks);
              const qPct     = maxQ > 0 ? Math.round((awarded / maxQ) * 100) : 0;
              const strengths  = Array.isArray(ev.strengths)      ? ev.strengths      : [];
              const missing    = Array.isArray(ev.missing_points)  ? ev.missing_points : [];

              return (
                <div key={i} className="bg-[#111827] border border-[#1f2d47] rounded-xl p-5 space-y-3">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <span className="text-indigo-400 font-bold text-sm">Q{ev.question_no}</span>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-white font-bold text-sm">{awarded}/{maxQ}</span>
                        <span className="text-slate-500 text-xs ml-1">marks</span>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${
                        qPct >= 75
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : qPct >= 40
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-red-500/10 text-red-400 border-red-500/20'
                      }`}>
                        {qPct}%
                      </span>
                    </div>
                  </div>

                  {/* Student's answer */}
                  {ev.answer_text && (
                    <div className="bg-[#0a0f1e] border border-[#1f2d47] rounded-lg p-3">
                      <p className="text-slate-500 text-xs mb-1">Student's Answer</p>
                      <p className="text-slate-300 text-sm leading-relaxed">{ev.answer_text}</p>
                    </div>
                  )}

                  {/* Feedback */}
                  {ev.feedback && (
                    <p className="text-slate-400 text-sm leading-relaxed border-l-2 border-indigo-500/40 pl-3">
                      {ev.feedback}
                    </p>
                  )}

                  {/* Strengths + Missing points as tag arrays */}
                  {strengths.length > 0 && <TagList items={strengths} variant="good" />}
                  {missing.length   > 0 && <TagList items={missing}   variant="bad"  />}

                  {/* AI Confidence */}
                  <div>
                    <p className="text-slate-600 text-xs mb-1">AI Confidence</p>
                    <ConfidenceBar score={Number(ev.confidence_score)} />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Empty state */}
      {!loading && !data && !error && (
        <div className="text-center py-20">
          <p className="text-3xl mb-3">📊</p>
          <p className="text-slate-400 font-medium">Not evaluated yet.</p>
          <button
            onClick={handleGrade}
            disabled={grading}
            className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm rounded-lg transition-colors"
          >
            {grading ? 'Evaluating...' : '⚡ Evaluate Now'}
          </button>
        </div>
      )}
    </div>
  );
}
