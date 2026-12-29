const router = require('express').Router();
const { register, login, googleLogin, profile, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/google', authLimiter, googleLogin);
router.get('/profile', protect, profile);
router.patch('/profile', protect, updateProfile);

module.exports = router;
