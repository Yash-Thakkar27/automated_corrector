import { Router } from 'express';
import {
  uploadStudentPaper,
  getStudentPapersByExam,
  getStudentPaperExtracted,
} from '../controllers/studentPaper.controller.js';
import { upload } from '../middlewares/upload.js';

const router = Router();

router.post('/upload', upload.single('pdf'), uploadStudentPaper);
router.get('/exam/:examId', getStudentPapersByExam);
router.get('/:id/extracted', getStudentPaperExtracted);

export default router;
