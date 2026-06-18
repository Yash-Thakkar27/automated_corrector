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
};
