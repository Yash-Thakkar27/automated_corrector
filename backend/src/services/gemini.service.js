import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ── Prompts ────────────────────────────────────────────────────────────────────

const STUDENT_PROMPT = `You are an exam paper parser.

Your task:
1. Read the uploaded student answer sheet carefully.
2. Identify all question numbers (e.g. Q1, Q.1, 1., 1), etc.).
3. Extract the student's written answer for each question.
4. Preserve mathematical formulas and equations exactly as written.
5. Describe diagrams in text (e.g. "[Diagram: labeled diagram of human heart]").
6. Do not evaluate answers. Do not assign marks.
7. Return ONLY valid JSON — no markdown, no explanation.

Format:
{
  "questions": [
    { "questionNo": "1", "answer": "..." },
    { "questionNo": "2", "answer": "..." }
  ]
}`;

const ANSWER_KEY_PROMPT = `You are an exam answer key parser.

Your task:
1. Read the uploaded answer key document.
2. Identify all question numbers.
3. Extract the model/expected answer for each question.
4. Preserve mathematical formulas and equations exactly.
5. Return ONLY valid JSON — no markdown, no explanation.

Format:
{
  "questions": [
    { "questionNo": "1", "answer": "..." },
    { "questionNo": "2", "answer": "..." }
  ]
}`;

const QUESTION_PAPER_PROMPT = `You are an exam question paper parser.

Your task:
1. Read the uploaded question paper carefully.
2. Identify every question and sub-question (e.g. 1, 1a, 1b, 2, 2i, etc.).
3. Extract the full question text for each question number.
4. Do NOT extract answers — only extract questions.
5. Preserve mathematical formulas, diagrams descriptions, and exact wording.
6. Return ONLY valid JSON — no markdown, no explanation.

Format:
{
  "questions": [
    { "questionNo": "1", "questionText": "Define Newton's first law of motion." },
    { "questionNo": "2a", "questionText": "Explain Ohm's law with a diagram." }
  ]
}`;

// ── Core helper ────────────────────────────────────────────────────────────────

async function callGemini(pdfBuffer, prompt) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const result = await model.generateContent([
    {
      inlineData: {
        data: pdfBuffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    },
    prompt,
  ]);

  const raw = result.response.text();
  // Strip any markdown code fences if Gemini wraps with them
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: try to find the JSON object within the text
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Gemini did not return valid JSON. Raw: ' + raw.slice(0, 300));
  }
}

// ── Exports ────────────────────────────────────────────────────────────────────

export async function extractStudentAnswers(pdfBuffer) {
  return callGemini(pdfBuffer, STUDENT_PROMPT);
}

export async function extractAnswerKeyQuestions(pdfBuffer) {
  return callGemini(pdfBuffer, ANSWER_KEY_PROMPT);
}

export async function extractQuestionsFromPaper(pdfBuffer) {
  return callGemini(pdfBuffer, QUESTION_PAPER_PROMPT);
}
