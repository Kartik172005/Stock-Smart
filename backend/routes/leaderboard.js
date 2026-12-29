const router = require('express').Router();
const { list, weekly, monthly } = require('../controllers/leaderboardController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', list);
router.get('/weekly', weekly);
router.get('/monthly', monthly);

module.exports = router;
