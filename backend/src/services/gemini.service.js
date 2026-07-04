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
4. Extract the maximum marks for each question — look for marks printed near questions
   (e.g. "[2]", "(5 marks)", "2 M", etc.). If not explicit, infer from context.
5. Preserve mathematical formulas and equations exactly.
6. Return ONLY valid JSON — no markdown, no explanation.

Format:
{
  "questions": [
    { "questionNo": "Q1(a)", "answer": "...", "maxMarks": 1 },
    { "questionNo": "Q2",    "answer": "...", "maxMarks": 3 }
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
    { "questionNo": "1",  "questionText": "State Pythagoras theorem." },
    { "questionNo": "2a", "questionText": "Explain Ohm's law with a diagram." }
  ]
}`;

// ── Core helper ────────────────────────────────────────────────────────────────

async function callGemini(pdfBuffer, prompt) {
  const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

  const result = await model.generateContent({
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              data: pdfBuffer.toString('base64'),
              mimeType: 'application/pdf',
            },
          },
          { text: prompt },
        ],
      },
    ],
    generationConfig: {
      temperature: 0,
      topP: 1,
      topK: 1,
      seed: 42,
    },
  });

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

// Alias used by pipeline.service.js
export const extractQuestionPaperQuestions = extractQuestionsFromPaper;

// ── Grading ────────────────────────────────────────────────────────────────────
//
// masterItems:    [{ questionNo, questionText, expectedAnswer, maxMarks }]
// studentAnswers: [{ questionNo, answerText }]  — raw from extracted_answers, unmodified
//
// Gemini receives both lists and does the intelligent Q → student-answer matching.

function buildGradingPrompt(masterItems, studentAnswers) {
  const questionsSection = masterItems.map((item) =>
    `[${item.questionNo}] (Max: ${item.maxMarks} mark${item.maxMarks === 1 ? '' : 's'})
` +
    `Question       : ${item.questionText || '(not specified)'}
` +
    `Expected Answer: ${item.expectedAnswer || '(not provided)'}`
  ).join('\n\n');

  const studentSection = studentAnswers.length
    ? studentAnswers.map((a) => `  [${a.questionNo}]: ${a.answerText}`).join('\n')
    : '  (no answers extracted from student paper)';

  return `You are a strict but fair academic exam evaluator.

You will be given:
1. A list of exam questions with their EXPECTED answers and max marks.
2. All student answers extracted from the answer sheet (question numbers may differ in format).

== EXAM QUESTIONS & EXPECTED ANSWERS ==
${questionsSection}

== STUDENT ANSWERS ==
${studentSection}

== INSTRUCTIONS ==
1. For each exam question, find the matching student answer.
   IMPORTANT: Question numbering formats will differ between paper and student sheet.
   Use intelligent matching:
   • "1a.1" ↔ "Q1a", "Q1(a)", "1a"
   • "2.1"  ↔ "Q21)", "Q2(i)", "Q2a"
   Match by question SEQUENCE and CONTEXT if numbers are ambiguous.
2. Compare the student's answer against the expected answer.
   Accept semantically correct answers even if worded differently.
3. Award partial marks for partially correct answers.
4. Grade STRICTLY within maxMarks.
   If maxMarks = 1: awarded ∈ {0, 0.5, 1} only.
   If maxMarks = 2: awarded ∈ {0, 0.5, 1, 1.5, 2} only.
5. If no matching student answer: award 0, feedback = "No answer provided".
6. Return ONLY valid JSON — no markdown, no extra text.

Return exactly this JSON (one entry per exam question, same order as given):
{
  "evaluations": [
    {
      "questionNo": "exact question number from EXAM QUESTIONS list",
      "awardedMarks": 0.5,
      "maxMarks": 1,
      "feedback": "1-2 concise sentences on answer quality.",
      "strengths": ["what student got right"],
      "missingPoints": ["what was missing or wrong"],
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
      e.questionNo === undefined ||
      typeof e.awardedMarks !== 'number' ||
      typeof e.maxMarks !== 'number' ||
      e.awardedMarks < 0 ||
      e.awardedMarks > e.maxMarks
    ) {
      throw new Error(`Invalid evaluation entry: ${JSON.stringify(e)}`);
    }
  }
  return true;
}

// Text-only Gemini call (no PDF) with retry
async function callGeminiText(prompt, retries = 3) {
  const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          topP: 1,
          topK: 1,
          seed: 42,
        },
      });
      const raw = result.response.text();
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
      console.warn(`Gemini grading attempt ${attempt} failed — retrying...`);
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

// masterItems:    [{ questionNo, questionText, expectedAnswer, maxMarks }]
// studentAnswers: [{ questionNo, answerText }]
export async function gradeStudentPaper(masterItems, studentAnswers) {
  const prompt = buildGradingPrompt(masterItems, studentAnswers);
  return callGeminiText(prompt);
}