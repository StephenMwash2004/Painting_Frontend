import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  Plus,
  Search,
  Star,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { paintingJobsApi, paymentsApi, quotationsApi, reviewsApi } from '../../api';
import { JobLifecycleTracker } from '../../components/JobLifecycleTracker';
import { PaintingRequestForm } from '../../components/PaintingRequestForm';
import { PortalShell, type PortalNavItem } from '../../components/PortalShell';
import { SafeImage } from '../../components/SafeImage';
import { JobStatusText, PaymentStatusText, formatDate, formatKsh } from '../../components/StatusText';
import { navigate } from '../../router';
import type {
  PaintingJob,
  PaymentMethod,
  PaymentRecord,
  PaymentStage,
  User,
} from '../../types/painting';

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  hint: string;
  refPlaceholder: string;
}> = [
  {
    id: 'MPESA',
    label: 'M-Pesa',
    hint: 'Paybill / STK mobile money',
    refPlaceholder: 'M-Pesa code or phone (e.g. 0712...)',
  },
  {
    id: 'PAYPAL',
    label: 'PayPal',
    hint: 'Online PayPal checkout',
    refPlaceholder: 'PayPal email or Transaction ID',
  },
  {
    id: 'BANK',
    label: 'Bank',
    hint: 'Direct bank / EFT transfer',
    refPlaceholder: 'Bank transfer / EFT reference',
  },
];

interface ClientPortalProps {
  user: User;
  pathname: string;
  onLogout: () => void;
}

const CLIENT_NAV: PortalNavItem[] = [
  { id: 'overview', label: 'Overview', path: '/client', icon: LayoutDashboard },
  { id: 'jobs', label: 'My Painting Jobs', path: '/client/jobs', icon: Briefcase },
  { id: 'request', label: 'Request Service', path: '/client/request', icon: Plus },
  { id: 'payments', label: 'My Payments', path: '/client/payments', icon: CreditCard },
];

export function ClientPortal({ user, pathname, onLogout }: ClientPortalProps) {
  const [jobs, setJobs] = useState<PaintingJob[]>([]);
  const [standalonePayments, setStandalonePayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const loadClientJobs = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const [jobsRes, paymentsRes] = await Promise.allSettled([
      paintingJobsApi.list(),
      paymentsApi.list(),
    ]);

    if (paymentsRes.status === 'fulfilled') {
      setStandalonePayments(paymentsRes.value);
    }

    if (jobsRes.status === 'fulfilled') {
      setJobs(jobsRes.value);
    } else {
      const err = jobsRes.reason;
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 403) {
        setLoadError(
          'Your backend currently restricts GET /jobs from CUSTOMER accounts (403 Forbidden). Allow CUSTOMER role on GET /jobs in NestJS to view your job list.',
        );
      } else {
        setLoadError(err instanceof Error ? err.message : 'Unable to load your painting jobs.');
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadClientJobs();
  }, [loadClientJobs]);

  const jobMatch = pathname.match(/^\/client\/jobs\/([^/]+)$/);
  const activeJob = jobMatch ? jobs.find((j) => j.id === jobMatch[1]) || null : null;

  const activeNavId = pathname.startsWith('/client/request')
    ? 'request'
    : pathname.startsWith('/client/payments')
      ? 'payments'
      : pathname.startsWith('/client/jobs')
        ? 'jobs'
        : 'overview';

  const breadcrumb = activeJob
    ? `Client Portal / My Jobs / ${activeJob.jobCode}`
    : activeNavId === 'request'
      ? 'Client Portal / Request Painting Service'
      : activeNavId === 'payments'
        ? 'Client Portal / My Payments'
        : activeNavId === 'jobs'
          ? 'Client Portal / My Painting Jobs'
          : 'Client Portal / Overview';

  const pendingActionJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'QUOTED' ||
          ((j.status === 'COMPLETED' || j.status === 'VERIFIED') && !j.review),
      ),
    [jobs],
  );

  const filteredJobs = useMemo(() => {
    if (!searchQuery.trim()) return jobs;
    const q = searchQuery.toLowerCase();
    return jobs.filter(
      (j) =>
        j.jobCode.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.propertyType.toLowerCase().includes(q),
    );
  }, [jobs, searchQuery]);

  const totalPaid = jobs.reduce(
    (sum, j) => sum + j.payments.reduce((pSum, p) => pSum + p.amount, 0),
    0,
  );
  const totalQuoted = jobs.reduce((sum, j) => sum + (j.quotation?.totalAmount || 0), 0);

  return (
    <PortalShell
      portalTitle="Client Portal"
      user={user}
      navItems={CLIENT_NAV}
      activeNavId={activeNavId}
      breadcrumb={breadcrumb}
      onNavigate={(p) => navigate(p)}
      onLogout={onLogout}
      primaryAction={
        activeNavId !== 'request'
          ? {
              label: 'New Painting Request',
              onClick: () => navigate('/client/request'),
            }
          : undefined
      }
    >
      {loadError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-center justify-between gap-3"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={loadClientJobs}
            className="px-2.5 py-1 bg-white border border-red-200 rounded text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {jobMatch ? (
        activeJob ? (
          <ClientJobDetailView
            job={activeJob}
            onBack={() => navigate('/client/jobs')}
            onUpdated={loadClientJobs}
          />
        ) : loading ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
            Loading job details...
          </div>
        ) : (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center">
            <p className="text-sm font-semibold text-slate-800">Painting job not found</p>
            <button
              type="button"
              onClick={() => navigate('/client/jobs')}
              className="mt-4 px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Return to My Jobs
            </button>
          </div>
        )
      ) : activeNavId === 'request' ? (
        <PaintingRequestForm
          defaultLocation={user.location}
          customerId={user.id}
          onCreated={async (created) => {
            await loadClientJobs();
            navigate(`/client/jobs/${created.id}`);
          }}
          onCancel={() => navigate('/client')}
        />
      ) : activeNavId === 'payments' ? (
        <ClientPaymentsView
          user={user}
          jobs={jobs}
          standalonePayments={standalonePayments}
          onPaymentRecorded={loadClientJobs}
        />
      ) : activeNavId === 'jobs' ? (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="font-display text-2xl font-bold text-slate-900">My Painting Jobs</h1>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search job code or address..."
                className="pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg w-64"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((r) => (
                  <div key={r} className="h-10 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-slate-800">No painting requests yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Submit a painting service request to receive a site assessment and quotation.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/client/request')}
                  className="mt-4 px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Request Painting Service
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Job Code</th>
                      <th className="py-3 px-4">Property & Location</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Progress</th>
                      <th className="py-3 px-4 text-right">Quotation</th>
                      <th className="py-3 px-4">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {filteredJobs.map((job) => (
                      <tr
                        key={job.id}
                        onClick={() => navigate(`/client/jobs/${job.id}`)}
                        className="h-11 hover:bg-slate-50 cursor-pointer"
                      >
                        <td className="py-2.5 px-4 font-mono font-semibold text-blue-700 whitespace-nowrap">
                          {job.jobCode}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900">
                            {job.propertyType} · {job.scope} ({job.roomsOrWalls} rooms)
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[260px]">
                            {job.location}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <JobStatusText status={job.status} />
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                          {job.completionPercentage}%
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {job.quotation ? formatKsh(job.quotation.totalAmount) : '—'}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <PaymentStatusText status={job.paymentStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Client Overview */
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Welcome, {user.name.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track your painting requests, review itemized Ksh quotations, monitor crew progress, and manage payments.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">My Requests</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900">
                {jobs.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Active Work</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-blue-700">
                {jobs.filter((j) => ['ACTIVE', 'ASSIGNED', 'IN_PROGRESS'].includes(j.status)).length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Quotes Awaiting Decision</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-amber-700">
                {jobs.filter((j) => j.status === 'QUOTED').length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Total Paid</div>
              <div className="mt-2 font-mono tabular-nums text-xl font-bold text-emerald-700">
                {formatKsh(totalPaid)}
              </div>
              {totalQuoted > 0 && (
                <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
                  of {formatKsh(totalQuoted)} quoted
                </div>
              )}
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Pending Client Actions ({pendingActionJobs.length})
              </h2>
              <span className="text-xs text-slate-500">Quotations & completion reviews</span>
            </div>

            {pendingActionJobs.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-700">No pending actions right now.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Start a new painting request or open any job in My Painting Jobs to monitor progress.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {pendingActionJobs.map((job) => (
                  <div
                    key={job.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {job.jobCode}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {job.propertyType} · {job.scope}
                        </span>
                        <JobStatusText status={job.status} />
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {job.location} · Start {formatDate(job.desiredStartDate)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/client/jobs/${job.id}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer shrink-0"
                    >
                      <span>Review & Respond</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </PortalShell>
  );
}

function ClientJobDetailView({
  job,
  onBack,
  onUpdated,
}: {
  job: PaintingJob;
  onBack: () => void;
  onUpdated: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const totalQuoted = job.quotation?.totalAmount || 0;
  const totalPaid = job.payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingBalance = Math.max(0, totalQuoted - totalPaid);

  const [payStage, setPayStage] = useState<PaymentStage>(totalPaid === 0 ? 'DEPOSIT' : 'BALANCE');
  const [payAmount, setPayAmount] = useState(
    totalPaid === 0 ? Math.round(totalQuoted * 0.5) : remainingBalance,
  );
  const [payMethod, setPayMethod] = useState<PaymentMethod>('MPESA');
  const [payRef, setPayRef] = useState('');

  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [confirmedCompletion, setConfirmedCompletion] = useState(true);

  async function runAction(fn: () => Promise<void>, successMessage: string) {
    setBusy(true);
    setFeedback(null);
    try {
      await fn();
      await onUpdated();
      setFeedback({ type: 'ok', text: successMessage });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to complete action.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-2 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to My Painting Jobs</span>
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-xl font-bold text-slate-900">
                {job.jobCode} · {job.propertyType} ({job.scope})
              </h1>
              <JobStatusText status={job.status} />
            </div>
            <div className="mt-1.5 text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{job.location}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{job.roomsOrWalls} rooms/walls</span>
              <span aria-hidden="true">·</span>
              <span>Target start {formatDate(job.desiredStartDate)}</span>
              {job.expectedCompletionDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Expected finish {formatDate(job.expectedCompletionDate)}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div className="text-right">
              <div className="text-[11px] text-slate-500">Completion</div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                {job.completionPercentage}%
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-500">Quotation</div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                {job.quotation ? formatKsh(job.quotation.totalAmount) : 'Pending'}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-5">
          <JobLifecycleTracker status={job.status} />
        </div>

        {feedback && (
          <div
            role="status"
            className={`mt-5 p-3 rounded-lg border text-xs font-medium ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Quotation Review & Accept/Reject */}
          {job.quotation && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Quotation Summary
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Issued {formatDate(job.quotation.createdAt)} ·{' '}
                    {job.quotation.status === 'PENDING_CUSTOMER'
                      ? 'Awaiting your response'
                      : job.quotation.status === 'ACCEPTED'
                        ? `Accepted ${formatDate(job.quotation.respondedAt)}`
                        : `Declined ${formatDate(job.quotation.respondedAt)}`}
                  </p>
                </div>
                <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                  {formatKsh(job.quotation.totalAmount)}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <div className="font-semibold text-slate-900">Material Cost</div>
                  <div className="flex justify-between text-slate-600">
                    <span>Paint</span>
                    <span className="font-mono tabular-nums">{formatKsh(job.quotation.materialCosts.paint)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Primer</span>
                    <span className="font-mono tabular-nums">{formatKsh(job.quotation.materialCosts.primer)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Brushes & Rollers</span>
                    <span className="font-mono tabular-nums">
                      {formatKsh(job.quotation.materialCosts.brushes + job.quotation.materialCosts.rollers)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between font-semibold text-slate-900">
                    <span>Material Subtotal</span>
                    <span className="font-mono tabular-nums">{formatKsh(job.quotation.materialTotal)}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-slate-900">Labour Cost</div>
                  <div className="flex justify-between text-slate-600">
                    <span>Painters</span>
                    <span className="font-mono tabular-nums">{job.quotation.labourCosts.paintersCount}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Working Days</span>
                    <span className="font-mono tabular-nums">{job.quotation.labourCosts.workingDays} days</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Daily Rate / Painter</span>
                    <span className="font-mono tabular-nums">
                      {formatKsh(job.quotation.labourCosts.dailyRatePerPainter)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between font-semibold text-slate-900">
                    <span>Labour Subtotal</span>
                    <span className="font-mono tabular-nums">{formatKsh(job.quotation.labourTotal)}</span>
                  </div>
                </div>
              </div>

              {job.status === 'QUOTED' && (
                <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => quotationsApi.accept(job.quotation!.id).then(() => undefined),
                        'Quotation accepted. Your job is now ACTIVE.',
                      )
                    }
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Accept Quotation
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => quotationsApi.reject(job.quotation!.id).then(() => undefined),
                        'Quotation declined. Job cancelled.',
                      )
                    }
                    className="px-4 py-2 bg-white border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Reject Quotation
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Client Completion Confirmation & Review */}
          {(job.status === 'COMPLETED' || job.status === 'VERIFIED') && !job.review && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Confirm Completion & Leave Review
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Confirm that painting has finished satisfactorily and rate your crew.
              </p>

              <div className="mt-4 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 cursor-pointer"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-mono tabular-nums font-medium text-slate-700">
                  {rating} / 5
                </span>
              </div>

              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your feedback on finish quality and schedule..."
                className="mt-3 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />

              <label className="mt-3 flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={confirmedCompletion}
                  onChange={(e) => setConfirmedCompletion(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                <span>I confirm the painting work is completed.</span>
              </label>

              <button
                type="button"
                disabled={busy || !reviewComment.trim()}
                onClick={() =>
                  runAction(
                    () =>
                      reviewsApi
                        .create({
                          jobId: job.id,
                          rating,
                          comment: reviewComment.trim(),
                          confirmedCompletion,
                        })
                        .then(() => undefined),
                    'Completion confirmed and review saved.',
                  )
                }
                className="mt-4 px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Submit Review
              </button>
            </section>
          )}

          {/* Request & Site Specs */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Requested Work Details
              </h2>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">{job.description}</p>
              <div className="mt-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Preferred Colors: </span>
                {job.preferredColors.join(' · ')}
              </div>
            </div>

            {job.siteAssessment && (
              <div className="pt-4 border-t border-slate-200 text-xs">
                <div className="font-semibold text-slate-900 mb-2">Site Assessment Summary</div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-slate-500">Measured Area</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {job.siteAssessment.wallAreaSqm} m²
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Surface Condition</div>
                    <div className="font-medium text-slate-900">{job.siteAssessment.surfaceCondition}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Est. Duration</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {job.siteAssessment.estimatedDays} days
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Progress Photos */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Progress Photos ({job.photos.length})
            </h2>
            {job.photos.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Photos uploaded by you or your assigned painter will appear here.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {job.photos.map((photo) => (
                  <div key={photo.id} className="border border-slate-200 rounded-lg overflow-hidden">
                    <SafeImage src={photo.url} alt={photo.caption} className="w-full h-44 object-cover" />
                    <div className="p-3 bg-white">
                      <div className="text-[11px] font-semibold text-blue-700">
                        {photo.stage} · {formatDate(photo.uploadedAt)}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-800">{photo.caption}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Progress & Assigned Painters */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Job Progress & Crew
            </h2>
            <div className="mt-4">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600">Completion</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {job.completionPercentage}%
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-700 transition-all duration-300"
                  style={{ width: `${job.completionPercentage}%` }}
                />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-700 mb-2">Assigned Painters</div>
              {job.assignments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Painters will be assigned after quotation acceptance.
                </p>
              ) : (
                <ul className="space-y-2">
                  {job.assignments.map((asg) => (
                    <li key={asg.id} className="flex items-center justify-between text-xs py-1.5">
                      <div>
                        <div className="font-semibold text-slate-900">{asg.painterName}</div>
                        <div className="text-[11px] text-slate-500">{asg.specialty}</div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Assigned</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Payments */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">Payments</h2>
              <PaymentStatusText status={job.paymentStatus} />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Total</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {formatKsh(totalQuoted)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Paid</div>
                <div className="font-mono tabular-nums font-semibold text-emerald-700 mt-0.5">
                  {formatKsh(totalPaid)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Balance</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {formatKsh(remainingBalance)}
                </div>
              </div>
            </div>

            {job.payments.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
                {job.payments.map((p) => (
                  <div key={p.id} className="flex justify-between text-xs">
                    <span>
                      <span className="font-semibold text-slate-800">{p.stage}</span> · {p.method} ({p.referenceCode})
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatKsh(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {job.quotation?.status === 'ACCEPTED' && remainingBalance > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-200 space-y-3">
                <div className="text-xs font-semibold text-slate-800">
                  Make {totalPaid === 0 ? 'Deposit' : 'Balance'} Payment
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-600 mb-1.5">
                    Select Payment Method
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_METHODS.map((pm) => {
                      const active = payMethod === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPayMethod(pm.id)}
                          className={`px-2.5 py-2 text-left rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-700 bg-blue-50 text-blue-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-xs font-semibold">{pm.label}</div>
                          <div className="text-[10px] text-slate-500 truncate">{pm.hint}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={payStage}
                    onChange={(e) => {
                      const s = e.target.value as PaymentStage;
                      setPayStage(s);
                      if (s === 'DEPOSIT') setPayAmount(Math.round(totalQuoted * 0.5));
                      if (s === 'BALANCE' || s === 'FULL') setPayAmount(remainingBalance);
                    }}
                    aria-label="Payment stage"
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="DEPOSIT">Deposit (50%)</option>
                    <option value="BALANCE">Balance</option>
                    <option value="FULL">Full Amount</option>
                  </select>
                  <input
                    type="number"
                    min={100}
                    max={remainingBalance}
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    aria-label="Amount in Ksh"
                    className="px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder={
                    PAYMENT_METHODS.find((m) => m.id === payMethod)?.refPlaceholder ||
                    'Reference (optional)'
                  }
                  className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  disabled={busy || payAmount <= 0}
                  onClick={() =>
                    runAction(
                      () =>
                        paymentsApi
                          .record({
                            jobId: job.id,
                            quotationId: job.quotation?.id,
                            amount: payAmount,
                            stage: payStage,
                            method: payMethod,
                            referenceCode: payRef,
                          })
                          .then(() => undefined),
                      `Payment via ${payMethod} recorded.`,
                    )
                  }
                  className="w-full py-2 px-4 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Pay {formatKsh(payAmount)} via{' '}
                  {PAYMENT_METHODS.find((m) => m.id === payMethod)?.label}
                </button>
              </div>
            )}
          </section>

          {job.review && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900">Your Review</h2>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Confirmed</span>
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className={`h-4 w-4 ${
                      idx < job.review!.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-700">“{job.review.comment}”</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function ClientPaymentsView({
  user,
  jobs,
  standalonePayments,
  onPaymentRecorded,
}: {
  user: User;
  jobs: PaintingJob[];
  standalonePayments: PaymentRecord[];
  onPaymentRecorded: () => Promise<void>;
}) {
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || '1');
  const [quotationId, setQuotationId] = useState(jobs[0]?.quotation?.id || '1');
  const [stage, setStage] = useState<PaymentStage>('DEPOSIT');
  const [method, setMethod] = useState<PaymentMethod>('MPESA');
  const [amount, setAmount] = useState(0);
  const [referenceCode, setReferenceCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const jobPaymentRows = jobs.flatMap((job) =>
    job.payments.map((p) => ({
      ...p,
      jobCode: job.jobCode,
      propertyType: job.propertyType,
    })),
  );

  const rows =
    standalonePayments.length > 0
      ? standalonePayments.map((p) => ({
          ...p,
          jobCode: jobs.find((j) => j.id === p.jobId)?.jobCode || `JOB-${p.jobId || '001'}`,
        }))
      : jobPaymentRows;

  const activeMethodInfo = PAYMENT_METHODS.find((m) => m.id === method) || PAYMENT_METHODS[0];

  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await paymentsApi.record({
        jobId: selectedJobId,
        quotationId,
        customerId: user.id,
        amount,
        stage,
        method,
        referenceCode,
      });
      setFeedback({ type: 'ok', text: `Payment recorded via ${activeMethodInfo.label}.` });
      setReferenceCode('');
      await onPaymentRecorded();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to process payment.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">My Payments</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose M-Pesa, PayPal, or Bank Transfer to submit a payment and view receipts.
        </p>
      </div>

      {/* Make Payment Panel with PAYPAL, BANK, and MPESA */}
      <form
        onSubmit={handleSubmitPayment}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">Make a Payment</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Select your preferred payment channel: M-Pesa, PayPal, or Bank Transfer.
          </p>
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-3 rounded-lg border text-xs font-medium ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">Payment Method</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PAYMENT_METHODS.map((pm) => {
              const active = method === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setMethod(pm.id)}
                  className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 bg-blue-50/70 text-blue-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="text-sm font-semibold">{pm.label}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{pm.hint}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label htmlFor="pay-job" className="block text-xs font-medium text-slate-700 mb-1">
              Painting Job
            </label>
            {jobs.length > 0 ? (
              <select
                id="pay-job"
                value={selectedJobId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedJobId(nextId);
                  const matched = jobs.find((j) => j.id === nextId);
                  if (matched?.quotation?.id) setQuotationId(matched.quotation.id);
                }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.jobCode} · {j.propertyType}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="pay-job"
                type="number"
                min={1}
                required
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                placeholder="Job ID"
                className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            )}
          </div>

          <div>
            <label htmlFor="pay-quote" className="block text-xs font-medium text-slate-700 mb-1">
              Quotation ID
            </label>
            <input
              id="pay-quote"
              type="number"
              min={1}
              required
              value={quotationId}
              onChange={(e) => setQuotationId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="pay-stage" className="block text-xs font-medium text-slate-700 mb-1">
              Payment Stage
            </label>
            <select
              id="pay-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value as PaymentStage)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="DEPOSIT">Deposit</option>
              <option value="BALANCE">Balance</option>
              <option value="FULL">Full Amount</option>
            </select>
          </div>

          <div>
            <label htmlFor="pay-amount" className="block text-xs font-medium text-slate-700 mb-1">
              Amount (Ksh)
            </label>
            <input
              id="pay-amount"
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={referenceCode}
            onChange={(e) => setReferenceCode(e.target.value)}
            placeholder={activeMethodInfo.refPlaceholder}
            className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={busy || amount <= 0}
            className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            {busy ? 'Processing...' : `Pay ${formatKsh(amount)} via ${activeMethodInfo.label}`}
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No payments recorded on your account yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Job</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => navigate(`/client/jobs/${row.jobId}`)}
                    className="h-11 hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                      {formatDate(row.paidAt)}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-semibold text-blue-700">
                      {row.jobCode}
                    </td>
                    <td className="py-2.5 px-4 text-slate-800">{row.stage}</td>
                    <td className="py-2.5 px-4 text-slate-600">{row.method}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">{row.referenceCode}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {formatKsh(row.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
