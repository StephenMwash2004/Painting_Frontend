import { Check } from 'lucide-react';
import type { JobStatus } from '../types/painting';

const LIFECYCLE_STEPS: Array<{ key: string; label: string }> = [
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'REVIEWED', label: 'Admin Review' },
  { key: 'ASSESSED', label: 'Site Assessment' },
  { key: 'QUOTED', label: 'Quotation' },
  { key: 'ACTIVE', label: 'Approved' },
  { key: 'ASSIGNED', label: 'Painter Assigned' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'VERIFIED', label: 'Completed & Verified' },
];

function getStepIndex(status: JobStatus): number {
  switch (status) {
    case 'PENDING_REVIEW':
      return 0;
    case 'ASSESSMENT_SCHEDULED':
      return 1;
    case 'ASSESSED':
      return 2;
    case 'QUOTED':
      return 3;
    case 'ACTIVE':
      return 4;
    case 'ASSIGNED':
      return 5;
    case 'IN_PROGRESS':
      return 6;
    case 'COMPLETED':
    case 'VERIFIED':
      return 7;
    case 'CANCELLED':
    case 'REJECTED':
      return -1;
  }
}

export function JobLifecycleTracker({ status }: { status: JobStatus }) {
  const currentIndex = getStepIndex(status);

  if (currentIndex === -1) {
    return (
      <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
        {status === 'REJECTED'
          ? 'This painting request was declined during admin review.'
          : 'This job was cancelled after the customer declined the quotation.'}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-1">
      <div className="min-w-[700px] grid grid-cols-8 gap-2">
        {LIFECYCLE_STEPS.map((step, idx) => {
          const completed = idx < currentIndex || (idx === 7 && status === 'VERIFIED');
          const active = idx === currentIndex && status !== 'VERIFIED';

          return (
            <div key={step.key} className="flex flex-col">
              <div className="flex items-center gap-2">
                <div
                  className={`h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold shrink-0 ${
                    completed
                      ? 'bg-emerald-600 text-white'
                      : active
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-500 border border-slate-300'
                  }`}
                >
                  {completed ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                </div>
                {idx < LIFECYCLE_STEPS.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 ${
                      idx < currentIndex ? 'bg-emerald-600' : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>
              <span
                className={`mt-1.5 text-[11px] leading-tight ${
                  active
                    ? 'font-semibold text-blue-700'
                    : completed
                      ? 'font-medium text-slate-900'
                      : 'text-slate-500'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
