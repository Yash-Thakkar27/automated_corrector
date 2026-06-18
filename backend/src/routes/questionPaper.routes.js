import { Router } from 'express';
import {
  uploadQuestionPaper,
  extractQuestions,
  getQuestionPaperByExam,
} from '../controllers/questionPaper.controller.js';
import { upload } from '../middlewares/upload.js';

const router = Router();

router.post('/upload', upload.single('pdf'), uploadQuestionPaper);
router.post('/:id/extract', extractQuestions);
router.get('/exam/:examId', getQuestionPaperByExam);

export default router;
