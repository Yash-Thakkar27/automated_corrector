import { downloadFile, extractKeyFromUrl } from './s3.service.js';
import { extractStudentAnswers } from './gemini.service.js';
import { StudentPaper } from '../models/StudentPaper.js';
import { ExtractedAnswer } from '../models/ExtractedAnswer.js';

/**
 * Full extraction pipeline for a student paper:
 * S3 download → Gemini Vision → Store in DB → Update status
 */
export async function runExtraction(studentPaperId) {
  // 1. Fetch paper record
  const paper = await StudentPaper.findById(studentPaperId);
  if (!paper) {
    const err = new Error('Student paper not found');
    err.status = 404;
    throw err;
  }

  // 2. Download PDF from S3
  const s3Key = extractKeyFromUrl(paper.pdf_url);
  const pdfBuffer = await downloadFile(s3Key);

  // 3. Send to Gemini for extraction
  const extracted = await extractStudentAnswers(pdfBuffer);

  if (!extracted.questions || !Array.isArray(extracted.questions)) {
    throw new Error('Gemini returned an unexpected response format');
  }

  // 4. Persist extracted answers
  await ExtractedAnswer.saveMany(studentPaperId, extracted.questions);

  // 5. Mark paper as extracted
  await StudentPaper.updateStatus(studentPaperId, 'extracted');

  return extracted.questions;
}
