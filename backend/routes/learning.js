const router = require('express').Router();
const {
  lessons,
  lesson,
  completeLesson,
  quizzes,
  quiz,
  submit,
  progress,
} = require('../controllers/learningController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/progress', progress);
router.get('/lessons', lessons);
router.get('/lessons/:slug', lesson);
router.post('/lessons/:slug/complete', completeLesson);
router.get('/quizzes', quizzes);
router.get('/quizzes/:slug', quiz);
router.post('/submit', submit);

module.exports = router;
