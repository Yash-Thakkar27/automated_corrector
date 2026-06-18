import { StudentPaper } from '../models/StudentPaper.js';
import { uploadFile } from '../services/s3.service.js';
import { runStudentPipeline } from '../services/pipeline.service.js';

// POST /api/student-paper/upload
// Student name is derived from the PDF filename (no manual input required)
export async function uploadStudentPaper(req, res, next) {
  try {
    const { examId } = req.body;
    if (!examId) return res.status(400).json({ error: 'examId is required' });
    if (!req.file) return res.status(400).json({ error: 'PDF file is required' });

    // Derive student identifier from filename (strip extension)
    const studentName = req.file.originalname.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');

    const { url } = await uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      'student-papers'
    );

    const paper = await StudentPaper.create({ examId, studentName, pdfUrl: url });

    // Respond immediately — full pipeline runs in background
    res.status(201).json({ success: true, data: paper });

    // Fire-and-forget: extract answers → evaluate automatically
    setImmediate(() => runStudentPipeline(paper.id));
  } catch (err) {
    next(err);
  }
}

// GET /api/student-paper/exam/:examId
export async function getStudentPapersByExam(req, res, next) {
  try {
    const papers = await StudentPaper.findByExamId(req.params.examId);
    res.json({ success: true, data: papers });
  } catch (err) {
    next(err);
  }
}

// GET /api/student-paper/:id/results
export async function getStudentResults(req, res, next) {
  try {
    const { Evaluation } = await import('../models/Evaluation.js');
    const paper = await StudentPaper.findById(req.params.id);
    if (!paper) return res.status(404).json({ error: 'Student paper not found' });

    const evalRows = await Evaluation.findByStudentPaper(req.params.id);

    const totalMarks    = evalRows.reduce((s, r) => s + Number(r.marks_awarded), 0);
    const totalMaxMarks = evalRows.reduce((s, r) => s + Number(r.max_marks), 0);

    res.json({ success: true, data: { paper, evaluations: evalRows, totalMarks, totalMaxMarks } });
  } catch (err) {
    next(err);
  }
}
