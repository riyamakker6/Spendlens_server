require('dotenv').config({
  path: require('path').join(__dirname, '.env'),
});

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const subscriptionRoutes = require('./routes/subscriptions');
const reminderRoutes = require('./routes/reminders');
const budgetRoutes = require('./routes/budget');
const { isProductionEnv, getSessionCookieOptions } = require('./utils/sessionConfig');

const app = express();
const PORT = process.env.PORT || 5000;

if (!process.env.MONGODB_URI) {
  console.error('ERROR: MONGODB_URI is missing from server/.env');
  process.exit(1);
}

if (!process.env.SESSION_SECRET) {
  console.error('ERROR: SESSION_SECRET is missing from server/.env');
  process.exit(1);
}

if (isProductionEnv()) {
  app.set('trust proxy', 1);
}

app.use(express.json({ limit: '3mb' }));

const envOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...envOrigins,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'https://spendlens.netlify.app',
    'https://spendlenns.netlify.app',
  ])
);

app.use(
  cors({
    origin: function (origin, callback) {
      const normalized = origin ? origin.replace(/\/+$/, '') : origin;
      if (!normalized || allowedOrigins.includes(normalized)) {
        callback(null, true);
      } else {
        const err = new Error('Not allowed by CORS');
        err.status = 403;
        callback(err);
      }
    },
    credentials: true,
  })
);

app.use(
  session({
    name: 'spendlens.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      ttl: 24 * 60 * 60,
      autoRemove: 'native',
    }),
    cookie: getSessionCookieOptions(),
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/budget', budgetRoutes);

app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'unavailable',
    database: databaseConnected ? 'connected' : 'disconnected',
  });
});

app.use('/api', (req, res) => {
  res.status(404).json({
    message: 'API endpoint not found',
  });
});

app.use((err, req, res, next) => {
  console.error('Request error:', err.message);

  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || 500;
  res.status(status).json({
    message: status === 403 ? err.message : 'Internal server error',
  });
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log('MongoDB connected successfully');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`SpendLens server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
}

startServer();
