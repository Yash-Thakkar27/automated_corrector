import { AnswerKey } from '../models/AnswerKey.js';
import { uploadFile } from '../services/s3.service.js';
import { runAnswerKeyExtraction } from '../services/pipeline.service.js';

// POST /api/answer-key/upload
export async function uploadAnswerKey(req, res, next) {
  try {
    const { examId } = req.body;
    if (!examId) return res.status(400).json({ error: 'examId is required' });
    if (!req.file) return res.status(400).json({ error: 'PDF file is required' });

    const { url } = await uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      'answer-keys'
    );

    const answerKey = await AnswerKey.create({ examId, pdfUrl: url });

    // Respond immediately — auto-extraction runs in background
    res.status(201).json({ success: true, data: answerKey });

    // Fire-and-forget background extraction
    setImmediate(() => runAnswerKeyExtraction(answerKey.id));
  } catch (err) {
    next(err);
  }
}

// GET /api/answer-key/exam/:examId
export async function getAnswerKeyByExam(req, res, next) {
  try {
    const answerKey = await AnswerKey.findByExamId(req.params.examId);
    if (!answerKey) return res.status(404).json({ error: 'No answer key found for this exam' });

    const questions = await AnswerKey.getQuestions(answerKey.id);
    res.json({ success: true, data: { ...answerKey, questions } });
  } catch (err) {
    next(err);
  }
}
