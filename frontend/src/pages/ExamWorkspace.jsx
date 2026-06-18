import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getWorkspace, lockExam,
  uploadQuestionPaperPDF, uploadAnswerKeyPDF, uploadStudentPDF,
} from '../services/examService.js';

// ── Status helpers ─────────────────────────────────────────────────────────────
const STATUS_META = {
  uploading:  { label: 'Uploading…',  cls: 'bg-slate-500/10 text-slate-400 border-slate-500/20', spin: true  },
  extracting: { label: 'Extracting…', cls: 'bg-blue-500/10  text-blue-400  border-blue-500/20',  spin: true  },
  extracted:  { label: 'Extracted',   cls: 'bg-blue-500/10  text-blue-400  border-blue-500/20',  spin: false },
  evaluating: { label: 'Evaluating…', cls: 'bg-violet-500/10 text-violet-400 border-violet-500/20', spin: true },
  completed:  { label: 'Completed',   cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', spin: false },
  failed:     { label: 'Failed',      cls: 'bg-red-500/10   text-red-400   border-red-500/20',   spin: false },
};

function StatusChip({ status }) {
  const m = STATUS_META[status] || STATUS_META.uploading;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-medium ${m.cls}`}>
      {m.spin && <span className="w-2.5 h-2.5 border border-current border-t-transparent rounded-full animate-spin" />}
      {m.label}
    </span>
  );
}

// ── PDF Drop Zone ──────────────────────────────────────────────────────────────
function DropZone({ id, label, onFile, uploading, accept = '.pdf', disabled = false }) {
  const [over, setOver] = useState(false);
  const inputRef = useRef();

  const handleDrop = (e) => {
    e.preventDefault();
    setOver(false);
    if (disabled) return;
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  };

  return (
    <div
      onClick={() => !disabled && inputRef.current.click()}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      className={`
        relative border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer
        ${disabled  ? 'opacity-40 cursor-not-allowed border-slate-800'
          : over    ? 'border-indigo-400 bg-indigo-500/5'
          : 'border-[#1f2d47] hover:border-indigo-500/50 hover:bg-[#0d1526]'}
      `}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled}
        onChange={(e) => e.target.files[0] && onFile(e.target.files[0])}
      />
      {uploading ? (
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Uploading…</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-[#1f2d47] flex items-center justify-center text-xl">📄</div>
          <p className="text-slate-300 text-sm font-medium">{label}</p>
          <p className="text-slate-600 text-xs">Click or drag & drop PDF</p>
        </div>
      )}
    </div>
  );
}

// ── Section Card ───────────────────────────────────────────────────────────────
function SectionCard({ icon, title, children, badge }) {
  return (
    <div className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <h2 className="text-white font-semibold">{title}</h2>
        </div>
        {badge}
      </div>
      {children}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function ExamWorkspace() {
  const { examId }  = useParams();
  const navigate    = useNavigate();

  const [ws, setWs]               = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [uploadingQP, setUpQP]    = useState(false);
  const [uploadingAK, setUpAK]    = useState(false);
  const [uploadingSP, setUpSP]    = useState(false);
  const [locking, setLocking]     = useState(false);

  // Poll while anything is in a processing state
  const pollRef = useRef(null);

  const fetchWorkspace = useCallback(async () => {
    try {
      const data = await getWorkspace(examId);
      setWs(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [examId]);

  const shouldPoll = (data) => {
    if (!data) return false;
    const qpBusy = data.questionPaper && ['uploading','extracting'].includes(data.questionPaper.status);
    const akBusy = data.answerKey     && ['uploading','extracting'].includes(data.answerKey.status);
    const spBusy = data.students?.some((s) => ['uploading','extracting','evaluating'].includes(s.status));
    return qpBusy || akBusy || spBusy;
  };

  useEffect(() => {
    fetchWorkspace();
  }, [fetchWorkspace]);

  useEffect(() => {
    if (!ws) return;
    if (shouldPoll(ws)) {
      pollRef.current = setTimeout(() => fetchWorkspace(), 3000);
    }
    return () => clearTimeout(pollRef.current);
  }, [ws, fetchWorkspace]);

  // ── Upload handlers ────────────────────────────────────────────────────────
  const handleQPUpload = async (file) => {
    setUpQP(true);
    setError('');
    try {
      await uploadQuestionPaperPDF(examId, file);
      await fetchWorkspace();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setUpQP(false);
    }
  };

  const handleAKUpload = async (file) => {
    setUpAK(true);
    setError('');
    try {
      await uploadAnswerKeyPDF(examId, file);
      await fetchWorkspace();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setUpAK(false);
    }
  };

  const handleStudentUpload = async (file) => {
    setUpSP(true);
    setError('');
    try {
      await uploadStudentPDF(examId, file);
      await fetchWorkspace();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setUpSP(false);
    }
  };

  const handleLock = async () => {
    setLocking(true);
    setError('');
    try {
      await lockExam(examId);
      await fetchWorkspace();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setLocking(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!ws) return (
    <div className="p-8 text-red-400">Exam not found.</div>
  );

  const { exam, questionPaper: qp, answerKey: ak, students } = ws;
  const qpDone     = qp?.status === 'extracted';
  const akDone     = ak?.status === 'extracted';
  const canLock    = qpDone && akDone && !exam.is_locked;
  const isLocked   = exam.is_locked;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      {/* Back */}
      <button
        onClick={() => navigate('/')}
        className="text-slate-500 hover:text-slate-300 text-sm flex items-center gap-1 transition-colors"
      >
        ← All Exams
      </button>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{exam.title}</h1>
          <p className="text-slate-500 text-sm mt-1">
            {[exam.subject, exam.class && `Grade ${exam.class}`, exam.teacher].filter(Boolean).join(' · ')}
          </p>
        </div>
        {isLocked && (
          <span className="text-xs px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg font-medium">
            🔒 Locked
          </span>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* ── Question Paper ── */}
      <SectionCard
        icon="📄"
        title="Question Paper"
        badge={qp && <StatusChip status={qp.status} />}
      >
        {!qp ? (
          <DropZone
            id="drop-qp"
            label="Upload Question Paper PDF"
            onFile={handleQPUpload}
            uploading={uploadingQP}
            disabled={isLocked}
          />
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span>📎</span>
              <span>PDF uploaded — {qp.questions?.length ?? 0} questions extracted</span>
            </div>
            {qp.questions?.length > 0 && (
              <div className="bg-[#0a0f1e] rounded-lg p-3 max-h-40 overflow-y-auto space-y-1.5">
                {qp.questions.map((q, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <span className="text-indigo-400 font-mono shrink-0 w-16">{q.question_no}</span>
                    <span className="text-slate-400 flex-1 truncate">{q.question_text}</span>
                    <span className="text-slate-600 shrink-0">{q.max_marks}m</span>
                  </div>
                ))}
              </div>
            )}
            {(qp.status === 'extracting' || qp.status === 'uploading') && (
              <p className="text-blue-400 text-xs flex items-center gap-1.5">
                <span className="w-3 h-3 border border-blue-400 border-t-transparent rounded-full animate-spin" />
                Gemini is extracting questions…
              </p>
            )}
          </div>
        )}
      </SectionCard>

      {/* ── Answer Key ── */}
      <SectionCard
        icon="🔑"
        title="Answer Key"
        badge={ak && <StatusChip status={ak.status} />}
      >
        {!ak ? (
          <DropZone
            id="drop-ak"
            label="Upload Answer Key PDF"
            onFile={handleAKUpload}
            uploading={uploadingAK}
            disabled={isLocked}
          />
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span>📎</span>
              <span>PDF uploaded — {ak.questions?.length ?? 0} answers extracted</span>
            </div>
            {ak.questions?.length > 0 && (
              <div className="bg-[#0a0f1e] rounded-lg p-3 max-h-40 overflow-y-auto space-y-1.5">
                {ak.questions.map((q, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <span className="text-amber-400 font-mono shrink-0 w-16">{q.question_no}</span>
                    <span className="text-slate-400 flex-1 line-clamp-1">{q.expected_answer}</span>
                    <span className="text-slate-600 shrink-0">{q.max_marks}m</span>
                  </div>
                ))}
              </div>
            )}
            {(ak.status === 'extracting' || ak.status === 'uploading') && (
              <p className="text-blue-400 text-xs flex items-center gap-1.5">
                <span className="w-3 h-3 border border-blue-400 border-t-transparent rounded-full animate-spin" />
                Gemini is extracting answers…
              </p>
            )}
          </div>
        )}
      </SectionCard>

      {/* ── Lock Exam ── */}
      {canLock && (
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-amber-400 font-semibold text-sm">Ready to Lock</p>
            <p className="text-slate-500 text-xs mt-0.5">
              Both Question Paper and Answer Key are extracted. Lock the exam to start uploading student papers.
            </p>
          </div>
          <button
            id="btn-lock-exam"
            onClick={handleLock}
            disabled={locking}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-400 text-sm font-medium rounded-lg transition-colors"
          >
            {locking ? <span className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" /> : '🔒'}
            {locking ? 'Locking…' : 'Lock Exam'}
          </button>
        </div>
      )}

      {/* ── Student Answer Sheets ── (only after lock) */}
      {isLocked && (
        <SectionCard icon="📝" title="Student Answer Sheets">
          {/* Upload drop zone */}
          <DropZone
            id="drop-sp"
            label="Upload Student Answer Sheet PDF"
            onFile={handleStudentUpload}
            uploading={uploadingSP}
          />
          <p className="text-slate-600 text-xs mt-2 text-center">
            File name is used as student identifier (e.g. RohanSharma_Roll10.pdf)
          </p>

          {/* Student list */}
          {students?.length > 0 && (
            <div className="mt-5 space-y-2">
              <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-3">
                Students ({students.length})
              </p>
              {students.map((s) => {
                const pct = s.total_max_marks > 0
                  ? Math.round((Number(s.total_marks) / Number(s.total_max_marks)) * 100)
                  : null;

                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between bg-[#0d1526] border border-[#1f2d47] hover:border-indigo-500/20 rounded-xl px-4 py-3 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#1f2d47] flex items-center justify-center text-sm">🎓</div>
                      <div>
                        <p className="text-white text-sm font-medium">{s.student_name}</p>
                        {s.status === 'completed' && pct !== null && (
                          <p className="text-slate-500 text-xs">
                            {Number(s.total_marks)}/{Number(s.total_max_marks)} marks · {pct}%
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusChip status={s.status} />
                      {s.status === 'completed' && (
                        <button
                          id={`btn-results-${s.id}`}
                          onClick={() => navigate(`/exams/${examId}/results/${s.id}`)}
                          className="text-xs px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 rounded-lg transition-colors"
                        >
                          Results →
                        </button>
                      )}
                      {s.status === 'failed' && (
                        <span className="text-xs text-red-400">Processing failed</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {students?.length === 0 && (
            <div className="mt-4 text-center py-6 text-slate-600 text-sm">
              No students yet — upload the first answer sheet above.
            </div>
          )}
        </SectionCard>
      )}

      {/* Hint when not locked */}
      {!isLocked && (qpDone && akDone ? null : (
        <div className="text-center py-4 text-slate-600 text-sm">
          Upload and extract both Question Paper and Answer Key to continue.
        </div>
      ))}
    </div>
  );
}
