import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard      from '../pages/Dashboard.jsx';
import CreateExam     from '../pages/CreateExam.jsx';
import ExamWorkspace  from '../pages/ExamWorkspace.jsx';
import StudentResults from '../pages/StudentResults.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/"                                    element={<Dashboard />} />
      <Route path="/exams/new"                           element={<CreateExam />} />
      <Route path="/exams/:examId"                       element={<ExamWorkspace />} />
      <Route path="/exams/:examId/results/:paperId"      element={<StudentResults />} />
      <Route path="*"                                    element={<Navigate to="/" replace />} />
    </Routes>
  );
}
