import { evaluateStudentPaper, evaluateAllStudents } from '../services/evaluation.service.js';
import { Evaluation } from '../models/Evaluation.js';

// POST /api/evaluation/student-paper/:id
export async function evaluateStudent(req, res, next) {
  try {
    const result = await evaluateStudentPaper(req.params.id);
    res.json({
      success: true,
      message: `Graded ${result.evaluations.length} question(s). Total: ${result.totalMarks}/${result.totalMaxMarks}`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/evaluation/exam/:examId
export async function evaluateExam(req, res, next) {
  try {
    const results = await evaluateAllStudents(req.params.examId);
    const passed  = results.filter((r) => r.success).length;
    res.json({
      success: true,
      message: `Evaluated ${passed}/${results.length} student(s)`,
      data: results,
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
