import type { CustomerProfile } from '../types/painting';
import { apiRequest } from './httpClient';
import { API_ROUTES } from './routes';

interface RawCustomerRecord {
  id?: string | number;
  customerId?: string | number;
  customerID?: string | number;
  userId?: string | number;
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  location?: string;
  totalJobs?: number;
  jobs?: unknown[];
  createdAt?: string;
  user?: {
    id?: string | number;
    name?: string;
    email?: string;
    createdAt?: string;
  };
}

function normalizeCustomer(raw: RawCustomerRecord): CustomerProfile {
  const id = raw.customerId ?? raw.customerID ?? raw.id ?? raw.userId ?? '';
  const userId = raw.userId ?? raw.user?.id ?? id;
  return {
    id: String(id),
    userId: String(userId),
    name: raw.fullName || raw.name || raw.user?.name || 'Customer',
    email: raw.email || raw.user?.email || '',
    phone: raw.phone || '',
    address: raw.address || raw.location || '',
    totalJobs:
      typeof raw.totalJobs === 'number'
        ? raw.totalJobs
        : Array.isArray(raw.jobs)
          ? raw.jobs.length
          : 0,
    createdAt: raw.createdAt || raw.user?.createdAt || new Date().toISOString(),
  };
}

export const customersApi = {
  async listAll(): Promise<CustomerProfile[]> {
    const res = await apiRequest<RawCustomerRecord[] | { data?: RawCustomerRecord[] }>(
      API_ROUTES.customers.list,
      { method: 'GET' },
    );
    const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
    return list.map(normalizeCustomer);
  },

  async createProfile(dto: {
    fullName: string;
    phone: string;
    address: string;
    userId: string | number;
  }): Promise<CustomerProfile> {
    const res = await apiRequest<RawCustomerRecord, typeof dto>(API_ROUTES.customers.create, {
      method: 'POST',
      body: dto,
    });
    return normalizeCustomer(res);
  },
};
