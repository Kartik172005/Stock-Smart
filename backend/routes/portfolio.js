const router = require('express').Router();
const { summary, allocation, history } = require('../controllers/portfolioController');
const { protect } = require('../middleware/auth');

router.use(protect);

// Full valuation - the dashboard, portfolio page and tests all read this.
router.get('/summary', summary);
router.get('/allocation', allocation);
router.get('/history', history);
router.get('/', summary);

module.exports = router;
