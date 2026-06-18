import { query } from '../db.js';

// Helper to safely parse a JSON array stored in a TEXT column
function parseArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return val ? [val] : []; }
}

export const Evaluation = {
  // Clear + insert all evaluations for a paper (used on each evaluate/re-evaluate)
  async save(studentPaperId, results) {
    await query('DELETE FROM evaluations WHERE student_paper_id = $1', [studentPaperId]);

    for (const r of results) {
      await query(
        `INSERT INTO evaluations
          (student_paper_id, question_no, marks_awarded, max_marks,
           feedback, strengths, missing_points, confidence_score)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          studentPaperId,
          String(r.questionNo),
          r.awardedMarks  ?? 0,
          r.maxMarks      ?? 0,
          r.feedback      || '',
          JSON.stringify(Array.isArray(r.strengths)     ? r.strengths     : (r.strengths     ? [r.strengths]     : [])),
          JSON.stringify(Array.isArray(r.missingPoints) ? r.missingPoints : (r.missingPoints ? [r.missingPoints] : [])),
          r.confidence    ?? r.confidenceScore ?? 0,
        ]
      );
    }
  },

  // Per-question detail for one student paper
  async findByStudentPaper(studentPaperId) {
    const { rows } = await query(
      `SELECT
          e.*,
          ea.answer_text,
          akq.expected_answer
       FROM evaluations e
       LEFT JOIN extracted_answers ea
         ON ea.student_paper_id = e.student_paper_id
        AND ea.question_no      = e.question_no
       LEFT JOIN student_papers sp   ON sp.id = e.student_paper_id
       LEFT JOIN answer_keys    ak   ON ak.exam_id = sp.exam_id
       LEFT JOIN answer_key_questions akq
         ON akq.answer_key_id = ak.id
        AND akq.question_no   = e.question_no
       WHERE e.student_paper_id = $1
       ORDER BY e.question_no`,
      [studentPaperId]
    );
    return rows.map((r) => ({
      ...r,
      strengths:      parseArray(r.strengths),
      missing_points: parseArray(r.missing_points),
    }));
  },

  // Per-student summary with actual totals for an entire exam
  async findByExam(examId) {
    const { rows } = await query(
      `SELECT
          sp.id            AS student_paper_id,
          sp.student_name,
          sp.status,
          COALESCE(SUM(e.marks_awarded), 0) AS total_marks,
          COALESCE(SUM(e.max_marks),     0) AS total_max_marks,
          COUNT(e.id)                        AS questions_evaluated
       FROM student_papers sp
       LEFT JOIN evaluations e ON e.student_paper_id = sp.id
       WHERE sp.exam_id = $1
       GROUP BY sp.id, sp.student_name, sp.status
       ORDER BY total_marks DESC`,
      [examId]
    );
    return rows;
  },
};
