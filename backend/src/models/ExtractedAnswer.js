import { query } from '../db.js';

export const ExtractedAnswer = {
  async saveMany(studentPaperId, questions) {
    await query('DELETE FROM extracted_answers WHERE student_paper_id = $1', [studentPaperId]);
    for (const q of questions) {
      await query(
        'INSERT INTO extracted_answers (student_paper_id, question_no, answer_text) VALUES ($1, $2, $3)',
        [studentPaperId, String(q.questionNo), q.answer || '']
      );
    }
  },

  async findByStudentPaperId(studentPaperId) {
    const { rows } = await query(
      'SELECT * FROM extracted_answers WHERE student_paper_id = $1 ORDER BY question_no',
      [studentPaperId]
    );
    return rows;
  },
};
