import type { PaymentMethod, PaymentRecord, RecordPaymentDto } from '../types/painting';
import { customersApi } from './customersApi';
import { apiRequest, getStoredUser } from './httpClient';
import { API_ROUTES } from './routes';

interface BackendCreatePaymentBody {
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  customerId: number;
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  quotationId: number;
  jobId: number;
}

function normalizePaymentMethod(raw: unknown): PaymentMethod {
  const upper = typeof raw === 'string' ? raw.toUpperCase() : '';
  if (upper === 'PAYPAL') return 'PAYPAL';
  if (upper === 'BANK') return 'BANK';
  return 'MPESA';
}

function normalizePaymentRecord(raw: Record<string, unknown>): PaymentRecord {
  const statusUpper = typeof raw.paymentStatus === 'string' ? raw.paymentStatus.toUpperCase() : '';
  return {
    id: String(raw.paymentId ?? raw.paymentID ?? raw.id ?? Date.now()),
    jobId: String(raw.jobId ?? raw.jobID ?? ''),
    customerId: String(raw.customerId ?? raw.customerID ?? ''),
    amount: Number(raw.amount ?? 0),
    stage: (raw.stage as PaymentRecord['stage']) || 'DEPOSIT',
    method: normalizePaymentMethod(raw.paymentMethod ?? raw.method),
    referenceCode: String(raw.referenceCode ?? raw.transactionRef ?? 'REF'),
    status: statusUpper === 'PENDING' ? 'PENDING' : 'COMPLETED',
    paidAt: String(raw.paymentDate ?? raw.paidAt ?? raw.createdAt ?? new Date().toISOString()),
  };
}

async function resolveCustomerNumericId(explicitId?: string | number): Promise<number> {
  if (explicitId !== undefined && !Number.isNaN(Number(explicitId)) && Number(explicitId) > 0) {
    // Check /customers first in case explicitId is actually userId
    try {
      const customers = await customersApi.listAll();
      const matched = customers.find(
        (c) => c.id === String(explicitId) || c.userId === String(explicitId),
      );
      if (matched && !Number.isNaN(Number(matched.id))) {
        return Number(matched.id);
      }
    } catch {
      // ignore lookup error
    }
    return Number(explicitId);
  }

  const storedUser = getStoredUser();
  if (storedUser) {
    try {
      const customers = await customersApi.listAll();
      const matched = customers.find(
        (c) =>
          c.userId === storedUser.id || (storedUser.email && c.email === storedUser.email),
      );
      if (matched && !Number.isNaN(Number(matched.id))) {
        return Number(matched.id);
      }
    } catch {
      // ignore
    }
    const numeric = Number(storedUser.id);
    if (!Number.isNaN(numeric) && numeric > 0) return numeric;
  }

  return 1;
}

export const paymentsApi = {
  async list(): Promise<PaymentRecord[]> {
    const res = await apiRequest<
      Record<string, unknown>[] | { data?: Record<string, unknown>[] }
    >(API_ROUTES.payments.list, { method: 'GET' });
    const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
    return list.map(normalizePaymentRecord);
  },

  async record(dto: RecordPaymentDto): Promise<PaymentRecord> {
    const customerId = await resolveCustomerNumericId(dto.customerId);
    const jobIdNum = Number(dto.jobId);
    const quotationIdNum = Number(dto.quotationId);

    const payload: BackendCreatePaymentBody = {
      amount: Math.max(0, Number(dto.amount) || 0),
      paymentMethod: dto.method,
      paymentDate: new Date().toISOString(),
      customerId,
      paymentStatus: dto.paymentStatus || 'PAID',
      quotationId: !Number.isNaN(quotationIdNum) && quotationIdNum > 0 ? quotationIdNum : 1,
      jobId: !Number.isNaN(jobIdNum) && jobIdNum > 0 ? jobIdNum : 1,
    };

    const res = await apiRequest<Record<string, unknown>, BackendCreatePaymentBody>(
      API_ROUTES.payments.create,
      {
        method: 'POST',
        body: payload,
      },
    );
    return normalizePaymentRecord(res);
  },
};
