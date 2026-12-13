const passport = require('passport');
const { Strategy: LocalStrategy } = require('passport-local');
const User = require('../models/user');

passport.use(new LocalStrategy({ usernameField: 'email', passwordField: 'password' }, async (email, password, done) => {
  try {
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+hash +salt').exec();
    if (!user || !user.active || !user.validPassword(password)) {
      return done(null, false, { message: 'Email or password is incorrect.' });
    }
    return done(null, user);
  } catch (error) {
    return done(error);
  }
}));