import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from '../pages/Dashboard.jsx';
import CreateExam from '../pages/CreateExam.jsx';
import UploadQuestionPaper from '../pages/UploadQuestionPaper.jsx';
import AnswerSheets from '../pages/AnswerSheets.jsx';
import ExtractionView from '../pages/ExtractionView.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Dashboard */}
      <Route path="/" element={<Dashboard />} />

      {/* Create Exam */}
      <Route path="/exams/new" element={<CreateExam />} />

      {/* Question Paper — teacher uploads exam paper + extracts questions */}
      <Route path="/exams/:examId/question-paper" element={<UploadQuestionPaper />} />

      {/* Student Answer Sheets — per student upload + answer extraction */}
      <Route path="/exams/:examId/answer-sheets" element={<AnswerSheets />} />
      <Route path="/exams/:examId/answer-sheets/:paperId/extraction" element={<ExtractionView />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
