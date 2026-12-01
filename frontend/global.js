const config = {
  backendUrl: 'http://163.245.213.199:5000',
  endpoints: {
    jobs: '/api/jobs',
    jobById: (id) => `/api/jobs/${encodeURIComponent(id)}`,
    runJob: (id) => `/api/jobs/${encodeURIComponent(id)}/run`,
    logs: '/api/logs',
  },
  logRefreshIntervalMs: 10000,
  defaultTimezone: 'Asia/Kolkata',
  httpMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  commonTimezones: [
    'Asia/Kolkata',
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Berlin',
    'Asia/Dubai',
    'Asia/Singapore',
    'Asia/Tokyo',
    'Australia/Sydney',
  ],
};

export default config;
