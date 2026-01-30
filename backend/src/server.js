require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Import routes
const authRoutes = require('./routes/auth');
const requestRoutes = require('./routes/requests');
const adminRoutes = require('./routes/admin');

// Initialize database (creates tables if they don't exist)
require('./models/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║  Listing Spotlight Pricing - Exceptions Prototype     ║
║                                                        ║
║  Server running on http://localhost:${PORT}            ║
║  Environment: ${process.env.NODE_ENV || 'development'}                      ║
║                                                        ║
║  API Endpoints:                                        ║
║  - POST /api/auth/login                                ║
║  - POST /api/auth/register                             ║
║  - POST /api/requests                                  ║
║  - GET  /api/requests                                  ║
║  - PUT  /api/requests/:id/approve                      ║
║  - PUT  /api/requests/:id/deny                         ║
║  - GET  /api/admin/budget                              ║
║  - GET  /api/admin/stats                               ║
╚════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
