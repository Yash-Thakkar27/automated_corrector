/**
 * pipeline.service.js
 * Handles the full auto-processing pipeline for student papers:
 *   uploading → extracting → extracted → evaluating → completed (or failed)
 */
import { downloadFile, extractKeyFromUrl } from './s3.service.js';
import { extractStudentAnswers, extractQuestionPaperQuestions, extractAnswerKeyQuestions } from './gemini.service.js';
import { evaluateStudentPaper } from './evaluation.service.js';
import { ExtractedAnswer } from '../models/ExtractedAnswer.js';
import { StudentPaper } from '../models/StudentPaper.js';
import { QuestionPaper } from '../models/QuestionPaper.js';
import { AnswerKey } from '../models/AnswerKey.js';
import { query } from '../db.js';

/**
 * Auto-process a student paper end-to-end (extract → evaluate).
 * Called asynchronously after upload — does NOT block the HTTP response.
 */
export async function runStudentPipeline(studentPaperId) {
  try {
    // ── Extract answers ────────────────────────────────────────────────────────
    await StudentPaper.updateStatus(studentPaperId, 'extracting');

    const paper = await StudentPaper.findById(studentPaperId);
    if (!paper) throw new Error('Student paper not found');

    const s3Key    = extractKeyFromUrl(paper.pdf_url);
    const pdfBuffer = await downloadFile(s3Key);

    const extracted = await extractStudentAnswers(pdfBuffer);
    if (!extracted.questions || !Array.isArray(extracted.questions)) {
      throw new Error('Gemini returned unexpected format for student answers');
    }

    await ExtractedAnswer.saveMany(studentPaperId, extracted.questions);
    await StudentPaper.updateStatus(studentPaperId, 'extracted');

    // ── Evaluate ────────────────────────────────────────────────────────────────
    await StudentPaper.updateStatus(studentPaperId, 'evaluating');
    await evaluateStudentPaper(studentPaperId);
    // evaluateStudentPaper sets status to 'completed' itself

    console.log(`✅ Pipeline complete for student paper #${studentPaperId}`);
  } catch (err) {
    console.error(`❌ Pipeline failed for student paper #${studentPaperId}:`, err.message);
    try {
      await StudentPaper.updateStatus(studentPaperId, 'failed');
    } catch (_) { /* silent */ }
  }
}

/**
 * Auto-process a Question Paper (extract questions + max_marks).
 * Called asynchronously after upload.
 */
export async function runQuestionPaperExtraction(questionPaperId) {
  try {
    await query("UPDATE question_papers SET status = 'extracting' WHERE id = $1", [questionPaperId]);

    const { rows } = await query('SELECT * FROM question_papers WHERE id = $1', [questionPaperId]);
    if (!rows.length) throw new Error('Question paper not found');
    const qp = rows[0];

    const s3Key    = extractKeyFromUrl(qp.pdf_url);
    const pdfBuffer = await downloadFile(s3Key);

    const extracted = await extractQuestionPaperQuestions(pdfBuffer);
    if (!extracted.questions?.length) throw new Error('No questions extracted from question paper');

    await QuestionPaper.saveQuestions(questionPaperId, extracted.questions);
    await query("UPDATE question_papers SET status = 'extracted' WHERE id = $1", [questionPaperId]);

    console.log(`✅ Question paper #${questionPaperId} extracted: ${extracted.questions.length} questions`);
  } catch (err) {
    console.error(`❌ Question paper extraction failed #${questionPaperId}:`, err.message);
    try { await query("UPDATE question_papers SET status = 'failed' WHERE id = $1", [questionPaperId]); } catch (_) {}
  }
}

/**
 * Auto-process an Answer Key (extract expected answers + max_marks).
 * Called asynchronously after upload.
 */
export async function runAnswerKeyExtraction(answerKeyId) {
  try {
    await AnswerKey.updateStatus(answerKeyId, 'extracting');

    const ak = await AnswerKey.findById(answerKeyId);
    if (!ak) throw new Error('Answer key not found');

    const s3Key    = extractKeyFromUrl(ak.pdf_url);
    const pdfBuffer = await downloadFile(s3Key);

    const extracted = await extractAnswerKeyQuestions(pdfBuffer);
    if (!extracted.questions?.length) throw new Error('No answers extracted from answer key');

    await AnswerKey.saveQuestions(answerKeyId, extracted.questions);
    await AnswerKey.updateStatus(answerKeyId, 'extracted');

    console.log(`✅ Answer key #${answerKeyId} extracted: ${extracted.questions.length} answers`);
  } catch (err) {
    console.error(`❌ Answer key extraction failed #${answerKeyId}:`, err.message);
    try { await AnswerKey.updateStatus(answerKeyId, 'failed'); } catch (_) {}
  }
}
