const router = require('express').Router();

const authRoutes = require('./auth');
const stockRoutes = require('./stocks');
const tradingRoutes = require('./trading');
const portfolioRoutes = require('./portfolio');
const watchlistRoutes = require('./watchlist');
const learningRoutes = require('./learning');
const leaderboardRoutes = require('./leaderboard');
const riskRoutes = require('./risk');

router.use('/auth', authRoutes);
router.use('/stocks', stockRoutes);
router.use('/trading', tradingRoutes);
router.use('/portfolio', portfolioRoutes);
router.use('/watchlist', watchlistRoutes);
router.use('/learning', learningRoutes);
router.use('/leaderboard', leaderboardRoutes);
router.use('/risk', riskRoutes);

module.exports = router;
