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
4. Extract the maximum marks allocated to each question — look for marks printed near each question
   (e.g. "[2]", "(5 marks)", "2 M", etc.). If marks are not explicitly printed, infer from context.
5. Do NOT extract answers — only extract questions.
6. Preserve mathematical formulas, diagrams descriptions, and exact wording.
7. Return ONLY valid JSON — no markdown, no explanation.

Format:
{
  "questions": [
    { "questionNo": "1",  "questionText": "State Pythagoras theorem.",       "maxMarks": 1 },
    { "questionNo": "2a", "questionText": "Explain Ohm's law with a diagram.", "maxMarks": 3 }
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

// ── Grading ────────────────────────────────────────────────────────────────────

function buildGradingPrompt(questions, answers) {
  const questionsText = questions
    .map((q) => `[${q.questionNo}] (Max: ${q.maxMarks} marks)\n${q.questionText}`)
    .join('\n\n');

  const answersText = answers.length
    ? answers.map((a) => `[${a.questionNo}]: ${a.answerText}`).join('\n\n')
    : '(No answers were provided by the student)';

  return `You are a strict but fair academic exam evaluator.

EXAM QUESTIONS (from question paper):
===
${questionsText}
===

STUDENT ANSWERS (from answer sheet):
===
${answersText}
===

INSTRUCTIONS:
1. For each exam question, find the most relevant student answer.
   NOTE: Numbering may differ between paper and answer sheet — match intelligently
   (e.g. "1.(a)" matches "Q1a", "2.1" matches "Q21)").
2. If no matching answer exists, treat as blank/unattempted (award 0).
3. Grade STRICTLY within the max marks for each question.
   Example: if maxMarks = 1, awardedMarks must be 0, 0.5, or 1 — NOT 7 or 8.
4. Award partial marks fairly. Consider correctness, completeness, and clarity.
5. Return ONLY valid JSON — no markdown, no extra text.

Return exactly this JSON (one entry per exam question, in order):
{
  "evaluations": [
    {
      "questionNo": "exact question number from paper above",
      "awardedMarks": 0.5,
      "maxMarks": 1,
      "feedback": "1-2 concise sentences on answer quality.",
      "strengths": ["correct definition", "good structure"],
      "missingPoints": ["missing unit", "incomplete diagram"],
      "confidence": 0.92
    }
  ],
  "totalAwardedMarks": 0.5,
  "totalMaxMarks": 1
}`;
}

// Validate Gemini grading response shape
function validateGradingResponse(data) {
  if (!data || !Array.isArray(data.evaluations)) {
    throw new Error('Missing evaluations array in Gemini response');
  }
  for (const e of data.evaluations) {
    if (
      e.questionNo    === undefined ||
      typeof e.awardedMarks !== 'number' ||
      typeof e.maxMarks     !== 'number' ||
      e.awardedMarks  < 0  ||
      e.awardedMarks  > e.maxMarks
    ) {
      throw new Error(`Invalid evaluation entry: ${JSON.stringify(e)}`);
    }
  }
  return true;
}

// Text-only Gemini call (no PDF) with retry
async function callGeminiText(prompt, retries = 3) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result  = await model.generateContent(prompt);
      const raw     = result.response.text();
      const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        const match = cleaned.match(/\{[\s\S]*\}/);
        if (match) parsed = JSON.parse(match[0]);
        else throw new Error('No valid JSON found in Gemini response');
      }

      validateGradingResponse(parsed);
      return parsed;
    } catch (err) {
      if (attempt === retries) {
        throw new Error(`Grading failed after ${retries} attempts: ${err.message}`);
      }
      console.warn(`⚠️  Gemini grading attempt ${attempt} failed — retrying...`);
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

// questions: [{ questionNo, questionText, maxMarks }]
// answers:   [{ questionNo, answerText }]
export async function gradeStudentPaper(questions, answers) {
  const prompt = buildGradingPrompt(questions, answers);
  return callGeminiText(prompt);
}
