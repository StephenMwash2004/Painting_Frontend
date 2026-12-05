import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  ImagePlus,
  LayoutDashboard,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { paintingJobsApi } from '../../api';
import { PortalShell, type PortalNavItem } from '../../components/PortalShell';
import { SafeImage } from '../../components/SafeImage';
import { JobStatusText, formatDate } from '../../components/StatusText';
import { navigate } from '../../router';
import type { PaintingJob, PhotoStage, User } from '../../types/painting';

interface PainterPortalProps {
  user: User;
  pathname: string;
  onLogout: () => void;
}

const PAINTER_NAV: PortalNavItem[] = [
  { id: 'overview', label: 'Field Schedule', path: '/painter', icon: LayoutDashboard },
  { id: 'jobs', label: 'My Assigned Jobs', path: '/painter/jobs', icon: Briefcase },
];

export function PainterPortal({ user, pathname, onLogout }: PainterPortalProps) {
  const [jobs, setJobs] = useState<PaintingJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAssignedJobs = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await paintingJobsApi.list();
      setJobs(list);
    } catch (err) {
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 403) {
        setLoadError(
          'Your backend currently restricts GET /jobs from PAINTER accounts (403 Forbidden). Allow PAINTER role on GET /jobs (or expose assigned jobs) in NestJS to view assignments.',
        );
      } else {
        setLoadError(err instanceof Error ? err.message : 'Unable to load assigned jobs.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignedJobs();
  }, [loadAssignedJobs]);

  const jobMatch = pathname.match(/^\/painter\/jobs\/([^/]+)$/);
  const activeJob = jobMatch ? jobs.find((j) => j.id === jobMatch[1]) || null : null;
  const activeNavId = pathname.startsWith('/painter/jobs') ? 'jobs' : 'overview';

  const breadcrumb = activeJob
    ? `Painter Portal / Assigned Jobs / ${activeJob.jobCode}`
    : activeNavId === 'jobs'
      ? 'Painter Portal / My Assigned Jobs'
      : 'Painter Portal / Field Schedule';

  const activeJobs = jobs.filter((j) =>
    ['ACTIVE', 'ASSIGNED', 'IN_PROGRESS'].includes(j.status),
  );
  const completedJobs = jobs.filter((j) => ['COMPLETED', 'VERIFIED'].includes(j.status));

  return (
    <PortalShell
      portalTitle="Painter Field Portal"
      user={user}
      navItems={PAINTER_NAV}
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
            onClick={loadAssignedJobs}
            className="px-2.5 py-1 bg-white border border-red-200 rounded text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {jobMatch ? (
        activeJob ? (
          <PainterJobDetailView
            job={activeJob}
            onBack={() => navigate('/painter/jobs')}
            onUpdated={loadAssignedJobs}
          />
        ) : loading ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
            Loading assigned job...
          </div>
        ) : (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center">
            <p className="text-sm font-semibold text-slate-800">
              Job not found or not assigned to you
            </p>
            <button
              type="button"
              onClick={() => navigate('/painter/jobs')}
              className="mt-4 px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Return to My Assigned Jobs
            </button>
          </div>
        )
      ) : activeNavId === 'jobs' ? (
        <div className="space-y-5">
          <h1 className="font-display text-2xl font-bold text-slate-900">My Assigned Jobs</h1>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((r) => (
                  <div key={r} className="h-10 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                You have no painting jobs assigned right now.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Job Code</th>
                      <th className="py-3 px-4">Site & Scope</th>
                      <th className="py-3 px-4">Client Contact</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Completion</th>
                      <th className="py-3 px-4">Target Finish</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {jobs.map((job) => (
                      <tr
                        key={job.id}
                        onClick={() => navigate(`/painter/jobs/${job.id}`)}
                        className="h-11 hover:bg-slate-50 cursor-pointer"
                      >
                        <td className="py-2.5 px-4 font-mono font-semibold text-blue-700 whitespace-nowrap">
                          {job.jobCode}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900">
                            {job.propertyType} · {job.scope} ({job.roomsOrWalls} rooms)
                          </div>
                          <div className="text-[11px] text-slate-500">{job.location}</div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                          {job.customerName} · {job.customerPhone}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <JobStatusText status={job.status} />
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                          {job.completionPercentage}%
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                          {formatDate(job.expectedCompletionDate)}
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
        /* Painter Overview */
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Field Schedule · {user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              View only your assigned painting jobs, update work status, and upload Before, Progress, and After photos.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Total Assigned Jobs</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900">
                {jobs.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Active On Site</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-blue-700">
                {activeJobs.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Completed Sites</div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-emerald-700">
                {completedJobs.length}
              </div>
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Active Assigned Sites ({activeJobs.length})
              </h2>
              <span className="text-xs text-slate-500">Ready for progress updates & photo uploads</span>
            </div>

            {activeJobs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No active jobs assigned right now. Check My Assigned Jobs for completed history.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {activeJobs.map((job) => (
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
                        {job.location} · Progress {job.completionPercentage}% · Target{' '}
                        {formatDate(job.expectedCompletionDate)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/painter/jobs/${job.id}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer shrink-0"
                    >
                      <span>Update Work</span>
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

function PainterJobDetailView({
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

  const [progressStatus, setProgressStatus] = useState<'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED'>(
    job.status === 'COMPLETED'
      ? 'COMPLETED'
      : job.status === 'IN_PROGRESS'
        ? 'IN_PROGRESS'
        : 'ASSIGNED',
  );
  const [completionPct, setCompletionPct] = useState(job.completionPercentage);
  const [expectedDate, setExpectedDate] = useState(job.expectedCompletionDate || '');

  const [photoStage, setPhotoStage] = useState<PhotoStage>('PROGRESS');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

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
        text: err instanceof Error ? err.message : 'Unable to update job.',
      });
    } finally {
      setBusy(false);
    }
  }

  function handleLocalPhotoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
        if (!photoCaption) setPhotoCaption(file.name.replace(/\.[^.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  }

  const canUpdateWork = ['ACTIVE', 'ASSIGNED', 'IN_PROGRESS'].includes(job.status);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-2 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to My Assigned Jobs</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-xl font-bold text-slate-900">
                {job.jobCode} · {job.propertyType} ({job.scope})
              </h1>
              <JobStatusText status={job.status} />
            </div>
            <div className="mt-1.5 text-xs text-slate-600">
              {job.location} · {job.roomsOrWalls} rooms/walls · Client: {job.customerName} (
              {job.customerPhone})
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[11px] text-slate-500">Completion</div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
              {job.completionPercentage}%
            </div>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`mt-4 p-3 rounded-lg border text-xs font-medium ${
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
          {canUpdateWork && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Update Work Status & Progress
                </h2>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={progressStatus}
                      onChange={(e) => {
                        const next = e.target.value as 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
                        setProgressStatus(next);
                        if (next === 'COMPLETED') setCompletionPct(100);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="ASSIGNED">Assigned</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Completion ({completionPct}%)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={completionPct}
                      onChange={(e) => setCompletionPct(Number(e.target.value))}
                      className="w-full mt-2 accent-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Expected Finish
                    </label>
                    <input
                      type="date"
                      value={expectedDate}
                      onChange={(e) => setExpectedDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () =>
                        paintingJobsApi
                          .updateProgress(job.id, {
                            status: progressStatus,
                            completionPercentage: completionPct,
                            expectedCompletionDate: expectedDate || undefined,
                          })
                          .then(() => undefined),
                      'Job progress updated.',
                    )
                  }
                  className="mt-4 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Save Progress Update
                </button>
              </div>

              <div className="pt-5 border-t border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  Upload Before / Progress / After Photos
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={photoStage}
                    onChange={(e) => setPhotoStage(e.target.value as PhotoStage)}
                    aria-label="Photo stage"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="BEFORE">Before Photo</option>
                    <option value="PROGRESS">Progress Photo</option>
                    <option value="AFTER">After Photo</option>
                  </select>
                  <input
                    type="text"
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="Photo caption..."
                    className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{photoUrl ? 'Change Photo' : 'Choose Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLocalPhotoFile}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={busy || !photoUrl}
                    onClick={() =>
                      runAction(
                        () =>
                          paintingJobsApi
                            .uploadPhoto(job.id, {
                              stage: photoStage,
                              url: photoUrl,
                              caption: photoCaption || `${photoStage} site update`,
                            })
                            .then(() => {
                              setPhotoUrl('');
                              setPhotoCaption('');
                            }),
                        'Site photo uploaded.',
                      )
                    }
                    className="ml-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Upload Photo
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Site Photos */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Site Photography ({job.photos.length})
            </h2>
            {job.photos.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No photos uploaded yet for this job.</p>
            ) : (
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
            )}
          </section>
        </div>

        {/* Right 5 Cols: Technical Paint Spec Only (Zero financial data) */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Technical Scope & Colors
            </h2>
            <p className="text-xs text-slate-700 leading-relaxed">{job.description}</p>
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Colors: </span>
              {job.preferredColors.join(' · ')}
            </div>

            {job.siteAssessment && (
              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="font-semibold text-slate-900">Material & Surface Requirements</div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Wall Area</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {job.siteAssessment.wallAreaSqm} m²
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Surface Condition</span>
                  <span className="font-medium text-slate-800">
                    {job.siteAssessment.surfaceCondition}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Paint / Primer</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {job.siteAssessment.materialsRequired.paintLiters}L /{' '}
                    {job.siteAssessment.materialsRequired.primerLiters}L
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Brushes / Rollers</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {job.siteAssessment.materialsRequired.brushesCount} /{' '}
                    {job.siteAssessment.materialsRequired.rollersCount}
                  </span>
                </div>
                {job.siteAssessment.materialsRequired.notes && (
                  <p className="pt-2 text-slate-600">{job.siteAssessment.materialsRequired.notes}</p>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
