const crypto = require('crypto');
const cron = require('node-cron');
const config = require('../global');
const fileHelper = require('../utils/fileHelper');

const SENSITIVE_HEADER_KEY_PATTERN =
  /^(authorization|proxy-authorization|x-api-key|api-key|x-auth-token|cookie|set-cookie)$|secret|token|password|auth|key/i;

const lastTriggeredSlots = new Map();
let cronTask = null;

function sanitizeText(text, headers = {}) {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let sanitized = text;
  if (headers && typeof headers === 'object') {
    for (const [key, value] of Object.entries(headers)) {
      if (SENSITIVE_HEADER_KEY_PATTERN.test(key) && typeof value === 'string' && value.trim().length >= 4) {
        const trimmed = value.trim();
        sanitized = sanitized.split(trimmed).join('[REDACTED]');
        if (trimmed.toLowerCase().startsWith('bearer ')) {
          const tokenPart = trimmed.slice(7).trim();
          if (tokenPart.length >= 4) {
            sanitized = sanitized.split(tokenPart).join('[REDACTED]');
          }
        }
      }
    }
  }

  return sanitized.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]');
}

function getDateAndTimeInTimezone(timeZone, date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(date);
  const lookup = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = part.value;
    }
  }

  return {
    dateKey: `${lookup.year}-${lookup.month}-${lookup.day}`,
    timeKey: `${lookup.hour}:${lookup.minute}`,
  };
}

function buildFetchOptions(job, signal) {
  const headers = {};
  if (job.headers && typeof job.headers === 'object') {
    for (const [key, value] of Object.entries(job.headers)) {
      headers[key] = String(value);
    }
  }

  const options = {
    method: job.method,
    headers,
    signal,
  };

  if (job.method !== 'GET' && job.body !== null && job.body !== undefined) {
    const hasContentType = Object.keys(headers).some((k) => k.toLowerCase() === 'content-type');
    if (!hasContentType) {
      headers['Content-Type'] = 'application/json';
    }
    options.body = typeof job.body === 'string' ? job.body : JSON.stringify(job.body);
  }

  return options;
}

async function executeJob(job) {
  const startedAt = Date.now();
  const runTimestamp = new Date().toISOString();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeoutMs);

  let status = 'failed';
  let httpStatus = null;
  let responsePreview = '';
  let errorMessage = null;

  try {
    const fetchOptions = buildFetchOptions(job, controller.signal);
    const response = await fetch(job.url, fetchOptions);
    httpStatus = response.status;

    const rawText = await response.text();
    const cleanedPreview = sanitizeText(rawText, job.headers);
    responsePreview = cleanedPreview.slice(0, config.maxResponsePreviewLength);

    if (response.ok) {
      status = 'success';
    } else {
      status = 'failed';
      errorMessage = `HTTP ${response.status} ${response.statusText || ''}`.trim();
    }
  } catch (err) {
    status = 'failed';
    if (err && err.name === 'AbortError') {
      errorMessage = `Request timed out after ${config.requestTimeoutMs}ms`;
    } else {
      errorMessage = sanitizeText((err && err.message) || 'Unknown request error', job.headers);
    }
  } finally {
    clearTimeout(timeoutId);
  }

  const durationMs = Date.now() - startedAt;

  let updatedJob = {
    ...job,
    lastRunAt: runTimestamp,
    lastStatus: status,
  };

  try {
    const persisted = await fileHelper.updateJob(job.id, (existing) => ({
      ...existing,
      lastRunAt: runTimestamp,
      lastStatus: status,
    }));
    if (persisted) {
      updatedJob = persisted;
    }
  } catch (err) {
    console.error(`Failed to update job ${job.id} status after run:`, err.message);
  }

  const logEntry = {
    id: crypto.randomUUID(),
    timestamp: runTimestamp,
    event: 'run',
    jobId: job.id,
    jobName: job.name,
    status,
    httpStatus,
    durationMs,
    responsePreview,
    error: errorMessage,
  };

  try {
    await fileHelper.appendLog(logEntry);
  } catch (err) {
    console.error(`Failed to write run log for job ${job.id}:`, err.message);
  }

  return { job: updatedJob, log: logEntry };
}

async function runSchedulerTick() {
  try {
    const jobs = await fileHelper.getAllJobs();
    const activeIds = new Set(jobs.map((job) => job.id));

    for (const trackedId of lastTriggeredSlots.keys()) {
      if (!activeIds.has(trackedId)) {
        lastTriggeredSlots.delete(trackedId);
      }
    }

    const now = new Date();

    for (const job of jobs) {
      if (!job.enabled || !job.url || !job.time) {
        continue;
      }

      const tz = job.timezone || config.defaultTimezone;
      let dateKey;
      let timeKey;
      try {
        ({ dateKey, timeKey } = getDateAndTimeInTimezone(tz, now));
      } catch {
        continue;
      }

      if (timeKey !== job.time) {
        continue;
      }

      const slotKey = `${dateKey} ${timeKey}`;
      if (lastTriggeredSlots.get(job.id) === slotKey) {
        continue;
      }

      lastTriggeredSlots.set(job.id, slotKey);
      void executeJob(job);
    }
  } catch (err) {
    console.error('Scheduler tick error:', err.message);
  }
}

function startScheduler() {
  if (cronTask) {
    return cronTask;
  }

  cronTask = cron.schedule(config.cronExpression, () => {
    void runSchedulerTick();
  });

  return cronTask;
}

function stopScheduler() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
}

module.exports = {
  executeJob,
  runSchedulerTick,
  startScheduler,
  stopScheduler,
};
