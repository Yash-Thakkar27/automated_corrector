import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FileUploader from '../components/FileUploader.jsx';
import {
  uploadQuestionPaperPDF,
  extractQuestions,
  getQuestionPaper,
} from '../services/examService.js';

export default function UploadQuestionPaper() {
  const { examId } = useParams();
  const navigate   = useNavigate();

  const [qp, setQp]               = useState(null);       // saved question paper record
  const [questions, setQuestions]  = useState([]);         // extracted questions
  const [file, setFile]            = useState(null);
  const [uploading, setUploading]  = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [loading, setLoading]      = useState(true);
  const [error, setError]          = useState('');

  // Load existing question paper if already uploaded
  useEffect(() => {
    getQuestionPaper(examId)
      .then((data) => {
        setQp(data);
        setQuestions(data.questions || []);
      })
      .catch(() => {}) // not found = first time
      .finally(() => setLoading(false));
  }, [examId]);

  const handleUpload = async () => {
    if (!file) return setError('Please select a PDF file');
    setError('');
    setUploading(true);
    try {
      const saved = await uploadQuestionPaperPDF(examId, file);
      setQp(saved);
      setFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleExtract = async () => {
    if (!qp) return;
    setError('');
    setExtracting(true);
    try {
      const result = await extractQuestions(qp.id);
      setQuestions(result.data || []);
      setQp((prev) => ({ ...prev, status: 'extracted' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setExtracting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500">
        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mr-3" />
        Loading...
      </div>
    );
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
      >
        ← Back to Dashboard
      </button>

      <h1 className="text-2xl font-bold text-white mb-1">Question Paper</h1>
      <p className="text-slate-500 text-sm mb-6">
        Exam <span className="text-indigo-400 font-mono">#{examId}</span> — upload the
        question paper and extract all questions.
      </p>

      {error && (
        <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Upload Section */}
      {!qp ? (
        <div className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6 space-y-4 mb-6">
          <h2 className="text-white font-semibold text-sm">Upload Question Paper PDF</h2>
          <FileUploader onFile={setFile} label="Drop Question Paper PDF here" />
          <button
            id="btn-upload-qp"
            onClick={handleUpload}
            disabled={!file || uploading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {uploading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {uploading ? 'Uploading...' : 'Upload Question Paper'}
          </button>
        </div>
      ) : (
        <div className="bg-[#111827] border border-[#1f2d47] rounded-xl p-5 mb-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-600/20 flex items-center justify-center text-lg">📄</div>
              <div>
                <p className="text-white text-sm font-medium">Question Paper Uploaded</p>
                <p className="text-slate-500 text-xs">{new Date(qp.uploaded_at).toLocaleString()}</p>
              </div>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${
              qp.status === 'extracted'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            }`}>
              {qp.status}
            </span>
          </div>

          {qp.status !== 'extracted' && (
            <button
              id="btn-extract-questions"
              onClick={handleExtract}
              disabled={extracting}
              className="mt-4 w-full py-2.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-400 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {extracting ? (
                <span className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
              ) : '⚡'}
              {extracting ? 'Extracting Questions...' : 'Extract Questions via Gemini'}
            </button>
          )}
        </div>
      )}

      {/* Extracted Questions Preview */}
      {questions.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-semibold text-sm">
              Extracted Questions{' '}
              <span className="text-slate-500 font-normal">({questions.length})</span>
            </h2>
            <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              ✓ Stored in DB
            </span>
          </div>
          <div className="space-y-2">
            {questions.map((q, i) => (
              <div
                key={i}
                className="bg-[#111827] border border-[#1f2d47] rounded-xl p-4 flex items-start gap-3"
              >
                <span className="shrink-0 w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 text-xs font-bold flex items-center justify-center">
                  {q.question_no}
                </span>
                <p className="text-slate-300 text-sm leading-relaxed">{q.question_text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Next Step CTA */}
      {qp?.status === 'extracted' && (
        <button
          id="btn-go-to-answer-sheets"
          onClick={() => navigate(`/exams/${examId}/answer-sheets`)}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          Upload Student Answer Sheets →
        </button>
      )}
    </div>
  );
}
