const { expressjwt } = require('express-jwt');
const User = require('../models/user');
const HttpError = require('../errors/http-error');

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32 || jwtSecret.startsWith('replace-')) {
  throw new Error('Set JWT_SECRET to a random value of at least 32 characters in .env.');
}

const authenticateJWT = expressjwt({
  secret: jwtSecret,
  algorithms: ['HS256'],
  issuer: 'travlr-getaways',
  requestProperty: 'auth',
});

const loadActiveUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.auth._id).select('name email role active').exec();
    if (!user || !user.active) {
      return res.status(401).json({ message: 'This account is unavailable.' });
    }
    req.user = user;
    return next();
  } catch (error) {
    return next(
      new HttpError(
        503,
        'Authentication is temporarily unavailable.',
        'AUTHENTICATION_UNAVAILABLE',
        error,
      ),
    );
  }
};

const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: 'You do not have permission to perform this action.' });
    }
    return next();
  };

module.exports = { authenticateJWT, loadActiveUser, requireRole };
