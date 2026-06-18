import { Router } from 'express';
import { createExam, getExams, getExam } from '../controllers/exam.controller.js';

const router = Router();

router.get('/', getExams);
router.post('/', createExam);
router.get('/:id', getExam);

export default router;
