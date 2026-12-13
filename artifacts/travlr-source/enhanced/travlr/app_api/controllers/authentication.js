const passport = require('passport');
const User = require('../models/user');
const HttpError = require('../errors/http-error');

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const register = async (req, res) => {
  const { name, email, password } = req.validated.body;
  try {
    const user = new User({ name, email, role: 'customer' });
    user.setPassword(password);
    await user.save();
    return res.status(201).json({ token: user.generateJWT(), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      throw new HttpError(
        409,
        'An account with that email already exists.',
        'DUPLICATE_EMAIL',
        error,
      );
    }
    throw error;
  }
};

const login = (req, res, next) => {
  req.body = req.validated.body;
  return passport.authenticate('local', { session: false }, (error, user, info) => {
    if (error) return next(error);
    if (!user)
      return res.status(401).json({ message: info?.message || 'Email or password is incorrect.' });
    return res.json({ token: user.generateJWT(), user: publicUser(user) });
  })(req, res, next);
};

module.exports = { register, login };
