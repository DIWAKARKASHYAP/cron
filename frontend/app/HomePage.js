'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ListChecks,
  PlusCircle,
  ScrollText,
  X,
} from 'lucide-react';
import backendUrl from '../global';
import JobForm from '../components/JobForm';
import JobTable from '../components/JobTable';
import LogTable from '../components/LogTable';
import {
  AnimatedCounter,
  LivePulseDot,
  MovingBorderBox,
  ShimmerPill,
} from '../components/ui/aceternity-effects';
import { AnimatedTabs } from '../components/ui/animated-tabs';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { AmbientBackdrop, SpotlightCard } from '../components/ui/spotlight-card';

const LOG_REFRESH_INTERVAL_MS = 10000;
const DEFAULT_TIMEZONE = 'Asia/Kolkata';

export default function HomePageClient() {
  const [activeTab, setActiveTab] = useState('create');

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

  const requestApi = useCallback(async (path, options = {}) => {
    const response = await fetch(`${backendUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      cache: 'no-store',
    });

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { error: text };
      }
    }

    if (!response.ok) {
      const message =
        (data && (data.error || (Array.isArray(data.errors) && data.errors[0]))) ||
        `Request failed with status ${response.status}`;
      throw new Error(message);
    }

    return data;
  }, []);

  const loadJobs = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setJobsLoading(true);
      }
      setJobsError('');
      try {
        const data = await requestApi('/api/jobs');
        setJobs(Array.isArray(data) ? data : []);
      } catch (err) {
        setJobsError(err.message || 'Failed to load scheduled jobs.');
      } finally {
        if (!silent) {
          setJobsLoading(false);
        }
      }
    },
    [requestApi]
  );

  const loadLogs = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLogsLoading(true);
      }
      setLogsError('');
      try {
        const params = new URLSearchParams();
        if (jobFilter) {
          params.set('jobId', jobFilter);
        }
        if (statusFilter) {
          params.set('status', statusFilter);
        }
        const query = params.toString();
        const path = query ? `/api/logs?${query}` : '/api/logs';
        const data = await requestApi(path);
        setLogs(Array.isArray(data) ? data : []);
      } catch (err) {
        setLogsError(err.message || 'Failed to load logs.');
      } finally {
        if (!silent) {
          setLogsLoading(false);
        }
      }
    },
    [jobFilter, statusFilter, requestApi]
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
    }, LOG_REFRESH_INTERVAL_MS);

    return () => clearInterval(timerId);
  }, [autoRefresh, loadJobs, loadLogs]);

  async function handleSaveJob(payload) {
    setIsSaving(true);
    setBanner(null);
    try {
      if (editingJob) {
        await requestApi(`/api/jobs/${encodeURIComponent(editingJob.id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'success', text: `Updated job "${payload.name}".` });
        setEditingJob(null);
      } else {
        await requestApi('/api/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'success', text: `Created scheduled job "${payload.name}".` });
      }
      await Promise.all([loadJobs({ silent: true }), loadLogs({ silent: true })]);
      setActiveTab('jobs');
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
      const updated = await requestApi(`/api/jobs/${encodeURIComponent(job.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ enabled: !job.enabled }),
      });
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
      await requestApi(`/api/jobs/${encodeURIComponent(job.id)}`, { method: 'DELETE' });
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
      const result = await requestApi(`/api/jobs/${encodeURIComponent(job.id)}/run`, {
        method: 'POST',
      });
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
      await requestApi('/api/logs', { method: 'DELETE' });
      setLogs([]);
      setBanner({ type: 'success', text: 'All logs cleared.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Failed to clear logs.' });
    } finally {
      setIsClearingLogs(false);
    }
  }

  const activeJobsCount = jobs.filter((job) => job.enabled).length;
  const runLogs = logs.filter((log) => log.event === 'run');
  const successfulRuns = runLogs.filter((log) => log.status === 'success').length;

  const tabs = [
    {
      id: 'create',
      label: editingJob ? 'Edit Job' : 'Create',
      icon: PlusCircle,
    },
    {
      id: 'jobs',
      label: 'Jobs',
      icon: ListChecks,
      count: jobs.length,
    },
    {
      id: 'logs',
      label: 'Logs',
      icon: ScrollText,
      count: logs.length,
    },
  ];

  return (
    <div className="relative min-h-screen">
      <AmbientBackdrop />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="space-y-2">
            <ShimmerPill>
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Daily HTTP Cron Runner</span>
              <LivePulseDot active={activeJobsCount > 0} colorClass="bg-blue-400" />
            </ShimmerPill>
            <h1 className="bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
              API Cron Scheduler
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Schedule recurring daily API requests, manage active endpoints, and inspect real-time
              execution logs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="px-3 py-1 text-xs normal-case">
              Default TZ: {DEFAULT_TIMEZONE}
            </Badge>
            <Badge variant="outline" className="max-w-full truncate px-3 py-1 text-xs normal-case">
              API: {backendUrl}
            </Badge>
          </div>
        </motion.header>

        {/* Overview Spotlight Cards */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SpotlightCard delay={0.05}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Scheduled Jobs
              </span>
              <ListChecks className="h-4 w-4 text-blue-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">
                <AnimatedCounter value={jobs.length} />
              </span>
              <span className="text-xs text-muted-foreground">total configured</span>
            </div>
          </SpotlightCard>

          <SpotlightCard delay={0.12} spotlightColor="rgba(16, 185, 129, 0.18)">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Active Schedules
              </span>
              <div className="flex items-center gap-2">
                <LivePulseDot active={activeJobsCount > 0} />
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">
                <AnimatedCounter value={activeJobsCount} />
              </span>
              <span className="text-xs text-muted-foreground">
                of {jobs.length} enabled
              </span>
            </div>
          </SpotlightCard>

          <SpotlightCard delay={0.18} spotlightColor="rgba(139, 92, 246, 0.18)">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Recorded Runs
              </span>
              <Activity className="h-4 w-4 text-violet-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">
                <AnimatedCounter value={runLogs.length} />
              </span>
              <span className="text-xs text-muted-foreground">
                {successfulRuns} succeeded
              </span>
            </div>
          </SpotlightCard>
        </section>

        <AnimatePresence>
          {banner && (
            <motion.div
              key={banner.text}
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              role="status"
              className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                banner.type === 'error'
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {banner.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                )}
                <span>{banner.text}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setBanner(null)}
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3-Tab Navigation */}
        <div className="mb-6 flex justify-start">
          <AnimatedTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
        </div>

        <MovingBorderBox>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === 'create' && (
                <JobForm
                  editingJob={editingJob}
                  onSave={handleSaveJob}
                  onCancelEdit={() => {
                    setEditingJob(null);
                    setActiveTab('jobs');
                  }}
                  isSubmitting={isSaving}
                />
              )}

              {activeTab === 'jobs' && (
                <JobTable
                  jobs={jobs}
                  loading={jobsLoading}
                  error={jobsError}
                  runningJobIds={runningJobIds}
                  togglingJobIds={togglingJobIds}
                  deletingJobIds={deletingJobIds}
                  onEdit={(job) => {
                    setEditingJob(job);
                    setActiveTab('create');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onDelete={handleDeleteJob}
                  onRunNow={handleRunNow}
                  onToggleEnabled={handleToggleEnabled}
                  onRetry={() => void loadJobs()}
                  onGoToCreate={() => {
                    setEditingJob(null);
                    setActiveTab('create');
                  }}
                />
              )}

              {activeTab === 'logs' && (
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
              )}
            </motion.div>
          </AnimatePresence>
        </MovingBorderBox>
      </main>
    </div>
  );
}
