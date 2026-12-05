import type { AssignPaintersDto, PainterAssignment } from '../types/painting';
import { apiRequest } from './httpClient';
import { API_ROUTES } from './routes';

export const painterAssignmentApi = {
  assign(dto: AssignPaintersDto): Promise<PainterAssignment[]> {
    return apiRequest<PainterAssignment[], AssignPaintersDto>(
      API_ROUTES.painterAssignment.assign,
      { method: 'POST', body: dto },
    );
  },
};
