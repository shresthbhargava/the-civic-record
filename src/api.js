import { API_BASE } from './config';

const UNREACHABLE = 'Could not reach the server. Please try again.';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 when no response arrived
    this.code = code;
  }
}

/**
 * Calls the backend and unwraps its {success, data, error} envelope.
 * Resolves to `data` (null for an empty 204) or throws ApiError.
 * An aborted request still throws the browser's AbortError.
 */
export async function apiFetch(path, { method = 'GET', body, token, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK_ERROR', UNREACHABLE);
  }

  if (response.status === 204) return null;

  const payload = await response.json().catch((err) => {
    if (err.name === 'AbortError') throw err;
    return null;
  });

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      response.status,
      payload?.error?.code || 'UNKNOWN_ERROR',
      payload?.error?.message || 'The server returned an error. Please try again.',
    );
  }
  return payload.data ?? null;
}
