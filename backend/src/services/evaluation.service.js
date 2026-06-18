import { query } from '../db.js';
import { Evaluation } from '../models/Evaluation.js';
import { AnswerKey } from '../models/AnswerKey.js';
import { gradeStudentPaper } from './gemini.service.js';

/**
 * Evaluate a single student paper against the answer key.
 * Builds a master structure: question + expected answer + student answer + max_marks.
 * Sends to Gemini, stores results, updates status.
 */
export async function evaluateStudentPaper(studentPaperId) {
  // 1. Get paper metadata
  const { rows: paperRows } = await query('SELECT * FROM student_papers WHERE id = $1', [studentPaperId]);
  if (!paperRows.length) throw new Error('Student paper not found');
  const paper = paperRows[0];

  // 2. Fetch question paper questions for this exam (questions + max_marks)
  const { rows: qpQuestions } = await query(
    `SELECT qpq.question_no, qpq.question_text, qpq.max_marks
     FROM question_paper_questions qpq
     JOIN question_papers qp ON qp.id = qpq.question_paper_id
     WHERE qp.exam_id = $1
     ORDER BY qpq.question_no`,
    [paper.exam_id]
  );
  if (!qpQuestions.length) throw new Error('No questions found. Extract Question Paper first.');

  // 3. Fetch answer key questions for this exam
  const akQuestions = await AnswerKey.getQuestionsByExamId(paper.exam_id);
  if (!akQuestions.length) throw new Error('No answer key found. Upload and extract Answer Key first.');

  // 4. Fetch student extracted answers
  const { rows: studentAnswers } = await query(
    'SELECT question_no, answer_text FROM extracted_answers WHERE student_paper_id = $1',
    [studentPaperId]
  );

  // 5. Build normalizer: strip Q/q prefix and punctuation for fuzzy matching
  const norm = (s) => String(s).replace(/^[Qq]\.?\s*/, '').replace(/\s/g, '').toLowerCase();

  // Build lookup maps
  const akMap      = {};
  const studentMap = {};
  for (const a of akQuestions)   akMap[norm(a.question_no)]      = a;
  for (const s of studentAnswers) studentMap[norm(s.question_no)] = s.answer_text;

  // 6. Build master evaluation array
  const masterItems = qpQuestions.map((q) => {
    const key = norm(q.question_no);
    const ak  = akMap[key];
    return {
      questionNo:      String(q.question_no),
      questionText:    q.question_text || '',
      expectedAnswer:  ak ? (ak.expected_answer || '') : '',
      maxMarks:        Number(q.max_marks) || Number(ak?.max_marks) || 1,
      studentAnswer:   studentMap[key] || '',
    };
  });

  const totalMaxMarks = masterItems.reduce((s, i) => s + i.maxMarks, 0);
  console.log(`📊 Evaluating paper #${studentPaperId}: ${masterItems.length} questions | total ${totalMaxMarks} marks`);

  // 7. Call Gemini with full context (question + expected + student)
  const result = await gradeStudentPaper(masterItems);

  // 8. Store results
  await Evaluation.save(studentPaperId, result.evaluations);

  // 9. Update status → completed
  await query("UPDATE student_papers SET status = 'completed' WHERE id = $1", [studentPaperId]);

  return {
    ...result,
    totalMarks:    result.totalAwardedMarks ?? 0,
    totalMaxMarks: result.totalMaxMarks     ?? totalMaxMarks,
  };
}
