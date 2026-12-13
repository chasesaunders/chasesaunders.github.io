const mongoose = require('mongoose');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const passwordIterations = 310000;

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  hash: { type: String, required: true, select: false },
  salt: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer', required: true },
  active: { type: Boolean, default: true, required: true },
}, { timestamps: true });

userSchema.methods.setPassword = function setPassword(password) {
  this.salt = crypto.randomBytes(16).toString('hex');
  this.hash = crypto.pbkdf2Sync(password, this.salt, passwordIterations, 64, 'sha512').toString('hex');
};

userSchema.methods.validPassword = function validPassword(password) {
  if (!this.salt || !this.hash) return false;
  const candidate = crypto.pbkdf2Sync(password, this.salt, passwordIterations, 64, 'sha512');
  const stored = Buffer.from(this.hash, 'hex');
  return stored.length === candidate.length && crypto.timingSafeEqual(stored, candidate);
};

userSchema.methods.generateJWT = function generateJWT() {
  return jwt.sign(
    { _id: this._id.toString(), email: this.email, name: this.name, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h', issuer: 'travlr-getaways' },
  );
};

module.exports = mongoose.model('User', userSchema);