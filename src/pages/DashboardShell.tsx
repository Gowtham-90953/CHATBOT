import React, { useState } from 'react';
import {
  Home,
  LayoutDashboard,
  ShieldCheck,
  Users,
  GraduationCap,
  MapPin,
  Building2,
  MessageSquare,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  LogIn,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from './HomePage.tsx';

export function DashboardShell({
  activeRoute,
  pageTitle,
  onNavigate,
  onOpenChat,
  children,
}: {
  activeRoute: AppRoute;
  pageTitle: string;
  onNavigate: (route: AppRoute) => void;
  onOpenChat: () => void;
  children: React.ReactNode;
}) {
  const { user, isAdmin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems: Array<{
    route: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    show: boolean;
  }> = [
    {
      route: 'home',
      label: 'Home',
      icon: Home,
      show: true,
    },
    {
      route: 'admin-dashboard',
      label: 'Admin Dashboard',
      icon: ShieldCheck,
      show: Boolean(isAdmin),
    },
    {
      route: 'user-dashboard',
      label: 'User Dashboard',
      icon: LayoutDashboard,
      show: Boolean(user && !isAdmin),
    },
    {
      route: 'staff',
      label: 'Staff Directory',
      icon: Users,
      show: true,
    },
    {
      route: 'alumni',
      label: 'Alumni Directory',
      icon: GraduationCap,
      show: true,
    },
    {
      route: 'map',
      label: 'Campus Map',
      icon: MapPin,
      show: true,
    },
    {
      route: 'college-info',
      label: 'College Information',
      icon: Building2,
      show: true,
    },
  ];

  const handleNavClick = (route: AppRoute) => {
    setSidebarOpen(false);
    onNavigate(route);
  };

  const handleLogout = async () => {
    await logout();
    setSidebarOpen(false);
    onNavigate('home');
  };

  const backTarget: AppRoute = user ? (isAdmin ? 'admin-dashboard' : 'user-dashboard') : 'home';

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="text-left focus-visible:outline-none"
          >
            <BrandMark compact />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 p-3" aria-label="Portal navigation">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNavClick(item.route)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

          <div className="pt-3 mt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                onOpenChat();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span>AI Chatbot</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom User Block */}
      <div className="border-t border-slate-200 p-4">
        {user ? (
          <div className="space-y-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
              <p className="mt-1 text-[11px] font-semibold text-blue-700">
                {user.role === 'ADMIN' ? 'Administrator Account' : 'User Account (Read-Only)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => handleNavClick('login')}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="h-full w-64 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            {activeRoute !== backTarget && (
              <button
                type="button"
                onClick={() => onNavigate(backTarget)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                title="Go back"
                aria-label="Go back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0 text-sm">
              <span className="hidden text-slate-400 sm:inline">Smart Campus AI / </span>
              <span className="truncate font-display font-semibold text-slate-900">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
