import { query } from '../db.js';

export const StudentPaper = {
  async create({ examId, studentName, pdfUrl }) {
    const { rows } = await query(
      "INSERT INTO student_papers (exam_id, student_name, pdf_url, status) VALUES ($1, $2, $3, 'uploading') RETURNING *",
      [examId, studentName, pdfUrl]
    );
    return rows[0];
  },

  async findByExamId(examId) {
    const { rows } = await query(
      `SELECT sp.*,
         COALESCE(SUM(e.marks_awarded), 0) AS total_marks,
         COALESCE(SUM(e.max_marks),     0) AS total_max_marks
       FROM student_papers sp
       LEFT JOIN evaluations e ON e.student_paper_id = sp.id
       WHERE sp.exam_id = $1
       GROUP BY sp.id
       ORDER BY sp.uploaded_at DESC`,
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
