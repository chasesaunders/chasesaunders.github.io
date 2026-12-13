const mongoose = require('mongoose');

const host = process.env.DB_HOST || '127.0.0.1';
const dbURI = process.env.MONGODB_URI || `mongodb://${host}/travlr`;

mongoose.connection.on('connected', () => {
  console.log(`Mongoose connected to ${dbURI}`);
});

mongoose.connection.on('error', (error) => {
  console.error('Mongoose connection error:', error);
});

mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected');
});

mongoose.connect(dbURI).catch((error) => {
  console.error('Unable to connect to MongoDB:', error.message);
});

const gracefulShutdown = async (message) => {
  await mongoose.connection.close();
  console.log(`Mongoose disconnected through ${message}`);
};

process.once('SIGUSR2', async () => {
  await gracefulShutdown('nodemon restart');
  process.kill(process.pid, 'SIGUSR2');
});

process.once('SIGINT', async () => {
  await gracefulShutdown('app termination');
  process.exit(0);
});

process.once('SIGTERM', async () => {
  await gracefulShutdown('app shutdown');
  process.exit(0);
});

require('./travlr');

module.exports = mongoose;