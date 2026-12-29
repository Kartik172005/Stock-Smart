const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/tokens');

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  if (req.cookies && req.cookies.token) return req.cookies.token;
  return null;
}

/**
 * Verifies the JWT and attaches the authenticated user document to the request.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw ApiError.unauthorized('You are not logged in. Please sign in to continue.');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    throw ApiError.unauthorized(
      error.name === 'TokenExpiredError'
        ? 'Your session has expired. Please sign in again.'
        : 'Invalid session. Please sign in again.'
    );
  }

  const user = await User.findById(payload.sub).select('-password');
  if (!user || user.isActive === false) {
    throw ApiError.unauthorized('This account no longer exists or has been deactivated.');
  }

  req.user = user;
  next();
});

module.exports = { protect };
