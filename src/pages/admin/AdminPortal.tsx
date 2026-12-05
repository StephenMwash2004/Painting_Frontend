import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CreditCard,
  LayoutDashboard,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  customersApi,
  painterAssignmentApi,
  paintingJobsApi,
  paymentsApi,
  quotationsApi,
  usersApi,
} from '../../api';
import { JobLifecycleTracker } from '../../components/JobLifecycleTracker';
import {
  PaintersAndCustomersView,
  PaymentsLedgerView,
} from '../../components/OverviewAndTables';
import { PortalShell, type PortalNavItem } from '../../components/PortalShell';
import { SafeImage } from '../../components/SafeImage';
import { JobStatusText, PaymentStatusText, formatDate, formatKsh } from '../../components/StatusText';
import { navigate } from '../../router';
import type {
  CustomerProfile,
  PaintingJob,
  PaymentMethod,
  PaymentStage,
  SurfaceCondition,
  User,
} from '../../types/painting';

interface AdminPortalProps {
  user: User;
  pathname: string;
  onLogout: () => void;
}

const ADMIN_NAV: PortalNavItem[] = [
  { id: 'overview', label: 'Operations Overview', path: '/admin', icon: LayoutDashboard },
  { id: 'jobs', label: 'All Painting Jobs', path: '/admin/jobs', icon: Briefcase },
  { id: 'painters', label: 'Painters & Customers', path: '/admin/painters', icon: Users },
  { id: 'payments', label: 'Payments Ledger', path: '/admin/payments', icon: CreditCard },
];

const SURFACE_CONDITIONS: SurfaceCondition[] = [
  'Good — Ready for Coat',
  'Minor Hairline Cracks',
  'Peeling Paint / Scraping Needed',
  'Damp / Plaster Repair Needed',
];

type StatusFilter = 'ALL' | 'PENDING' | 'QUOTED' | 'ACTIVE' | 'DONE';

export function AdminPortal({ user, pathname, onLogout }: AdminPortalProps) {
  const [jobs, setJobs] = useState<PaintingJob[]>([]);
  const [painters, setPainters] = useState<User[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [jobsRes, paintersRes, customersRes] = await Promise.allSettled([
        paintingJobsApi.list(),
        usersApi.listPainters(),
        customersApi.listAll(),
      ]);
      const errors: string[] = [];
      if (jobsRes.status === 'fulfilled') setJobs(jobsRes.value);
      else errors.push(jobsRes.reason instanceof Error ? jobsRes.reason.message : 'Unable to load jobs');
      if (paintersRes.status === 'fulfilled') setPainters(paintersRes.value);
      else errors.push(paintersRes.reason instanceof Error ? paintersRes.reason.message : 'Unable to load painters');
      if (customersRes.status === 'fulfilled') setCustomers(customersRes.value);
      else errors.push(customersRes.reason instanceof Error ? customersRes.reason.message : 'Unable to load customers');
      if (errors.length > 0) {
        setLoadError(errors[0]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const jobMatch = pathname.match(/^\/admin\/jobs\/([^/]+)$/);
  const activeJob = jobMatch ? jobs.find((j) => j.id === jobMatch[1]) || null : null;

  const activeNavId = pathname.startsWith('/admin/painters')
    ? 'painters'
    : pathname.startsWith('/admin/payments')
      ? 'payments'
      : pathname.startsWith('/admin/jobs')
        ? 'jobs'
        : 'overview';

  const breadcrumb = activeJob
    ? `Admin Portal / Jobs / ${activeJob.jobCode}`
    : activeNavId === 'painters'
      ? 'Admin Portal / Painters & Customers'
      : activeNavId === 'payments'
        ? 'Admin Portal / Payments Ledger'
        : activeNavId === 'jobs'
          ? 'Admin Portal / All Painting Jobs'
          : 'Admin Portal / Operations Overview';

  const adminActionQueue = useMemo(
    () =>
      jobs.filter((j) =>
        ['PENDING_REVIEW', 'ASSESSMENT_SCHEDULED', 'ASSESSED', 'ACTIVE', 'COMPLETED'].includes(
          j.status,
        ),
      ),
    [jobs],
  );

  const filteredJobs = useMemo(() => {
    return jobs
      .filter((job) => {
        if (statusFilter === 'PENDING') {
          return ['PENDING_REVIEW', 'ASSESSMENT_SCHEDULED', 'ASSESSED'].includes(job.status);
        }
        if (statusFilter === 'QUOTED') return job.status === 'QUOTED';
        if (statusFilter === 'ACTIVE') {
          return ['ACTIVE', 'ASSIGNED', 'IN_PROGRESS'].includes(job.status);
        }
        if (statusFilter === 'DONE') {
          return ['COMPLETED', 'VERIFIED', 'CANCELLED', 'REJECTED'].includes(job.status);
        }
        return true;
      })
      .filter((job) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          job.jobCode.toLowerCase().includes(q) ||
          job.location.toLowerCase().includes(q) ||
          job.customerName.toLowerCase().includes(q)
        );
      });
  }, [jobs, statusFilter, searchQuery]);

  const totalCollected = jobs.reduce(
    (sum, j) => sum + j.payments.reduce((pSum, p) => pSum + p.amount, 0),
    0,
  );
  const totalQuoted = jobs.reduce((sum, j) => sum + (j.quotation?.totalAmount || 0), 0);

  return (
    <PortalShell
      portalTitle="Admin Operations"
      user={user}
      navItems={ADMIN_NAV}
      activeNavId={activeNavId}
      breadcrumb={breadcrumb}
      onNavigate={(p) => navigate(p)}
      onLogout={onLogout}
    >
      {loadError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-center justify-between gap-3"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={loadAdminData}
            className="px-2.5 py-1 bg-white border border-red-200 rounded text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {jobMatch ? (
        activeJob ? (
          <AdminJobDetailView
            job={activeJob}
            painters={painters}
            onBack={() => navigate('/admin/jobs')}
            onUpdated={loadAdminData}
          />
        ) : loading ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
            Loading job record...
          </div>
        ) : (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center">
            <p className="text-sm font-semibold text-slate-800">Job not found</p>
            <button
              type="button"
              onClick={() => navigate('/admin/jobs')}
              className="mt-4 px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Return to All Jobs
            </button>
          </div>
        )
      ) : activeNavId === 'painters' ? (
        <PaintersAndCustomersView
          painters={painters}
          customers={customers}
          jobs={jobs}
          onPainterRegistered={loadAdminData}
        />
      ) : activeNavId === 'payments' ? (
        <PaymentsLedgerView
          user={user}
          jobs={jobs}
          onOpenJob={(id) => navigate(`/admin/jobs/${id}`)}
        />
      ) : activeNavId === 'jobs' ? (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="font-display text-2xl font-bold text-slate-900">All Painting Jobs</h1>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search job, client, location..."
                className="pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg w-64"
              />
            </div>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'All Jobs' },
                { id: 'PENDING', label: 'Review & Assessment' },
                { id: 'QUOTED', label: 'Quoted' },
                { id: 'ACTIVE', label: 'Active & In Progress' },
                { id: 'DONE', label: 'Completed / Closed' },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((r) => (
                  <div key={r} className="h-10 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Job Code</th>
                      <th className="py-3 px-4">Property & Location</th>
                      <th className="py-3 px-4">Customer</th>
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
                        onClick={() => navigate(`/admin/jobs/${job.id}`)}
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
                        <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                          {job.customerName}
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
        /* Admin Overview */
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Operations Command
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review customer painting requests, manage site assessments, issue Ksh quotations, dispatch painters, and verify completion.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Total Jobs</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900">
                {jobs.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Active / In Progress</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-blue-700">
                {jobs.filter((j) => ['ACTIVE', 'ASSIGNED', 'IN_PROGRESS'].includes(j.status)).length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Available Painters</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-emerald-700">
                {painters.filter((p) => p.availabilityStatus === 'AVAILABLE').length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Collected Revenue</div>
              <div className="mt-2 font-mono tabular-nums text-xl font-bold text-slate-900">
                {formatKsh(totalCollected)}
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
                Admin Action Queue ({adminActionQueue.length})
              </h2>
              <span className="text-xs text-slate-500">
                Requests awaiting review, assessment, quotation, assignment, or verification
              </span>
            </div>

            {adminActionQueue.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                All operational steps are currently up to date.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {adminActionQueue.map((job) => (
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
                        {job.customerName} · {job.location} · Start {formatDate(job.desiredStartDate)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/jobs/${job.id}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer shrink-0"
                    >
                      <span>Manage Job</span>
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

function AdminJobDetailView({
  job,
  painters,
  onBack,
  onUpdated,
}: {
  job: PaintingJob;
  painters: User[];
  onBack: () => void;
  onUpdated: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [adminNote, setAdminNote] = useState('');

  // Site Assessment
  const [wallAreaSqm, setWallAreaSqm] = useState(job.siteAssessment?.wallAreaSqm || 0);
  const [surfaceCondition, setSurfaceCondition] = useState<SurfaceCondition>(
    job.siteAssessment?.surfaceCondition || 'Good — Ready for Coat',
  );
  const [paintLiters, setPaintLiters] = useState(job.siteAssessment?.materialsRequired.paintLiters || 0);
  const [primerLiters, setPrimerLiters] = useState(job.siteAssessment?.materialsRequired.primerLiters || 0);
  const [brushesCount, setBrushesCount] = useState(job.siteAssessment?.materialsRequired.brushesCount || 0);
  const [rollersCount, setRollersCount] = useState(job.siteAssessment?.materialsRequired.rollersCount || 0);
  const [estimatedDays, setEstimatedDays] = useState(job.siteAssessment?.estimatedDays || 1);
  const [recommendedPainters, setRecommendedPainters] = useState(
    job.siteAssessment?.recommendedPainters || 1,
  );
  const [assessmentNotes, setAssessmentNotes] = useState(
    job.siteAssessment?.materialsRequired.notes || '',
  );

  // Quotation
  const [paintCost, setPaintCost] = useState(0);
  const [primerCost, setPrimerCost] = useState(0);
  const [brushesCost, setBrushesCost] = useState(0);
  const [rollersCost, setRollersCost] = useState(0);
  const [otherSuppliesCost, setOtherSuppliesCost] = useState(0);
  const [quotePaintersCount, setQuotePaintersCount] = useState(
    job.siteAssessment?.recommendedPainters || 1,
  );
  const [quoteWorkingDays, setQuoteWorkingDays] = useState(job.siteAssessment?.estimatedDays || 1);
  const [dailyRatePerPainter, setDailyRatePerPainter] = useState(0);
  const [quoteNotes, setQuoteNotes] = useState('');

  // Assignment
  const [selectedPainterIds, setSelectedPainterIds] = useState<string[]>(
    job.assignments.map((a) => a.painterId),
  );

  // Manual Payment Recording
  const totalQuoted = job.quotation?.totalAmount || 0;
  const totalPaid = job.payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingBalance = Math.max(0, totalQuoted - totalPaid);
  const [payStage, setPayStage] = useState<PaymentStage>(totalPaid === 0 ? 'DEPOSIT' : 'BALANCE');
  const [payAmount, setPayAmount] = useState(
    totalPaid === 0 ? Math.round(totalQuoted * 0.5) : remainingBalance,
  );
  const [payMethod, setPayMethod] = useState<PaymentMethod>('MPESA');
  const [payRef, setPayRef] = useState('');

  const materialTotal =
    Number(paintCost) +
    Number(primerCost) +
    Number(brushesCost) +
    Number(rollersCost) +
    Number(otherSuppliesCost);
  const labourTotal =
    Number(quotePaintersCount) * Number(quoteWorkingDays) * Number(dailyRatePerPainter);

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
        text: err instanceof Error ? err.message : 'Unable to complete operation.',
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
              <span>Back to All Jobs</span>
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-xl font-bold text-slate-900">
                {job.jobCode} · {job.propertyType} ({job.scope})
              </h1>
              <JobStatusText status={job.status} />
            </div>
            <div className="mt-1.5 text-xs text-slate-600">
              {job.customerName} · {job.location} · {job.roomsOrWalls} rooms/walls · Start{' '}
              {formatDate(job.desiredStartDate)}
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
          {/* Step 3: Admin Review */}
          {job.status === 'PENDING_REVIEW' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-900">
                03. Review Customer Request
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Available painters: {painters.filter((p) => p.availabilityStatus === 'AVAILABLE').length} of {painters.length}.
              </p>
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Internal review note or scheduling instructions..."
                className="mt-4 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () =>
                        paintingJobsApi
                          .adminDecision(job.id, {
                            decision: 'ACCEPT',
                            note: adminNote,
                            scheduleAssessment: true,
                          })
                          .then(() => undefined),
                      'Request accepted and moved to Site Assessment.',
                    )
                  }
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Accept & Schedule Site Assessment
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () =>
                        paintingJobsApi
                          .adminDecision(job.id, {
                            decision: 'ACCEPT',
                            note: adminNote,
                            scheduleAssessment: false,
                          })
                          .then(() => undefined),
                      'Request accepted and ready for quotation.',
                    )
                  }
                  className="px-4 py-2 bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Accept & Quote Directly
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () =>
                        paintingJobsApi
                          .adminDecision(job.id, {
                            decision: 'REJECT',
                            note: adminNote || 'Declined by admin.',
                          })
                          .then(() => undefined),
                      'Request marked as declined.',
                    )
                  }
                  className="px-4 py-2 bg-white border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Decline Request
                </button>
              </div>
            </section>
          )}

          {/* Step 4: Site Assessment */}
          {(job.status === 'ASSESSMENT_SCHEDULED' || job.status === 'ASSESSED') && !job.quotation && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-900">
                04. Record Site Assessment
              </h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Wall Area (m²)</label>
                  <input
                    type="number"
                    min={1}
                    value={wallAreaSqm}
                    onChange={(e) => setWallAreaSqm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Surface Condition</label>
                  <select
                    value={surfaceCondition}
                    onChange={(e) => setSurfaceCondition(e.target.value as SurfaceCondition)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {SURFACE_CONDITIONS.map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Paint / Primer (Liters)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={paintLiters}
                      onChange={(e) => setPaintLiters(Number(e.target.value))}
                      aria-label="Paint liters"
                      className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      min={0}
                      value={primerLiters}
                      onChange={(e) => setPrimerLiters(Number(e.target.value))}
                      aria-label="Primer liters"
                      className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Brushes / Rollers</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={brushesCount}
                      onChange={(e) => setBrushesCount(Number(e.target.value))}
                      aria-label="Brushes"
                      className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      min={1}
                      value={rollersCount}
                      onChange={(e) => setRollersCount(Number(e.target.value))}
                      aria-label="Rollers"
                      className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Est. Days</label>
                  <input
                    type="number"
                    min={1}
                    value={estimatedDays}
                    onChange={(e) => setEstimatedDays(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Recommended Painters</label>
                  <input
                    type="number"
                    min={1}
                    value={recommendedPainters}
                    onChange={(e) => setRecommendedPainters(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={assessmentNotes}
                onChange={(e) => setAssessmentNotes(e.target.value)}
                placeholder="Preparation and surface notes..."
                className="mt-3 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () =>
                      paintingJobsApi
                        .submitSiteAssessment(job.id, {
                          wallAreaSqm,
                          surfaceCondition,
                          paintLiters,
                          primerLiters,
                          brushesCount,
                          rollersCount,
                          notes: assessmentNotes,
                          estimatedDays,
                          recommendedPainters,
                        })
                        .then(() => undefined),
                    'Site assessment saved.',
                  )
                }
                className="mt-4 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Save Site Assessment
              </button>
            </section>
          )}

          {/* Step 5: Quotation Generator */}
          {(job.status === 'ASSESSED' || job.status === 'ASSESSMENT_SCHEDULED') && !job.quotation && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-900">
                05. Generate Quotation (Ksh)
              </h2>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Paint</label>
                  <input
                    type="number"
                    min={0}
                    value={paintCost}
                    onChange={(e) => setPaintCost(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Primer</label>
                  <input
                    type="number"
                    min={0}
                    value={primerCost}
                    onChange={(e) => setPrimerCost(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Brushes</label>
                  <input
                    type="number"
                    min={0}
                    value={brushesCost}
                    onChange={(e) => setBrushesCost(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Rollers</label>
                  <input
                    type="number"
                    min={0}
                    value={rollersCost}
                    onChange={(e) => setRollersCost(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Other Supplies</label>
                  <input
                    type="number"
                    min={0}
                    value={otherSuppliesCost}
                    onChange={(e) => setOtherSuppliesCost(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Painters</label>
                  <input
                    type="number"
                    min={1}
                    value={quotePaintersCount}
                    onChange={(e) => setQuotePaintersCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Days</label>
                  <input
                    type="number"
                    min={1}
                    value={quoteWorkingDays}
                    onChange={(e) => setQuoteWorkingDays(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Daily Rate</label>
                  <input
                    type="number"
                    min={100}
                    value={dailyRatePerPainter}
                    onChange={(e) => setDailyRatePerPainter(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap justify-between text-xs">
                <span>Materials: <strong className="font-mono">{formatKsh(materialTotal)}</strong></span>
                <span>Labour: <strong className="font-mono">{formatKsh(labourTotal)}</strong></span>
                <span className="text-blue-700">Total: <strong className="font-mono">{formatKsh(materialTotal + labourTotal)}</strong></span>
              </div>

              <input
                type="text"
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                className="mt-3 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () =>
                      quotationsApi
                        .create({
                          jobId: job.id,
                          paint: paintCost,
                          primer: primerCost,
                          brushes: brushesCost,
                          rollers: rollersCost,
                          otherSupplies: otherSuppliesCost,
                          paintersCount: quotePaintersCount,
                          workingDays: quoteWorkingDays,
                          dailyRatePerPainter,
                          notes: quoteNotes,
                        })
                        .then(() => undefined),
                    'Quotation sent to client.',
                  )
                }
                className="mt-4 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Send Quotation to Client
              </button>
            </section>
          )}

          {/* Step 7: Painter Assignment */}
          {(job.status === 'ACTIVE' || job.status === 'ASSIGNED') && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-900">
                07. Assign Painter Crew
              </h2>
              <div className="mt-4 space-y-2">
                {painters.map((p) => {
                  const checked = selectedPainterIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-lg border cursor-pointer ${
                        checked ? 'border-blue-700 bg-blue-50/50' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedPainterIds((prev) =>
                              prev.includes(p.id)
                                ? prev.filter((id) => id !== p.id)
                                : [...prev, p.id],
                            )
                          }
                          className="h-4 w-4 rounded border-slate-300 text-blue-700"
                        />
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{p.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {p.specialty} · {p.phone}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-medium ${
                          p.availabilityStatus === 'AVAILABLE' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {p.availabilityStatus === 'AVAILABLE' ? 'Available' : 'On Active Job'}
                      </span>
                    </label>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={busy || selectedPainterIds.length === 0}
                onClick={() =>
                  runAction(
                    () =>
                      painterAssignmentApi
                        .assign({ jobId: job.id, painterIds: selectedPainterIds })
                        .then(() => undefined),
                    'Painters assigned and notified.',
                  )
                }
                className="mt-4 px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Assign Selected Painters
              </button>
            </section>
          )}

          {/* Step 11: Verify Completion */}
          {job.status === 'COMPLETED' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-900">
                11. Verify Completed Work
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Crew marked this job 100% complete. Verify finish quality to close the job.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () => paintingJobsApi.verifyCompletion(job.id).then(() => undefined),
                    'Job verified and closed.',
                  )
                }
                className="mt-4 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Verify Completion & Close Job
              </button>
            </section>
          )}

          {/* Job Description & Site Photos */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Work Specifications</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{job.description}</p>
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Colors: </span>
              {job.preferredColors.join(' · ')}
            </div>
            {job.adminDecisionNote && (
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Internal Admin Note: </span>
                {job.adminDecisionNote}
              </div>
            )}
          </section>

          {job.photos.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Site Photos ({job.photos.length})
              </h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {job.photos.map((photo) => (
                  <div key={photo.id} className="border border-slate-200 rounded-lg overflow-hidden">
                    <SafeImage src={photo.url} alt={photo.caption} className="w-full h-40 object-cover" />
                    <div className="p-3 bg-white">
                      <div className="text-[11px] font-semibold text-blue-700">
                        {photo.stage} · {formatDate(photo.uploadedAt)}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-800">{photo.caption}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right 5 Cols */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Customer & Assigned Crew
            </h2>
            <div className="mt-3 text-xs space-y-1 pb-4 border-b border-slate-200">
              <div className="font-semibold text-slate-900">{job.customerName}</div>
              <div className="text-slate-600">
                {job.customerPhone} · {job.customerEmail}
              </div>
            </div>
            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-700 mb-2">Assigned Painters</div>
              {job.assignments.length === 0 ? (
                <p className="text-xs text-slate-500">No painters assigned yet.</p>
              ) : (
                <ul className="space-y-2">
                  {job.assignments.map((a) => (
                    <li key={a.id} className="flex items-center justify-between text-xs">
                      <span>{a.painterName}</span>
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Assigned</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">Payments</h2>
              <PaymentStatusText status={job.paymentStatus} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Quoted</div>
                <div className="font-mono tabular-nums font-semibold">{formatKsh(totalQuoted)}</div>
              </div>
              <div>
                <div className="text-slate-500">Collected</div>
                <div className="font-mono tabular-nums font-semibold text-emerald-700">
                  {formatKsh(totalPaid)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Balance</div>
                <div className="font-mono tabular-nums font-semibold">{formatKsh(remainingBalance)}</div>
              </div>
            </div>

            {job.quotation?.status === 'ACCEPTED' && remainingBalance > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
                <div className="text-xs font-semibold text-slate-800">Record Manual Payment</div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={payStage}
                    onChange={(e) => setPayStage(e.target.value as PaymentStage)}
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="DEPOSIT">Deposit</option>
                    <option value="BALANCE">Balance</option>
                    <option value="FULL">Full</option>
                  </select>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="MPESA">M-Pesa</option>
                    <option value="PAYPAL">PayPal</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={100}
                    max={remainingBalance}
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Reference"
                    className="px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy || payAmount <= 0}
                  onClick={() =>
                    runAction(
                      () =>
                        paymentsApi
                          .record({
                            jobId: job.id,
                            amount: payAmount,
                            stage: payStage,
                            method: payMethod,
                            referenceCode: payRef,
                          })
                          .then(() => undefined),
                      'Payment recorded.',
                    )
                  }
                  className="w-full py-2 px-3 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Record {formatKsh(payAmount)}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
