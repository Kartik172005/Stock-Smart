const bcrypt = require('bcrypt');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const config = require('../config');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const { signToken } = require('../utils/tokens');
const { validateRegister, validateLogin } = require('../utils/validation');
const { ensureAccounts } = require('../services/trading');

const SALT_ROUNDS = 10;

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || '',
    role: user.role,
    createdAt: user.createdAt,
    provider: user.googleId && !user.password ? 'google' : 'email',
  };
}

/**
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { errors, cleanName, cleanEmail } = validateRegister(req.body);

  if (Object.keys(errors).length > 0) {
    throw ApiError.badRequest('Please fix the highlighted fields.', errors);
  }

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    throw ApiError.badRequest('An account with this email already exists. Please sign in instead.', {
      email: 'An account with this email already exists. Please sign in instead.',
    });
  }

  const hashed = await bcrypt.hash(String(req.body.password), SALT_ROUNDS);
  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    password: hashed,
  });

  // Every new learner receives an independent virtual wallet + portfolio.
  await ensureAccounts(user._id);

  const wallet = await Wallet.findOne({ userId: user._id });
  const token = signToken(user._id);

  return ok(
    res,
    {
      token,
      user: publicUser(user),
      wallet: { balance: wallet.balance, startingBalance: wallet.startingBalance },
    },
    'Account created successfully. Your virtual balance is ready.'
  );
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { errors, cleanEmail } = validateLogin(req.body);

  if (Object.keys(errors).length > 0) {
    throw ApiError.badRequest('Please fix the highlighted fields.', errors);
  }

  const user = await User.findOne({ email: cleanEmail }).select('+password');
  if (!user || !user.password) {
    throw ApiError.unauthorized('Incorrect email or password.');
  }

  const match = await bcrypt.compare(String(req.body.password), user.password);
  if (!match) {
    throw ApiError.unauthorized('Incorrect email or password.');
  }

  if (user.isActive === false) {
    throw ApiError.forbidden('This account has been deactivated.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  await ensureAccounts(user._id);
  const wallet = await Wallet.findOne({ userId: user._id });
  const token = signToken(user._id);

  return ok(res, {
    token,
    user: publicUser(user),
    wallet: { balance: wallet.balance, startingBalance: wallet.startingBalance },
  });
});

/**
 * POST /api/auth/google
 * The Google ID token is verified on the BACKEND - never trusted from the client.
 */
const googleLogin = asyncHandler(async (req, res) => {
  const { idToken } = req.body || {};

  if (!idToken) {
    throw ApiError.badRequest('Google ID token is required.', {
      idToken: 'Missing Google ID token.',
    });
  }

  if (!config.google.clientId) {
    throw ApiError.serviceUnavailable(
      'Google sign-in is not configured on this server. Set GOOGLE_CLIENT_ID in the backend environment.'
    );
  }

  const client = new OAuth2Client(config.google.clientId);
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: config.google.clientId,
    });
    payload = ticket.getPayload();
  } catch (error) {
    throw ApiError.unauthorized('Google sign-in verification failed. Please try again.');
  }

  if (!payload || !payload.email || payload.email_verified === false) {
    throw ApiError.unauthorized('Google account email could not be verified.');
  }

  const email = String(payload.email).toLowerCase();
  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({
      name: payload.name || email.split('@')[0],
      email,
      googleId: payload.sub,
      avatar: payload.picture || '',
    });
  } else {
    // Link Google to an existing email/password account if needed.
    if (!user.googleId) user.googleId = payload.sub;
    if (!user.avatar && payload.picture) user.avatar = payload.picture;
    user.lastLoginAt = new Date();
    await user.save();
  }

  await ensureAccounts(user._id);
  const wallet = await Wallet.findOne({ userId: user._id });
  const token = signToken(user._id);

  return ok(res, {
    token,
    user: publicUser(user),
    wallet: { balance: wallet.balance, startingBalance: wallet.startingBalance },
  });
});

/**
 * GET /api/auth/profile
 */
const profile = asyncHandler(async (req, res) => {
  const wallet = await Wallet.findOne({ userId: req.user._id });

  return ok(res, {
    user: publicUser(req.user),
    wallet: wallet
      ? {
          balance: wallet.balance,
          startingBalance: wallet.startingBalance,
          realizedPnl: wallet.realizedPnl,
          currency: wallet.currency,
        }
      : null,
  });
});

/**
 * PATCH /api/auth/profile - update display name / avatar.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, avatar } = req.body || {};
  const updates = {};

  if (name !== undefined) {
    const clean = String(name).trim();
    if (clean.length < 2 || clean.length > 60) {
      throw ApiError.badRequest('Name must be between 2 and 60 characters.', {
        name: 'Name must be between 2 and 60 characters.',
      });
    }
    updates.name = clean;
  }
  if (avatar !== undefined) updates.avatar = String(avatar).slice(0, 500);

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  return ok(res, { user: publicUser(user) }, 'Profile updated.');
});

module.exports = { register, login, googleLogin, profile, updateProfile, publicUser };
