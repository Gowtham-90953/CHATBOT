import {
  Home,
  Users,
  GraduationCap,
  MapPin,
  Building2,
  MessageSquare,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCampusData } from '../context/CampusDataContext.tsx';
import type { AppRoute } from './HomePage.tsx';

export function UserDashboardHome({
  onNavigate,
  onOpenChat,
}: {
  onNavigate: (route: AppRoute) => void;
  onOpenChat: () => void;
}) {
  const { user } = useAuth();
  const { data } = useCampusData();
  const announcements = data?.announcements ?? [];

  const featureCards = [
    {
      title: 'Home',
      description: 'Return to the main college portal, highlights, and latest campus events.',
      meta: 'Portal overview',
      icon: Home,
      action: () => onNavigate('home'),
    },
    {
      title: 'Staff Directory',
      description: 'View and search teaching and non-teaching faculty across departments.',
      meta: `${data?.staff.length ?? 0} profiles`,
      icon: Users,
      action: () => onNavigate('staff'),
    },
    {
      title: 'Alumni Directory',
      description: 'Explore graduate careers, companies, and filter by graduation year.',
      meta: `${data?.alumni.length ?? 0} profiles`,
      icon: GraduationCap,
      action: () => onNavigate('alumni'),
    },
    {
      title: 'Campus Map',
      description: 'Interactive blueprint with departments, library, labs, hostel, and parking.',
      meta: `${data?.campusLocations.length ?? 0} locations`,
      icon: MapPin,
      action: () => onNavigate('map'),
    },
    {
      title: 'College Information',
      description: 'About, vision, mission, courses offered, admissions, and contact details.',
      meta: `${data?.departments.length ?? 0} departments`,
      icon: Building2,
      action: () => onNavigate('college-info'),
    },
    {
      title: 'AI Chatbot',
      description: 'Ask Smart Campus AI in Tamil, Tanglish, or English anytime.',
      meta: 'Tamil & English',
      icon: MessageSquare,
      action: onOpenChat,
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
        <p className="text-xs font-semibold text-blue-700">Student &amp; User Dashboard</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900">
          Welcome, {user?.name ?? 'Student'}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
          Use the six portal modules below to view, search, and filter college directories, navigate campus buildings, and ask our multilingual AI assistant any question.
        </p>
      </section>

      {/* Six Feature Cards */}
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900">Campus Modules</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={card.action}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-blue-300 hover:shadow-md hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-700 group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {card.meta}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {card.description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                  Open
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Announcements (Read-Only) */}
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900">
          Latest Announcements
        </h2>
        <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {announcements.slice(0, 4).map((ann) => (
            <div key={ann.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-blue-700">{ann.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Calendar className="h-3 w-3" />
                  {ann.date}
                </span>
                <span aria-hidden="true">·</span>
                <span>{ann.venue}</span>
              </div>
              <h3 className="mt-1 font-display text-sm font-bold text-slate-900">
                {ann.title}
              </h3>
              <p className="mt-1 text-sm text-slate-600">{ann.summary}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
