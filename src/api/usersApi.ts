import type { User } from '../types/painting';
import { apiRequest } from './httpClient';
import { API_ROUTES } from './routes';

interface RawPainterRecord {
  id?: string | number;
  painterID?: string | number;
  userId?: string | number;
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  address?: string;
  specialty?: string;
  specialization?: string;
  availabilityStatus?: 'AVAILABLE' | 'BUSY';
  createdAt?: string;
  assignments?: unknown[];
  user?: {
    id?: string | number;
    name?: string;
    email?: string;
    phone?: string;
    createdAt?: string;
  };
}

function unwrapList<T>(res: T[] | { data?: T[] }): T[] {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.data)) return res.data;
  return [];
}

function normalizePainter(raw: RawPainterRecord): User {
  const id = raw.id ?? raw.painterID ?? raw.userId ?? raw.user?.id ?? '';
  const hasAssignments = Array.isArray(raw.assignments) && raw.assignments.length > 0;
  return {
    id: String(id),
    name: raw.fullName || raw.name || raw.user?.name || 'Painter',
    email: raw.email || raw.user?.email || '',
    phone: raw.phone || raw.user?.phone || '',
    role: 'PAINTER',
    location: raw.location || raw.address || '',
    specialty: raw.specialization || raw.specialty || 'Interior & Exterior',
    availabilityStatus: raw.availabilityStatus || (hasAssignments ? 'BUSY' : 'AVAILABLE'),
    createdAt: raw.createdAt || raw.user?.createdAt || new Date().toISOString(),
  };
}

export const usersApi = {
  async listAll(): Promise<User[]> {
    const res = await apiRequest<User[] | { data?: User[] }>(API_ROUTES.users.list, {
      method: 'GET',
    });
    return unwrapList(res);
  },

  async listPainters(): Promise<User[]> {
    const res = await apiRequest<RawPainterRecord[] | { data?: RawPainterRecord[] }>(
      API_ROUTES.users.painters,
      { method: 'GET' },
    );
    return unwrapList(res).map(normalizePainter);
  },

  async registerPainter(dto: {
    name: string;
    email: string;
    password: string;
    phone: string;
    specialization: string;
    experienceYears: number;
  }): Promise<User> {
    const signupRes = await apiRequest<{
      user?: { id?: string | number; name?: string; email?: string };
    }>(API_ROUTES.auth.register, {
      method: 'POST',
      body: {
        name: dto.name.trim(),
        email: dto.email.trim(),
        password: dto.password,
        role: 'PAINTER',
      },
    });

    const userId = signupRes?.user?.id;
    if (userId !== undefined) {
      try {
        const painterRes = await apiRequest<RawPainterRecord>(API_ROUTES.users.painters, {
          method: 'POST',
          body: {
            fullName: dto.name.trim(),
            phone: dto.phone.trim(),
            specialization: dto.specialization.trim() || 'Interior & Exterior',
            experienceYears: Number(dto.experienceYears) || 1,
            userId: Number.isNaN(Number(userId)) ? userId : Number(userId),
          },
        });
        return normalizePainter(painterRes);
      } catch {
        // Return normalized user even if /painters profile creation differs on backend
      }
    }

    return {
      id: String(userId ?? dto.email),
      name: dto.name.trim(),
      email: dto.email.trim(),
      phone: dto.phone.trim(),
      role: 'PAINTER',
      location: '',
      specialty: dto.specialization.trim() || 'Interior & Exterior',
      availabilityStatus: 'AVAILABLE',
      createdAt: new Date().toISOString(),
    };
  },
};
