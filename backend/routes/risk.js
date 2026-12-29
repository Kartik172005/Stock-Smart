const router = require('express').Router();
const { analysis } = require('../controllers/riskController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/analysis', analysis);

module.exports = router;
