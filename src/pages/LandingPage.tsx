import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { navigate } from '../router';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CoatCraft
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#portals" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Portals
            </a>
            <a href="#showcase" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Standards
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigate('/client/login')}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Client Sign In
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="max-w-[1280px] mx-auto px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                  Managed painting projects from site measure to final coat
                </h1>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  CoatCraft separates client requests, administrative operations, and field crew execution into dedicated role portals so every stakeholder sees only their own workspace.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/client/register')}
                    className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Request Painting Service</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/client/login')}
                    className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Client Sign In
                  </button>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 gap-4">
                <div>
                  <div className="font-mono tabular-nums text-lg font-bold text-slate-900">3 Portals</div>
                  <div className="text-xs text-slate-500">Strict isolation</div>
                </div>
                <div>
                  <div className="font-mono tabular-nums text-lg font-bold text-slate-900">100%</div>
                  <div className="text-xs text-slate-500">Itemized Ksh quotes</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-slate-200 min-h-[360px]">
              <SafeImage
                src="/src/assets/images/hero_interior_painting_1796322401328.jpg"
                alt="Freshly painted residential living room with matte slate-blue accent wall"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent flex flex-col justify-end p-6 sm:p-8">
                <div className="text-xs font-medium text-slate-200 mb-1.5">
                  Residential & Commercial Painting Services
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-white max-w-xl text-balance">
                  Transparent wall measurements, itemized Ksh material breakdowns, and photo-verified execution
                </h2>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated Role Portals */}
        <section id="portals" className="max-w-[1280px] mx-auto px-6 pb-14">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Dedicated Role Portals
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Each role operates on its own isolated route and session with zero visibility into other portals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="font-mono text-xs font-semibold text-blue-700">/client</div>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                  Client Portal
                </h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  Create an account, submit painting service requests with site photos, accept or reject Ksh quotations, track crew completion, pay deposits/balances, and rate completed work.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/client/login')}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Open Client Login
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/client/register')}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  Register
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="font-mono text-xs font-semibold text-blue-700">/admin</div>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                  Admin Operations Portal
                </h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  Review incoming requests, record or review site assessments, generate itemized material and labour quotations, assign available painters, inspect payments, and verify job completion.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/admin/login')}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Open Admin Login
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/register')}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  Register
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="font-mono text-xs font-semibold text-blue-700">/painter</div>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                  Painter Field Portal
                </h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  View only your assigned jobs, log site wall measurements, advance job status from Assigned to Completed, and upload Before, Progress, and After site photos without financial clutter.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/painter/login')}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Open Painter Login
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Standards Showcase */}
        <section id="showcase" className="max-w-[1280px] mx-auto px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <SafeImage
                src="/src/assets/images/sample_before_wall_1796322402359.jpg"
                alt="Wall surface inspection before priming"
                className="w-full h-48 object-cover"
              />
              <div className="p-5">
                <div className="text-xs text-slate-500">Site Assessment</div>
                <h3 className="mt-1 text-base font-semibold text-slate-900">
                  Measured Wall Area & Prep Check
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Supervisors inspect plaster cracks, dampness, and exact square meters before calculating paint and primer quantities.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <SafeImage
                src="/src/assets/images/sample_progress_painting_1796322402311.jpg"
                alt="Painter applying coat with roller and drop cloth protection"
                className="w-full h-48 object-cover"
              />
              <div className="p-5">
                <div className="text-xs text-slate-500">Execution & Uploads</div>
                <h3 className="mt-1 text-base font-semibold text-slate-900">
                  Photo-Tracked Crew Progress
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Assigned painters update completion percentages and upload Before, Progress, and After photographs directly to the job timeline.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <SafeImage
                src="/src/assets/images/sample_after_finish_1796322402261.jpg"
                alt="Finished commercial office reception painted in warm stone"
                className="w-full h-48 object-cover"
              />
              <div className="p-5">
                <div className="text-xs text-slate-500">Admin Verification</div>
                <h3 className="mt-1 text-base font-semibold text-slate-900">
                  Verified Handover & Customer Review
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Admin verifies completed work against specifications before customers settle the balance and submit a verified review.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-6">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>CoatCraft Painting Operations System</span>
          <span>Isolated Client · Admin · Painter Portals</span>
        </div>
      </footer>
    </div>
  );
}
