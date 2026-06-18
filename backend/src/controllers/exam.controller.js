import { Exam } from '../models/Exam.js';

export async function createExam(req, res, next) {
  try {
    const { title, subject, classLevel, teacher } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: 'title is required' });

    const exam = await Exam.create({ title: title.trim(), subject, classLevel, teacher });
    res.status(201).json({ success: true, data: exam });
  } catch (err) {
    next(err);
  }
}

export async function getExams(req, res, next) {
  try {
    const exams = await Exam.findAll();
    res.json({ success: true, data: exams });
  } catch (err) {
    next(err);
  }
}

export async function getExam(req, res, next) {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    res.json({ success: true, data: exam });
  } catch (err) {
    next(err);
  }
}
