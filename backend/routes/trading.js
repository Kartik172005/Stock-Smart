const router = require('express').Router();
const { buy, sell, history, positions } = require('../controllers/tradingController');
const { protect } = require('../middleware/auth');
const { tradeLimiter } = require('../middleware/rateLimit');

router.use(protect);

router.post('/buy', tradeLimiter, buy);
router.post('/sell', tradeLimiter, sell);
router.get('/history', history);
router.get('/positions', positions);

module.exports = router;
