export type UserRole = 'CUSTOMER' | 'ADMIN' | 'PAINTER';

export type PropertyType = 'House' | 'Office' | 'Shop' | 'Apartment' | 'Warehouse' | 'Other';

export type PaintingScope = 'Interior' | 'Exterior' | 'Interior & Exterior';

export type JobStatus =
  | 'PENDING_REVIEW'
  | 'ASSESSMENT_SCHEDULED'
  | 'ASSESSED'
  | 'QUOTED'
  | 'ACTIVE'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'VERIFIED'
  | 'CANCELLED'
  | 'REJECTED';

export type SurfaceCondition =
  | 'Good — Ready for Coat'
  | 'Minor Hairline Cracks'
  | 'Peeling Paint / Scraping Needed'
  | 'Damp / Plaster Repair Needed';

export type PhotoStage = 'REQUEST' | 'BEFORE' | 'PROGRESS' | 'AFTER';

export type PaymentStage = 'DEPOSIT' | 'BALANCE' | 'FULL';

export type PaymentMethod = 'MPESA' | 'PAYPAL' | 'BANK';

export type PaymentStatus = 'UNPAID' | 'DEPOSIT_PAID' | 'FULLY_PAID';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  location: string;
  specialty?: string;
  availabilityStatus?: 'AVAILABLE' | 'BUSY';
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  totalJobs: number;
  createdAt: string;
}

export interface JobPhoto {
  id: string;
  jobId: string;
  stage: PhotoStage;
  url: string;
  caption: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface SiteAssessment {
  id: string;
  jobId: string;
  assessorId: string;
  assessorName: string;
  wallAreaSqm: number;
  surfaceCondition: SurfaceCondition;
  materialsRequired: {
    paintLiters: number;
    primerLiters: number;
    brushesCount: number;
    rollersCount: number;
    notes: string;
  };
  estimatedDays: number;
  recommendedPainters: number;
  assessedAt: string;
}

export interface Quotation {
  id: string;
  jobId: string;
  materialCosts: {
    paint: number;
    primer: number;
    brushes: number;
    rollers: number;
    otherSupplies: number;
  };
  materialTotal: number;
  labourCosts: {
    paintersCount: number;
    workingDays: number;
    dailyRatePerPainter: number;
  };
  labourTotal: number;
  totalAmount: number;
  currency: 'Ksh';
  status: 'PENDING_CUSTOMER' | 'ACCEPTED' | 'REJECTED';
  notes: string;
  createdAt: string;
  respondedAt?: string;
}

export interface PainterAssignment {
  id: string;
  jobId: string;
  painterId: string;
  painterName: string;
  painterPhone: string;
  specialty: string;
  assignedBy: string;
  assignedAt: string;
  notified: boolean;
}

export interface PaymentRecord {
  id: string;
  jobId: string;
  customerId: string;
  amount: number;
  stage: PaymentStage;
  method: PaymentMethod;
  referenceCode: string;
  status: 'COMPLETED' | 'PENDING';
  paidAt: string;
}

export interface JobReview {
  id: string;
  jobId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  confirmedCompletion: boolean;
  createdAt: string;
}

export interface PaintingJob {
  id: string;
  jobCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  propertyType: PropertyType;
  location: string;
  scope: PaintingScope;
  roomsOrWalls: number;
  preferredColors: string[];
  desiredStartDate: string;
  expectedCompletionDate?: string;
  description: string;
  status: JobStatus;
  completionPercentage: number;
  adminDecisionNote?: string;
  siteAssessment?: SiteAssessment;
  quotation?: Quotation;
  assignments: PainterAssignment[];
  photos: JobPhoto[];
  payments: PaymentRecord[];
  paymentStatus: PaymentStatus;
  review?: JobReview;
  createdAt: string;
  updatedAt: string;
}

// NestJS Request DTOs
export interface RegisterDto {
  name: string;
  phone?: string;
  email: string;
  location?: string;
  password: string;
  role?: UserRole;
  specialty?: string;
  experienceYears?: number;
}

export interface LoginDto {
  name?: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface CreatePaintingJobDto {
  propertyType: PropertyType;
  location: string;
  scope: PaintingScope;
  roomsOrWalls: number;
  preferredColors: string[];
  desiredStartDate: string;
  desiredEndDate?: string;
  estimatedCost?: number;
  customerId?: string | number;
  description: string;
  initialPhotos?: Array<{ url: string; caption: string }>;
}

export interface AdminJobDecisionDto {
  decision: 'ACCEPT' | 'REJECT';
  note?: string;
  scheduleAssessment?: boolean;
}

export interface SiteAssessmentDto {
  wallAreaSqm: number;
  surfaceCondition: SurfaceCondition;
  paintLiters: number;
  primerLiters: number;
  brushesCount: number;
  rollersCount: number;
  notes: string;
  estimatedDays: number;
  recommendedPainters: number;
}

export interface CreateQuotationDto {
  jobId: string;
  paint: number;
  primer: number;
  brushes: number;
  rollers: number;
  otherSupplies: number;
  paintersCount: number;
  workingDays: number;
  dailyRatePerPainter: number;
  notes: string;
}

export interface AssignPaintersDto {
  jobId: string;
  painterIds: string[];
}

export interface UpdateJobProgressDto {
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
  completionPercentage: number;
  expectedCompletionDate?: string;
}

export interface UploadJobPhotoDto {
  stage: PhotoStage;
  url: string;
  caption: string;
}

export interface RecordPaymentDto {
  jobId: string;
  amount: number;
  stage: PaymentStage;
  method: PaymentMethod;
  referenceCode?: string;
  customerId?: string | number;
  quotationId?: string | number;
  paymentStatus?: 'PENDING' | 'PAID' | 'FAILED';
}

export interface CreateReviewDto {
  jobId: string;
  rating: number;
  comment: string;
  confirmedCompletion: boolean;
}
