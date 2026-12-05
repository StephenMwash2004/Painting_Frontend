import { ArrowRight, Search, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { usersApi } from '../api';
import type { CustomerProfile, PaintingJob, User } from '../types/painting';
import { JobStatusText, PaymentStatusText, formatDate, formatKsh } from './StatusText';

interface OverviewViewProps {
  user: User;
  jobs: PaintingJob[];
  painters: User[];
  onOpenJob: (jobId: string) => void;
  onRequestService: () => void;
}

export function OverviewView({
  user,
  jobs,
  painters,
  onOpenJob,
  onRequestService,
}: OverviewViewProps) {
  const scopedJobs = useMemo(() => {
    if (user.role === 'CUSTOMER') return jobs.filter((j) => j.customerId === user.id);
    if (user.role === 'PAINTER') {
      return jobs.filter((j) => j.assignments.some((a) => a.painterId === user.id));
    }
    return jobs;
  }, [jobs, user]);

  const activeJobsCount = scopedJobs.filter((j) =>
    ['ACTIVE', 'ASSIGNED', 'IN_PROGRESS'].includes(j.status),
  ).length;
  const completedJobsCount = scopedJobs.filter((j) =>
    ['COMPLETED', 'VERIFIED'].includes(j.status),
  ).length;
  const pendingActionJobs = scopedJobs.filter((j) => {
    if (user.role === 'CUSTOMER') return j.status === 'QUOTED' || (j.status === 'VERIFIED' && !j.review);
    if (user.role === 'ADMIN') {
      return ['PENDING_REVIEW', 'ASSESSMENT_SCHEDULED', 'ASSESSED', 'ACTIVE', 'COMPLETED'].includes(j.status);
    }
    return ['ASSIGNED', 'IN_PROGRESS'].includes(j.status);
  });

  const totalQuotedValue = scopedJobs.reduce((sum, j) => sum + (j.quotation?.totalAmount || 0), 0);
  const totalCollected = scopedJobs.reduce(
    (sum, j) => sum + j.payments.reduce((pSum, p) => pSum + p.amount, 0),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {user.role === 'CUSTOMER'
              ? `Welcome back, ${user.name.split(' ')[0]}`
              : user.role === 'ADMIN'
                ? 'Operations Command'
                : 'Painter Field Schedule'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.role === 'CUSTOMER'
              ? 'Monitor your painting requests, review Ksh quotations, and track crew progress.'
              : user.role === 'ADMIN'
                ? 'Review customer intake, coordinate site assessments, issue quotations, and dispatch crews.'
                : 'View your assigned sites, update completion progress, and upload Before/Progress/After photos.'}
          </p>
        </div>
        {user.role === 'CUSTOMER' && (
          <button
            type="button"
            onClick={onRequestService}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Painting Request
          </button>
        )}
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            {user.role === 'PAINTER' ? 'Assigned Jobs' : 'Total Jobs'}
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900">
            {scopedJobs.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Active / In Progress</div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-blue-700">
            {activeJobsCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            {user.role === 'ADMIN' ? 'Available Painters' : 'Completed Jobs'}
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-emerald-700">
            {user.role === 'ADMIN'
              ? painters.filter((p) => p.availabilityStatus === 'AVAILABLE').length
              : completedJobsCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            {user.role === 'PAINTER' ? 'Pending Action' : 'Collected / Quoted'}
          </div>
          <div className="mt-2 font-mono tabular-nums text-xl font-bold text-slate-900 truncate">
            {user.role === 'PAINTER'
              ? pendingActionJobs.length
              : `${formatKsh(totalCollected)}`}
          </div>
          {user.role !== 'PAINTER' && totalQuotedValue > 0 && (
            <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
              of {formatKsh(totalQuotedValue)}
            </div>
          )}
        </div>
      </div>

      {/* Action Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Action Queue ({pendingActionJobs.length})
          </h2>
          <span className="text-xs text-slate-500">Jobs requiring your next step</span>
        </div>

        {pendingActionJobs.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">No pending actions right now.</p>
            <p className="mt-1 text-xs text-slate-500">
              {user.role === 'CUSTOMER'
                ? 'Submit a new painting request whenever you are ready to schedule a project.'
                : 'All assigned tasks in your queue are up to date.'}
            </p>
            {user.role === 'CUSTOMER' && (
              <button
                type="button"
                onClick={onRequestService}
                className="mt-4 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Request Painting Service
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {pendingActionJobs.map((job) => (
              <div
                key={job.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {job.jobCode}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {job.propertyType} · {job.scope}
                    </span>
                    <JobStatusText status={job.status} />
                  </div>
                  <div className="mt-1 text-xs text-slate-500 truncate">
                    {job.customerName} · {job.location} · Start {formatDate(job.desiredStartDate)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenJob(job.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Open Job</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

interface JobsDirectoryProps {
  user: User;
  jobs: PaintingJob[];
  loading: boolean;
  onOpenJob: (jobId: string) => void;
  onRequestService: () => void;
}

type StatusFilter = 'ALL' | 'PENDING' | 'QUOTED' | 'ACTIVE' | 'DONE';

export function JobsDirectoryView({
  user,
  jobs,
  loading,
  onOpenJob,
  onRequestService,
}: JobsDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const filteredJobs = useMemo(() => {
    return jobs
      .filter((job) => {
        if (user.role === 'CUSTOMER' && job.customerId !== user.id) return false;
        if (user.role === 'PAINTER' && !job.assignments.some((a) => a.painterId === user.id)) {
          return false;
        }
        return true;
      })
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
          job.customerName.toLowerCase().includes(q) ||
          job.propertyType.toLowerCase().includes(q)
        );
      });
  }, [jobs, user, statusFilter, searchQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {user.role === 'PAINTER' ? 'Assigned Painting Jobs' : 'Painting Jobs'}
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search job code, location, client..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg w-60 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
          {user.role === 'CUSTOMER' && (
            <button
              type="button"
              onClick={onRequestService}
              className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Request Painting
            </button>
          )}
        </div>
      </div>

      {/* Segmented Status Filter */}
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
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">No painting jobs match this filter</p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your search filter or create a new painting request.
            </p>
            {user.role === 'CUSTOMER' && (
              <button
                type="button"
                onClick={onRequestService}
                className="mt-4 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Create Painting Request
              </button>
            )}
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
                    onClick={() => onOpenJob(job.id)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer h-11"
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
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {job.completionPercentage}%
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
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
  );
}

export function PaintersAndCustomersView({
  painters,
  customers,
  jobs,
  onPainterRegistered,
}: {
  painters: User[];
  customers: CustomerProfile[];
  jobs: PaintingJob[];
  onPainterRegistered?: () => Promise<void> | void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pPassword, setPPassword] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pSpec, setPSpec] = useState('Interior & Exterior');
  const [pExp, setPExp] = useState(2);
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleRegisterPainter(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormMsg(null);
    try {
      await usersApi.registerPainter({
        name: pName,
        email: pEmail,
        password: pPassword,
        phone: pPhone,
        specialization: pSpec,
        experienceYears: Number(pExp) || 1,
      });
      setFormMsg({ type: 'ok', text: `Painter ${pName.trim()} registered.` });
      setPName('');
      setPEmail('');
      setPPassword('');
      setPPhone('');
      setPSpec('Interior & Exterior');
      setPExp(2);
      setShowForm(false);
      await onPainterRegistered?.();
    } catch (err) {
      setFormMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to register painter.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Painters & Registered Customers
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Workforce availability for job dispatch alongside registered customer accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFormMsg(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{showForm ? 'Close Form' : 'Register Painter'}</span>
        </button>
      </div>

      {formMsg && (
        <div
          role="status"
          className={`p-3 rounded-lg border text-xs font-medium ${
            formMsg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {formMsg.text}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleRegisterPainter}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Register New Painter
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Painter full name"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={pEmail}
                onChange={(e) => setPEmail(e.target.value)}
                placeholder="painter@example.com"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={pPassword}
                onChange={(e) => setPPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={pPhone}
                onChange={(e) => setPPhone(e.target.value)}
                placeholder="0712345678"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Specialization</label>
              <input
                type="text"
                required
                value={pSpec}
                onChange={(e) => setPSpec(e.target.value)}
                placeholder="Interior & Exterior"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Years Experience</label>
              <input
                type="number"
                min={0}
                max={60}
                required
                value={pExp}
                onChange={(e) => setPExp(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {saving ? 'Registering...' : 'Register Painter'}
            </button>
          </div>
        </form>
      )}

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Painter Roster ({painters.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Painter</th>
                <th className="py-3 px-4">Specialty</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Availability</th>
                <th className="py-3 px-4 text-right">Active Jobs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {painters.map((p) => {
                const activeCount = jobs.filter(
                  (j) =>
                    ['ASSIGNED', 'IN_PROGRESS', 'ACTIVE'].includes(j.status) &&
                    j.assignments.some((a) => a.painterId === p.id),
                ).length;
                return (
                  <tr key={p.id} className="h-11 hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{p.name}</td>
                    <td className="py-2.5 px-4 text-slate-600">{p.specialty}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">{p.phone}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`font-medium ${
                          p.availabilityStatus === 'AVAILABLE'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {p.availabilityStatus === 'AVAILABLE' ? 'Available' : 'Assigned'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {activeCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Customers ({customers.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Address</th>
                <th className="py-3 px-4 text-right">Jobs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {customers.map((c) => (
                <tr key={c.id} className="h-11 hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{c.name}</td>
                  <td className="py-2.5 px-4 text-slate-600">{c.email}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">{c.phone}</td>
                  <td className="py-2.5 px-4 text-slate-600">{c.address}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {c.totalJobs}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function PaymentsLedgerView({
  user,
  jobs,
  onOpenJob,
}: {
  user: User;
  jobs: PaintingJob[];
  onOpenJob: (jobId: string) => void;
}) {
  const rows = jobs
    .filter((j) => (user.role === 'CUSTOMER' ? j.customerId === user.id : true))
    .flatMap((job) =>
      job.payments.map((p) => ({
        ...p,
        jobCode: job.jobCode,
        customerName: job.customerName,
        propertyType: job.propertyType,
      })),
    );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Payments Ledger</h1>
        <p className="mt-1 text-sm text-slate-600">
          Recorded deposit and balance settlements across painting jobs.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No payments have been recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Job</th>
                  <th className="py-3 px-4">Customer</th>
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
                    onClick={() => onOpenJob(row.jobId)}
                    className="h-11 hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                      {formatDate(row.paidAt)}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-semibold text-blue-700">
                      {row.jobCode}
                    </td>
                    <td className="py-2.5 px-4 text-slate-800">{row.customerName}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-700">{row.stage}</td>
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
