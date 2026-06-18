import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard          from '../pages/Dashboard.jsx';
import CreateExam         from '../pages/CreateExam.jsx';
import UploadQuestionPaper from '../pages/UploadQuestionPaper.jsx';
import AnswerSheets       from '../pages/AnswerSheets.jsx';
import ExtractionView     from '../pages/ExtractionView.jsx';
import EvaluationDashboard from '../pages/EvaluationDashboard.jsx';
import StudentEvaluation  from '../pages/StudentEvaluation.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Dashboard */}
      <Route path="/" element={<Dashboard />} />

      {/* Exam creation */}
      <Route path="/exams/new" element={<CreateExam />} />

      {/* Question Paper */}
      <Route path="/exams/:examId/question-paper" element={<UploadQuestionPaper />} />

      {/* Student Answer Sheets + extraction */}
      <Route path="/exams/:examId/answer-sheets" element={<AnswerSheets />} />
      <Route path="/exams/:examId/answer-sheets/:paperId/extraction" element={<ExtractionView />} />

      {/* Phase 2 — Evaluation */}
      <Route path="/exams/:examId/evaluation"            element={<EvaluationDashboard />} />
      <Route path="/exams/:examId/evaluation/:paperId"   element={<StudentEvaluation />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
