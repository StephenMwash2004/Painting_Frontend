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
};
