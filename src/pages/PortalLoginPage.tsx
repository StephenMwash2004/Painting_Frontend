import { ArrowLeft, ArrowRight, Lock, Mail, MapPin, Phone, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import { authApi } from '../api';
import { navigate } from '../router';
import type { User, UserRole } from '../types/painting';

interface PortalLoginPageProps {
  portalRole: UserRole;
  initialMode?: 'login' | 'register';
  onAuthenticated: (user: User) => void;
}

const PORTAL_CONFIG: Record<
  UserRole,
  {
    title: string;
    subtitle: string;
    portalPath: string;
  }
> = {
  CUSTOMER: {
    title: 'Client Portal Sign In',
    subtitle: 'Access your painting service requests, Ksh quotations, crew progress updates, and payment history.',
    portalPath: '/client',
  },
  ADMIN: {
    title: 'Admin Operations Sign In',
    subtitle: 'Restricted operations console for request review, site assessments, quotations, painter dispatch, and final verification.',
    portalPath: '/admin',
  },
  PAINTER: {
    title: 'Painter Field Portal Sign In',
    subtitle: 'View your assigned jobs, log site assessment measurements, update progress percentage, and upload work photos.',
    portalPath: '/painter',
  },
};

export function PortalLoginPage({
  portalRole,
  initialMode = 'login',
  onAuthenticated,
}: PortalLoginPageProps) {
  const cfg = PORTAL_CONFIG[portalRole];
  const canRegister = portalRole === 'CUSTOMER' || portalRole === 'ADMIN';
  const [mode, setMode] = useState<'login' | 'register'>(canRegister ? initialMode : 'login');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'register' && canRegister
          ? await authApi.register(
              {
                name,
                email,
                password,
                role: portalRole,
                ...(portalRole === 'CUSTOMER' ? { phone, location } : {}),
              },
              portalRole,
            )
          : await authApi.login({ name, email, password, role: portalRole }, portalRole);
      onAuthenticated(res.user);
      navigate(cfg.portalPath, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1120px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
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

          <div className="text-xs font-medium text-slate-500">
            {portalRole === 'CUSTOMER'
              ? 'Client Access'
              : portalRole === 'ADMIN'
                ? 'Admin Access'
                : 'Painter Access'}
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="font-mono text-xs font-semibold text-blue-700">
            {cfg.portalPath}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            {mode === 'register' && portalRole === 'ADMIN'
              ? 'Admin Account Registration'
              : mode === 'register' && portalRole === 'CUSTOMER'
                ? 'Client Account Registration'
                : cfg.title}
          </h1>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{cfg.subtitle}</p>

          {canRegister && (
            <div className="mt-5 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  navigate(`${cfg.portalPath}/login`, true);
                }}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {portalRole === 'ADMIN' ? 'Admin Sign In' : 'Client Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  navigate(`${cfg.portalPath}/register`, true);
                }}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {portalRole === 'ADMIN' ? 'Register Admin' : 'Create Account'}
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="p-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="p-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>
            </div>

            {mode === 'register' && portalRole === 'CUSTOMER' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="p-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="p-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone number"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="p-loc" className="block text-xs font-medium text-slate-700 mb-1">
                    Location / Address
                  </label>
                  <div className="relative">
                    <MapPin className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="p-loc"
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Street or city"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="p-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="p-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>
            </div>

            <div>
              <label htmlFor="p-pass" className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="p-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {loading
                  ? mode === 'register' && canRegister
                    ? 'Creating account...'
                    : 'Signing in...'
                  : mode === 'register' && portalRole === 'ADMIN'
                    ? 'Create Admin Account'
                    : mode === 'register' && portalRole === 'CUSTOMER'
                      ? 'Create Client Account'
                      : 'Sign In'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
