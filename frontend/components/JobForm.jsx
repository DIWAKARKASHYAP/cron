'use client';

import { useEffect, useState } from 'react';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DEFAULT_TIMEZONE = 'Asia/Kolkata';
const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const COMMON_TIMEZONES = [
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
];

function getEmptyFormState() {
  return {
    name: '',
    url: '',
    method: HTTP_METHODS[0],
    time: '09:00',
    timezone: DEFAULT_TIMEZONE,
    headersText: '{}',
    bodyText: '',
    enabled: true,
  };
}

function formatHeadersForInput(headers) {
  if (!headers || typeof headers !== 'object' || Object.keys(headers).length === 0) {
    return '{}';
  }
  return JSON.stringify(headers, null, 2);
}

function formatBodyForInput(body) {
  if (body === null || body === undefined) {
    return '';
  }
  return JSON.stringify(body, null, 2);
}

export default function JobForm({ editingJob, onSave, onCancelEdit, isSubmitting }) {
  const [form, setForm] = useState(getEmptyFormState);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (editingJob) {
      setForm({
        name: editingJob.name || '',
        url: editingJob.url || '',
        method: editingJob.method || HTTP_METHODS[0],
        time: editingJob.time || '09:00',
        timezone: editingJob.timezone || DEFAULT_TIMEZONE,
        headersText: formatHeadersForInput(editingJob.headers),
        bodyText: formatBodyForInput(editingJob.body),
        enabled: Boolean(editingJob.enabled),
      });
      setValidationError('');
    } else {
      setForm(getEmptyFormState());
      setValidationError('');
    }
  }, [editingJob]);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (validationError) {
      setValidationError('');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setValidationError('');

    const trimmedName = form.name.trim();
    const trimmedUrl = form.url.trim();
    const trimmedTime = form.time.trim();
    const trimmedTimezone = form.timezone.trim() || DEFAULT_TIMEZONE;

    if (!trimmedName) {
      setValidationError('Job name is required.');
      return;
    }

    try {
      const parsedUrl = new URL(trimmedUrl);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        setValidationError('URL must use http or https.');
        return;
      }
    } catch {
      setValidationError('Please enter a valid API URL (e.g. https://api.example.com/hook).');
      return;
    }

    if (!TIME_PATTERN.test(trimmedTime)) {
      setValidationError('Please select a valid 24-hour time (HH:mm).');
      return;
    }

    try {
      Intl.DateTimeFormat(undefined, { timeZone: trimmedTimezone });
    } catch {
      setValidationError('Please enter a valid IANA timezone (e.g. Asia/Kolkata).');
      return;
    }

    let parsedHeaders = {};
    const rawHeaders = form.headersText.trim();
    if (rawHeaders) {
      try {
        parsedHeaders = JSON.parse(rawHeaders);
        if (typeof parsedHeaders !== 'object' || parsedHeaders === null || Array.isArray(parsedHeaders)) {
          setValidationError('Headers must be a valid JSON object.');
          return;
        }
      } catch {
        setValidationError('Headers must be valid JSON.');
        return;
      }
    }

    let parsedBody = null;
    const rawBody = form.bodyText.trim();
    if (rawBody) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        setValidationError('Body must be valid JSON.');
        return;
      }
    }

    const payload = {
      name: trimmedName,
      url: trimmedUrl,
      method: form.method,
      time: trimmedTime,
      timezone: trimmedTimezone,
      headers: parsedHeaders,
      body: parsedBody,
      enabled: form.enabled,
    };

    const succeeded = await onSave(payload);
    if (succeeded && !editingJob) {
      setForm(getEmptyFormState());
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>{editingJob ? `Edit Job: ${editingJob.name}` : 'Schedule New API Job'}</h2>
          <p className="muted">
            Jobs run daily at the selected time in their configured timezone on the backend.
          </p>
        </div>
        {editingJob && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancelEdit}
            disabled={isSubmitting}
          >
            Cancel Edit
          </button>
        )}
      </div>

      {validationError && (
        <div className="alert alert-error" role="alert">
          {validationError}
        </div>
      )}

      <form className="job-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="job-name">Job Name</label>
            <input
              id="job-name"
              type="text"
              placeholder="e.g. Daily Health Check"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="job-method">HTTP Method</label>
            <select
              id="job-method"
              value={form.method}
              onChange={(e) => handleChange('method', e.target.value)}
            >
              {HTTP_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field form-field-wide">
            <label htmlFor="job-url">API Endpoint URL</label>
            <input
              id="job-url"
              type="url"
              placeholder="https://jsonplaceholder.typicode.com/posts/1"
              value={form.url}
              onChange={(e) => handleChange('url', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="job-time">Daily Time (24h)</label>
            <div className="time-input-row">
              <input
                id="job-time"
                type="time"
                step="60"
                value={form.time}
                onChange={(e) => handleChange('time', e.target.value)}
                required
              />
              <span className="time-chip">{form.time || '--:--'}</span>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="job-timezone">Timezone</label>
            <input
              id="job-timezone"
              type="text"
              list="timezone-options"
              value={form.timezone}
              onChange={(e) => handleChange('timezone', e.target.value)}
              placeholder={DEFAULT_TIMEZONE}
              required
            />
            <datalist id="timezone-options">
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz} />
              ))}
            </datalist>
          </div>

          <div className="form-field form-field-checkbox">
            <label className="checkbox-label" htmlFor="job-enabled">
              <input
                id="job-enabled"
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => handleChange('enabled', e.target.checked)}
              />
              <span>Enabled (active in daily cron schedule)</span>
            </label>
          </div>

          <div className="form-field">
            <label htmlFor="job-headers">Headers (JSON Object)</label>
            <textarea
              id="job-headers"
              rows={4}
              spellCheck={false}
              value={form.headersText}
              onChange={(e) => handleChange('headersText', e.target.value)}
              placeholder='{"Accept": "application/json"}'
            />
          </div>

          <div className="form-field">
            <label htmlFor="job-body">Request Body (JSON, optional)</label>
            <textarea
              id="job-body"
              rows={4}
              spellCheck={false}
              value={form.bodyText}
              onChange={(e) => handleChange('bodyText', e.target.value)}
              placeholder='{"key": "value"}'
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : editingJob ? 'Update Job' : 'Create Scheduled Job'}
          </button>
        </div>
      </form>
    </section>
  );
}
