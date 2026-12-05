import { LogOut, Menu, X } from 'lucide-react';
import { useState, type ComponentType, type ReactNode } from 'react';
import type { User } from '../types/painting';

export interface PortalNavItem {
  id: string;
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
}

interface PortalShellProps {
  portalTitle: string;
  user: User;
  navItems: PortalNavItem[];
  activeNavId: string;
  breadcrumb: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  children: ReactNode;
}

export function PortalShell({
  portalTitle,
  user,
  navItems,
  activeNavId,
  breadcrumb,
  onNavigate,
  onLogout,
  primaryAction,
  children,
}: PortalShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[252px]">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap block">
            CoatCraft
          </span>
          <span className="text-[11px] font-medium text-slate-500">{portalTitle}</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label={portalTitle}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNavId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.path);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Isolated Account Footer — No cross-role switcher */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
        <div>
          <div className="text-xs font-semibold text-slate-900 truncate">{user.name}</div>
          <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
          <div className="text-[11px] text-slate-500 truncate">{user.location}</div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2 px-3 inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 hover:text-red-700 bg-white border border-slate-200 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="text-sm font-medium text-slate-600 truncate">
                {breadcrumb}
              </div>
            </div>

            {primaryAction && (
              <button
                type="button"
                onClick={primaryAction.onClick}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {primaryAction.label}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
