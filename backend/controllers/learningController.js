const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const learning = require('../services/learning');

/**
 * GET /api/learning/lessons
 */
const lessons = asyncHandler(async (req, res) => {
  const data = await learning.listLessons(req.user._id);
  return ok(res, data);
});

/**
 * GET /api/learning/lessons/:slug
 */
const lesson = asyncHandler(async (req, res) => {
  const data = await learning.getLesson(req.user._id, String(req.params.slug));
  return ok(res, data);
});

/**
 * POST /api/learning/lessons/:slug/complete
 */
const completeLesson = asyncHandler(async (req, res) => {
  const data = await learning.completeLesson(req.user._id, String(req.params.slug));
  return ok(res, data, 'Lesson marked as completed. Nice work!');
});

/**
 * GET /api/learning/quizzes
 */
const quizzes = asyncHandler(async (req, res) => {
  const data = await learning.listQuizzes(req.user._id);
  return ok(res, data);
});

/**
 * GET /api/learning/quizzes/:slug  (answers are withheld)
 */
const quiz = asyncHandler(async (req, res) => {
  const data = await learning.getQuiz(req.user._id, String(req.params.slug));
  return ok(res, data);
});

/**
 * POST /api/learning/submit  { quizSlug, answers: number[] }
 * Answers are graded on the server - the client never decides the score.
 */
const submit = asyncHandler(async (req, res) => {
  const { quizSlug, answers } = req.body || {};
  if (!quizSlug) {
    throw ApiError.badRequest('quizSlug is required.', { quizSlug: 'Select a quiz.' });
  }

  const data = await learning.submitQuiz(req.user._id, String(quizSlug), answers);
  return ok(res, data, data.passed ? 'Quiz passed - badge progress updated!' : 'Quiz submitted.');
});

/**
 * GET /api/learning/progress
 */
const progress = asyncHandler(async (req, res) => {
  const [lessonData, quizData] = await Promise.all([
    learning.listLessons(req.user._id),
    learning.listQuizzes(req.user._id),
  ]);

  return ok(res, {
    lessons: lessonData.progress,
    quizzes: quizData.quizzes,
    badges: quizData.progress.badges,
    streak: quizData.progress.streak,
  });
});

module.exports = { lessons, lesson, completeLesson, quizzes, quiz, submit, progress };
