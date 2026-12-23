import { useCallback, useEffect, useState } from 'react';
import { ToastProvider } from './components/Toast.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { CampusDataProvider } from './context/CampusDataContext.tsx';
import { ChatbotWidget } from './components/ChatbotWidget.tsx';
import { CampusMapView } from './components/CampusMapView.tsx';
import { HomePage, type AppRoute } from './pages/HomePage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardShell } from './pages/DashboardShell.tsx';
import { UserDashboardHome } from './pages/UserDashboardHome.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { StaffDirectoryPage } from './pages/StaffDirectoryPage.tsx';
import { AlumniDirectoryPage } from './pages/AlumniDirectoryPage.tsx';
import { CollegeInfoPage } from './pages/CollegeInfoPage.tsx';
import { ShieldAlert } from 'lucide-react';

const PAGE_TITLES: Record<AppRoute, string> = {
  home: 'Home',
  login: 'Sign In',
  'user-dashboard': 'User Dashboard',
  'admin-dashboard': 'Admin Dashboard',
  staff: 'Staff Directory',
  alumni: 'Alumni Directory',
  map: 'Campus Map',
  'college-info': 'College Information',
};

function readRouteFromHash(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (
    hash === 'login' ||
    hash === 'user-dashboard' ||
    hash === 'admin-dashboard' ||
    hash === 'staff' ||
    hash === 'alumni' ||
    hash === 'map' ||
    hash === 'college-info'
  ) {
    return hash;
  }
  return 'home';
}

function SmartCampusApp() {
  const { user, authLoading, isAdmin } = useAuth();
  const [route, setRoute] = useState<AppRoute>(() => readRouteFromHash());
  const [chatOpen, setChatOpen] = useState(false);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.location.hash = next === 'home' ? '' : `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Guard protected dashboards after auth resolves
  useEffect(() => {
    if (authLoading) return;
    if ((route === 'user-dashboard' || route === 'admin-dashboard') && !user) {
      navigate('login');
    }
  }, [authLoading, route, user, navigate]);

  const renderContent = () => {
    if (route === 'home') {
      return <HomePage onNavigate={navigate} onOpenChat={() => setChatOpen(true)} />;
    }

    if (route === 'login') {
      return <AuthPage onNavigate={navigate} />;
    }

    if (authLoading && (route === 'admin-dashboard' || route === 'user-dashboard')) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB]">
          <p className="text-sm font-medium text-slate-600">Verifying session…</p>
        </div>
      );
    }

    let inner = null;
    if (route === 'admin-dashboard') {
      if (!isAdmin) {
        inner = (
          <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
            <h1 className="mt-3 font-display text-lg font-bold text-slate-900">
              Administrator Access Required
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Your current account does not have permission to view or manage the Admin Dashboard.
            </p>
            <button
              type="button"
              onClick={() => navigate(user ? 'user-dashboard' : 'login')}
              className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              {user ? 'Go to User Dashboard' : 'Sign In'}
            </button>
          </div>
        );
      } else {
        inner = <AdminDashboardPage onNavigate={navigate} />;
      }
    } else if (route === 'user-dashboard') {
      inner = (
        <UserDashboardHome onNavigate={navigate} onOpenChat={() => setChatOpen(true)} />
      );
    } else if (route === 'staff') {
      inner = <StaffDirectoryPage />;
    } else if (route === 'alumni') {
      inner = <AlumniDirectoryPage />;
    } else if (route === 'map') {
      inner = <CampusMapView />;
    } else if (route === 'college-info') {
      inner = <CollegeInfoPage />;
    }

    return (
      <DashboardShell
        activeRoute={route}
        pageTitle={PAGE_TITLES[route]}
        onNavigate={navigate}
        onOpenChat={() => setChatOpen(true)}
      >
        {inner}
      </DashboardShell>
    );
  };

  return (
    <>
      {renderContent()}
      <ChatbotWidget isOpen={chatOpen} onToggle={setChatOpen} />
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CampusDataProvider>
          <SmartCampusApp />
        </CampusDataProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
