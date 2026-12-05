import type { User } from '../types/painting';
import { API_BASE_URL, PROXY_BASE_PATH } from './routes';

const TOKEN_KEY = 'coatcraft_jwt_token';
const USER_KEY = 'coatcraft_auth_user';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export interface RequestOptions<TBody = unknown> {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: TBody;
  headers?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function resolveRequestBase(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app')) {
      return PROXY_BASE_PATH;
    }
  }
  return API_BASE_URL;
}

/**
 * Executes an HTTP request against the NestJS backend.
 * Uses the same-origin /backend proxy in local/preview environments and VITE_API_URL on Vercel.
 */
export async function apiRequest<TResponse, TBody = unknown>(
  route: string,
  options: RequestOptions<TBody> = {},
): Promise<TResponse> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response: Response;
  try {
    response = await fetch(`${resolveRequestBase()}${route}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('Unable to reach the backend service. Please try again.', 503);
  }

  if (!response.ok) {
    const errData = (await response.json().catch(() => ({}))) as { message?: string | string[] };
    const message = Array.isArray(errData.message)
      ? errData.message.join(', ')
      : errData.message || `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  return (await response.json()) as TResponse;
}
