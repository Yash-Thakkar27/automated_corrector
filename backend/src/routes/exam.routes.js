import { Router } from 'express';
import { createExam, getExams, getExam, getWorkspace, lockExam } from '../controllers/exam.controller.js';

const router = Router();

router.get('/',              getExams);
router.post('/',             createExam);
router.get('/:id',           getExam);
router.get('/:id/workspace', getWorkspace);
router.post('/:id/lock',     lockExam);

export default router;
