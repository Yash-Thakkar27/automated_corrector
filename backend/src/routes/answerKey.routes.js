import { Router } from 'express';
import { uploadAnswerKey, getAnswerKeyByExam } from '../controllers/answerKey.controller.js';
import { upload } from '../middlewares/upload.js';

const router = Router();

router.post('/upload',        upload.single('pdf'), uploadAnswerKey);
router.get('/exam/:examId',   getAnswerKeyByExam);

export default router;
