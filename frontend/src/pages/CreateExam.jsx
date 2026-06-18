import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createExam } from '../services/examService.js';

const fields = [
  { id: 'title',      label: 'Exam Title *',    placeholder: 'e.g. Mid-Term Physics' },
  { id: 'subject',    label: 'Subject',          placeholder: 'e.g. Physics' },
  { id: 'classLevel', label: 'Class / Grade',    placeholder: 'e.g. Class 10' },
  { id: 'teacher',    label: 'Teacher Name',     placeholder: 'e.g. Mrs. Sharma' },
];

export default function CreateExam() {
  const navigate = useNavigate();
  const [form, setForm]     = useState({ title: '', subject: '', classLevel: '', teacher: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Exam title is required');
    setError('');
    setLoading(true);
    try {
      const exam = await createExam(form);
      navigate(`/exams/${exam.id}/papers`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
      >
        ← Back to Dashboard
      </button>

      <h1 className="text-2xl font-bold text-white mb-1">Create New Exam</h1>
      <p className="text-slate-500 text-sm mb-6">
        Fill in the exam details. You'll upload student question papers next.
      </p>

      {error && (
        <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm">
          ⚠️ {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-[#111827] border border-[#1f2d47] rounded-xl p-6 space-y-4"
      >
        {fields.map(({ id, label, placeholder }) => (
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
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 mt-2"
        >
          {loading && (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          )}
          {loading ? 'Creating...' : 'Create Exam → Upload Papers'}
        </button>
      </form>
    </div>
  );
}
