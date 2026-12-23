import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Building2,
  MapPin,
  LayoutGrid,
  List,
  GraduationCap,
} from 'lucide-react';
import type { AlumniMember } from '../../shared/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCampusData } from '../context/CampusDataContext.tsx';
import { useToast } from '../components/Toast.tsx';
import { Avatar } from '../components/Avatar.tsx';
import { ConfirmDeleteModal, Modal } from '../components/Modal.tsx';

const EMPTY_ALUMNI: Omit<AlumniMember, 'id' | 'updatedAt'> = {
  name: '',
  graduationYear: 2024,
  department: '',
  currentCompany: '',
  designation: '',
  location: '',
  email: '',
  achievements: '',
  photoUrl: '',
};

export function AlumniDirectoryPage() {
  const { isAdmin } = useAuth();
  const { data, loading, error, createAlumni, updateAlumni, deleteAlumni } = useCampusData();
  const { showToast } = useToast();

  const alumniList = data?.alumni ?? [];
  const departmentOptions = useMemo(() => {
    const set = new Set<string>();
    for (const d of data?.departments ?? []) set.add(d.name);
    for (const a of alumniList) set.add(a.department);
    return Array.from(set).sort();
  }, [data?.departments, alumniList]);

  const yearOptions = useMemo(() => {
    const set = new Set<number>();
    for (const a of alumniList) set.add(a.graduationYear);
    return Array.from(set).sort((a, b) => b - a);
  }, [alumniList]);

  const [query, setQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AlumniMember | null>(null);
  const [form, setForm] = useState(EMPTY_ALUMNI);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AlumniMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alumniList.filter((a) => {
      const matchQuery =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.currentCompany.toLowerCase().includes(q) ||
        a.designation.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q);
      const matchDept = selectedDept === 'All' || a.department === selectedDept;
      const matchYear =
        selectedYear === 'All' || String(a.graduationYear) === selectedYear;
      return matchQuery && matchDept && matchYear;
    });
  }, [alumniList, query, selectedDept, selectedYear]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_ALUMNI,
      department: departmentOptions[0] ?? 'Computer Science and Engineering',
    });
    setModalOpen(true);
  };

  const openEdit = (member: AlumniMember) => {
    setEditing(member);
    setForm({
      name: member.name,
      graduationYear: member.graduationYear,
      department: member.department,
      currentCompany: member.currentCompany,
      designation: member.designation,
      location: member.location,
      email: member.email,
      achievements: member.achievements,
      photoUrl: member.photoUrl,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await updateAlumni(editing.id, form);
      } else {
        await createAlumni(form);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save alumni profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAlumni(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete alumni profile.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Alumni Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Connect with graduates working across global technology and engineering organizations.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Alumni
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, company, role…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            aria-label="Filter by department"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="All">All Departments</option>
            {departmentOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="Filter by graduation year"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono tabular-nums text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="All">All Years</option>
            {yearOptions.map((y) => (
              <option key={y} value={String(y)}>
                Class of {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {filtered.length} of {alumniList.length} shown
          </span>
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card view"
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${
                viewMode === 'cards' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${
                viewMode === 'table' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {loading && alumniList.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <GraduationCap className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 font-display text-base font-semibold text-slate-900">
            No matching alumni profiles
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Clear filters to view all graduates.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedDept('All');
              setSelectedYear('All');
            }}
            className="mt-4 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((member) => (
            <article
              key={member.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-200 transition-colors"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <Avatar name={member.name} src={member.photoUrl} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] font-semibold text-blue-700 tabular-nums">
                      Batch {member.graduationYear}
                    </p>
                    <h2 className="mt-0.5 font-display text-base font-bold leading-snug text-slate-900">
                      {member.name}
                    </h2>
                    <p className="text-xs text-slate-500">{member.department}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-sm">
                  <div className="flex items-center gap-2 font-medium text-slate-900">
                    <Building2 className="h-4 w-4 shrink-0 text-blue-600" />
                    <span className="truncate">{member.currentCompany}</span>
                  </div>
                  <p className="pl-6 text-xs text-slate-600">{member.designation}</p>
                  {member.location && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{member.location}</span>
                    </div>
                  )}
                </div>

                {member.achievements && (
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
                    {member.achievements}
                  </p>
                )}
              </div>

              {isAdmin && (
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(member)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-blue-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(member)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Alumni Name</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Designation</th>
                {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={member.name} src={member.photoUrl} size="sm" />
                      <div>
                        <p className="font-semibold text-slate-900">{member.name}</p>
                        <p className="text-xs text-slate-500">{member.location}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                    {member.graduationYear}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{member.department}</td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-900">
                    {member.currentCompany}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{member.designation}</td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(member)}
                        className="mr-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-blue-700"
                        aria-label={`Edit ${member.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(member)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        aria-label={`Delete ${member.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Admin Add / Edit Alumni Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Alumni Profile' : 'Add Alumni Profile'}
        subtitle="Alumni updates are immediately searchable and grounded into the AI assistant."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Graduation Year *
              </label>
              <input
                type="number"
                required
                min={1980}
                max={2035}
                value={form.graduationYear}
                onChange={(e) =>
                  setForm({ ...form, graduationYear: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Department *</label>
              <input
                type="text"
                required
                list="alumni-dept-suggestions"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              <datalist id="alumni-dept-suggestions">
                {departmentOptions.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Current Company *
              </label>
              <input
                type="text"
                required
                value={form.currentCompany}
                onChange={(e) => setForm({ ...form, currentCompany: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Designation *</label>
              <input
                type="text"
                required
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g., Chennai, Tamil Nadu"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Achievements / Highlights
              </label>
              <textarea
                rows={2}
                value={form.achievements}
                onChange={(e) => setForm({ ...form, achievements: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Alumni'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Alumni Profile"
        description={`Remove ${deleteTarget?.name ?? ''} from the alumni directory?`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
