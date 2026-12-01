import config from '../global';

async function request(path, options = {}) {
  const url = `${config.backendUrl}${path}`;
  const response = await fetch(url, {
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
}

export function fetchJobs() {
  return request(config.endpoints.jobs);
}

export function createJob(payload) {
  return request(config.endpoints.jobs, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateJob(id, payload) {
  return request(config.endpoints.jobById(id), {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteJob(id) {
  return request(config.endpoints.jobById(id), {
    method: 'DELETE',
  });
}

export function runJobNow(id) {
  return request(config.endpoints.runJob(id), {
    method: 'POST',
  });
}

export function fetchLogs({ jobId = '', status = '' } = {}) {
  const params = new URLSearchParams();
  if (jobId) {
    params.set('jobId', jobId);
  }
  if (status) {
    params.set('status', status);
  }
  const query = params.toString();
  const path = query ? `${config.endpoints.logs}?${query}` : config.endpoints.logs;
  return request(path);
}

export function clearLogs() {
  return request(config.endpoints.logs, {
    method: 'DELETE',
  });
}
