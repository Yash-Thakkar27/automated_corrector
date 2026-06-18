import { Router } from 'express';
import { extractStudentPaper } from '../controllers/extraction.controller.js';

const router = Router();

router.post('/student-paper/:id', extractStudentPaper);

export default router;
