import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Clock,
  Phone,
  Layers,
  Navigation,
  Search,
} from 'lucide-react';
import type { CampusLocation, CampusLocationCategory } from '../../shared/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCampusData } from '../context/CampusDataContext.tsx';
import { useToast } from './Toast.tsx';
import { ConfirmDeleteModal, Modal } from './Modal.tsx';

const CATEGORIES: Array<'All' | CampusLocationCategory> = [
  'All',
  'Department',
  'Library',
  'Auditorium',
  'Laboratory',
  'Hostel',
  'Canteen',
  'Office',
  'Parking',
];

const CATEGORY_COLORS: Record<CampusLocationCategory, { pin: string; bg: string; text: string }> = {
  Department: { pin: '#1D4ED8', bg: 'bg-blue-50', text: 'text-blue-700' },
  Library: { pin: '#0369A1', bg: 'bg-sky-50', text: 'text-sky-700' },
  Auditorium: { pin: '#4338CA', bg: 'bg-indigo-50', text: 'text-indigo-700' },
  Laboratory: { pin: '#0F766E', bg: 'bg-teal-50', text: 'text-teal-700' },
  Hostel: { pin: '#334155', bg: 'bg-slate-100', text: 'text-slate-700' },
  Canteen: { pin: '#B45309', bg: 'bg-amber-50', text: 'text-amber-700' },
  Office: { pin: '#0F172A', bg: 'bg-slate-100', text: 'text-slate-900' },
  Parking: { pin: '#475569', bg: 'bg-slate-100', text: 'text-slate-600' },
};

const EMPTY_FORM: Omit<CampusLocation, 'id' | 'updatedAt'> = {
  name: '',
  category: 'Department',
  buildingCode: '',
  description: '',
  timings: 'Mon – Sat · 8:30 AM – 5:30 PM',
  floors: 'Ground Floor',
  contact: '',
  guidance: '',
  mapX: 500,
  mapY: 300,
};

export function CampusMapView() {
  const { isAdmin } = useAuth();
  const { data, loading, createLocation, updateLocation, deleteLocation } = useCampusData();
  const { showToast } = useToast();

  const locations = data?.campusLocations ?? [];
  const [selectedCategory, setSelectedCategory] = useState<'All' | CampusLocationCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<CampusLocation | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CampusLocation | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pickMode, setPickMode] = useState(false);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locations.filter((loc) => {
      const catMatch = selectedCategory === 'All' || loc.category === selectedCategory;
      const textMatch =
        !q ||
        loc.name.toLowerCase().includes(q) ||
        loc.buildingCode.toLowerCase().includes(q) ||
        loc.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [locations, selectedCategory, searchQuery]);

  const activeLocation = useMemo(() => {
    if (selectedId) {
      const found = locations.find((l) => l.id === selectedId);
      if (found) return found;
    }
    return filteredLocations[0] ?? null;
  }, [selectedId, locations, filteredLocations]);

  const openAddModal = (coords?: { x: number; y: number }) => {
    setEditingLocation(null);
    setForm({
      ...EMPTY_FORM,
      mapX: coords?.x ?? 500,
      mapY: coords?.y ?? 300,
    });
    setModalOpen(true);
    setPickMode(false);
  };

  const openEditModal = (loc: CampusLocation) => {
    setEditingLocation(loc);
    setForm({
      name: loc.name,
      category: loc.category,
      buildingCode: loc.buildingCode,
      description: loc.description,
      timings: loc.timings,
      floors: loc.floors,
      contact: loc.contact,
      guidance: loc.guidance,
      mapX: loc.mapX,
      mapY: loc.mapY,
    });
    setModalOpen(true);
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!isAdmin || !pickMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const mapX = Math.round(Math.max(60, Math.min(940, relX * 1000)));
    const mapY = Math.round(Math.max(60, Math.min(540, relY * 600)));
    openAddModal({ x: mapX, y: mapY });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter a location name.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingLocation) {
        await updateLocation(editingLocation.id, form);
      } else {
        await createLocation(form);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save location.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteLocation(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete location.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading && locations.length === 0) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200/70" />
        <div className="h-[460px] w-full animate-pulse rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Interactive Campus Map
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore departments, library, auditorium, laboratories, hostels, canteen, office, and parking across Smart Campus Institute of Technology.
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPickMode((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                pickMode
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <MapPin className="h-4 w-4" />
              {pickMode ? 'Click Map to Place Pin' : 'Pick Position'}
            </button>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add Location
            </button>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find building or code…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Main Map + Side Detail Layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Interactive Blueprint Canvas */}
        <div className="xl:col-span-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 bg-slate-50/70">
            <div className="text-xs font-medium text-slate-600">
              <span>Campus Blueprint</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span className="tabular-nums">{filteredLocations.length} markers shown</span>
              {pickMode && (
                <>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="text-blue-700 font-semibold">Click anywhere on the map to add a pin</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="w-12 text-center font-mono text-xs text-slate-600 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-auto bg-[#EAF0F8] p-3">
            <div
              className="origin-top-left transition-transform duration-200"
              style={{ width: `${zoom * 100}%`, minWidth: '640px' }}
            >
              <svg
                viewBox="0 0 1000 600"
                className={`w-full h-auto rounded-xl border border-slate-200/80 bg-[#F4F7FB] select-none ${
                  pickMode ? 'cursor-crosshair' : 'cursor-default'
                }`}
                onClick={handleSvgClick}
                role="img"
                aria-label="Interactive Campus Map of Smart Campus Institute of Technology"
              >
                {/* Soft Architectural Grid */}
                <defs>
                  <pattern id="campusGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="0.8"
                    />
                  </pattern>
                </defs>
                <rect width="1000" height="600" fill="url(#campusGrid)" />

                {/* Campus Boundary Lawn */}
                <rect
                  x="42"
                  y="38"
                  width="916"
                  height="524"
                  rx="24"
                  fill="#EDF3F9"
                  stroke="#CBD5E1"
                  strokeWidth="2"
                />

                {/* Landscaped Green Zones */}
                <rect x="370" y="210" width="260" height="150" rx="22" fill="#DCEFE3" stroke="#B7DFC5" strokeWidth="1.5" />
                <circle cx="500" cy="285" r="28" fill="#BFDBFE" stroke="#60A5FA" strokeWidth="2" />
                <circle cx="500" cy="285" r="12" fill="#EFF6FF" />
                <text x="500" y="342" textAnchor="middle" fill="#366248" fontSize="11" fontWeight="600">
                  Central Courtyard &amp; Fountain
                </text>

                {/* Roads & Walkways */}
                <rect x="468" y="360" width="64" height="202" fill="#CBD5E1" opacity="0.65" />
                <line x1="500" y1="360" x2="500" y2="562" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="8 8" />
                <rect x="130" y="476" width="740" height="32" rx="10" fill="#CBD5E1" opacity="0.55" />
                <path
                  d="M 160 285 L 370 285 M 630 285 L 860 285 M 500 130 L 500 210 M 255 118 L 740 118"
                  stroke="#FFFFFF"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M 160 285 L 370 285 M 630 285 L 860 285 M 500 130 L 500 210 M 255 118 L 740 118"
                  stroke="#CBD5E1"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />

                {/* Building Footprints */}
                <rect x="175" y="210" width="160" height="90" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="215" y="75" width="170" height="76" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="440" y="96" width="170" height="96" rx="10" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.5" />
                <rect x="660" y="185" width="150" height="82" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="670" y="340" width="170" height="88" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="780" y="72" width="136" height="82" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="132" y="388" width="156" height="72" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="425" y="388" width="150" height="68" rx="10" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
                <rect x="330" y="512" width="340" height="38" rx="8" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />

                {/* Main Gate Label */}
                <rect x="436" y="553" width="128" height="22" rx="6" fill="#0F172A" />
                <text x="500" y="568" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
                  MAIN GATE ENTRANCE
                </text>

                {/* Compass Rose */}
                <g transform="translate(88, 86)">
                  <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
                  <path d="M0 -14 L5 0 L0 -3 L-5 0 Z" fill="#1D4ED8" />
                  <path d="M0 14 L5 0 L0 3 L-5 0 Z" fill="#CBD5E1" />
                  <text x="0" y="-27" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="700">
                    N
                  </text>
                </g>

                {/* Interactive Location Markers */}
                {filteredLocations.map((loc) => {
                  const isSelected = activeLocation?.id === loc.id;
                  const palette = CATEGORY_COLORS[loc.category] ?? CATEGORY_COLORS.Department;
                  return (
                    <g
                      key={loc.id}
                      transform={`translate(${loc.mapX}, ${loc.mapY})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(loc.id);
                      }}
                      className="cursor-pointer group"
                      role="button"
                      tabIndex={0}
                      aria-label={`${loc.name} (${loc.category})`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(loc.id);
                        }
                      }}
                    >
                      {isSelected && (
                        <circle cx="0" cy="0" r="24" fill={palette.pin} opacity="0.18" />
                      )}
                      <circle
                        cx="0"
                        cy="0"
                        r={isSelected ? 15 : 12}
                        fill={palette.pin}
                        stroke="#FFFFFF"
                        strokeWidth="3"
                      />
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="9"
                        fontWeight="700"
                      >
                        {loc.buildingCode.slice(0, 3)}
                      </text>
                      {/* Compact label */}
                      <g transform="translate(0, 24)">
                        <rect
                          x="-66"
                          y="-9"
                          width="132"
                          height="18"
                          rx="5"
                          fill={isSelected ? '#0F172A' : '#FFFFFF'}
                          stroke={isSelected ? '#0F172A' : '#CBD5E1'}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fill={isSelected ? '#FFFFFF' : '#1E293B'}
                          fontSize="9.5"
                          fontWeight="600"
                        >
                          {loc.name.length > 21 ? `${loc.name.slice(0, 20)}…` : loc.name}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* Right Detail Panel + Directory List */}
        <div className="xl:col-span-4 space-y-4">
          {activeLocation ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">{activeLocation.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{activeLocation.buildingCode}</span>
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold leading-snug text-slate-900">
                    {activeLocation.name}
                  </h2>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(activeLocation)}
                      aria-label="Edit location"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(activeLocation)}
                      aria-label="Delete location"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:border-red-200 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {activeLocation.description}
              </p>

              <dl className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Timings</dt>
                    <dd className="text-slate-800">{activeLocation.timings}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Floors / Layout</dt>
                    <dd className="text-slate-800">{activeLocation.floors}</dd>
                  </div>
                </div>
                {activeLocation.contact && (
                  <div className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Desk Contact</dt>
                      <dd className="font-mono text-xs text-slate-800 tabular-nums mt-0.5">
                        {activeLocation.contact}
                      </dd>
                    </div>
                  </div>
                )}
                {activeLocation.guidance && (
                  <div className="flex items-start gap-2.5">
                    <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Directions</dt>
                      <dd className="text-slate-800">{activeLocation.guidance}</dd>
                    </div>
                  </div>
                )}
              </dl>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              No campus locations match your filter.
            </div>
          )}

          {/* Compact Location Index */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-700">
              Campus Landmarks ({filteredLocations.length})
            </div>
            <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto">
              {filteredLocations.map((loc) => {
                const isSelected = activeLocation?.id === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setSelectedId(loc.id)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium ${
                          isSelected ? 'text-blue-800' : 'text-slate-800'
                        }`}
                      >
                        {loc.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {loc.category} · {loc.buildingCode}
                      </p>
                    </div>
                    <MapPin
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-blue-700' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Location Modal */}
      <Modal
        open={modalOpen}
        title={editingLocation ? 'Edit Campus Location' : 'Add Campus Location'}
        subtitle="Update building details and coordinates shown on the interactive campus blueprint."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Location Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Central Digital Library"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as CampusLocationCategory })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Building Code
              </label>
              <input
                type="text"
                value={form.buildingCode}
                onChange={(e) => setForm({ ...form, buildingCode: e.target.value })}
                placeholder="e.g., LIB-01"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Timings
              </label>
              <input
                type="text"
                value={form.timings}
                onChange={(e) => setForm({ ...form, timings: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Floors / Size
              </label>
              <input
                type="text"
                value={form.floors}
                onChange={(e) => setForm({ ...form, floors: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Contact Number
              </label>
              <input
                type="text"
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                placeholder="+91 422 256 1200"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Map X (60–940)
                </label>
                <input
                  type="number"
                  min={60}
                  max={940}
                  value={form.mapX}
                  onChange={(e) => setForm({ ...form, mapX: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Map Y (60–540)
                </label>
                <input
                  type="number"
                  min={60}
                  max={540}
                  value={form.mapY}
                  onChange={(e) => setForm({ ...form, mapY: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Walking Guidance
              </label>
              <input
                type="text"
                value={form.guidance}
                onChange={(e) => setForm({ ...form, guidance: e.target.value })}
                placeholder="e.g., East of Central Courtyard, opposite A-Block."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? 'Saving…' : editingLocation ? 'Save Changes' : 'Add Location'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Campus Location"
        description={`Remove "${deleteTarget?.name ?? ''}" from the interactive campus map?`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
