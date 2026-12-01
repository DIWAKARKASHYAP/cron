const fileHelper = require('../utils/fileHelper');

async function listLogs(req, res, next) {
  try {
    const { jobId, status } = req.query;
    let logs = await fileHelper.getAllLogs();

    if (jobId && typeof jobId === 'string') {
      logs = logs.filter((entry) => entry.jobId === jobId);
    }

    if (status && typeof status === 'string') {
      logs = logs.filter((entry) => entry.status === status);
    }

    res.json(logs);
  } catch (err) {
    next(err);
  }
}

async function clearLogs(req, res, next) {
  try {
    await fileHelper.clearLogs();
    res.json({ message: 'Logs cleared successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listLogs,
  clearLogs,
};
