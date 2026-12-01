const express = require('express');
const cors = require('cors');
const config = require('./global');
const fileHelper = require('./utils/fileHelper');
const jobRoutes = require('./routes/jobRoutes');
const logRoutes = require('./routes/logRoutes');
const { startScheduler } = require('./scheduler/cronScheduler');

const app = express();

const allowedOrigins = new Set(
  config.corsOrigins.map((origin) => origin.replace(/\/+$/, ''))
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
        return callback(null, true);
      }
      const corsError = new Error('Origin not allowed by CORS');
      corsError.statusCode = 403;
      return callback(corsError);
    },
  })
);

app.use(express.json({ limit: '1mb' }));

app.use('/api/jobs', jobRoutes);
app.use('/api/logs', logRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  const statusCode = err && err.statusCode ? err.statusCode : 500;
  return res.status(statusCode).json({
    error: (err && err.message) || 'Internal server error.',
  });
});

async function startServer() {
  await fileHelper.initializeStorage();
  startScheduler();

  app.listen(config.port, () => {
    console.log(`API Cron Scheduler backend running on http://localhost:${config.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
