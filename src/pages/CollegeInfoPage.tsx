import React, { useState } from 'react';
import {
  Pencil,
  Plus,
  Trash2,
  MapPin,
  Mail,
  Phone,
  Clock,
  Globe,
} from 'lucide-react';
import type { CollegeInformation, Department } from '../../shared/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCampusData } from '../context/CampusDataContext.tsx';
import { useToast } from '../components/Toast.tsx';
import { ConfirmDeleteModal, Modal } from '../components/Modal.tsx';

const EMPTY_DEPT: Omit<Department, 'id' | 'updatedAt'> = {
  name: '',
  code: '',
  hodName: '',
  description: '',
  programs: [],
  intakeCount: 60,
  blockName: '',
};

export function CollegeInfoPage() {
  const { isAdmin } = useAuth();
  const {
    data,
    loading,
    updateCollegeInfo,
    createDepartment,
    updateDepartment,
    deleteDepartment,
  } = useCampusData();
  const { showToast } = useToast();

  const info = data?.collegeInformation;
  const departments = data?.departments ?? [];

  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoForm, setInfoForm] = useState<Omit<CollegeInformation, 'updatedAt'> | null>(null);
  const [savingInfo, setSavingInfo] = useState(false);

  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptForm, setDeptForm] = useState(EMPTY_DEPT);
  const [programsText, setProgramsText] = useState('');
  const [savingDept, setSavingDept] = useState(false);
  const [deleteDeptTarget, setDeleteDeptTarget] = useState<Department | null>(null);
  const [deletingDept, setDeletingDept] = useState(false);

  const openEditInfo = () => {
    if (!info) return;
    const { updatedAt: _omit, ...rest } = info;
    setInfoForm({ ...rest });
    setInfoModalOpen(true);
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!infoForm) return;
    setSavingInfo(true);
    try {
      await updateCollegeInfo(infoForm);
      setInfoModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update college info.', 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  const openAddDept = () => {
    setEditingDept(null);
    setDeptForm(EMPTY_DEPT);
    setProgramsText('');
    setDeptModalOpen(true);
  };

  const openEditDept = (dept: Department) => {
    setEditingDept(dept);
    setDeptForm({
      name: dept.name,
      code: dept.code,
      hodName: dept.hodName,
      description: dept.description,
      programs: dept.programs,
      intakeCount: dept.intakeCount,
      blockName: dept.blockName,
    });
    setProgramsText(dept.programs.join(', '));
    setDeptModalOpen(true);
  };

  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDept(true);
    const payload = {
      ...deptForm,
      programs: programsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      if (editingDept) {
        await updateDepartment(editingDept.id, payload);
      } else {
        await createDepartment(payload);
      }
      setDeptModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save department.', 'error');
    } finally {
      setSavingDept(false);
    }
  };

  const handleConfirmDeleteDept = async () => {
    if (!deleteDeptTarget) return;
    setDeletingDept(true);
    try {
      await deleteDepartment(deleteDeptTarget.id);
      setDeleteDeptTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete department.', 'error');
    } finally {
      setDeletingDept(false);
    }
  };

  if (loading && !info) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  if (!info) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            College Information
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Institutional profile, vision, mission, courses offered, admissions, facilities, and contact details.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openEditInfo}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4" />
            Update College Info
          </button>
        )}
      </div>

      {/* About College */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-blue-700">{info.shortName}</span>
          <span aria-hidden="true">·</span>
          <span>Established {info.establishedYear}</span>
          <span aria-hidden="true">·</span>
          <span>{info.affiliation}</span>
        </div>
        <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
          About {info.collegeName}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 max-w-4xl">
          {info.aboutText}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 border-t border-slate-100 pt-5">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">Our Vision</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{info.vision}</p>
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">Our Mission</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{info.mission}</p>
          </div>
        </div>
      </section>

      {/* Courses Offered */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Courses Offered</h2>
          <p className="text-xs text-slate-500">{info.accreditation}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-6 py-3">Program Name</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-6 py-3 text-right">Annual Intake</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {info.coursesOffered.map((course, idx) => (
                <tr key={`${course.name}-${idx}`} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3 font-medium text-slate-900">{course.name}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-blue-700">
                    {course.level}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {course.department}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{course.duration}</td>
                  <td className="px-6 py-3 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums">
                    {course.intake}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Departments */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Academic Departments ({departments.length})
            </h2>
            <p className="text-xs text-slate-500">
              Heads of Department, blocks, and active degree programs.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={openAddDept}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Department
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {departments.map((dept) => (
            <article
              key={dept.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-semibold text-blue-700">
                      {dept.code} · {dept.blockName}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-slate-900">
                      {dept.name}
                    </h3>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                    {dept.intakeCount} seats
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{dept.description}</p>
                <p className="mt-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">HOD:</span> {dept.hodName}
                </p>
                {dept.programs.length > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    Programs: {dept.programs.join(' · ')}
                  </p>
                )}
              </div>

              {isAdmin && (
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditDept(dept)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteDeptTarget(dept)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Admissions & Academic Info */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Admission Details</h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{info.admissionDetails}</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Academic Information</h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{info.academicInfo}</p>
        </section>
      </div>

      {/* Campus Facilities */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">Campus Facilities</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {info.facilities.map((fac, idx) => (
            <div key={`${fac.name}-${idx}`} className="border-t border-slate-100 pt-3">
              <h3 className="font-display text-sm font-bold text-slate-900">{fac.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{fac.description}</p>
              <p className="mt-1.5 text-[11px] font-medium text-blue-700">{fac.timing}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact Details */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">Contact Details</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 text-sm text-slate-700 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <span>{info.contactAddress}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <span className="font-mono tabular-nums">{info.contactPhone}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <span>{info.contactEmail}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <span>{info.officeHours}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <span>{info.website}</span>
          </div>
        </div>
      </section>

      {/* Edit College Info Modal */}
      <Modal
        open={infoModalOpen && Boolean(infoForm)}
        title="Update College Information"
        subtitle="Changes update the Home page, College Information page, and AI Chatbot knowledge immediately."
        maxWidthClass="max-w-2xl"
        onClose={() => setInfoModalOpen(false)}
      >
        {infoForm && (
          <form onSubmit={handleSaveInfo} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  College Name *
                </label>
                <input
                  type="text"
                  required
                  value={infoForm.collegeName}
                  onChange={(e) => setInfoForm({ ...infoForm, collegeName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Short Name</label>
                <input
                  type="text"
                  value={infoForm.shortName}
                  onChange={(e) => setInfoForm({ ...infoForm, shortName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Established Year
                </label>
                <input
                  type="text"
                  value={infoForm.establishedYear}
                  onChange={(e) => setInfoForm({ ...infoForm, establishedYear: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Tagline</label>
                <input
                  type="text"
                  value={infoForm.tagline}
                  onChange={(e) => setInfoForm({ ...infoForm, tagline: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Introduction
                </label>
                <textarea
                  rows={2}
                  value={infoForm.introduction}
                  onChange={(e) => setInfoForm({ ...infoForm, introduction: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  About College
                </label>
                <textarea
                  rows={3}
                  value={infoForm.aboutText}
                  onChange={(e) => setInfoForm({ ...infoForm, aboutText: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Vision</label>
                <textarea
                  rows={3}
                  value={infoForm.vision}
                  onChange={(e) => setInfoForm({ ...infoForm, vision: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Mission</label>
                <textarea
                  rows={3}
                  value={infoForm.mission}
                  onChange={(e) => setInfoForm({ ...infoForm, mission: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Admission Details
                </label>
                <textarea
                  rows={3}
                  value={infoForm.admissionDetails}
                  onChange={(e) =>
                    setInfoForm({ ...infoForm, admissionDetails: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Academic Information
                </label>
                <textarea
                  rows={3}
                  value={infoForm.academicInfo}
                  onChange={(e) => setInfoForm({ ...infoForm, academicInfo: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={infoForm.contactEmail}
                  onChange={(e) => setInfoForm({ ...infoForm, contactEmail: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={infoForm.contactPhone}
                  onChange={(e) => setInfoForm({ ...infoForm, contactPhone: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
                <input
                  type="text"
                  value={infoForm.contactAddress}
                  onChange={(e) => setInfoForm({ ...infoForm, contactAddress: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Office Hours</label>
                <input
                  type="text"
                  value={infoForm.officeHours}
                  onChange={(e) => setInfoForm({ ...infoForm, officeHours: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Website</label>
                <input
                  type="text"
                  value={infoForm.website}
                  onChange={(e) => setInfoForm({ ...infoForm, website: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setInfoModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingInfo}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {savingInfo ? 'Saving…' : 'Save Information'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add / Edit Department Modal */}
      <Modal
        open={deptModalOpen}
        title={editingDept ? 'Edit Department' : 'Add Department'}
        onClose={() => setDeptModalOpen(false)}
      >
        <form onSubmit={handleSaveDept} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Department Name *
              </label>
              <input
                type="text"
                required
                value={deptForm.name}
                onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Code *</label>
              <input
                type="text"
                required
                value={deptForm.code}
                onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                placeholder="e.g., CSE"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Intake Count</label>
              <input
                type="number"
                min={10}
                max={600}
                value={deptForm.intakeCount}
                onChange={(e) =>
                  setDeptForm({ ...deptForm, intakeCount: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">HOD Name</label>
              <input
                type="text"
                value={deptForm.hodName}
                onChange={(e) => setDeptForm({ ...deptForm, hodName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Block Name</label>
              <input
                type="text"
                value={deptForm.blockName}
                onChange={(e) => setDeptForm({ ...deptForm, blockName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Programs (comma-separated)
              </label>
              <input
                type="text"
                value={programsText}
                onChange={(e) => setProgramsText(e.target.value)}
                placeholder="B.E. CSE, M.E. CSE"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={3}
                value={deptForm.description}
                onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setDeptModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingDept}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {savingDept ? 'Saving…' : editingDept ? 'Save Department' : 'Add Department'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteDeptTarget)}
        title="Delete Department"
        description={`Remove "${deleteDeptTarget?.name ?? ''}" from the departments list?`}
        busy={deletingDept}
        onCancel={() => setDeleteDeptTarget(null)}
        onConfirm={() => void handleConfirmDeleteDept()}
      />
    </div>
  );
}
