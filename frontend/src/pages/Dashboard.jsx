import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getExams } from '../services/examService.js';

function StatusBadge({ status }) {
  const map = {
    active:   'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    archived: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border ${map[status] || map.active}`}>
      {status}
    </span>
  );
}

export default function Dashboard() {
  const [exams, setExams]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    getExams()
      .then(setExams)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">
            Create exams → upload question paper → upload student answer sheets → extract &amp; store.
          </p>
        </div>
        <button
          id="btn-new-exam"
          onClick={() => navigate('/exams/new')}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          + New Exam
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Total Exams', value: exams.length,                                       icon: '📝' },
          { label: 'Active',      value: exams.filter((e) => e.status === 'active').length,   icon: '✅' },
          { label: 'Archived',    value: exams.filter((e) => e.status === 'archived').length, icon: '📦' },
        ].map(({ label, value, icon }) => (
          <div key={label} className="bg-[#111827] border border-[#1f2d47] rounded-xl p-4">
            <p className="text-slate-500 text-xs mb-1">{icon} {label}</p>
            <p className="text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* Flow hint */}
      <div className="flex items-center gap-2 mb-6 text-xs text-slate-600">
        <span className="px-2 py-1 bg-slate-800 rounded-md">Create Exam</span>
        <span>→</span>
        <span className="px-2 py-1 bg-slate-800 rounded-md">Question Paper</span>
        <span>→</span>
        <span className="px-2 py-1 bg-slate-800 rounded-md">Student Answer Sheets</span>
        <span>→</span>
        <span className="px-2 py-1 bg-slate-800 rounded-md">Extract Answers</span>
      </div>

      {/* Exams list */}
      {loading ? (
        <div className="text-center py-20 text-slate-500">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading exams...
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-4 text-sm">
          ⚠️ {error}
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-5xl mb-4">🎓</p>
          <p className="text-slate-300 font-medium">No exams yet</p>
          <p className="text-slate-500 text-sm mt-1">Create your first exam to get started.</p>
          <button
            onClick={() => navigate('/exams/new')}
            className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm rounded-lg transition-colors"
          >
            Create Exam
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="bg-[#111827] border border-[#1f2d47] hover:border-indigo-500/30 rounded-xl p-5 flex items-center justify-between transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-sm">
                  {exam.title.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-white font-medium text-sm">{exam.title}</p>
                  <p className="text-slate-500 text-xs mt-0.5">
                    {[exam.subject, exam.class, exam.teacher].filter(Boolean).join(' · ')}
                    {' · '}{new Date(exam.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <StatusBadge status={exam.status} />
                <button
                  id={`btn-qp-${exam.id}`}
                  onClick={() => navigate(`/exams/${exam.id}/question-paper`)}
                  className="text-xs px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                >
                  Question Paper
                </button>
                <button
                  id={`btn-sheets-${exam.id}`}
                  onClick={() => navigate(`/exams/${exam.id}/answer-sheets`)}
                  className="text-xs px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 rounded-lg transition-colors"
                >
                  Answer Sheets
                </button>
                <button
                  id={`btn-eval-${exam.id}`}
                  onClick={() => navigate(`/exams/${exam.id}/evaluation`)}
                  className="text-xs px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 rounded-lg transition-colors"
                >
                  Evaluation →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
