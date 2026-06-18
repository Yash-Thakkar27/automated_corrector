import api from '../api/axios.js';

// ── Exams ─────────────────────────────────────────────────────────────────────

export const getExams = () => api.get('/exams').then((r) => r.data.data);

export const createExam = (data) =>
  api.post('/exams', data).then((r) => r.data.data);

// ── Question Paper (teacher uploads) ─────────────────────────────────────────

export const uploadQuestionPaperPDF = (examId, file) => {
  const form = new FormData();
  form.append('examId', examId);
  form.append('pdf', file);
  return api
    .post('/question-paper/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data.data);
};

export const extractQuestions = (questionPaperId) =>
  api.post(`/question-paper/${questionPaperId}/extract`).then((r) => r.data);

export const getQuestionPaper = (examId) =>
  api.get(`/question-paper/exam/${examId}`).then((r) => r.data.data);

// ── Student Answer Sheets ─────────────────────────────────────────────────────

export const uploadAnswerSheet = (examId, studentName, file) => {
  const form = new FormData();
  form.append('examId', examId);
  form.append('studentName', studentName);
  form.append('pdf', file);
  return api
    .post('/student-paper/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data.data);
};

export const getAnswerSheets = (examId) =>
  api.get(`/student-paper/exam/${examId}`).then((r) => r.data.data);

export const getExtractedAnswers = (paperId) =>
  api.get(`/student-paper/${paperId}/extracted`).then((r) => r.data.data);

// ── Extraction ────────────────────────────────────────────────────────────────

export const runExtraction = (paperId) =>
  api.post(`/extraction/student-paper/${paperId}`).then((r) => r.data);

// ── Evaluation ────────────────────────────────────────────────────────────────

export const evaluateStudent = (paperId) =>
  api.post(`/evaluation/student-paper/${paperId}`).then((r) => r.data);

export const evaluateExam = (examId) =>
  api.post(`/evaluation/exam/${examId}`).then((r) => r.data);

export const getStudentEvaluation = (paperId) =>
  api.get(`/evaluation/student-paper/${paperId}`).then((r) => r.data.data);

export const getExamEvaluation = (examId) =>
  api.get(`/evaluation/exam/${examId}`).then((r) => r.data.data);
