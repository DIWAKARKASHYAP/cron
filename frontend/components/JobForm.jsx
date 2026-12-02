'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Clock, Globe, Save, Sparkles, X } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Switch } from './ui/switch';
import { Textarea } from './ui/textarea';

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
    <Card className="border-border/80">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-blue-400" />
            {editingJob ? `Edit Job: ${editingJob.name}` : 'Create Scheduled API Job'}
          </CardTitle>
          <CardDescription>
            Jobs run daily at the selected time in their configured timezone on the backend.
          </CardDescription>
        </div>

        {editingJob && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancelEdit}
            disabled={isSubmitting}
          >
            <X className="h-4 w-4" />
            Cancel Edit
          </Button>
        )}
      </CardHeader>

      <CardContent>
        {validationError && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{validationError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="job-name">Job Name</Label>
              <Input
                id="job-name"
                type="text"
                placeholder="e.g. Daily Health Check"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="job-method">HTTP Method</Label>
              <Select
                value={form.method}
                onValueChange={(value) => handleChange('method', value)}
              >
                <SelectTrigger id="job-method">
                  <SelectValue placeholder="Select HTTP method" />
                </SelectTrigger>
                <SelectContent>
                  {HTTP_METHODS.map((method) => (
                    <SelectItem key={method} value={method}>
                      {method}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="job-url">API Endpoint URL</Label>
              <Input
                id="job-url"
                type="url"
                placeholder="https://jsonplaceholder.typicode.com/posts/1"
                value={form.url}
                onChange={(e) => handleChange('url', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="job-time">Daily Time (24h)</Label>
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1">
                  <Input
                    id="job-time"
                    type="time"
                    step="60"
                    value={form.time}
                    onChange={(e) => handleChange('time', e.target.value)}
                    required
                  />
                </div>
                <div className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-3 font-mono text-sm text-foreground">
                  <Clock className="h-3.5 w-3.5 text-blue-400" />
                  <span>{form.time || '--:--'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="job-timezone">Timezone</Label>
              <div className="relative">
                <Globe className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="job-timezone"
                  type="text"
                  list="timezone-options"
                  className="pl-9"
                  value={form.timezone}
                  onChange={(e) => handleChange('timezone', e.target.value)}
                  placeholder={DEFAULT_TIMEZONE}
                  required
                />
              </div>
              <datalist id="timezone-options">
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz} />
                ))}
              </datalist>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border/70 bg-background/40 px-4 py-3 md:col-span-2">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">Schedule Enabled</p>
                <p className="text-xs text-muted-foreground">
                  When active, the backend cron runner triggers this endpoint daily.
                </p>
              </div>
              <Switch
                id="job-enabled"
                aria-label="Enable schedule"
                checked={form.enabled}
                onCheckedChange={(checked) => handleChange('enabled', checked)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="job-headers">Headers (JSON Object)</Label>
              <Textarea
                id="job-headers"
                rows={4}
                spellCheck={false}
                value={form.headersText}
                onChange={(e) => handleChange('headersText', e.target.value)}
                placeholder='{"Accept": "application/json"}'
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="job-body">Request Body (JSON, optional)</Label>
              <Textarea
                id="job-body"
                rows={4}
                spellCheck={false}
                value={form.bodyText}
                onChange={(e) => handleChange('bodyText', e.target.value)}
                placeholder='{"key": "value"}'
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border/60 pt-4">
            {editingJob && (
              <Button
                type="button"
                variant="ghost"
                onClick={onCancelEdit}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
            )}
            <Button type="submit" size="lg" disabled={isSubmitting}>
              <Save className="h-4 w-4" />
              {isSubmitting ? 'Saving...' : editingJob ? 'Update Scheduled Job' : 'Create Scheduled Job'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
