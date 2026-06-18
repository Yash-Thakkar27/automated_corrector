import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ExtractionPreview from '../components/ExtractionPreview.jsx';
import { getExtractedAnswers } from '../services/examService.js';

export default function ExtractionView() {
  const { examId, paperId } = useParams();
  const navigate = useNavigate();

  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');

  useEffect(() => {
    getExtractedAnswers(paperId)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [paperId]);

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <button
        onClick={() => navigate(`/exams/${examId}/answer-sheets`)}
        className="flex items-center gap-1 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
      >
        ← Back to Question Papers
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Extracted Answers</h1>
          {data?.paper && (
            <p className="text-slate-500 text-sm">
              Student:{' '}
              <span className="text-white font-medium">{data.paper.student_name}</span>
              {' · '}
              <span
                className={`text-xs font-medium ${
                  data.paper.status === 'extracted' ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {data.paper.status}
              </span>
            </p>
          )}
        </div>
        {data?.answers?.length > 0 && (
          <div className="bg-[#111827] border border-[#1f2d47] rounded-xl px-4 py-2 text-center">
            <p className="text-2xl font-bold text-white">{data.answers.length}</p>
            <p className="text-slate-500 text-xs">Questions</p>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-500">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading extracted answers...
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-4 text-sm">
          ⚠️ {error}
        </div>
      ) : (
        <ExtractionPreview answers={data?.answers || []} />
      )}
    </div>
  );
}
