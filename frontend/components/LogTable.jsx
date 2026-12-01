'use client';

import config from '../global';

function formatTimestamp(isoString) {
  if (!isoString) {
    return '-';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString();
}

export default function LogTable({
  logs,
  jobs,
  loading,
  error,
  jobFilter,
  statusFilter,
  autoRefresh,
  isClearing,
  onJobFilterChange,
  onStatusFilterChange,
  onToggleAutoRefresh,
  onRefresh,
  onClearLogs,
}) {
  const jobOptionsMap = new Map();
  for (const job of jobs) {
    jobOptionsMap.set(job.id, job.name);
  }
  for (const log of logs) {
    if (log.jobId && !jobOptionsMap.has(log.jobId)) {
      jobOptionsMap.set(log.jobId, `${log.jobName || log.jobId} (deleted)`);
    }
  }
  const jobOptions = Array.from(jobOptionsMap.entries());
  const refreshSeconds = Math.round(config.logRefreshIntervalMs / 1000);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Execution & Activity Logs ({logs.length})</h2>
          <p className="muted">
            Newest entries first. Auto-refreshes every {refreshSeconds} seconds.
          </p>
        </div>

        <div className="log-toolbar">
          <select
            aria-label="Filter logs by job"
            value={jobFilter}
            onChange={(e) => onJobFilterChange(e.target.value)}
          >
            <option value="">All Jobs</option>
            {jobOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter logs by status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>

          <label className="checkbox-label compact-checkbox">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => onToggleAutoRefresh(e.target.checked)}
            />
            <span>Auto-refresh ({refreshSeconds}s)</span>
          </label>

          <button type="button" className="btn btn-small btn-secondary" onClick={onRefresh}>
            Refresh
          </button>

          <button
            type="button"
            className="btn btn-small btn-danger"
            onClick={onClearLogs}
            disabled={isClearing}
          >
            {isClearing ? 'Clearing...' : 'Clear Logs'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-small btn-secondary" onClick={onRefresh}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="state-box">Loading logs...</div>
      ) : logs.length === 0 ? (
        <div className="state-box">
          No logs match the current filter. Trigger a job or wait for a scheduled run.
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Event</th>
                <th>Job</th>
                <th>Status</th>
                <th>HTTP</th>
                <th>Duration</th>
                <th>Response / Error</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td data-label="Timestamp" className="nowrap">
                    {formatTimestamp(log.timestamp)}
                  </td>
                  <td data-label="Event">
                    <span className="badge badge-neutral">{log.event}</span>
                  </td>
                  <td data-label="Job">
                    <div className="job-name-cell">{log.jobName || log.jobId}</div>
                  </td>
                  <td data-label="Status">
                    <span className={`badge badge-${log.status}`}>{log.status}</span>
                  </td>
                  <td data-label="HTTP" className="nowrap">
                    {log.httpStatus ?? '-'}
                  </td>
                  <td data-label="Duration" className="nowrap">
                    {typeof log.durationMs === 'number' ? `${log.durationMs} ms` : '-'}
                  </td>
                  <td data-label="Response / Error">
                    {log.error && <div className="log-error">{log.error}</div>}
                    {log.responsePreview ? (
                      <pre className="log-preview">{log.responsePreview}</pre>
                    ) : (
                      !log.error && <span className="muted">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
