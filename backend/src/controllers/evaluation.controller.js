import { Evaluation } from '../models/Evaluation.js';
import { evaluateStudentPaper } from '../services/evaluation.service.js';

// POST /api/evaluation/student-paper/:id  (manual re-evaluate trigger if needed)
export async function evaluateStudent(req, res, next) {
  try {
    const result = await evaluateStudentPaper(req.params.id);
    res.json({
      success: true,
      message: `Re-evaluation complete. Total: ${result.totalMarks}/${result.totalMaxMarks}`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/evaluation/student-paper/:id
export async function getStudentEvaluation(req, res, next) {
  try {
    const rows = await Evaluation.findByStudentPaper(req.params.id);
    if (!rows.length) return res.status(404).json({ error: 'No evaluation found for this paper' });

    const totalMarks    = rows.reduce((s, r) => s + Number(r.marks_awarded), 0);
    const totalMaxMarks = rows.reduce((s, r) => s + Number(r.max_marks), 0);

    res.json({ success: true, data: { evaluations: rows, totalMarks, totalMaxMarks } });
  } catch (err) {
    next(err);
  }
}

// GET /api/evaluation/exam/:examId
export async function getExamEvaluation(req, res, next) {
  try {
    const rows = await Evaluation.findByExam(req.params.examId);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}
