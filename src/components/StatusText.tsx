import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Hammer,
  Ruler,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { JobStatus, PaymentStatus } from '../types/painting';

export function formatKsh(amount: number): string {
  return `Ksh ${amount.toLocaleString('en-KE')}`;
}

export function formatDate(isoDate?: string): string {
  if (!isoDate) return 'TBD';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const JOB_STATUS_META: Record<
  JobStatus,
  { label: string; colorClass: string; Icon: typeof Clock }
> = {
  PENDING_REVIEW: {
    label: 'Pending Admin Review',
    colorClass: 'text-amber-700',
    Icon: Clock,
  },
  ASSESSMENT_SCHEDULED: {
    label: 'Site Assessment Scheduled',
    colorClass: 'text-blue-700',
    Icon: Ruler,
  },
  ASSESSED: {
    label: 'Site Assessed',
    colorClass: 'text-blue-700',
    Icon: ClipboardCheck,
  },
  QUOTED: {
    label: 'Quotation Sent',
    colorClass: 'text-amber-700',
    Icon: FileText,
  },
  ACTIVE: {
    label: 'Active (Quote Accepted)',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  ASSIGNED: {
    label: 'Painter Assigned',
    colorClass: 'text-blue-700',
    Icon: UserCheck,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    colorClass: 'text-blue-700',
    Icon: Hammer,
  },
  COMPLETED: {
    label: 'Work Completed',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  VERIFIED: {
    label: 'Verified & Closed',
    colorClass: 'text-emerald-800',
    Icon: ShieldCheck,
  },
  CANCELLED: {
    label: 'Cancelled',
    colorClass: 'text-red-700',
    Icon: XCircle,
  },
  REJECTED: {
    label: 'Declined',
    colorClass: 'text-red-700',
    Icon: XCircle,
  },
};

export function JobStatusText({ status }: { status: JobStatus }) {
  const meta = JOB_STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function PaymentStatusText({ status }: { status: PaymentStatus }) {
  if (status === 'FULLY_PAID') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Fully Paid</span>
      </span>
    );
  }
  if (status === 'DEPOSIT_PAID') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Deposit Paid</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Unpaid</span>
    </span>
  );
}
