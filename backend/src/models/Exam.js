import { query } from '../db.js';

export const Exam = {
  async create({ title, subject, classLevel, teacher }) {
    const { rows } = await query(
      'INSERT INTO exams (title, subject, class, teacher) VALUES ($1, $2, $3, $4) RETURNING *',
      [title, subject || null, classLevel || null, teacher || null]
    );
    return rows[0];
  },

  async findAll() {
    const { rows } = await query('SELECT * FROM exams ORDER BY created_at DESC');
    return rows;
  },

  async findById(id) {
    const { rows } = await query('SELECT * FROM exams WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async lock(id) {
    const { rows } = await query(
      'UPDATE exams SET is_locked = TRUE WHERE id = $1 RETURNING *',
      [id]
    );
    return rows[0];
  },

  // Full workspace state: exam + QP + AK + student papers
  async getWorkspace(id) {
    const { rows: examRows } = await query('SELECT * FROM exams WHERE id = $1', [id]);
    if (!examRows.length) return null;
    const exam = examRows[0];

    const { rows: qpRows } = await query(
      'SELECT * FROM question_papers WHERE exam_id = $1 ORDER BY uploaded_at DESC LIMIT 1', [id]
    );
    const qp = qpRows[0] || null;

    const { rows: qpQuestions } = qp
      ? await query('SELECT * FROM question_paper_questions WHERE question_paper_id = $1 ORDER BY question_no', [qp.id])
      : { rows: [] };

    const { rows: akRows } = await query(
      'SELECT * FROM answer_keys WHERE exam_id = $1 ORDER BY uploaded_at DESC LIMIT 1', [id]
    );
    const ak = akRows[0] || null;

    const { rows: akQuestions } = ak
      ? await query('SELECT * FROM answer_key_questions WHERE answer_key_id = $1 ORDER BY question_no', [ak.id])
      : { rows: [] };

    const { rows: students } = await query(
      `SELECT sp.*,
         COALESCE(SUM(e.marks_awarded), 0) AS total_marks,
         COALESCE(SUM(e.max_marks),     0) AS total_max_marks
       FROM student_papers sp
       LEFT JOIN evaluations e ON e.student_paper_id = sp.id
       WHERE sp.exam_id = $1
       GROUP BY sp.id
       ORDER BY sp.uploaded_at DESC`,
      [id]
    );

    return {
      exam,
      questionPaper: qp ? { ...qp, questions: qpQuestions } : null,
      answerKey:     ak ? { ...ak, questions: akQuestions  } : null,
      students,
    };
  },
};
