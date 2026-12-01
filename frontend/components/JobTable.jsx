'use client';

function formatTimestamp(isoString) {
  if (!isoString) {
    return 'Never';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString();
}

export default function JobTable({
  jobs,
  loading,
  error,
  runningJobIds,
  togglingJobIds,
  deletingJobIds,
  onEdit,
  onDelete,
  onRunNow,
  onToggleEnabled,
  onRetry,
}) {
  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Scheduled Jobs ({jobs.length})</h2>
          <p className="muted">Manage endpoints, toggle schedules, or trigger an immediate run.</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-small btn-secondary" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="state-box">Loading scheduled jobs...</div>
      ) : jobs.length === 0 ? (
        <div className="state-box">
          No scheduled jobs yet. Use the form above to schedule your first API call.
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>URL</th>
                <th>Method</th>
                <th>Schedule</th>
                <th>Enabled</th>
                <th>Last Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const isRunning = runningJobIds.includes(job.id);
                const isToggling = togglingJobIds.includes(job.id);
                const isDeleting = deletingJobIds.includes(job.id);

                return (
                  <tr key={job.id}>
                    <td data-label="Name">
                      <div className="job-name-cell">{job.name}</div>
                    </td>
                    <td data-label="URL">
                      <div className="url-cell" title={job.url}>
                        {job.url}
                      </div>
                    </td>
                    <td data-label="Method">
                      <span className={`badge badge-method method-${job.method.toLowerCase()}`}>
                        {job.method}
                      </span>
                    </td>
                    <td data-label="Schedule">
                      <div className="schedule-cell">
                        <strong>{job.time}</strong>
                        <span className="muted small-text">{job.timezone}</span>
                      </div>
                    </td>
                    <td data-label="Enabled">
                      <label className="switch" aria-label={`Toggle ${job.name}`}>
                        <input
                          type="checkbox"
                          checked={Boolean(job.enabled)}
                          disabled={isToggling}
                          onChange={() => onToggleEnabled(job)}
                        />
                        <span className="slider" />
                      </label>
                    </td>
                    <td data-label="Last Status">
                      <div className="status-cell">
                        {job.lastStatus ? (
                          <span className={`badge badge-${job.lastStatus}`}>
                            {job.lastStatus}
                          </span>
                        ) : (
                          <span className="badge badge-neutral">pending</span>
                        )}
                        <span className="muted small-text">{formatTimestamp(job.lastRunAt)}</span>
                      </div>
                    </td>
                    <td data-label="Actions">
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="btn btn-small btn-primary"
                          onClick={() => onRunNow(job)}
                          disabled={isRunning || isDeleting}
                        >
                          {isRunning ? 'Running...' : 'Run now'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => onEdit(job)}
                          disabled={isDeleting}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => onDelete(job)}
                          disabled={isDeleting || isRunning}
                        >
                          {isDeleting ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
