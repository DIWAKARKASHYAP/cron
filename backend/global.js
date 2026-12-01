const path = require('path');

const config = {
  port: 5000,
  corsOrigins: [
    'http://localhost:3000',
    'https://custom-cron-frontend.vercel.app',
  ],
  dataFilePath: path.join(__dirname, 'data.json'),
  logFilePath: path.join(__dirname, 'log.json'),
  cronExpression: '* * * * *',
  requestTimeoutMs: 10000,
  maxLogs: 1000,
  defaultTimezone: 'Asia/Kolkata',
  allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  maxResponsePreviewLength: 500,
};

module.exports = config;
