import api from '../api/axios.js';

// ── Exams ─────────────────────────────────────────────────────────────────────

export const getExams     = ()     => api.get('/exams').then((r) => r.data.data);
export const createExam   = (data) => api.post('/exams', data).then((r) => r.data.data);
export const getWorkspace = (examId) => api.get(`/exams/${examId}/workspace`).then((r) => r.data.data);
export const lockExam     = (examId) => api.post(`/exams/${examId}/lock`).then((r) => r.data.data);

// ── Question Paper ─────────────────────────────────────────────────────────────

export const uploadQuestionPaperPDF = (examId, file) => {
  const form = new FormData();
  form.append('examId', examId);
  form.append('pdf', file);
  return api
    .post('/question-paper/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data.data);
};

// ── Answer Key ─────────────────────────────────────────────────────────────────

export const uploadAnswerKeyPDF = (examId, file) => {
  const form = new FormData();
  form.append('examId', examId);
  form.append('pdf', file);
  return api
    .post('/answer-key/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data.data);
};

// ── Student Answer Sheets ─────────────────────────────────────────────────────

export const uploadStudentPDF = (examId, file) => {
  const form = new FormData();
  form.append('examId', examId);
  form.append('pdf', file);
  return api
    .post('/student-paper/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data.data);
};

export const getStudentPapers = (examId) =>
  api.get(`/student-paper/exam/${examId}`).then((r) => r.data.data);

export const getStudentResults = (paperId) =>
  api.get(`/student-paper/${paperId}/results`).then((r) => r.data.data);
