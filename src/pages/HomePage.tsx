import {
  Users,
  GraduationCap,
  MapPin,
  Building2,
  MessageSquare,
  Calendar,
  ArrowRight,
  BookOpen,
  ShieldCheck,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useCampusData } from '../context/CampusDataContext.tsx';

export type AppRoute =
  | 'home'
  | 'login'
  | 'user-dashboard'
  | 'admin-dashboard'
  | 'staff'
  | 'alumni'
  | 'map'
  | 'college-info';

const HERO_IMAGE = '/src/assets/images/hero_campus_panorama_1797940938945.jpg';
const CAMPUS_SPACES = [
  {
    title: 'Central Digital Library',
    meta: '68,000+ Volumes · Open until 8:30 PM',
    description: 'Bright reading halls, IEEE/Springer journal access, and quiet study bays across two floors.',
    img: '/src/assets/images/campus_library_1797940938717.jpg',
  },
  {
    title: 'AI & Systems Laboratory',
    meta: 'B-Block · GPU Workstations',
    description: 'Modern computing studios supporting machine learning, Tamil NLP, cloud systems, and student projects.',
    img: '/src/assets/images/campus_lab_1797940940366.jpg',
  },
  {
    title: 'Kalam Main Auditorium',
    meta: '1,200 Seats · Acoustic Hall',
    description: 'Dedicated venue for convocations, technical symposiums, hackathons, and distinguished guest lectures.',
    img: '/src/assets/images/campus_auditorium_1797940940481.jpg',
  },
];

export function HomePage({
  onNavigate,
  onOpenChat,
}: {
  onNavigate: (route: AppRoute) => void;
  onOpenChat: () => void;
}) {
  const { user, isAdmin } = useAuth();
  const { data } = useCampusData();
  const info = data?.collegeInformation;
  const announcements = data?.announcements ?? [];

  const sortedAnnouncements = [...announcements].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.date.localeCompare(a.date);
  });

  const primaryAction = () => {
    if (user) {
      onNavigate(isAdmin ? 'admin-dashboard' : 'user-dashboard');
    } else {
      onNavigate('login');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900">
      {/* Top Bar Contract: 3 zones, gap-8, single-line controls */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-5 py-3.5 sm:px-8">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left focus-visible:outline-none whitespace-nowrap shrink-0"
          >
            <BrandMark />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('staff')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Staff Directory
            </button>
            <button
              type="button"
              onClick={() => onNavigate('alumni')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Alumni
            </button>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Campus Map
            </button>
            <button
              type="button"
              onClick={() => onNavigate('college-info')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              College Info
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={primaryAction}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? (isAdmin ? 'Admin Dashboard' : 'Dashboard') : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Split Section */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-14">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold text-blue-700">
                {info?.accreditation ?? 'NAAC A+ Grade · Autonomous Institution'}
              </p>
              <h1 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.15rem)] font-bold leading-[1.1] tracking-tight text-slate-900 text-balance">
                {info?.collegeName ?? 'Smart Campus Institute of Technology'}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                {info?.introduction ??
                  'An autonomous engineering institution combining core academics, faculty mentorship, alumni connections, and a multilingual Tamil & English AI campus assistant.'}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={primaryAction}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'Open Portal Dashboard' : 'Access Campus Portal'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 transition-colors whitespace-nowrap"
                >
                  <MessageSquare className="h-4 w-4 text-blue-700" />
                  <span>Ask Campus AI (தமிழ் / EN)</span>
                </button>
              </div>
              <p className="mt-6 text-xs text-slate-500">
                Established {info?.establishedYear ?? '2004'} · Coimbatore, Tamil Nadu · {info?.officeHours ?? 'Mon – Sat, 8:45 AM – 5:00 PM'}
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-80 lg:h-full lg:min-h-[340px]">
                <img
                  src={HERO_IMAGE}
                  alt="Smart Campus Institute of Technology main building"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent p-5 text-white">
                  <p className="font-display text-sm font-semibold">
                    {info?.tagline ?? 'Engineering Excellence Powered by Responsible Innovation'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width Live Highlights Strip */}
          <div className="border-t border-slate-200 bg-[#F8FAFC]">
            <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-slate-200 md:grid-cols-4">
              {[
                { label: 'Faculty & Staff', value: data?.staff.length ?? 0 },
                { label: 'Alumni Profiles', value: data?.alumni.length ?? 0 },
                { label: 'Departments', value: data?.departments.length ?? 0 },
                { label: 'Campus Landmarks', value: data?.campusLocations.length ?? 0 },
              ].map((stat) => (
                <div key={stat.label} className="px-5 py-5 sm:px-8">
                  <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quick Access Modules */}
        <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Quick Access Portal
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Jump straight to directories, interactive campus navigation, or institutional details.
              </p>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'Staff Directory',
                desc: 'Browse teaching and non-teaching faculty by department, designation, and email.',
                icon: Users,
                action: () => onNavigate('staff'),
              },
              {
                title: 'Alumni Network',
                desc: 'Discover graduates across leading companies, filtered by department and batch year.',
                icon: GraduationCap,
                action: () => onNavigate('alumni'),
              },
              {
                title: 'Interactive Campus Map',
                desc: 'Locate departments, library, auditorium, labs, hostels, canteen, office, and parking.',
                icon: MapPin,
                action: () => onNavigate('map'),
              },
              {
                title: 'College Information',
                desc: 'Vision, mission, UG/PG courses offered, admissions, facilities, and contact details.',
                icon: Building2,
                action: () => onNavigate('college-info'),
              },
              {
                title: 'AI Campus Assistant',
                desc: 'Ask campus questions in Tamil, Tanglish, or English grounded in live college records.',
                icon: MessageSquare,
                action: onOpenChat,
              },
              {
                title: user && isAdmin ? 'Admin Console' : 'Role-Based Portal',
                desc: user && isAdmin
                  ? 'Manage staff, alumni, announcements, map locations, and chatbot knowledge.'
                  : 'Sign in with Student or Administrator credentials to access your dashboard.',
                icon: ShieldCheck,
                action: primaryAction,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.action}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-blue-300 hover:shadow-md hover:-translate-y-0.5"
                >
                  <div>
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-700 group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{card.desc}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                    Open module
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Campus Spaces Visual Showcase */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Life &amp; Infrastructure on Campus
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Purpose-built academic spaces designed for collaborative study, research, and events.
            </p>
            <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
              {CAMPUS_SPACES.map((space) => (
                <article
                  key={space.title}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200">
                    <img
                      src={space.img}
                      alt={space.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-medium text-blue-700">{space.meta}</p>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                      {space.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {space.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Announcements, Events & News */}
        <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Latest Announcements, Events &amp; News
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Stay updated with campus admissions, symposiums, and placement notifications.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('college-info')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4" />
              View admission details
            </button>
          </div>

          {sortedAnnouncements.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No announcements have been published yet.
            </div>
          ) : (
            <div className="mt-7 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {sortedAnnouncements.slice(0, 5).map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`font-semibold ${
                          item.category === 'Event'
                            ? 'text-indigo-700'
                            : item.category === 'News'
                            ? 'text-emerald-700'
                            : 'text-blue-700'
                        }`}
                      >
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.venue}</span>
                      {item.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-800">Featured</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.summary}</p>
                  </div>
                  <div className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500 sm:mt-1">
                    <Calendar className="h-3.5 w-3.5" />
                    <span className="font-mono tabular-nums">{item.date}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="space-y-1">
            <BrandMark compact />
            <p className="text-xs text-slate-500">
              {info?.contactAddress ?? 'Coimbatore, Tamil Nadu'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
            <span>{info?.contactEmail ?? 'info@smartcampus.edu'}</span>
            <span className="font-mono tabular-nums">{info?.contactPhone ?? '+91 422 256 1200'}</span>
            <span>© {new Date().getFullYear()} SCIT</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
