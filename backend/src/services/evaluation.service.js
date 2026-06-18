import { query } from '../db.js';
import { Evaluation } from '../models/Evaluation.js';
import { gradeStudentPaper } from './gemini.service.js';

// Fetch question paper questions for an exam
async function getExamQuestions(examId) {
  const { rows } = await query(
    `SELECT qpq.question_no, qpq.question_text
     FROM question_paper_questions qpq
     JOIN question_papers qp ON qp.id = qpq.question_paper_id
     WHERE qp.exam_id = $1
     ORDER BY qpq.question_no`,
    [examId]
  );
  return rows;
}

// Fetch extracted answers for a student paper
async function getStudentAnswers(studentPaperId) {
  const { rows } = await query(
    'SELECT question_no, answer_text FROM extracted_answers WHERE student_paper_id = $1',
    [studentPaperId]
  );
  return rows;
}

// Build max_marks per question — now fetched directly from question_paper_questions

/**
 * Evaluate a single student paper.
 * Returns the Gemini grading result and stores it in the DB.
 */
export async function evaluateStudentPaper(studentPaperId) {
  // 1. Get student paper metadata (to know the exam_id)
  const { rows: paperRows } = await query(
    'SELECT * FROM student_papers WHERE id = $1',
    [studentPaperId]
  );
  if (!paperRows.length) throw new Error('Student paper not found');
  const paper = paperRows[0];

  // 2. Fetch questions for this exam
  const questions = await getExamQuestions(paper.exam_id);
  if (!questions.length) {
    throw new Error('No questions found for this exam. Upload and extract a Question Paper first.');
  }

  // 3. Fetch student answers
  const answers = await getStudentAnswers(studentPaperId);

  // 4. Build questions list for Gemini — use actual max_marks from DB
  const questionsForGemini = questions.map((q) => ({
    questionNo:   String(q.question_no),
    questionText: q.question_text || '',
    maxMarks:     Number(q.max_marks) || 1,   // fallback 1 if somehow 0
  }));

  // 5. Build answers list for Gemini (all extracted answers, unmodified)
  const answersForGemini = answers.map((a) => ({
    questionNo:  String(a.question_no),
    answerText:  a.answer_text || '',
  }));

  const totalMaxMarks = questionsForGemini.reduce((s, q) => s + q.maxMarks, 0);
  console.log(`📊 Sending to Gemini: ${questionsForGemini.length} questions (total ${totalMaxMarks} marks), ${answersForGemini.length} answers`);

  // 6. Call Gemini — it matches answers to questions intelligently
  const result = await gradeStudentPaper(questionsForGemini, answersForGemini);

  // Store in evaluations table
  await Evaluation.save(studentPaperId, result.evaluations);

  // Update student paper status → 'evaluated'
  await query(
    "UPDATE student_papers SET status = 'evaluated' WHERE id = $1",
    [studentPaperId]
  );

  // Return totals from Gemini response (based on actual extracted marks)
  return {
    ...result,
    totalMarks:    result.totalAwardedMarks ?? result.totalMarks ?? 0,
    totalMaxMarks: result.totalMaxMarks     ?? totalMaxMarks,
  };
}

/**
 * Evaluate ALL extracted student papers for an exam.
 * Skips students whose papers are still 'pending' (not yet extracted).
 */
export async function evaluateAllStudents(examId) {
  const { rows: papers } = await query(
    "SELECT id, student_name FROM student_papers WHERE exam_id = $1 AND status IN ('extracted','evaluated')",
    [examId]
  );

  if (!papers.length) {
    throw new Error('No extracted student papers found for this exam. Extract answers first.');
  }

  const results = [];
  for (const paper of papers) {
    try {
      const result = await evaluateStudentPaper(paper.id);
      results.push({ studentPaperId: paper.id, studentName: paper.student_name, success: true, totalMarks: result.totalMarks });
    } catch (err) {
      results.push({ studentPaperId: paper.id, studentName: paper.student_name, success: false, error: err.message });
    }
  }
  return results;
}
