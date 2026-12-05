import type {
  AdminJobDecisionDto,
  CreatePaintingJobDto,
  JobPhoto,
  JobStatus,
  PainterAssignment,
  PaintingJob,
  PaintingScope,
  PaymentRecord,
  PaymentStatus,
  PropertyType,
  SiteAssessmentDto,
  UpdateJobProgressDto,
  UploadJobPhotoDto,
} from '../types/painting';
import { apiRequest } from './httpClient';
import { API_ROUTES } from './routes';

const VALID_STATUSES: JobStatus[] = [
  'PENDING_REVIEW',
  'ASSESSMENT_SCHEDULED',
  'ASSESSED',
  'QUOTED',
  'ACTIVE',
  'ASSIGNED',
  'IN_PROGRESS',
  'COMPLETED',
  'VERIFIED',
  'CANCELLED',
  'REJECTED',
];

function normalizeStatus(rawStatus: unknown): JobStatus {
  const upper = typeof rawStatus === 'string' ? rawStatus.toUpperCase().replace(/\s+/g, '_') : '';
  if (upper === 'PENDING') return 'PENDING_REVIEW';
  if ((VALID_STATUSES as string[]).includes(upper)) return upper as JobStatus;
  return 'PENDING_REVIEW';
}

function normalizeJob(raw: Record<string, unknown>): PaintingJob {
  const id = String(raw.id ?? raw.jobID ?? raw.jobId ?? '');
  const customer = (raw.customer || {}) as Record<string, unknown>;
  const customerUser = (customer.user || {}) as Record<string, unknown>;

  const rawColors = raw.preferredColors;
  const preferredColors: string[] = Array.isArray(rawColors)
    ? rawColors.map(String)
    : typeof rawColors === 'string'
      ? rawColors
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const rawAssignments = Array.isArray(raw.assignments) ? raw.assignments : [];
  const assignments: PainterAssignment[] = rawAssignments.map((item, idx) => {
    const a = item as Record<string, unknown>;
    const painter = (a.painter || {}) as Record<string, unknown>;
    return {
      id: String(a.id ?? a.assignmentID ?? `${id}-asg-${idx}`),
      jobId: String(a.jobId ?? a.jobID ?? id),
      painterId: String(a.painterId ?? a.painterID ?? painter.painterID ?? painter.id ?? ''),
      painterName: String(
        a.painterName ?? painter.fullName ?? painter.name ?? 'Assigned Painter',
      ),
      painterPhone: String(a.painterPhone ?? painter.phone ?? ''),
      specialty: String(a.specialty ?? painter.specialization ?? 'Painter'),
      assignedBy: String(a.assignedBy ?? 'Admin'),
      assignedAt: String(a.assignedAt ?? a.createdAt ?? new Date().toISOString()),
      notified: Boolean(a.notified ?? true),
    };
  });

  const rawPhotos = Array.isArray(raw.photos) ? (raw.photos as JobPhoto[]) : [];
  const rawPayments = Array.isArray(raw.payments) ? (raw.payments as PaymentRecord[]) : [];

  return {
    id,
    jobCode:
      typeof raw.jobCode === 'string' && raw.jobCode
        ? raw.jobCode
        : `JOB-${id.slice(0, 6).toUpperCase() || '001'}`,
    customerId: String(
      raw.customerId ?? customer.customerID ?? customer.id ?? customer.userId ?? '',
    ),
    customerName: String(
      raw.customerName ?? customer.fullName ?? customer.name ?? customerUser.name ?? 'Customer',
    ),
    customerPhone: String(raw.customerPhone ?? customer.phone ?? ''),
    customerEmail: String(
      raw.customerEmail ?? customer.email ?? customerUser.email ?? '',
    ),
    propertyType: (raw.propertyType as PropertyType) || 'House',
    location: String(raw.location ?? raw.address ?? ''),
    scope: (raw.scope as PaintingScope) || 'Interior',
    roomsOrWalls: Number(raw.roomsOrWalls ?? raw.roomsCount ?? 1),
    preferredColors,
    desiredStartDate: String(raw.desiredStartDate ?? raw.startDate ?? raw.createdAt ?? ''),
    expectedCompletionDate: raw.expectedCompletionDate
      ? String(raw.expectedCompletionDate)
      : undefined,
    description: String(raw.description ?? ''),
    status: normalizeStatus(raw.status),
    completionPercentage: Number(raw.completionPercentage ?? raw.progress ?? 0),
    adminDecisionNote: raw.adminDecisionNote ? String(raw.adminDecisionNote) : undefined,
    siteAssessment: raw.siteAssessment as PaintingJob['siteAssessment'],
    quotation: raw.quotation as PaintingJob['quotation'],
    assignments,
    photos: rawPhotos,
    payments: rawPayments,
    paymentStatus: (raw.paymentStatus as PaymentStatus) || 'UNPAID',
    review: raw.review as PaintingJob['review'],
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? raw.createdAt ?? new Date().toISOString()),
  };
}

export const paintingJobsApi = {
  async list(): Promise<PaintingJob[]> {
    const res = await apiRequest<
      Record<string, unknown>[] | { data?: Record<string, unknown>[] }
    >(API_ROUTES.paintingJobs.list, { method: 'GET' });
    const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
    return list.map(normalizeJob);
  },

  async getById(id: string): Promise<PaintingJob> {
    const res = await apiRequest<Record<string, unknown>>(API_ROUTES.paintingJobs.byId(id), {
      method: 'GET',
    });
    return normalizeJob(res);
  },

  async create(dto: CreatePaintingJobDto): Promise<PaintingJob> {
    const res = await apiRequest<Record<string, unknown>, CreatePaintingJobDto>(
      API_ROUTES.paintingJobs.create,
      {
        method: 'POST',
        body: dto,
      },
    );
    return normalizeJob(res);
  },

  async adminDecision(jobId: string, dto: AdminJobDecisionDto): Promise<PaintingJob> {
    const res = await apiRequest<Record<string, unknown>, AdminJobDecisionDto>(
      API_ROUTES.paintingJobs.adminDecision(jobId),
      { method: 'PATCH', body: dto },
    );
    return normalizeJob(res);
  },

  async submitSiteAssessment(jobId: string, dto: SiteAssessmentDto): Promise<PaintingJob> {
    const res = await apiRequest<Record<string, unknown>, SiteAssessmentDto>(
      API_ROUTES.paintingJobs.siteAssessment(jobId),
      { method: 'PATCH', body: dto },
    );
    return normalizeJob(res);
  },

  async updateProgress(jobId: string, dto: UpdateJobProgressDto): Promise<PaintingJob> {
    const res = await apiRequest<Record<string, unknown>, UpdateJobProgressDto>(
      API_ROUTES.paintingJobs.updateStatus(jobId),
      { method: 'PATCH', body: dto },
    );
    return normalizeJob(res);
  },

  uploadPhoto(jobId: string, dto: UploadJobPhotoDto): Promise<JobPhoto> {
    return apiRequest<JobPhoto, UploadJobPhotoDto>(API_ROUTES.paintingJobs.uploadPhotos(jobId), {
      method: 'POST',
      body: dto,
    });
  },

  async verifyCompletion(jobId: string): Promise<PaintingJob> {
    const res = await apiRequest<Record<string, unknown>>(
      API_ROUTES.paintingJobs.verifyCompletion(jobId),
      {
        method: 'PATCH',
      },
    );
    return normalizeJob(res);
  },
};
