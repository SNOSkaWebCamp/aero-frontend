import { AuthError, type AuthClient, type AuthField, type Credentials, type Session } from './types';

const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const tokenKey = 'aero.accessToken';

async function request(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(apiBase + path, {
      ...init,
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new AuthError('unavailable');
  }
}

function post(path: string, body: Credentials): Promise<Response> {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new AuthError('unavailable');
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAuthField(value: unknown): value is AuthField {
  return value === 'name' || value === 'email' || value === 'password' || value === 'role';
}

async function validationError(response: Response): Promise<AuthError> {
  const body = await readJson(response);
  const fields: AuthField[] = [];
  if (isRecord(body) && Array.isArray(body.detail)) {
    for (const item of body.detail) {
      if (isRecord(item) && Array.isArray(item.loc) && item.loc[0] === 'body' && isAuthField(item.loc[1])) {
        fields.push(item.loc[1]);
      }
    }
  }
  return new AuthError('validation', fields);
}

async function getProfile(token: string): Promise<Session | null> {
  const response = await request('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  if (response.status === 401) return null;
  if (!response.ok) throw new AuthError('unavailable');

  const user = await readJson(response);
  if (
    !isRecord(user) || typeof user.id !== 'string' || typeof user.email !== 'string' ||
    typeof user.name !== 'string' || !isRecord(user.role)
  ) {
    throw new AuthError('unavailable');
  }
  const role = user.role.role_name;
  if (role !== 'renter' && role !== 'owner') throw new AuthError('unavailable');
  return { id: user.id, email: user.email, name: user.name, role };
}

async function login(input: Credentials): Promise<Session> {
  const response = await post('/auth/login', input);
  if (response.status === 401) throw new AuthError('invalid_credentials');
  if (response.status === 422) throw await validationError(response);
  if (!response.ok) throw new AuthError('unavailable');

  const body = await readJson(response);
  if (!isRecord(body) || typeof body.access_token !== 'string' || !body.access_token) {
    throw new AuthError('unavailable');
  }
  const session = await getProfile(body.access_token);
  if (!session) throw new AuthError('unavailable');
  sessionStorage.setItem(tokenKey, body.access_token);
  return session;
}

export const authClient: AuthClient = {
  async getSession() {
    const token = sessionStorage.getItem(tokenKey);
    if (!token) return null;
    const session = await getProfile(token);
    if (!session) sessionStorage.removeItem(tokenKey);
    return session;
  },
  login,
  async register(input) {
    const response = await post('/auth/register', input);
    if (response.status === 409) throw new AuthError('email_taken');
    if (response.status === 422) throw await validationError(response);
    if (!response.ok) throw new AuthError('unavailable');

    try {
      const profile = await readJson(response);
      const email = isRecord(profile) && typeof profile.email === 'string' ? profile.email : input.email;
      return await login({ email, password: input.password });
    } catch {
      throw new AuthError('registered_sign_in_failed');
    }
  },
  async logout() {
    sessionStorage.removeItem(tokenKey);
  },
};
