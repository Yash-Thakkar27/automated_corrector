import { query } from '../db.js';

export const StudentPaper = {
  async create({ examId, studentName, pdfUrl }) {
    const { rows } = await query(
      'INSERT INTO student_papers (exam_id, student_name, pdf_url) VALUES ($1, $2, $3) RETURNING *',
      [examId, studentName, pdfUrl]
    );
    return rows[0];
  },

  async findByExamId(examId) {
    const { rows } = await query(
      'SELECT * FROM student_papers WHERE exam_id = $1 ORDER BY uploaded_at DESC',
      [examId]
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await query('SELECT * FROM student_papers WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async updateStatus(id, status) {
    const { rows } = await query(
      'UPDATE student_papers SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    return rows[0];
  },
};
