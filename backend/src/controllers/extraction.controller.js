import { runExtraction } from '../services/extraction.service.js';

export async function extractStudentPaper(req, res, next) {
  try {
    const { id } = req.params;
    const questions = await runExtraction(id);
    res.json({
      success: true,
      message: `Extracted ${questions.length} question(s) successfully`,
      data: questions,
    });
  } catch (err) {
    next(err);
  }
}
