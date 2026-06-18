import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FileUploader from '../components/FileUploader.jsx';
import {
  createExam,
  uploadAnswerKey,
  lockAnswerKey,
  getAnswerKey,
} from '../services/examService.js';

const STEPS = ['Create Exam', 'Upload Answer Key', 'Lock & Confirm'];

function StepIndicator({ current }) {
  return (
    <div className="flex items-center gap-0 mb-8">
      {STEPS.map((label, i) => (
        <div key={i} className="flex items-center">
          <div className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                i < current
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : i === current
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-transparent border-slate-700 text-slate-600'
              }`}
            >
              {i < current ? '✓' : i + 1}
            </div>
            <span
              className={`text-sm ${
                i === current ? 'text-white font-medium' : i < current ? 'text-emerald-400' : 'text-slate-600'
              }`}
            >
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`w-12 h-px mx-3 ${i < current ? 'bg-emerald-600' : 'bg-slate-700'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function UploadAnswerKey() {
  const { examId } = useParams();
  const navigate = useNavigate();

  // If examId is in URL, skip step 0
  const [step, setStep] = useState(examId ? 1 : 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 0 — Create Exam
  const [form, setForm] = useState({ title: '', subject: '', classLevel: '' });

  // Step 1 — Upload
  const [currentExamId, setCurrentExamId] = useState(examId || null);
  const [file, setFile] = useState(null);
  const [answerKey, setAnswerKey] = useState(null);

  // Step 2 — Lock
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (examId) {
      setCurrentExamId(examId);
      // Try to load existing answer key
      getAnswerKey(examId)
        .then((ak) => {
          setAnswerKey(ak);
          setLocked(ak.is_locked);
          setStep(ak.is_locked ? 2 : 1);
        })
        .catch(() => setStep(1));
    }
  }, [examId]);

  const handleCreateExam = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Exam title is required');
    setLoading(true);
    setError('');
    try {
      const exam = await createExam(form);
      setCurrentExamId(exam.id);
      setStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return setError('Please select a PDF file');
    setLoading(true);
    setError('');
    try {
      const ak = await uploadAnswerKey(currentExamId, file);
      setAnswerKey(ak);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLock = async () => {
    if (!answerKey) return;
    setLoading(true);
    setError('');
    try {
      await lockAnswerKey(answerKey.id);
      setLocked(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
      >
        ← Back to Dashboard
      </button>

      <h1 className="text-2xl font-bold text-white mb-1">Answer Key Setup</h1>
      <p className="text-slate-500 text-sm mb-6">Create an exam, upload and lock the answer key.</p>

      <StepIndicator current={step} />

      {error && (
        <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Step 0: Create Exam */}
      {step === 0 && (
        <form onSubmit={handleCreateExam} className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6 space-y-4">
          <h2 className="text-white font-semibold text-sm">Exam Details</h2>
          {[
            { id: 'title', label: 'Exam Title *', placeholder: 'e.g. Mid-Term Physics' },
            { id: 'subject', label: 'Subject', placeholder: 'e.g. Physics' },
            { id: 'classLevel', label: 'Class / Grade', placeholder: 'e.g. Class 10' },
          ].map(({ id, label, placeholder }) => (
            <div key={id}>
              <label className="block text-slate-400 text-xs mb-1">{label}</label>
              <input
                id={`input-${id}`}
                type="text"
                placeholder={placeholder}
                value={form[id]}
                onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                className="w-full bg-[#0a0f1e] border border-[#1f2d47] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600"
              />
            </div>
          ))}
          <button
            id="btn-create-exam"
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : null}
            {loading ? 'Creating...' : 'Create Exam →'}
          </button>
        </form>
      )}

      {/* Step 1: Upload */}
      {step === 1 && (
        <div className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6 space-y-4">
          <h2 className="text-white font-semibold text-sm">Upload Answer Key PDF</h2>
          <FileUploader onFile={setFile} label="Drop Answer Key PDF here" />
          <button
            id="btn-upload-answer-key"
            onClick={handleUpload}
            disabled={!file || loading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : null}
            {loading ? 'Uploading & Extracting...' : 'Upload Answer Key →'}
          </button>
          <p className="text-slate-600 text-xs text-center">
            Gemini will automatically extract expected answers from the PDF.
          </p>
        </div>
      )}

      {/* Step 2: Lock */}
      {step === 2 && (
        <div className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-xl">
              ✓
            </div>
            <div>
              <p className="text-white font-medium text-sm">Answer Key Uploaded</p>
              <p className="text-slate-500 text-xs">PDF stored in S3. Answers being extracted.</p>
            </div>
          </div>

          {locked ? (
            <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <span className="text-2xl">🔒</span>
              <div>
                <p className="text-emerald-400 font-medium text-sm">Answer Key Locked</p>
                <p className="text-slate-500 text-xs">No further edits allowed. Ready for student papers.</p>
              </div>
            </div>
          ) : (
            <button
              id="btn-lock-answer-key"
              onClick={handleLock}
              disabled={loading}
              className="w-full py-2.5 bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-amber-400 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {loading ? <span className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" /> : '🔒'}
              {loading ? 'Locking...' : 'Lock Answer Key'}
            </button>
          )}

          {locked && (
            <button
              id="btn-go-to-students"
              onClick={() => navigate(`/exams/${currentExamId}/students`)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Upload Student Papers →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
