const config = require('../global');

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function isValidUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidTimezone(timeZone) {
  if (typeof timeZone !== 'string' || !timeZone.trim()) {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timeZone.trim() });
    return true;
  } catch {
    return false;
  }
}

function parseHeadersInput(rawHeaders) {
  if (rawHeaders === undefined || rawHeaders === null || rawHeaders === '') {
    return { valid: true, value: {} };
  }

  let parsed = rawHeaders;
  if (typeof rawHeaders === 'string') {
    const trimmed = rawHeaders.trim();
    if (!trimmed) {
      return { valid: true, value: {} };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { valid: false, error: 'Headers must be valid JSON.' };
    }
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { valid: false, error: 'Headers must be a JSON object.' };
  }

  const normalized = {};
  for (const [key, val] of Object.entries(parsed)) {
    if (!key.trim()) {
      return { valid: false, error: 'Header names cannot be empty.' };
    }
    if (val === null || typeof val === 'object') {
      return { valid: false, error: `Header "${key}" must have a string, number, or boolean value.` };
    }
    normalized[key] = String(val);
  }

  return { valid: true, value: normalized };
}

function parseBodyInput(rawBody) {
  if (rawBody === undefined || rawBody === null) {
    return { valid: true, value: null };
  }

  if (typeof rawBody === 'string') {
    const trimmed = rawBody.trim();
    if (!trimmed) {
      return { valid: true, value: null };
    }
    try {
      const parsed = JSON.parse(trimmed);
      return { valid: true, value: parsed };
    } catch {
      return { valid: false, error: 'Body must be valid JSON.' };
    }
  }

  try {
    JSON.stringify(rawBody);
    return { valid: true, value: rawBody };
  } catch {
    return { valid: false, error: 'Body must be valid JSON.' };
  }
}

function validateJobInput(payload, { isUpdate = false } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }

  const errors = [];
  const data = {};

  if (!isUpdate || payload.name !== undefined) {
    if (typeof payload.name !== 'string' || !payload.name.trim()) {
      errors.push('Job name is required.');
    } else {
      data.name = payload.name.trim();
    }
  }

  if (!isUpdate || payload.url !== undefined) {
    if (!isValidUrl(payload.url)) {
      errors.push('URL must be a valid http or https URL.');
    } else {
      data.url = payload.url.trim();
    }
  }

  if (!isUpdate || payload.method !== undefined) {
    const method = typeof payload.method === 'string' ? payload.method.trim().toUpperCase() : '';
    if (!config.allowedMethods.includes(method)) {
      errors.push(`Method must be one of: ${config.allowedMethods.join(', ')}.`);
    } else {
      data.method = method;
    }
  }

  if (!isUpdate || payload.time !== undefined) {
    const time = typeof payload.time === 'string' ? payload.time.trim() : '';
    if (!TIME_PATTERN.test(time)) {
      errors.push('Time must be in 24-hour HH:mm format.');
    } else {
      data.time = time;
    }
  }

  if (!isUpdate || payload.timezone !== undefined) {
    const tz =
      payload.timezone === undefined || payload.timezone === null || payload.timezone === ''
        ? config.defaultTimezone
        : String(payload.timezone).trim();
    if (!isValidTimezone(tz)) {
      errors.push('Timezone must be a valid IANA timezone (e.g., Asia/Kolkata).');
    } else {
      data.timezone = tz;
    }
  }

  if (!isUpdate || payload.headers !== undefined) {
    const headersResult = parseHeadersInput(payload.headers);
    if (!headersResult.valid) {
      errors.push(headersResult.error);
    } else {
      data.headers = headersResult.value;
    }
  }

  if (!isUpdate || payload.body !== undefined) {
    const bodyResult = parseBodyInput(payload.body);
    if (!bodyResult.valid) {
      errors.push(bodyResult.error);
    } else {
      data.body = bodyResult.value;
    }
  }

  if (payload.enabled !== undefined) {
    if (typeof payload.enabled !== 'boolean') {
      errors.push('Enabled must be a boolean.');
    } else {
      data.enabled = payload.enabled;
    }
  } else if (!isUpdate) {
    data.enabled = true;
  }

  if (isUpdate && Object.keys(data).length === 0) {
    errors.push('At least one valid field must be provided for update.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data };
}

module.exports = {
  validateJobInput,
};
