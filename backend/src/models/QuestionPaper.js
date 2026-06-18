import { query } from '../db.js';

export const QuestionPaper = {
  async create({ examId, pdfUrl }) {
    const { rows } = await query(
      'INSERT INTO question_papers (exam_id, pdf_url) VALUES ($1, $2) RETURNING *',
      [examId, pdfUrl]
    );
    return rows[0];
  },

  async findByExamId(examId) {
    const { rows } = await query(
      'SELECT * FROM question_papers WHERE exam_id = $1 ORDER BY uploaded_at DESC LIMIT 1',
      [examId]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const { rows } = await query('SELECT * FROM question_papers WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async updateStatus(id, status) {
    const { rows } = await query(
      'UPDATE question_papers SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    return rows[0];
  },

  async saveQuestions(questionPaperId, questions) {
    await query('DELETE FROM question_paper_questions WHERE question_paper_id = $1', [questionPaperId]);
    for (const q of questions) {
      await query(
        'INSERT INTO question_paper_questions (question_paper_id, question_no, question_text, max_marks) VALUES ($1, $2, $3, $4)',
        [questionPaperId, String(q.questionNo), q.questionText || '', Number(q.maxMarks) || 0]
      );
    }
  },

  async getQuestions(questionPaperId) {
    const { rows } = await query(
      'SELECT * FROM question_paper_questions WHERE question_paper_id = $1 ORDER BY question_no',
      [questionPaperId]
    );
    return rows;
  },
};
