import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDB } from './db.js';
import examRoutes from './routes/exam.routes.js';
import answerKeyRoutes from './routes/answerKey.routes.js';
import studentPaperRoutes from './routes/studentPaper.routes.js';
import extractionRoutes from './routes/extraction.routes.js';
import questionPaperRoutes from './routes/questionPaper.routes.js';
import evaluationRoutes   from './routes/evaluation.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/exams', examRoutes);
app.use('/api/answer-key', answerKeyRoutes);
app.use('/api/question-paper', questionPaperRoutes);
app.use('/api/student-paper', studentPaperRoutes);
app.use('/api/extraction',    extractionRoutes);
app.use('/api/evaluation',    evaluationRoutes);

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('❌ Error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
async function start() {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log(`🚀 Server running → http://localhost:${PORT}`);
      console.log(`📡 Health check  → http://localhost:${PORT}/health`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
