import { query } from '../db.js';

export const AnswerKey = {
  async create({ examId, pdfUrl }) {
    const { rows } = await query(
      'INSERT INTO answer_keys (exam_id, pdf_url) VALUES ($1, $2) RETURNING *',
      [examId, pdfUrl]
    );
    return rows[0];
  },

  async findByExamId(examId) {
    const { rows } = await query('SELECT * FROM answer_keys WHERE exam_id = $1', [examId]);
    return rows[0] || null;
  },

  async findById(id) {
    const { rows } = await query('SELECT * FROM answer_keys WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async lock(id) {
    const { rows } = await query(
      'UPDATE answer_keys SET is_locked = TRUE WHERE id = $1 RETURNING *',
      [id]
    );
    return rows[0];
  },

  async saveQuestions(answerKeyId, questions) {
    await query('DELETE FROM answer_key_questions WHERE answer_key_id = $1', [answerKeyId]);
    for (const q of questions) {
      await query(
        'INSERT INTO answer_key_questions (answer_key_id, question_no, expected_answer) VALUES ($1, $2, $3)',
        [answerKeyId, String(q.questionNo), q.answer || '']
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
};
