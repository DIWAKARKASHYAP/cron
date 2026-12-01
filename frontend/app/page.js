'use client';

import { useCallback, useEffect, useState } from 'react';
import config from '../global';
import {
  clearLogs,
  createJob,
  deleteJob,
  fetchJobs,
  fetchLogs,
  runJobNow,
  updateJob,
} from '../lib/api';
import JobForm from '../components/JobForm';
import JobTable from '../components/JobTable';
import LogTable from '../components/LogTable';

export default function HomePage() {
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');

  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');

  const [editingJob, setEditingJob] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [runningJobIds, setRunningJobIds] = useState([]);
  const [togglingJobIds, setTogglingJobIds] = useState([]);
  const [deletingJobIds, setDeletingJobIds] = useState([]);
  const [isClearingLogs, setIsClearingLogs] = useState(false);

  const [jobFilter, setJobFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [banner, setBanner] = useState(null);

  const loadJobs = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setJobsLoading(true);
    }
    setJobsError('');
    try {
      const data = await fetchJobs();
      setJobs(Array.isArray(data) ? data : []);
    } catch (err) {
      setJobsError(err.message || 'Failed to load scheduled jobs.');
    } finally {
      if (!silent) {
        setJobsLoading(false);
      }
    }
  }, []);

  const loadLogs = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLogsLoading(true);
      }
      setLogsError('');
      try {
        const data = await fetchLogs({ jobId: jobFilter, status: statusFilter });
        setLogs(Array.isArray(data) ? data : []);
      } catch (err) {
        setLogsError(err.message || 'Failed to load logs.');
      } finally {
        if (!silent) {
          setLogsLoading(false);
        }
      }
    },
    [jobFilter, statusFilter]
  );

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    if (!autoRefresh) {
      return undefined;
    }

    const timerId = setInterval(() => {
      void loadLogs({ silent: true });
      void loadJobs({ silent: true });
    }, config.logRefreshIntervalMs);

    return () => clearInterval(timerId);
  }, [autoRefresh, loadJobs, loadLogs]);

  async function handleSaveJob(payload) {
    setIsSaving(true);
    setBanner(null);
    try {
      if (editingJob) {
        await updateJob(editingJob.id, payload);
        setBanner({ type: 'success', text: `Updated job "${payload.name}".` });
        setEditingJob(null);
      } else {
        await createJob(payload);
        setBanner({ type: 'success', text: `Created scheduled job "${payload.name}".` });
      }
      await Promise.all([loadJobs({ silent: true }), loadLogs({ silent: true })]);
      return true;
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Failed to save job.' });
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleEnabled(job) {
    setTogglingJobIds((prev) => [...prev, job.id]);
    setBanner(null);
    try {
      const updated = await updateJob(job.id, { enabled: !job.enabled });
      setJobs((prev) => prev.map((item) => (item.id === job.id ? updated : item)));
      await loadLogs({ silent: true });
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Failed to update job status.' });
    } finally {
      setTogglingJobIds((prev) => prev.filter((id) => id !== job.id));
    }
  }

  async function handleDeleteJob(job) {
    const confirmed = window.confirm(`Delete scheduled job "${job.name}"?`);
    if (!confirmed) {
      return;
    }

    setDeletingJobIds((prev) => [...prev, job.id]);
    setBanner(null);
    try {
      await deleteJob(job.id);
      if (editingJob && editingJob.id === job.id) {
        setEditingJob(null);
      }
      setBanner({ type: 'success', text: `Deleted job "${job.name}".` });
      await Promise.all([loadJobs({ silent: true }), loadLogs({ silent: true })]);
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Failed to delete job.' });
    } finally {
      setDeletingJobIds((prev) => prev.filter((id) => id !== job.id));
    }
  }

  async function handleRunNow(job) {
    setRunningJobIds((prev) => [...prev, job.id]);
    setBanner(null);
    try {
      const result = await runJobNow(job.id);
      const log = result && result.log;
      setBanner({
        type: log && log.status === 'success' ? 'success' : 'error',
        text:
          log && log.status === 'success'
            ? `"${job.name}" executed (HTTP ${log.httpStatus}, ${log.durationMs}ms).`
            : `"${job.name}" failed: ${(log && log.error) || 'Request failed'}.`,
      });
      await Promise.all([loadJobs({ silent: true }), loadLogs({ silent: true })]);
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Failed to run job.' });
    } finally {
      setRunningJobIds((prev) => prev.filter((id) => id !== job.id));
    }
  }

  async function handleClearLogs() {
    const confirmed = window.confirm('Clear all recorded logs?');
    if (!confirmed) {
      return;
    }

    setIsClearingLogs(true);
    setBanner(null);
    try {
      await clearLogs();
      setLogs([]);
      setBanner({ type: 'success', text: 'All logs cleared.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Failed to clear logs.' });
    } finally {
      setIsClearingLogs(false);
    }
  }

  return (
    <main className="page-container">
      <header className="page-header">
        <div>
          <h1>API Cron Scheduler</h1>
          <p className="muted">
            Configure daily HTTP requests on the backend scheduler and monitor live execution logs.
          </p>
        </div>
        <div className="header-meta">
          <span className="pill">Default TZ: {config.defaultTimezone}</span>
          <span className="pill">Backend: {config.backendUrl}</span>
        </div>
      </header>

      {banner && (
        <div
          className={`alert ${banner.type === 'error' ? 'alert-error' : 'alert-success'}`}
          role="status"
        >
          <span>{banner.text}</span>
          <button
            type="button"
            className="btn btn-small btn-secondary"
            onClick={() => setBanner(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="stack">
        <JobForm
          editingJob={editingJob}
          onSave={handleSaveJob}
          onCancelEdit={() => setEditingJob(null)}
          isSubmitting={isSaving}
        />

        <JobTable
          jobs={jobs}
          loading={jobsLoading}
          error={jobsError}
          runningJobIds={runningJobIds}
          togglingJobIds={togglingJobIds}
          deletingJobIds={deletingJobIds}
          onEdit={(job) => {
            setEditingJob(job);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDelete={handleDeleteJob}
          onRunNow={handleRunNow}
          onToggleEnabled={handleToggleEnabled}
          onRetry={() => void loadJobs()}
        />

        <LogTable
          logs={logs}
          jobs={jobs}
          loading={logsLoading}
          error={logsError}
          jobFilter={jobFilter}
          statusFilter={statusFilter}
          autoRefresh={autoRefresh}
          isClearing={isClearingLogs}
          onJobFilterChange={setJobFilter}
          onStatusFilterChange={setStatusFilter}
          onToggleAutoRefresh={setAutoRefresh}
          onRefresh={() => void loadLogs()}
          onClearLogs={handleClearLogs}
        />
      </div>
    </main>
  );
}
