const crypto = require('crypto');
const fileHelper = require('../utils/fileHelper');
const { validateJobInput } = require('../utils/validation');
const { executeJob } = require('../scheduler/cronScheduler');

async function recordLifecycleLog(event, job) {
  await fileHelper.appendLog({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    event,
    jobId: job.id,
    jobName: job.name,
    status: 'success',
    httpStatus: null,
    durationMs: 0,
    responsePreview: '',
    error: null,
  });
}

async function listJobs(req, res, next) {
  try {
    const jobs = await fileHelper.getAllJobs();
    res.json(jobs);
  } catch (err) {
    next(err);
  }
}

async function getJob(req, res, next) {
  try {
    const job = await fileHelper.getJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    return res.json(job);
  } catch (err) {
    return next(err);
  }
}

async function createJob(req, res, next) {
  try {
    const validation = validateJobInput(req.body, { isUpdate: false });
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.errors[0],
        errors: validation.errors,
      });
    }

    const now = new Date().toISOString();
    const newJob = {
      id: crypto.randomUUID(),
      name: validation.data.name,
      url: validation.data.url,
      method: validation.data.method,
      headers: validation.data.headers,
      body: validation.data.body,
      time: validation.data.time,
      timezone: validation.data.timezone,
      enabled: validation.data.enabled,
      lastRunAt: null,
      lastStatus: null,
      createdAt: now,
      updatedAt: now,
    };

    await fileHelper.createJob(newJob);
    await recordLifecycleLog('created', newJob);
    return res.status(201).json(newJob);
  } catch (err) {
    return next(err);
  }
}

async function updateJob(req, res, next) {
  try {
    const validation = validateJobInput(req.body, { isUpdate: true });
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.errors[0],
        errors: validation.errors,
      });
    }

    const updated = await fileHelper.updateJob(req.params.id, (existing) => ({
      ...existing,
      ...validation.data,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated) {
      return res.status(404).json({ error: 'Job not found.' });
    }

    await recordLifecycleLog('updated', updated);
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
}

async function deleteJob(req, res, next) {
  try {
    const deleted = await fileHelper.deleteJob(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Job not found.' });
    }

    await recordLifecycleLog('deleted', deleted);
    return res.json({ message: 'Job deleted successfully.', id: deleted.id });
  } catch (err) {
    return next(err);
  }
}

async function runJobNow(req, res, next) {
  try {
    const job = await fileHelper.getJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found.' });
    }

    const result = await executeJob(job);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  runJobNow,
};
