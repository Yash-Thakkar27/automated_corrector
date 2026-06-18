import { Exam } from '../models/Exam.js';

export async function createExam(req, res, next) {
  try {
    const { title, subject, classLevel, teacher } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: 'Exam title is required' });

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

// GET /api/exams/:id/workspace — full state: exam + QP + AK + students
export async function getWorkspace(req, res, next) {
  try {
    const ws = await Exam.getWorkspace(req.params.id);
    if (!ws) return res.status(404).json({ error: 'Exam not found' });
    res.json({ success: true, data: ws });
  } catch (err) {
    next(err);
  }
}

// POST /api/exams/:id/lock
export async function lockExam(req, res, next) {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (exam.is_locked) return res.status(400).json({ error: 'Exam is already locked' });

    const locked = await Exam.lock(req.params.id);
    res.json({ success: true, data: locked, message: 'Exam locked. Students can now be added.' });
  } catch (err) {
    next(err);
  }
}
