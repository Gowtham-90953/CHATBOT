import React, { useState } from 'react';
import {
  Users,
  GraduationCap,
  Building2,
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Bot,
  Activity,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import type {
  AnnouncementCategory,
  AnnouncementItem,
  ChatbotKnowledgeItem,
  KnowledgeLanguage,
} from '../../shared/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCampusData } from '../context/CampusDataContext.tsx';
import { useToast } from '../components/Toast.tsx';
import { ConfirmDeleteModal, Modal } from '../components/Modal.tsx';
import type { AppRoute } from './HomePage.tsx';

type AdminTab = 'overview' | 'announcements' | 'knowledge' | 'activities' | 'users';

const EMPTY_ANN: Omit<AnnouncementItem, 'id' | 'updatedAt'> = {
  title: '',
  category: 'Announcement',
  summary: '',
  date: new Date().toISOString().slice(0, 10),
  venue: 'Campus Wide',
  pinned: false,
};

const EMPTY_KB: Omit<ChatbotKnowledgeItem, 'id' | 'updatedAt'> = {
  topic: '',
  question: '',
  answer: '',
  language: 'Bilingual',
  keywords: [],
};

export function AdminDashboardPage({
  onNavigate,
}: {
  onNavigate: (route: AppRoute) => void;
}) {
  const { user } = useAuth();
  const {
    data,
    adminOverview,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    createKnowledge,
    updateKnowledge,
    deleteKnowledge,
    resetSampleData,
  } = useCampusData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [resetting, setResetting] = useState(false);

  // Announcement modal state
  const [annModalOpen, setAnnModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState<AnnouncementItem | null>(null);
  const [annForm, setAnnForm] = useState(EMPTY_ANN);
  const [savingAnn, setSavingAnn] = useState(false);
  const [deleteAnnTarget, setDeleteAnnTarget] = useState<AnnouncementItem | null>(null);

  // Knowledge modal state
  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [editingKb, setEditingKb] = useState<ChatbotKnowledgeItem | null>(null);
  const [kbForm, setKbForm] = useState(EMPTY_KB);
  const [keywordsText, setKeywordsText] = useState('');
  const [savingKb, setSavingKb] = useState(false);
  const [deleteKbTarget, setDeleteKbTarget] = useState<ChatbotKnowledgeItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const counts = adminOverview?.counts ?? {
    staff: data?.staff.length ?? 0,
    alumni: data?.alumni.length ?? 0,
    departments: data?.departments.length ?? 0,
    announcements: data?.announcements.length ?? 0,
    campusLocations: data?.campusLocations.length ?? 0,
    chatbotKnowledge: data?.chatbotKnowledge.length ?? 0,
    users: 0,
  };

  const openAddAnn = () => {
    setEditingAnn(null);
    setAnnForm(EMPTY_ANN);
    setAnnModalOpen(true);
  };

  const openEditAnn = (item: AnnouncementItem) => {
    setEditingAnn(item);
    setAnnForm({
      title: item.title,
      category: item.category,
      summary: item.summary,
      date: item.date,
      venue: item.venue,
      pinned: item.pinned,
    });
    setAnnModalOpen(true);
  };

  const handleSaveAnn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAnn(true);
    try {
      if (editingAnn) {
        await updateAnnouncement(editingAnn.id, annForm);
      } else {
        await createAnnouncement(annForm);
      }
      setAnnModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save announcement.', 'error');
    } finally {
      setSavingAnn(false);
    }
  };

  const openAddKb = () => {
    setEditingKb(null);
    setKbForm(EMPTY_KB);
    setKeywordsText('');
    setKbModalOpen(true);
  };

  const openEditKb = (item: ChatbotKnowledgeItem) => {
    setEditingKb(item);
    setKbForm({
      topic: item.topic,
      question: item.question,
      answer: item.answer,
      language: item.language,
      keywords: item.keywords,
    });
    setKeywordsText(item.keywords.join(', '));
    setKbModalOpen(true);
  };

  const handleSaveKb = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKb(true);
    const payload = {
      ...kbForm,
      keywords: keywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
    };
    try {
      if (editingKb) {
        await updateKnowledge(editingKb.id, payload);
      } else {
        await createKnowledge(payload);
      }
      setKbModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save knowledge item.', 'error');
    } finally {
      setSavingKb(false);
    }
  };

  const handleResetSeed = async () => {
    setResetting(true);
    try {
      await resetSampleData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to restore sample records.', 'error');
    } finally {
      setResetting(false);
    }
  };

  const formatDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Admin Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-blue-700">Administrator Console</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name ?? 'Admin'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage campus records, announcements, map locations, and AI chatbot knowledge with server-enforced access control.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleResetSeed()}
          disabled={resetting}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {resetting ? 'Restoring…' : 'Restore Sample Data'}
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Staff', value: counts.staff, icon: Users, route: 'staff' as AppRoute },
          {
            label: 'Total Alumni',
            value: counts.alumni,
            icon: GraduationCap,
            route: 'alumni' as AppRoute,
          },
          {
            label: 'Departments',
            value: counts.departments,
            icon: Building2,
            route: 'college-info' as AppRoute,
          },
          {
            label: 'Announcements',
            value: counts.announcements,
            icon: Megaphone,
            route: null,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => {
                if (kpi.route) onNavigate(kpi.route);
                else setTab('announcements');
              }}
              className="rounded-2xl border border-slate-200 bg-white p-5 text-left hover:border-blue-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                <Icon className="h-4 w-4 text-blue-700" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {kpi.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1.5">
        {(
          [
            { id: 'overview', label: 'Manage Modules' },
            { id: 'announcements', label: `Announcements (${counts.announcements})` },
            { id: 'knowledge', label: `Chatbot Knowledge (${counts.chatbotKnowledge})` },
            { id: 'activities', label: 'Recent Activities' },
            { id: 'users', label: `Accounts (${counts.users})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'Manage Staff Directory',
              desc: 'Add, edit, or delete teaching and non-teaching staff profiles.',
              meta: `${counts.staff} records`,
              icon: Users,
              action: () => onNavigate('staff'),
            },
            {
              title: 'Manage Alumni Directory',
              desc: 'Update graduate batch records, companies, and achievements.',
              meta: `${counts.alumni} records`,
              icon: GraduationCap,
              action: () => onNavigate('alumni'),
            },
            {
              title: 'Manage Campus Map',
              desc: 'Add, reposition, edit, or delete interactive building markers.',
              meta: `${counts.campusLocations} locations`,
              icon: MapPin,
              action: () => onNavigate('map'),
            },
            {
              title: 'College Info & Departments',
              desc: 'Edit vision, mission, courses, admissions, and department listings.',
              meta: `${counts.departments} departments`,
              icon: Building2,
              action: () => onNavigate('college-info'),
            },
            {
              title: 'Announcements & Events',
              desc: 'Publish and pin notices, symposium dates, and placement updates.',
              meta: `${counts.announcements} entries`,
              icon: Megaphone,
              action: () => setTab('announcements'),
            },
            {
              title: 'Chatbot Knowledge Base',
              desc: 'Curate Q&A pairs fed directly into the Tamil/English AI assistant.',
              meta: `${counts.chatbotKnowledge} FAQs`,
              icon: Bot,
              action: () => setTab('knowledge'),
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={card.action}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left hover:border-blue-300 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-700 group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {card.meta}
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-base font-bold text-slate-900">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{card.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                  Manage
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'announcements' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Announcements, Events &amp; News
            </h2>
            <button
              type="button"
              onClick={openAddAnn}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Announcement
            </button>
          </div>
          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {(data?.announcements ?? []).map((ann) => (
              <div
                key={ann.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">{ann.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{ann.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ann.venue}</span>
                    {ann.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800">Featured</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 font-display text-sm font-bold text-slate-900">
                    {ann.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{ann.summary}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditAnn(ann)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-700"
                    aria-label={`Edit ${ann.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteAnnTarget(ann)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    aria-label={`Delete ${ann.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'knowledge' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Chatbot Knowledge Base
              </h2>
              <p className="text-xs text-slate-500">
                Every entry here is injected into the server-side Gemini assistant on every message.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddKb}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Knowledge Entry
            </button>
          </div>
          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {(data?.chatbotKnowledge ?? []).map((kb) => (
              <div
                key={kb.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">{kb.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{kb.language}</span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-bold text-slate-900">
                    {kb.question}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{kb.answer}</p>
                  {kb.keywords.length > 0 && (
                    <p className="mt-2 text-xs text-slate-400">
                      Keywords: {kb.keywords.join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditKb(kb)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-700"
                    aria-label={`Edit ${kb.topic}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteKbTarget(kb)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    aria-label={`Delete ${kb.topic}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'activities' && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
            <Activity className="h-4 w-4 text-blue-700" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Recent Administrative Activities
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {(adminOverview?.activities ?? []).length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No activity recorded yet.</p>
            ) : (
              (adminOverview?.activities ?? []).map((act) => (
                <div
                  key={act.id}
                  className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">{act.action}</span>{' '}
                    <span className="text-slate-500">in {act.module}:</span>{' '}
                    <span className="font-medium text-slate-900">{act.targetName}</span>
                    <span className="ml-2 text-xs text-slate-400">by {act.actorName}</span>
                  </div>
                  <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                    {formatDateTime(act.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {tab === 'users' && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Registered Accounts &amp; Roles
            </h2>
            <p className="text-xs text-slate-500">
              Roles are enforced on the server; users cannot self-promote to Administrator.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3 text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(adminOverview?.users ?? []).map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-medium text-slate-900">{u.name}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">{u.email}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-xs font-semibold ${
                          u.role === 'ADMIN' ? 'text-blue-700' : 'text-slate-600'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {formatDateTime(u.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Announcement Modal */}
      <Modal
        open={annModalOpen}
        title={editingAnn ? 'Edit Announcement' : 'Add Announcement'}
        onClose={() => setAnnModalOpen(false)}
      >
        <form onSubmit={handleSaveAnn} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
            <input
              type="text"
              required
              value={annForm.title}
              onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
              <select
                value={annForm.category}
                onChange={(e) =>
                  setAnnForm({ ...annForm, category: e.target.value as AnnouncementCategory })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="Announcement">Announcement</option>
                <option value="Event">Event</option>
                <option value="News">News</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date</label>
              <input
                type="date"
                value={annForm.date}
                onChange={(e) => setAnnForm({ ...annForm, date: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Venue</label>
            <input
              type="text"
              value={annForm.venue}
              onChange={(e) => setAnnForm({ ...annForm, venue: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Summary *</label>
            <textarea
              rows={3}
              required
              value={annForm.summary}
              onChange={(e) => setAnnForm({ ...annForm, summary: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={annForm.pinned}
              onChange={(e) => setAnnForm({ ...annForm, pinned: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            Feature at top of Home page
          </label>
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setAnnModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAnn}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {savingAnn ? 'Saving…' : editingAnn ? 'Save Changes' : 'Publish'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Chatbot Knowledge Modal */}
      <Modal
        open={kbModalOpen}
        title={editingKb ? 'Edit Knowledge Entry' : 'Add Knowledge Entry'}
        subtitle="Used immediately by the server-side Tamil / Tanglish / English AI Chatbot."
        onClose={() => setKbModalOpen(false)}
      >
        <form onSubmit={handleSaveKb} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Topic *</label>
              <input
                type="text"
                required
                value={kbForm.topic}
                onChange={(e) => setKbForm({ ...kbForm, topic: e.target.value })}
                placeholder="e.g., College Bus"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Language</label>
              <select
                value={kbForm.language}
                onChange={(e) =>
                  setKbForm({ ...kbForm, language: e.target.value as KnowledgeLanguage })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="Bilingual">Bilingual</option>
                <option value="Tamil">Tamil</option>
                <option value="Tanglish">Tanglish</option>
                <option value="English">English</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Question *</label>
            <input
              type="text"
              required
              value={kbForm.question}
              onChange={(e) => setKbForm({ ...kbForm, question: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Approved Answer *
            </label>
            <textarea
              rows={4}
              required
              value={kbForm.answer}
              onChange={(e) => setKbForm({ ...kbForm, answer: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Keywords (comma-separated)
            </label>
            <input
              type="text"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              placeholder="bus, route, timing, பேருந்து"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setKbModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingKb}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {savingKb ? 'Saving…' : editingKb ? 'Save Entry' : 'Add Entry'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteAnnTarget)}
        title="Delete Announcement"
        description={`Remove "${deleteAnnTarget?.title ?? ''}" permanently?`}
        busy={deleting}
        onCancel={() => setDeleteAnnTarget(null)}
        onConfirm={() => {
          if (!deleteAnnTarget) return;
          setDeleting(true);
          deleteAnnouncement(deleteAnnTarget.id)
            .then(() => setDeleteAnnTarget(null))
            .catch((err) =>
              showToast(err instanceof Error ? err.message : 'Delete failed.', 'error')
            )
            .finally(() => setDeleting(false));
        }}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteKbTarget)}
        title="Delete Knowledge Entry"
        description={`Remove "${deleteKbTarget?.topic ?? ''}" from the AI Chatbot knowledge base?`}
        busy={deleting}
        onCancel={() => setDeleteKbTarget(null)}
        onConfirm={() => {
          if (!deleteKbTarget) return;
          setDeleting(true);
          deleteKnowledge(deleteKbTarget.id)
            .then(() => setDeleteKbTarget(null))
            .catch((err) =>
              showToast(err instanceof Error ? err.message : 'Delete failed.', 'error')
            )
            .finally(() => setDeleting(false));
        }}
      />
    </div>
  );
}
