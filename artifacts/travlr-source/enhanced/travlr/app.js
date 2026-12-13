const express = require('express');
const path = require('path');
const logger = require('morgan');
const helmet = require('helmet');
require('dotenv').config();
const passport = require('passport');
const { engine } = require('express-handlebars');
require('./app_api/models/db');
require('./app_api/config/passport');

const indexRouter = require('./app_server/routes/index');
const apiRouter = require('./app_api/routes');
const errorHandler = require('./app_api/middleware/error-handler');

const app = express();

app.engine(
  'hbs',
  engine({
    extname: 'hbs',
    defaultLayout: 'layout',
    layoutsDir: path.join(__dirname, 'app_server', 'views', 'layouts'),
    partialsDir: path.join(__dirname, 'app_server', 'views', 'partials'),
    helpers: {
      date(value) {
        const parsedDate = new Date(value);
        return Number.isNaN(parsedDate.getTime())
          ? ''
          : parsedDate.toLocaleDateString('en-US', {
              timeZone: 'UTC',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
      },
      currency(value) {
        const amount = Number(value);
        return Number.isFinite(amount)
          ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
          : '';
      },
    },
  }),
);
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'app_server', 'views'));

app.use(helmet());
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(passport.initialize());
app.use((req, res, next) => {
  const allowedOrigins = (
    process.env.ADMIN_ORIGINS || 'http://localhost:4200,http://localhost:55381'
  )
    .split(',')
    .map((origin) => origin.trim());
  const origin = req.get('origin');
  if (origin && allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Vary', 'Origin');
  }
  res.header(
    'Access-Control-Allow-Headers',
    'Origin, X-Requested-With, Content-Type, Accept, Authorization',
  );
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.get('/travel.html', (req, res) => res.redirect(302, '/travel'));
app.use(express.static(path.join(__dirname, 'app_server', 'public')));

app.use('/api', apiRouter);
app.use('/', indexRouter);
app.use(errorHandler);

module.exports = app;
