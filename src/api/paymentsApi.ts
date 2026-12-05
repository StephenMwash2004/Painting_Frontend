import type { PaymentRecord, RecordPaymentDto } from '../types/painting';
import { apiRequest } from './httpClient';
import { API_ROUTES } from './routes';

export const paymentsApi = {
  record(dto: RecordPaymentDto): Promise<PaymentRecord> {
    return apiRequest<PaymentRecord, RecordPaymentDto>(API_ROUTES.payments.create, {
      method: 'POST',
      body: dto,
    });
  },
};
