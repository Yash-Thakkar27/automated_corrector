export default function ExtractionPreview({ answers = [], studentName }) {
  if (!answers.length) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p className="text-4xl mb-3">📭</p>
        <p>No answers extracted yet.</p>
      </div>
    );
  }

  return (
    <div>
      {studentName && (
        <p className="text-slate-400 text-sm mb-4">
          Student: <span className="text-white font-medium">{studentName}</span>
        </p>
      )}
      <div className="space-y-3">
        {answers.map((a, i) => (
          <div
            key={i}
            className="bg-[#111827] border border-[#1f2d47] rounded-xl p-4 hover:border-indigo-500/30 transition-colors"
          >
            <div className="flex items-start gap-3">
              <span className="shrink-0 w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 text-xs font-bold flex items-center justify-center">
                Q{a.question_no}
              </span>
              <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap flex-1">
                {a.answer_text || <span className="text-slate-600 italic">No answer detected</span>}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
