import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FileUploader from '../components/FileUploader.jsx';
import {
  uploadAnswerSheet,
  getAnswerSheets,
  runExtraction,
  evaluateStudent,
} from '../services/examService.js';

function StatusPill({ status }) {
  const styles = {
    pending:   'bg-amber-500/10 text-amber-400 border-amber-500/20',
    extracted: 'bg-blue-500/10  text-blue-400  border-blue-500/20',
    evaluated: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border ${styles[status] || styles.pending}`}>
      {status}
    </span>
  );
}

export default function AnswerSheets() {
  const { examId } = useParams();
  const navigate   = useNavigate();

  const [sheets, setSheets]              = useState([]);
  const [fetchLoading, setFetchLoading]  = useState(true);
  const [uploading, setUploading]        = useState(false);
  const [extractingId, setExtractingId]  = useState(null);
  const [evaluatingId, setEvaluatingId]  = useState(null);
  const [error, setError]                = useState('');

  const [studentName, setStudentName] = useState('');
  const [file, setFile]               = useState(null);

  const fetchSheets = () => {
    setFetchLoading(true);
    getAnswerSheets(examId)
      .then(setSheets)
      .catch((e) => setError(e.message))
      .finally(() => setFetchLoading(false));
  };

  useEffect(() => { fetchSheets(); }, [examId]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!studentName.trim()) return setError('Student name is required');
    if (!file)               return setError('Please select a PDF file');
    setError('');
    setUploading(true);
    try {
      await uploadAnswerSheet(examId, studentName, file);
      setStudentName('');
      setFile(null);
      fetchSheets();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleExtract = async (sheetId) => {
    setExtractingId(sheetId);
    setError('');
    try {
      await runExtraction(sheetId);
      fetchSheets();
    } catch (err) {
      setError(err.message);
    } finally {
      setExtractingId(null);
    }
  };

  const handleEvaluate = async (sheetId) => {
    setEvaluatingId(sheetId);
    setError('');
    try {
      await evaluateStudent(sheetId);
      fetchSheets();
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluatingId(null);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <button
        onClick={() => navigate(`/exams/${examId}/question-paper`)}
        className="flex items-center gap-1 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
      >
        ← Back to Question Paper
      </button>

      <h1 className="text-2xl font-bold text-white mb-1">Student Answer Sheets</h1>
      <p className="text-slate-500 text-sm mb-6">
        Exam <span className="text-indigo-400 font-mono">#{examId}</span> — upload each
        student's answer sheet, then extract answers via Gemini.
      </p>

      {error && (
        <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Upload Form */}
      <div className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6 mb-6">
        <h2 className="text-white font-semibold text-sm mb-4">Upload Student Answer Sheet</h2>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-slate-400 text-xs mb-1">Student Name *</label>
            <input
              id="input-student-name"
              type="text"
              placeholder="e.g. Rohan Sharma"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full bg-[#0a0f1e] border border-[#1f2d47] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600"
            />
          </div>

          <FileUploader
            onFile={setFile}
            label="Drop Student Answer Sheet PDF here"
          />

          <button
            id="btn-upload-sheet"
            type="submit"
            disabled={uploading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {uploading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {uploading ? 'Uploading...' : 'Upload Answer Sheet'}
          </button>
        </form>
      </div>

      {/* Sheets List */}
      <div>
        <h2 className="text-white font-semibold text-sm mb-3">
          Uploaded Answer Sheets{' '}
          <span className="text-slate-500 font-normal">({sheets.length})</span>
        </h2>

        {fetchLoading ? (
          <div className="text-center py-8 text-slate-500">
            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading...
          </div>
        ) : sheets.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-slate-800 rounded-xl">
            <p className="text-3xl mb-2">📝</p>
            <p className="text-slate-500 text-sm">No answer sheets uploaded yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sheets.map((sheet) => (
              <div
                key={sheet.id}
                className="bg-[#111827] border border-[#1f2d47] hover:border-indigo-500/20 rounded-xl p-4 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-sm">📝</div>
                  <div>
                    <p className="text-white text-sm font-medium">{sheet.student_name}</p>
                    <p className="text-slate-500 text-xs">
                      {new Date(sheet.uploaded_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <StatusPill status={sheet.status} />
                  {sheet.status === 'pending' ? (
                    <button
                      id={`btn-extract-${sheet.id}`}
                      onClick={() => handleExtract(sheet.id)}
                      disabled={extractingId === sheet.id}
                      className="text-xs px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {extractingId === sheet.id
                        ? <span className="w-3 h-3 border border-indigo-400 border-t-transparent rounded-full animate-spin" />
                        : '⚡'}
                      {extractingId === sheet.id ? 'Extracting...' : 'Extract Answers'}
                    </button>
                  ) : sheet.status === 'extracted' ? (
                    <>
                      <button
                        id={`btn-view-${sheet.id}`}
                        onClick={() => navigate(`/exams/${examId}/answer-sheets/${sheet.id}/extraction`)}
                        className="text-xs px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition-colors"
                      >
                        View Answers
                      </button>
                      <button
                        id={`btn-evaluate-${sheet.id}`}
                        onClick={() => handleEvaluate(sheet.id)}
                        disabled={evaluatingId === sheet.id}
                        className="text-xs px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {evaluatingId === sheet.id
                          ? <span className="w-3 h-3 border border-emerald-400 border-t-transparent rounded-full animate-spin" />
                          : '📊'}
                        {evaluatingId === sheet.id ? 'Evaluating...' : 'Evaluate'}
                      </button>
                    </>
                  ) : (
                    <button
                      id={`btn-eval-result-${sheet.id}`}
                      onClick={() => navigate(`/exams/${examId}/evaluation/${sheet.id}`)}
                      className="text-xs px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 rounded-lg transition-colors"
                    >
                      View Evaluation →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
