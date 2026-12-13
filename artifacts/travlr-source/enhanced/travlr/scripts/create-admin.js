require('dotenv').config();

const mongoose = require('mongoose');
require('../app_api/models/db');
const User = require('../app_api/models/user');

const createAdmin = async () => {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const name = String(process.env.ADMIN_NAME || 'Travlr Administrator').trim();
  const jwtSecret = String(process.env.JWT_SECRET || '');
  if (jwtSecret.length < 32 || jwtSecret.startsWith('replace-')) {
    throw new Error('Set JWT_SECRET to a random value of at least 32 characters in .env first.');
  }
  if (!email || !/^\S+@\S+\.\S+$/.test(email) || password.length < 14) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 14 characters) in .env first.');
  }

  await mongoose.connection.asPromise();
  const existing = await User.findOne({ email }).exec();
  if (existing) {
    throw new Error('An account with ADMIN_EMAIL already exists.');
  }

  const administrator = new User({ name, email, role: 'admin' });
  administrator.setPassword(password);
  await administrator.save();
  console.log(`Administrator account created for ${email}.`);
};

createAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });