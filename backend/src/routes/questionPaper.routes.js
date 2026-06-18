import { Router } from 'express';
import { uploadQuestionPaper, getQuestionPaperByExam } from '../controllers/questionPaper.controller.js';
import { upload } from '../middlewares/upload.js';

const router = Router();

router.post('/upload',        upload.single('pdf'), uploadQuestionPaper);
router.get('/exam/:examId',   getQuestionPaperByExam);

export default router;
