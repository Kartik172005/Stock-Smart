/**
 * Learning Center service: lessons, MCQ grading (server side only), progress
 * and badge awarding. Supports SDG 4 - Quality Education.
 */

const LearningLesson = require('../models/LearningLesson');
const Quiz = require('../models/Quiz');
const UserProgress = require('../models/UserProgress');
const ApiError = require('../utils/ApiError');
const { ensureAccounts } = require('./trading');

const BADGES = {
  first_lesson: {
    key: 'first_lesson',
    title: 'First Steps',
    description: 'Completed your first lesson.',
  },
  keen_learner: {
    key: 'keen_learner',
    title: 'Keen Learner',
    description: 'Completed 5 lessons.',
  },
  market_scholar: {
    key: 'market_scholar',
    title: 'Market Scholar',
    description: 'Completed every lesson in the Learning Center.',
  },
  quiz_rookie: {
    key: 'quiz_rookie',
    title: 'Quiz Rookie',
    description: 'Passed your first quiz.',
  },
  high_scorer: {
    key: 'high_scorer',
    title: 'High Scorer',
    description: 'Scored 80% or more in a quiz.',
  },
  quiz_master: {
    key: 'quiz_master',
    title: 'Quiz Master',
    description: 'Passed every quiz.',
  },
  streak_3: {
    key: 'streak_3',
    title: 'Consistent Learner',
    description: 'Studied on 3 days in a row.',
  },
};

function dateKeyOf(date) {
  return date.toISOString().slice(0, 10);
}

function touchActivity(progress, now = new Date()) {
  const last = progress.lastActivityAt ? dateKeyOf(progress.lastActivityAt) : null;
  const today = dateKeyOf(now);
  const yesterday = dateKeyOf(new Date(now.getTime() - 86400000));

  if (last === today) return;
  progress.streak = last === yesterday ? (progress.streak || 0) + 1 : 1;
  progress.lastActivityAt = now;
}

function grantBadge(progress, badge) {
  if (progress.badges.some((b) => b.key === badge.key)) return false;
  progress.badges.push({ ...badge, earnedAt: new Date() });
  return true;
}

/**
 * Recompute which badges the user has earned from their current progress.
 * Returns the list of badges newly granted in this call.
 */
function reconcileBadges(progress, lessonCount, quizCount, now = new Date()) {
  const awarded = [];
  const completed = progress.completedLessons.length;
  const passedQuizzes = progress.quizSubmissions.filter((s) => s.passed);
  const bestByQuiz = new Map();

  progress.quizSubmissions.forEach((s) => {
    const prev = bestByQuiz.get(s.quizSlug);
    if (!prev || s.score > prev) bestByQuiz.set(s.quizSlug, s.score);
  });

  const rules = [
    [completed >= 1, BADGES.first_lesson],
    [completed >= 5, BADGES.keen_learner],
    [lessonCount > 0 && completed >= lessonCount, BADGES.market_scholar],
    [passedQuizzes.length >= 1, BADGES.quiz_rookie],
    [[...bestByQuiz.values()].some((score) => score >= 80), BADGES.high_scorer],
    [
      quizCount > 0 && [...bestByQuiz.keys()].length >= quizCount &&
        [...bestByQuiz.entries()].every(([, score]) => score >= 60),
      BADGES.quiz_master,
    ],
    [(progress.streak || 0) >= 3, BADGES.streak_3],
  ];

  rules.forEach(([condition, badge]) => {
    if (condition && grantBadge(progress, badge)) awarded.push(badge);
  });

  return awarded;
}

async function getProgress(userId, now = new Date()) {
  await ensureAccounts(userId);
  return UserProgress.findOne({ userId });
}

/** Lessons with the current user's completion flags (no answers involved). */
async function listLessons(userId) {
  const [lessons, progress] = await Promise.all([
    LearningLesson.find({ isPublished: true }).sort({ order: 1 }).lean(),
    getProgress(userId),
  ]);

  const completed = new Set(progress.completedLessons);

  return {
    lessons: lessons.map((l) => ({
      slug: l.slug,
      title: l.title,
      summary: l.summary,
      category: l.category,
      order: l.order,
      readingMinutes: l.readingMinutes,
      keyTakeaways: l.keyTakeaways,
      sections: l.content.length,
      completed: completed.has(l.slug),
    })),
    progress: {
      completedCount: completed.size,
      totalCount: lessons.length,
      percent: lessons.length ? Math.round((completed.size / lessons.length) * 100) : 0,
      badges: progress.badges,
      streak: progress.streak || 0,
    },
  };
}

async function getLesson(userId, slug) {
  const [lesson, progress] = await Promise.all([
    LearningLesson.findOne({ slug, isPublished: true }).lean(),
    getProgress(userId),
  ]);

  if (!lesson) throw ApiError.notFound('Lesson not found.');

  return {
    lesson,
    completed: progress.completedLessons.includes(lesson.slug),
    progress: {
      completedCount: progress.completedLessons.length,
      badges: progress.badges,
      streak: progress.streak || 0,
    },
  };
}

/** Mark a lesson as read/understood. */
async function completeLesson(userId, slug, now = new Date()) {
  const lesson = await LearningLesson.findOne({ slug, isPublished: true });
  if (!lesson) throw ApiError.notFound('Lesson not found.');

  const progress = await getProgress(userId);
  const isNew = !progress.completedLessons.includes(slug);
  if (isNew) progress.completedLessons.push(slug);

  touchActivity(progress, now);
  const [lessons, quizzes] = await Promise.all([
    LearningLesson.countDocuments({ isPublished: true }),
    Quiz.countDocuments({ isPublished: true }),
  ]);
  const awarded = reconcileBadges(progress, lessons, quizzes, now);
  await progress.save();

  return {
    completed: true,
    isNew,
    badgesAwarded: awarded,
    progress: {
      completedCount: progress.completedLessons.length,
      totalCount: lessons,
      percent: lessons ? Math.round((progress.completedLessons.length / lessons) * 100) : 0,
      badges: progress.badges,
      streak: progress.streak,
    },
  };
}

/**
 * Quizzes WITHOUT their correct answers (never ship answers to the client).
 * Includes the user's personal best for each quiz.
 */
async function listQuizzes(userId) {
  const [quizzes, progress] = await Promise.all([
    Quiz.find({ isPublished: true }).sort({ createdAt: 1 }).lean(),
    getProgress(userId),
  ]);

  const best = new Map();
  const attempts = new Map();
  progress.quizSubmissions.forEach((s) => {
    best.set(s.quizSlug, Math.max(best.get(s.quizSlug) || 0, s.score));
    attempts.set(s.quizSlug, (attempts.get(s.quizSlug) || 0) + 1);
  });

  return {
    quizzes: quizzes.map((q) => ({
      slug: q.slug,
      title: q.title,
      description: q.description,
      lessonSlug: q.lessonSlug,
      questionCount: q.questions.length,
      passScore: q.passScore,
      bestScore: best.get(q.slug) ?? null,
      attempts: attempts.get(q.slug) || 0,
      passed: (best.get(q.slug) || 0) >= q.passScore,
    })),
    progress: {
      badges: progress.badges,
      streak: progress.streak || 0,
    },
  };
}

async function getQuiz(userId, slug) {
  const quiz = await Quiz.findOne({ slug, isPublished: true }).lean();
  if (!quiz) throw ApiError.notFound('Quiz not found.');

  const progress = await getProgress(userId);
  const submissions = progress.quizSubmissions.filter((s) => s.quizSlug === slug);
  const bestScore = submissions.length
    ? Math.max(...submissions.map((s) => s.score))
    : null;

  return {
    quiz: {
      slug: quiz.slug,
      title: quiz.title,
      description: quiz.description,
      lessonSlug: quiz.lessonSlug,
      passScore: quiz.passScore,
      // answers / explanations are withheld until the quiz is submitted
      questions: quiz.questions.map((q, index) => ({
        id: q._id,
        index,
        question: q.question,
        options: q.options,
      })),
    },
    attempts: submissions.length,
    bestScore,
  };
}

/**
 * Grade a quiz on the server, persist the result and award any new badges.
 * @param {string} userId
 * @param {string} slug
 * @param {number[]} answers - selected option index per question
 */
async function submitQuiz(userId, slug, answers, now = new Date()) {
  const quiz = await Quiz.findOne({ slug, isPublished: true });
  if (!quiz) throw ApiError.notFound('Quiz not found.');

  if (!Array.isArray(answers)) {
    throw ApiError.badRequest('Answers must be an array of selected option indexes.');
  }
  if (answers.length !== quiz.questions.length) {
    throw ApiError.badRequest(
      `This quiz has ${quiz.questions.length} questions but ${answers.length} answers were submitted.`
    );
  }

  const results = quiz.questions.map((q, index) => {
    const given = Number(answers[index]);
    const valid = Number.isInteger(given) && given >= 0 && given < q.options.length;
    return {
      index,
      question: q.question,
      options: q.options,
      yourAnswer: valid ? given : null,
      correctAnswer: q.answerIndex,
      isCorrect: valid && given === q.answerIndex,
      explanation: q.explanation,
    };
  });

  const correct = results.filter((r) => r.isCorrect).length;
  const total = quiz.questions.length;
  const score = Math.round((correct / total) * 100);
  const passed = score >= quiz.passScore;

  const progress = await getProgress(userId);
  progress.quizSubmissions.push({
    quizSlug: slug,
    correct,
    total,
    score,
    passed,
    answers: answers.map((a) => Number(a)),
    submittedAt: now,
  });

  touchActivity(progress, now);

  const [lessonCount, quizCount] = await Promise.all([
    LearningLesson.countDocuments({ isPublished: true }),
    Quiz.countDocuments({ isPublished: true }),
  ]);
  const awarded = reconcileBadges(progress, lessonCount, quizCount, now);
  await progress.save();

  const best = Math.max(
    score,
    ...progress.quizSubmissions.filter((s) => s.quizSlug === slug).map((s) => s.score)
  );

  return {
    correct,
    total,
    score,
    passed,
    passScore: quiz.passScore,
    bestScore: best,
    results,
    badgesAwarded: awarded,
    badges: progress.badges,
  };
}

module.exports = {
  listLessons,
  getLesson,
  completeLesson,
  listQuizzes,
  getQuiz,
  submitQuiz,
  getProgress,
  BADGES,
};
