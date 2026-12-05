import type { AuthResponse, LoginDto, RegisterDto, User, UserRole } from '../types/painting';
import {
  apiRequest,
  getStoredToken,
  getStoredUser,
  setStoredToken,
  setStoredUser,
} from './httpClient';
import { API_ROUTES } from './routes';

interface RawAuthPayload {
  accessToken?: string;
  access_token?: string;
  token?: string;
  user?: Partial<User> & { userId?: string | number };
}

interface SignupRequestBody {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  location?: string;
}

interface SigninRequestBody {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

function decodeJwtPayload(token: string): Record<string, unknown> {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return {};
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function normalizeUserRole(value: unknown, fallback: UserRole): UserRole {
  const upper = typeof value === 'string' ? value.toUpperCase() : '';
  if (upper === 'ADMIN' || upper === 'PAINTER' || upper === 'CUSTOMER') {
    return upper;
  }
  return fallback;
}

function normalizeAuthResponse(
  raw: RawAuthPayload,
  fallback: { name?: string; email: string; phone?: string; location?: string; role: UserRole },
): AuthResponse {
  const accessToken = raw.accessToken || raw.access_token || raw.token || '';
  if (!accessToken) {
    throw new Error('Authentication succeeded without a session token from the server.');
  }

  const claims = decodeJwtPayload(accessToken);
  const rawUser = raw.user || {};

  const resolvedId =
    rawUser.id ??
    rawUser.userId ??
    (claims.sub as string | number | undefined) ??
    (claims.userId as string | number | undefined) ??
    (claims.id as string | number | undefined) ??
    fallback.email;

  const user: User = {
    id: String(resolvedId),
    name:
      rawUser.name ||
      (typeof claims.name === 'string' ? claims.name : '') ||
      fallback.name ||
      fallback.email.split('@')[0],
    email:
      rawUser.email ||
      (typeof claims.email === 'string' ? claims.email : '') ||
      fallback.email,
    phone: rawUser.phone || fallback.phone || '',
    role: normalizeUserRole(rawUser.role ?? claims.role, fallback.role),
    location: rawUser.location || fallback.location || '',
    specialty: rawUser.specialty,
    availabilityStatus: rawUser.availabilityStatus,
    createdAt: rawUser.createdAt || new Date().toISOString(),
  };

  return { accessToken, user };
}

export const authApi = {
  async register(dto: RegisterDto, role: UserRole = 'CUSTOMER'): Promise<AuthResponse> {
    const targetRole: UserRole = dto.role || role || 'CUSTOMER';
    const trimmedPhone = dto.phone?.trim() || '';
    const trimmedLocation = dto.location?.trim() || '';

    const raw = await apiRequest<RawAuthPayload, SignupRequestBody>(API_ROUTES.auth.register, {
      method: 'POST',
      body: {
        name: dto.name.trim(),
        email: dto.email.trim(),
        password: dto.password,
        role: targetRole,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
        ...(trimmedLocation ? { location: trimmedLocation } : {}),
      },
    });

    const hasToken = Boolean(raw.accessToken || raw.access_token || raw.token);
    const normalized = hasToken
      ? normalizeAuthResponse(raw, {
          name: dto.name.trim(),
          email: dto.email.trim(),
          phone: trimmedPhone,
          location: trimmedLocation,
          role: targetRole,
        })
      : await authApi.login(
          {
            name: dto.name.trim(),
            email: dto.email.trim(),
            password: dto.password,
            role: targetRole,
          },
          targetRole,
        );

    setStoredToken(normalized.accessToken);
    setStoredUser(normalized.user);

    // Ensure customer profile exists in /customers for CUSTOMER registrations
    if (targetRole === 'CUSTOMER') {
      try {
        await apiRequest(API_ROUTES.customers.create, {
          method: 'POST',
          body: {
            fullName: dto.name.trim(),
            phone: trimmedPhone || '0700000000',
            address: trimmedLocation || 'Nairobi',
            userId: Number.isNaN(Number(normalized.user.id))
              ? normalized.user.id
              : Number(normalized.user.id),
          },
        });
      } catch {
        // Ignore if backend already created customer profile during signup
      }
    }

    // Ensure painter profile exists in /painters for PAINTER registrations
    if (targetRole === 'PAINTER') {
      try {
        await apiRequest(API_ROUTES.users.painters, {
          method: 'POST',
          body: {
            fullName: dto.name.trim(),
            phone: trimmedPhone || '0700000000',
            specialization: dto.specialty?.trim() || 'Interior & Exterior',
            experienceYears: Number(dto.experienceYears ?? 1) || 1,
            userId: Number.isNaN(Number(normalized.user.id))
              ? normalized.user.id
              : Number(normalized.user.id),
          },
        });
      } catch {
        // Ignore if backend already created painter profile or restricts self-creation
      }
    }

    return normalized;
  },

  async login(dto: LoginDto, expectedRole?: UserRole): Promise<AuthResponse> {
    const targetRole: UserRole = expectedRole || dto.role || 'CUSTOMER';
    const derivedName = (dto.name || '').trim() || dto.email.trim().split('@')[0];

    let raw: RawAuthPayload;
    try {
      raw = await apiRequest<RawAuthPayload, SigninRequestBody>(API_ROUTES.auth.login, {
        method: 'POST',
        body: {
          name: derivedName,
          email: dto.email.trim(),
          password: dto.password,
          role: targetRole,
        },
      });
    } catch (err) {
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 500) {
        throw new Error(
          'Backend server error (500) on /auth/signin. Please check Render server logs and ensure JWT_SECRET is configured on the Render service.',
        );
      }
      throw err;
    }

    const normalized = normalizeAuthResponse(raw, {
      name: derivedName,
      email: dto.email.trim(),
      role: targetRole,
    });

    if (expectedRole && normalized.user.role !== expectedRole) {
      throw new Error(
        `This account is registered as ${normalized.user.role.toLowerCase()}. Please use the ${normalized.user.role.toLowerCase()} login page.`,
      );
    }

    setStoredToken(normalized.accessToken);
    setStoredUser(normalized.user);
    return normalized;
  },

  async getProfile(): Promise<User | null> {
    const token = getStoredToken();
    if (!token) {
      return null;
    }

    const stored = getStoredUser();
    if (stored) {
      return stored;
    }

    const claims = decodeJwtPayload(token);
    if (claims.email || claims.sub) {
      const recovered: User = {
        id: String(claims.sub ?? claims.userId ?? claims.id ?? ''),
        name: typeof claims.name === 'string' ? claims.name : 'User',
        email: typeof claims.email === 'string' ? claims.email : '',
        phone: '',
        role: normalizeUserRole(claims.role, 'CUSTOMER'),
        location: '',
        createdAt: new Date().toISOString(),
      };
      setStoredUser(recovered);
      return recovered;
    }

    return null;
  },

  async logout(): Promise<void> {
    try {
      if (getStoredToken()) {
        await apiRequest<void>(API_ROUTES.auth.logout, { method: 'POST' }).catch(() => undefined);
      }
    } finally {
      setStoredToken(null);
      setStoredUser(null);
    }
  },
};
