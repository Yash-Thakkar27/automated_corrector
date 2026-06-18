import { query } from '../db.js';

export const AnswerKey = {
  async create({ examId, pdfUrl }) {
    const { rows } = await query(
      "INSERT INTO answer_keys (exam_id, pdf_url, status) VALUES ($1, $2, 'uploading') RETURNING *",
      [examId, pdfUrl]
    );
    return rows[0];
  },

  async findByExamId(examId) {
    const { rows } = await query(
      'SELECT * FROM answer_keys WHERE exam_id = $1 ORDER BY uploaded_at DESC LIMIT 1',
      [examId]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const { rows } = await query('SELECT * FROM answer_keys WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async updateStatus(id, status) {
    await query('UPDATE answer_keys SET status = $1 WHERE id = $2', [status, id]);
  },

  async lock(id) {
    const { rows } = await query(
      'UPDATE answer_keys SET is_locked = TRUE WHERE id = $1 RETURNING *',
      [id]
    );
    return rows[0];
  },

  // Save extracted answer key questions with max_marks
  async saveQuestions(answerKeyId, questions) {
    await query('DELETE FROM answer_key_questions WHERE answer_key_id = $1', [answerKeyId]);
    for (const q of questions) {
      await query(
        'INSERT INTO answer_key_questions (answer_key_id, question_no, expected_answer, max_marks) VALUES ($1, $2, $3, $4)',
        [answerKeyId, String(q.questionNo), q.answer || q.expectedAnswer || '', Number(q.maxMarks) || 0]
      );
    }
  },

  async getQuestions(answerKeyId) {
    const { rows } = await query(
      'SELECT * FROM answer_key_questions WHERE answer_key_id = $1 ORDER BY question_no',
      [answerKeyId]
    );
    return rows;
  },

  // Get answer key questions for an exam (via join)
  async getQuestionsByExamId(examId) {
    const { rows } = await query(
      `SELECT akq.*
       FROM answer_key_questions akq
       JOIN answer_keys ak ON ak.id = akq.answer_key_id
       WHERE ak.exam_id = $1
       ORDER BY akq.question_no`,
      [examId]
    );
    return rows;
  },
};
