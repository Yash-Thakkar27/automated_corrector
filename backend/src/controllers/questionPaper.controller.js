import { QuestionPaper } from '../models/QuestionPaper.js';
import { uploadFile } from '../services/s3.service.js';
import { runQuestionPaperExtraction } from '../services/pipeline.service.js';

// POST /api/question-paper/upload
// Uploads PDF to S3, creates DB record, triggers auto-extraction (async, non-blocking)
export async function uploadQuestionPaper(req, res, next) {
  try {
    const { examId } = req.body;
    if (!examId) return res.status(400).json({ error: 'examId is required' });
    if (!req.file) return res.status(400).json({ error: 'PDF file is required' });

    const { url } = await uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      'question-papers'
    );

    const qp = await QuestionPaper.create({ examId, pdfUrl: url });

    // Respond immediately — auto-extraction runs in background
    res.status(201).json({ success: true, data: qp });

    // Fire-and-forget background extraction
    setImmediate(() => runQuestionPaperExtraction(qp.id));
  } catch (err) {
    next(err);
  }
}

// GET /api/question-paper/exam/:examId
export async function getQuestionPaperByExam(req, res, next) {
  try {
    const qp = await QuestionPaper.findByExamId(req.params.examId);
    if (!qp) return res.status(404).json({ error: 'No question paper found for this exam' });

    const questions = await QuestionPaper.getQuestions(qp.id);
    res.json({ success: true, data: { ...qp, questions } });
  } catch (err) {
    next(err);
  }
}
