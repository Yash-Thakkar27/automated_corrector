import { AnswerKey } from '../models/AnswerKey.js';
import { uploadFile } from '../services/s3.service.js';
import { extractAnswerKeyQuestions } from '../services/gemini.service.js';

export async function uploadAnswerKey(req, res, next) {
  try {
    const { examId } = req.body;
    if (!examId) return res.status(400).json({ error: 'examId is required' });
    if (!req.file) return res.status(400).json({ error: 'PDF file is required' });

    // Upload PDF to S3
    const { url } = await uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      'answer-keys'
    );

    // Save answer key record
    const answerKey = await AnswerKey.create({ examId, pdfUrl: url });

    // Extract expected answers from answer key (non-blocking best-effort)
    extractAnswerKeyQuestions(req.file.buffer)
      .then((extracted) => {
        if (extracted.questions?.length) {
          return AnswerKey.saveQuestions(answerKey.id, extracted.questions);
        }
      })
      .catch((err) => {
        console.warn('⚠️  Answer key Gemini extraction failed (non-fatal):', err.message);
      });

    res.status(201).json({ success: true, data: answerKey });
  } catch (err) {
    next(err);
  }
}

export async function lockAnswerKey(req, res, next) {
  try {
    const answerKey = await AnswerKey.findById(req.params.id);
    if (!answerKey) return res.status(404).json({ error: 'Answer key not found' });
    if (answerKey.is_locked) return res.status(400).json({ error: 'Answer key is already locked' });

    const locked = await AnswerKey.lock(req.params.id);
    res.json({ success: true, data: locked, message: 'Answer key locked successfully' });
  } catch (err) {
    next(err);
  }
}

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
