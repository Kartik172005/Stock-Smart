const router = require('express').Router();
const { list, add, remove } = require('../controllers/watchlistController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', list);
router.post('/', add);
router.delete('/:symbol', remove);

module.exports = router;
