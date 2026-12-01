const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const config = require('../global');

// Per-file promise queue so reads-modify-writes and atomic renames are serialized.
const fileQueues = new Map();

function enqueue(filePath, operation) {
  const previous = fileQueues.get(filePath) || Promise.resolve();
  const next = previous.then(operation, operation);
  const cleanup = next.finally(() => {
    if (fileQueues.get(filePath) === cleanup) {
      fileQueues.delete(filePath);
    }
  });
  fileQueues.set(filePath, cleanup);
  return next;
}

async function ensureFileExists(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await atomicWriteJson(filePath, []);
    } else {
      throw error;
    }
  }
}

async function atomicWriteJson(filePath, data) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  const serialized = JSON.stringify(data, null, 2) + '\n';

  try {
    await fs.writeFile(tempPath, serialized, 'utf8');
    await fs.rename(tempPath, filePath);
  } catch (error) {
    try {
      await fs.unlink(tempPath);
    } catch {
      // Ignore cleanup errors for temporary file.
    }
    throw error;
  }
}

async function readJsonArrayUnsafe(filePath) {
  await ensureFileExists(filePath);
  const raw = await fs.readFile(filePath, 'utf8');
  if (!raw.trim()) {
    return [];
  }
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`Expected JSON array in ${path.basename(filePath)}`);
  }
  return parsed;
}

async function initializeStorage() {
  await enqueue(config.dataFilePath, () => ensureFileExists(config.dataFilePath));
  await enqueue(config.logFilePath, () => ensureFileExists(config.logFilePath));
}

async function getAllJobs() {
  return enqueue(config.dataFilePath, () => readJsonArrayUnsafe(config.dataFilePath));
}

async function getJobById(id) {
  const jobs = await getAllJobs();
  return jobs.find((job) => job.id === id) || null;
}

async function createJob(jobData) {
  return enqueue(config.dataFilePath, async () => {
    const jobs = await readJsonArrayUnsafe(config.dataFilePath);
    jobs.push(jobData);
    await atomicWriteJson(config.dataFilePath, jobs);
    return jobData;
  });
}

async function updateJob(id, updater) {
  return enqueue(config.dataFilePath, async () => {
    const jobs = await readJsonArrayUnsafe(config.dataFilePath);
    const index = jobs.findIndex((job) => job.id === id);
    if (index === -1) {
      return null;
    }
    const existing = jobs[index];
    const updated = typeof updater === 'function' ? updater(existing) : { ...existing, ...updater };
    jobs[index] = updated;
    await atomicWriteJson(config.dataFilePath, jobs);
    return updated;
  });
}

async function deleteJob(id) {
  return enqueue(config.dataFilePath, async () => {
    const jobs = await readJsonArrayUnsafe(config.dataFilePath);
    const index = jobs.findIndex((job) => job.id === id);
    if (index === -1) {
      return null;
    }
    const [removed] = jobs.splice(index, 1);
    await atomicWriteJson(config.dataFilePath, jobs);
    return removed;
  });
}

async function getAllLogs() {
  return enqueue(config.logFilePath, () => readJsonArrayUnsafe(config.logFilePath));
}

async function appendLog(logEntry) {
  return enqueue(config.logFilePath, async () => {
    const logs = await readJsonArrayUnsafe(config.logFilePath);
    logs.unshift(logEntry);
    const trimmed = logs.slice(0, config.maxLogs);
    await atomicWriteJson(config.logFilePath, trimmed);
    return logEntry;
  });
}

async function clearLogs() {
  return enqueue(config.logFilePath, async () => {
    await ensureFileExists(config.logFilePath);
    await atomicWriteJson(config.logFilePath, []);
  });
}

module.exports = {
  initializeStorage,
  getAllJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  getAllLogs,
  appendLog,
  clearLogs,
};
