import { StudentPaper } from '../models/StudentPaper.js';
import { ExtractedAnswer } from '../models/ExtractedAnswer.js';
import { uploadFile } from '../services/s3.service.js';

export async function uploadStudentPaper(req, res, next) {
  try {
    const { examId, studentName } = req.body;
    if (!examId) return res.status(400).json({ error: 'examId is required' });
    if (!studentName?.trim()) return res.status(400).json({ error: 'studentName is required' });
    if (!req.file) return res.status(400).json({ error: 'PDF file is required' });

    const { url } = await uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      'student-papers'
    );

    const paper = await StudentPaper.create({
      examId,
      studentName: studentName.trim(),
      pdfUrl: url,
    });

    res.status(201).json({ success: true, data: paper });
  } catch (err) {
    next(err);
  }
}

export async function getStudentPapersByExam(req, res, next) {
  try {
    const papers = await StudentPaper.findByExamId(req.params.examId);
    res.json({ success: true, data: papers });
  } catch (err) {
    next(err);
  }
}

export async function getStudentPaperExtracted(req, res, next) {
  try {
    const paper = await StudentPaper.findById(req.params.id);
    if (!paper) return res.status(404).json({ error: 'Student paper not found' });

    const answers = await ExtractedAnswer.findByStudentPaperId(req.params.id);
    res.json({ success: true, data: { paper, answers } });
  } catch (err) {
    next(err);
  }
}
