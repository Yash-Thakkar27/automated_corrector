import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from '../pages/Dashboard.jsx';
import CreateExam from '../pages/CreateExam.jsx';
import UploadPapers from '../pages/UploadPapers.jsx';
import ExtractionView from '../pages/ExtractionView.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/exams/new" element={<CreateExam />} />
      <Route path="/exams/:examId/papers" element={<UploadPapers />} />
      <Route path="/exams/:examId/papers/:paperId/extraction" element={<ExtractionView />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
