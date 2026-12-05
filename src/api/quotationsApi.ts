import type { CreateQuotationDto, PaintingJob, Quotation } from '../types/painting';
import { apiRequest } from './httpClient';
import { API_ROUTES } from './routes';

export const quotationsApi = {
  create(dto: CreateQuotationDto): Promise<Quotation> {
    return apiRequest<Quotation, CreateQuotationDto>(API_ROUTES.quotations.create, {
      method: 'POST',
      body: dto,
    });
  },

  accept(quotationId: string): Promise<PaintingJob> {
    return apiRequest<PaintingJob>(API_ROUTES.quotations.accept(quotationId), {
      method: 'PATCH',
    });
  },

  reject(quotationId: string): Promise<PaintingJob> {
    return apiRequest<PaintingJob>(API_ROUTES.quotations.reject(quotationId), {
      method: 'PATCH',
    });
  },
};
