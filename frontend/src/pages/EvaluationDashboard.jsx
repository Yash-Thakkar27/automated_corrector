import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getExamEvaluation, evaluateExam } from '../services/examService.js';

function gradeLabel(pct) {
  if (pct >= 90) return { label: 'A+', cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' };
  if (pct >= 75) return { label: 'A',  cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
  if (pct >= 60) return { label: 'B',  cls: 'bg-blue-500/10   text-blue-400   border-blue-500/20'   };
  if (pct >= 45) return { label: 'C',  cls: 'bg-amber-500/10  text-amber-400  border-amber-500/20'  };
  if (pct >= 33) return { label: 'D',  cls: 'bg-orange-500/10 text-orange-400 border-orange-500/20' };
  return { label: 'F', cls: 'bg-red-500/10 text-red-400 border-red-500/20' };
}

export default function EvaluationDashboard() {
  const { examId } = useParams();
  const navigate   = useNavigate();

  const [rows, setRows]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [evaluating, setEval]   = useState(false);
  const [message, setMessage]   = useState('');
  const [error, setError]       = useState('');

  const load = () => {
    setLoading(true);
    getExamEvaluation(examId)
      .then(setRows)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [examId]);

  const handleEvaluateAll = async () => {
    setEval(true);
    setMessage('');
    setError('');
    try {
      const res = await evaluateExam(examId);
      setMessage(res.message);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setEval(false);
    }
  };

  const totalStudents  = rows.length;
  const evaluated      = rows.filter((r) => r.status === 'evaluated').length;
  const classAvg       = rows.length
    ? (rows.reduce((s, r) => s + (r.total_max_marks > 0 ? Number(r.total_marks) / Number(r.total_max_marks) * 100 : 0), 0) / rows.length).toFixed(1)
    : 0;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <button
        onClick={() => navigate(`/exams/${examId}/answer-sheets`)}
        className="flex items-center gap-1 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
      >
        ← Back to Answer Sheets
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Evaluation Dashboard</h1>
          <p className="text-slate-500 text-sm">
            Exam <span className="text-indigo-400 font-mono">#{examId}</span> — AI-graded results
          </p>
        </div>
        <button
          id="btn-evaluate-all"
          onClick={handleEvaluateAll}
          disabled={evaluating}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg transition-colors"
        >
          {evaluating
            ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : '⚡'}
          {evaluating ? 'Evaluating All...' : 'Evaluate All Students'}
        </button>
      </div>

      {message && (
        <div className="mb-5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl p-3 text-sm">
          ✅ {message}
        </div>
      )}
      {error && (
        <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Total Students',  value: totalStudents },
          { label: 'Evaluated',       value: evaluated     },
          { label: 'Class Average',   value: `${classAvg}%` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-[#111827] border border-[#1f2d47] rounded-xl p-4">
            <p className="text-slate-500 text-xs mb-1">{label}</p>
            <p className="text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-16 text-slate-500">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading results...
        </div>
      ) : rows.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-slate-800 rounded-xl">
          <p className="text-3xl mb-3">📊</p>
          <p className="text-slate-400 font-medium">No evaluation data yet.</p>
          <p className="text-slate-500 text-sm mt-1">Extract student answers first, then click "Evaluate All Students".</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row, i) => {
            const pct   = row.total_max_marks > 0
              ? Math.round((Number(row.total_marks) / Number(row.total_max_marks)) * 100)
              : 0;
            const grade = gradeLabel(pct);

            return (
              <div
                key={row.student_paper_id}
                className="bg-[#111827] border border-[#1f2d47] hover:border-indigo-500/30 rounded-xl p-5 flex items-center justify-between transition-all"
              >
                <div className="flex items-center gap-4">
                  <span className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 text-sm font-bold">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-white font-medium text-sm">{row.student_name}</p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {row.questions_evaluated} questions graded
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {/* Score bar */}
                  <div className="w-32 hidden sm:block">
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-slate-400 text-xs mt-1 text-right">{pct}%</p>
                  </div>

                  {/* Marks */}
                  <div className="text-right">
                    <p className="text-white font-bold text-sm">
                      {Number(row.total_marks)}/{Number(row.total_max_marks)}
                    </p>
                    <p className="text-slate-500 text-xs">marks</p>
                  </div>

                  {/* Grade badge */}
                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${grade.cls}`}>
                    {grade.label}
                  </span>

                  {/* Actions */}
                  {row.status === 'evaluated' ? (
                    <button
                      id={`btn-view-eval-${row.student_paper_id}`}
                      onClick={() => navigate(`/exams/${examId}/evaluation/${row.student_paper_id}`)}
                      className="text-xs px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 rounded-lg transition-colors"
                    >
                      View Details →
                    </button>
                  ) : (
                    <span className="text-xs text-slate-600 px-3 py-1.5">Not graded</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
