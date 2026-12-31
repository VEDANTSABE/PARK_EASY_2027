require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { connectDatabase } = require('./config/db');
const { seedIfEmpty } = require('./seed/seedData');
const { uploadBase } = require('./middleware/upload');

const authRoutes = require('./routes/auth');
const listingRoutes = require('./routes/listings');
const bookingRoutes = require('./routes/bookings');
const paymentRoutes = require('./routes/payments');
const ownerRoutes = require('./routes/owners');
const reviewRoutes = require('./routes/reviews');
const notificationRoutes = require('./routes/notifications');
const supportRoutes = require('./routes/support');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Serve uploaded photos, verification documents, and seeded SVGs
app.use('/uploads', express.static(uploadBase));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'SmartPark API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/owners', ownerRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/admin', adminRoutes);

// Serve production frontend if built
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (require('fs').existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global error handler (including multer file errors)
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err.message);
  if (err.name === 'MulterError' || err.message?.includes('Only ')) {
    return res.status(400).json({ error: err.message });
  }
  res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error.' });
});

async function startServer() {
  try {
    await connectDatabase();
    await seedIfEmpty();
    app.listen(PORT, () => {
      console.log(`[SmartPark API] Running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[SmartPark API] Failed to start:', err);
    process.exit(1);
  }
}

startServer();
