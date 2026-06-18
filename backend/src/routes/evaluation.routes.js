import { Router } from 'express';
import {
  evaluateStudent,
  getStudentEvaluation,
  getExamEvaluation,
} from '../controllers/evaluation.controller.js';

const router = Router();

router.post('/student-paper/:id',  evaluateStudent);       // manual re-evaluate
router.get('/student-paper/:id',   getStudentEvaluation);
router.get('/exam/:examId',        getExamEvaluation);

export default router;
