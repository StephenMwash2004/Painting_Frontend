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
import { customersApi } from './customersApi';
import { apiRequest, getStoredUser } from './httpClient';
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
  if (upper === 'APPROVED') return 'ACTIVE';
  if (upper === 'DECLINED') return 'REJECTED';
  if ((VALID_STATUSES as string[]).includes(upper)) return upper as JobStatus;
  return 'PENDING_REVIEW';
}

function normalizeScope(raw: Record<string, unknown>): PaintingScope {
  const pt = typeof raw.paintingType === 'string' ? raw.paintingType.toUpperCase() : '';
  if (pt === 'EXTERIOR') return 'Exterior';
  if (pt === 'INTERIOR') return 'Interior';
  if (raw.scope === 'Exterior' || raw.scope === 'Interior & Exterior' || raw.scope === 'Interior') {
    return raw.scope;
  }
  return 'Interior';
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

  const rawAssignments = Array.isArray(raw.jobAssignments)
    ? raw.jobAssignments
    : Array.isArray(raw.assignments)
      ? raw.assignments
      : [];
  const assignments: PainterAssignment[] = rawAssignments.map((item, idx) => {
    const a = item as Record<string, unknown>;
    const painter = (a.painter || {}) as Record<string, unknown>;
    return {
      id: String(a.id ?? a.assignmentId ?? a.assignmentID ?? `${id}-asg-${idx}`),
      jobId: String(a.jobId ?? a.jobID ?? id),
      painterId: String(
        a.painterId ?? a.painterID ?? painter.painterId ?? painter.painterID ?? painter.id ?? '',
      ),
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
  const rawQuotation = (raw.quotation ?? (Array.isArray(raw.quotations) ? raw.quotations[0] : raw.quotations)) as
    | PaintingJob['quotation']
    | undefined;

  return {
    id,
    jobCode:
      typeof raw.jobCode === 'string' && raw.jobCode
        ? raw.jobCode
        : `JOB-${id.slice(0, 6).toUpperCase() || '001'}`,
    customerId: String(
      raw.customerId ?? customer.customerId ?? customer.customerID ?? customer.id ?? customer.userId ?? '',
    ),
    customerName: String(
      raw.customerName ?? customer.fullName ?? customer.name ?? customerUser.name ?? 'Customer',
    ),
    customerPhone: String(raw.customerPhone ?? customer.phone ?? ''),
    customerEmail: String(
      raw.customerEmail ?? customer.email ?? customerUser.email ?? '',
    ),
    propertyType: (raw.propertyType as PropertyType) || 'House',
    location: String(raw.location ?? raw.propertyAddress ?? raw.address ?? ''),
    scope: normalizeScope(raw),
    roomsOrWalls: Number(raw.roomsOrWalls ?? raw.roomsCount ?? 1),
    preferredColors,
    desiredStartDate: String(raw.desiredStartDate ?? raw.startDate ?? raw.createdAt ?? ''),
    expectedCompletionDate:
      raw.expectedCompletionDate || raw.endDate
        ? String(raw.expectedCompletionDate ?? raw.endDate)
        : undefined,
    description: String(raw.description ?? ''),
    status: normalizeStatus(raw.status),
    completionPercentage: Number(raw.completionPercentage ?? raw.progress ?? 0),
    adminDecisionNote: raw.adminDecisionNote ? String(raw.adminDecisionNote) : undefined,
    siteAssessment: raw.siteAssessment as PaintingJob['siteAssessment'],
    quotation: rawQuotation || undefined,
    assignments,
    photos: rawPhotos,
    payments: rawPayments,
    paymentStatus: (raw.paymentStatus as PaymentStatus) || 'UNPAID',
    review: raw.review as PaintingJob['review'],
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? raw.createdAt ?? new Date().toISOString()),
  };
}

interface BackendCreateJobBody {
  propertyAddress: string;
  propertyType: string;
  paintingType: 'INTERIOR' | 'EXTERIOR';
  estimatedCost: number;
  cost: number;
  description: string;
  startDate: string;
  endDate: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED';
  customerId: number | string;
}

function toIsoDateString(dateStr: string, fallbackOffsetDays = 0): string {
  const parsed = dateStr ? new Date(dateStr) : new Date(Date.now() + fallbackOffsetDays * 86400000);
  if (Number.isNaN(parsed.getTime())) {
    return new Date(Date.now() + fallbackOffsetDays * 86400000).toISOString();
  }
  return parsed.toISOString();
}

async function resolveCustomerId(
  explicitId?: string | number,
  fallbackAddress?: string,
): Promise<number | string> {
  const storedUser = getStoredUser();
  try {
    const customers = await customersApi.listAll();
    const matched = customers.find(
      (c) =>
        (storedUser &&
          (c.userId === storedUser.id ||
            (storedUser.email && c.email === storedUser.email))) ||
        (explicitId !== undefined &&
          (c.id === String(explicitId) || c.userId === String(explicitId))),
    );
    if (matched?.id) {
      const numeric = Number(matched.id);
      return Number.isNaN(numeric) ? matched.id : numeric;
    }
  } catch {
    // Ignore lookup failure and try auto-creating customer profile below
  }

  // If the signed-in user does not yet have a customer record, create it now
  if (storedUser) {
    try {
      const userIdNum = Number(storedUser.id);
      const created = await customersApi.createProfile({
        fullName: storedUser.name || 'Customer',
        phone: storedUser.phone || '0700000000',
        address: storedUser.location || fallbackAddress || 'Nairobi',
        userId: Number.isNaN(userIdNum) ? storedUser.id : userIdNum,
      });
      if (created.id) {
        const numeric = Number(created.id);
        return Number.isNaN(numeric) ? created.id : numeric;
      }
    } catch {
      // Fall through to fallback ID if creation fails
    }
  }

  const rawFallback = explicitId ?? storedUser?.id ?? 1;
  const numeric = Number(rawFallback);
  return Number.isNaN(numeric) ? rawFallback : numeric;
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
    const startIso = toIsoDateString(dto.desiredStartDate, 0);
    const startMs = new Date(startIso).getTime();
    const endIso = dto.desiredEndDate
      ? toIsoDateString(dto.desiredEndDate, 3)
      : new Date(startMs + 3 * 86400000).toISOString();

    const customerId = await resolveCustomerId(dto.customerId, dto.location.trim());
    const estimated = Number(dto.estimatedCost ?? 0);
    const detailsSuffix = [
      dto.scope === 'Interior & Exterior' ? 'Scope: Interior & Exterior' : '',
      dto.roomsOrWalls ? `Rooms/Walls: ${dto.roomsOrWalls}` : '',
      dto.preferredColors.length > 0 ? `Colors: ${dto.preferredColors.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const payload: BackendCreateJobBody = {
      propertyAddress: dto.location.trim(),
      propertyType: dto.propertyType,
      paintingType: dto.scope === 'Exterior' ? 'EXTERIOR' : 'INTERIOR',
      estimatedCost: Number.isNaN(estimated) ? 0 : estimated,
      cost: Number.isNaN(estimated) ? 0 : estimated,
      description: detailsSuffix
        ? `${dto.description.trim()} (${detailsSuffix})`
        : dto.description.trim(),
      startDate: startIso,
      endDate: endIso,
      status: 'PENDING',
      customerId,
    };

    try {
      const res = await apiRequest<Record<string, unknown>, BackendCreateJobBody>(
        API_ROUTES.paintingJobs.create,
        {
          method: 'POST',
          body: payload,
        },
      );
      return normalizeJob(res);
    } catch (err) {
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 500) {
        throw new Error(
          'Backend server error (500) when saving the job on Render (POST /jobs). Check Render logs for JobsService.create.',
        );
      }
      throw err;
    }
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
