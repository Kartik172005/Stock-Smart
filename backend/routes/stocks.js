const router = require('express').Router();
const { listStocks, overview, getStock, getHistory } = require('../controllers/stockController');

// Order matters: /overview must be registered before /:symbol
router.get('/', listStocks);
router.get('/overview', overview);
router.get('/:symbol/history', getHistory);
router.get('/:symbol', getStock);

module.exports = router;
