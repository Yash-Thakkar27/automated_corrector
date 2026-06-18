import { Router } from 'express';
import {
  evaluateStudent,
  evaluateExam,
  getStudentEvaluation,
  getExamEvaluation,
} from '../controllers/evaluation.controller.js';

const router = Router();

router.post('/student-paper/:id',   evaluateStudent);
router.post('/exam/:examId',        evaluateExam);
router.get('/student-paper/:id',    getStudentEvaluation);
router.get('/exam/:examId',         getExamEvaluation);

export default router;
