const passport = require('passport');
const User = require('../models/user');

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const register = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || name.length > 100 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 10 || password.length > 128) {
    return res.status(400).json({ message: 'Provide a name, valid email, and password between 10 and 128 characters.' });
  }

  try {
    const user = new User({ name, email, role: 'customer' });
    user.setPassword(password);
    await user.save();
    return res.status(201).json({ token: user.generateJWT(), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }
    return res.status(500).json({ message: 'Unable to create the account.' });
  }
};

const login = (req, res, next) => {
  if (!req.body.email || !req.body.password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }
  return passport.authenticate('local', { session: false }, (error, user, info) => {
    if (error) return next(error);
    if (!user) return res.status(401).json({ message: info?.message || 'Email or password is incorrect.' });
    return res.json({ token: user.generateJWT(), user: publicUser(user) });
  })(req, res, next);
};

module.exports = { register, login };