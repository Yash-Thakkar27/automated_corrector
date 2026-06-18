import { QuestionPaper } from '../models/QuestionPaper.js';
import { uploadFile, downloadFile, extractKeyFromUrl } from '../services/s3.service.js';
import { extractQuestionsFromPaper } from '../services/gemini.service.js';

// POST /api/question-paper/upload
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
    res.status(201).json({ success: true, data: qp });
  } catch (err) {
    next(err);
  }
}

// POST /api/question-paper/:id/extract
export async function extractQuestions(req, res, next) {
  try {
    const qp = await QuestionPaper.findById(req.params.id);
    if (!qp) return res.status(404).json({ error: 'Question paper not found' });

    // Download PDF from S3
    const s3Key = extractKeyFromUrl(qp.pdf_url);
    const pdfBuffer = await downloadFile(s3Key);

    // Extract questions via Gemini
    const extracted = await extractQuestionsFromPaper(pdfBuffer);

    if (!extracted.questions || !Array.isArray(extracted.questions)) {
      throw new Error('Gemini returned unexpected format');
    }

    // Store extracted questions
    await QuestionPaper.saveQuestions(qp.id, extracted.questions);
    await QuestionPaper.updateStatus(qp.id, 'extracted');

    res.json({
      success: true,
      message: `Extracted ${extracted.questions.length} question(s)`,
      data: extracted.questions,
    });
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
