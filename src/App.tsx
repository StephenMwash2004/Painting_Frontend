import { ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { authApi } from './api';
import { AdminPortal } from './pages/admin/AdminPortal';
import { ClientPortal } from './pages/client/ClientPortal';
import { LandingPage } from './pages/LandingPage';
import { PainterPortal } from './pages/painter/PainterPortal';
import { PortalLoginPage } from './pages/PortalLoginPage';
import { navigate, usePathname } from './router';
import type { User, UserRole } from './types/painting';

const ROLE_HOME: Record<UserRole, string> = {
  CUSTOMER: '/client',
  ADMIN: '/admin',
  PAINTER: '/painter',
};

function getRequiredRoleForPath(pathname: string): UserRole | null {
  if (pathname === '/client' || pathname.startsWith('/client/')) return 'CUSTOMER';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return 'ADMIN';
  if (pathname === '/painter' || pathname.startsWith('/painter/')) return 'PAINTER';
  return null;
}

export default function App() {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      try {
        const profile = await authApi.getProfile();
        if (mounted && profile) {
          setUser(profile);
        }
      } finally {
        if (mounted) setInitializing(false);
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleLogout() {
    await authApi.logout();
    setUser(null);
    navigate('/');
  }

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading portal...
      </div>
    );
  }

  const requiredRole = getRequiredRoleForPath(pathname);

  // Public Home
  if (pathname === '/' || !requiredRole) {
    if (user && pathname === '/') {
      const target = ROLE_HOME[user.role];
      navigate(target, true);
      return null;
    }
    return <LandingPage />;
  }

  // Unauthenticated access to any portal route -> show that portal's dedicated login/register page
  if (!user) {
    if (pathname === '/painter/register') {
      navigate('/painter/login', true);
      return null;
    }
    const initialMode =
      pathname === '/client/register' || pathname === '/admin/register'
        ? 'register'
        : 'login';
    return (
      <PortalLoginPage
        key={`${requiredRole}-${initialMode}`}
        portalRole={requiredRole}
        initialMode={initialMode}
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
        }}
      />
    );
  }

  // Strict Cross-Role Route Guard: block access to any other role's portal
  if (user.role !== requiredRole) {
    const ownPortal = ROLE_HOME[user.role];
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center">
          <div className="mx-auto h-11 w-11 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-700">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-lg font-bold text-slate-900">
            Portal Access Restricted
          </h1>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Your current session belongs to the{' '}
            <strong className="text-slate-900">
              {user.role === 'CUSTOMER' ? 'Client' : user.role === 'ADMIN' ? 'Admin' : 'Painter'}
            </strong>{' '}
            portal. Operations in other portals are isolated and cannot be viewed from this account.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => navigate(ownPortal, true)}
              className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Return to My Portal
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // If authenticated user hits /login or /register for their own portal, route into portal home
  if (
    pathname === '/client/login' ||
    pathname === '/client/register' ||
    pathname === '/admin/login' ||
    pathname === '/admin/register' ||
    pathname === '/painter/login' ||
    pathname === '/painter/register'
  ) {
    navigate(ROLE_HOME[user.role], true);
    return null;
  }

  if (user.role === 'CUSTOMER') {
    return <ClientPortal user={user} pathname={pathname} onLogout={handleLogout} />;
  }

  if (user.role === 'ADMIN') {
    return <AdminPortal user={user} pathname={pathname} onLogout={handleLogout} />;
  }

  return <PainterPortal user={user} pathname={pathname} onLogout={handleLogout} />;
}
