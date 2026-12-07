import React, { useMemo, useState } from 'react';
import type {
  LocationSelection,
  ManagedLocationRecord,
  RuleActiveStatus,
  ServiceAreaRecord,
} from '../../types';
import {
  isPointWithinServiceRadius,
  reverseGeocodeIndianPoint,
} from '../../services/indiaLocationsService';
import {
  deleteServiceArea,
  saveServiceArea,
  updateServiceArea,
} from '../../services/territoryCommissionFirebaseService';
import { IndiaInteractiveMap } from './IndiaInteractiveMap';
import { LocationHierarchyPicker } from './LocationHierarchyPicker';

interface ServiceAreaManagementSectionProps {
  serviceAreas: ServiceAreaRecord[];
  locations: ManagedLocationRecord[];
  defaultRadiusKm: number;
  loading: boolean;
  prefillSelection?: LocationSelection | null;
}

const PRESET_RADII_KM = [10, 25, 50, 100, 200];

const EMPTY_PICKER: LocationSelection = {
  country: 'India',
  state: 'Maharashtra',
  district: 'Pune',
  taluka: '',
  village: '',
  latitude: 18.5204,
  longitude: 73.8567,
  displayLabel: 'Pune → Maharashtra → India',
};

export const ServiceAreaManagementSection: React.FC<ServiceAreaManagementSectionProps> = ({
  serviceAreas,
  locations,
  defaultRadiusKm,
  loading,
  prefillSelection = null,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [viewingArea, setViewingArea] = useState<ServiceAreaRecord | null>(null);

  const [name, setName] = useState('');
  const [picker, setPicker] = useState<LocationSelection>(prefillSelection || EMPTY_PICKER);
  const [centerLat, setCenterLat] = useState<string>(
    String(prefillSelection?.latitude ?? 18.5204)
  );
  const [centerLng, setCenterLng] = useState<string>(
    String(prefillSelection?.longitude ?? 73.8567)
  );
  const [radiusKm, setRadiusKm] = useState<string>(String(defaultRadiusKm || 50));
  const [status, setStatus] = useState<RuleActiveStatus>('Active');
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RuleActiveStatus>('All');

  // Optional straight-line radius check probe point
  const [testPoint, setTestPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [probeMode, setProbeMode] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [appliedPrefill, setAppliedPrefill] = useState(prefillSelection);
  if (
    prefillSelection &&
    prefillSelection !== appliedPrefill &&
    prefillSelection.latitude !== null &&
    prefillSelection.longitude !== null
  ) {
    setAppliedPrefill(prefillSelection);
    setPicker(prefillSelection);
    setCenterLat(String(prefillSelection.latitude));
    setCenterLng(String(prefillSelection.longitude));
    if (!name) {
      const autoName =
        prefillSelection.village ||
        prefillSelection.taluka ||
        prefillSelection.district ||
        prefillSelection.state;
      if (autoName) setName(`${autoName} Service Zone`);
    }
  }

  const parsedLat = Number(centerLat);
  const parsedLng = Number(centerLng);
  const parsedRadius = Number(radiusKm);
  const isDraftValid =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    Number.isFinite(parsedRadius) &&
    parsedRadius > 0;

  const coverageSqKm = isDraftValid
    ? Math.round(Math.PI * parsedRadius * parsedRadius)
    : 0;

  const probeResult = useMemo(() => {
    if (!testPoint || !isDraftValid) return null;
    return isPointWithinServiceRadius(parsedLat, parsedLng, parsedRadius, testPoint.lat, testPoint.lng);
  }, [testPoint, isDraftValid, parsedLat, parsedLng, parsedRadius]);

  const handlePickerChange = (next: LocationSelection) => {
    setPicker(next);
    if (next.latitude !== null && next.longitude !== null) {
      setCenterLat(String(next.latitude));
      setCenterLng(String(next.longitude));
    }
    if (!editingId) {
      const label = next.village || next.taluka || next.district || next.state;
      if (label) setName(`${label} Service Zone`);
    }
  };

  const handleMapClick = async (lat: number, lng: number) => {
    if (probeMode) {
      setTestPoint({ lat, lng });
      return;
    }

    setCenterLat(String(lat));
    setCenterLng(String(lng));
    const resolved = await reverseGeocodeIndianPoint(lat, lng);
    setPicker((prev) => ({
      country: 'India',
      state: resolved.state || prev.state,
      district: resolved.district || '',
      taluka: resolved.taluka || '',
      village: resolved.village || '',
      latitude: lat,
      longitude: lng,
      displayLabel:
        resolved.displayLabel || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    }));
    if (!editingId) {
      const label = resolved.village || resolved.taluka || resolved.district || resolved.state;
      if (label) setName(`${label} Service Zone`);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setSelectedAreaId(null);
    setName('');
    setNotes('');
    setStatus('Active');
    setRadiusKm(String(defaultRadiusKm || 50));
    setTestPoint(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!name.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a service area name.' });
      return;
    }
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setFeedback({ type: 'error', text: 'Click on the map or pick a location to capture valid Latitude & Longitude.' });
      return;
    }
    if (!Number.isFinite(parsedRadius) || parsedRadius < 1) {
      setFeedback({ type: 'error', text: 'Service radius must be at least 1 KM.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        state: picker.state,
        district: picker.district,
        taluka: picker.taluka,
        village: picker.village,
        latitude: parsedLat,
        longitude: parsedLng,
        radiusKm: Number(parsedRadius.toFixed(2)),
        status,
        notes: notes.trim(),
      };

      if (editingId) {
        await updateServiceArea(editingId, payload);
        setFeedback({ type: 'success', text: `Updated service area "${payload.name}" (${payload.radiusKm} KM).` });
      } else {
        await saveServiceArea(payload);
        setFeedback({ type: 'success', text: `Created service area "${payload.name}" (${payload.radiusKm} KM).` });
      }
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save service area.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (area: ServiceAreaRecord) => {
    setEditingId(area.id);
    setSelectedAreaId(area.id);
    setName(area.name);
    setCenterLat(String(area.latitude));
    setCenterLng(String(area.longitude));
    setRadiusKm(String(area.radiusKm));
    setStatus(area.status);
    setNotes(area.notes);
    setPicker({
      country: 'India',
      state: area.state,
      district: area.district,
      taluka: area.taluka,
      village: area.village,
      latitude: area.latitude,
      longitude: area.longitude,
      displayLabel: [area.village, area.taluka, area.district, area.state, 'India']
        .filter(Boolean)
        .join(' → '),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (area: ServiceAreaRecord) => {
    try {
      await updateServiceArea(area.id, {
        status: area.status === 'Active' ? 'Inactive' : 'Active',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update service area status.',
      });
    }
  };

  const handleDelete = async (area: ServiceAreaRecord) => {
    try {
      await deleteServiceArea(area.id);
      if (editingId === area.id) resetForm();
      if (viewingArea?.id === area.id) setViewingArea(null);
      setFeedback({ type: 'success', text: `Deleted service area "${area.name}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete service area.',
      });
    }
  };

  const filteredAreas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return serviceAreas.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (!q) return true;
      return [a.name, a.state, a.district, a.taluka, a.village, String(a.radiusKm)]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    });
  }, [serviceAreas, statusFilter, searchQuery]);

  return (
    <div className="flex flex-col gap-gutter-md">
      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm ${
            feedback.type === 'success'
              ? 'border-light-primary bg-brand-mint text-on-brand-mint'
              : 'border-light-outline-variant bg-light-error-container text-light-on-error-container'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-label-sm font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <LocationHierarchyPicker
        value={picker}
        onChange={handlePickerChange}
        savedLocations={locations}
        title="Pick Center Location by Hierarchy or Click Directly on the Map Below"
      />

      {/* Map + Radius Form Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-start">
        <div className="xl:col-span-7 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg px-3 py-2">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Map Click Mode:{' '}
              <strong className="text-light-on-surface">
                {probeMode ? 'Test Straight-Line Radius Check' : 'Set Service Area Center'}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setProbeMode((v) => !v)}
              className={`px-2.5 py-1 rounded-md font-body text-label-sm cursor-pointer ${
                probeMode
                  ? 'bg-brand-navy text-on-brand-navy'
                  : 'bg-brand-mint text-on-brand-mint'
              }`}
            >
              {probeMode ? 'Switch to Center Pick Mode' : 'Test Coverage Point on Map'}
            </button>
          </div>

          <IndiaInteractiveMap
            selectedPoint={
              probeMode && testPoint
                ? {
                    lat: testPoint.lat,
                    lng: testPoint.lng,
                    label: probeResult?.inside ? 'Inside Service Radius' : 'Outside Service Radius',
                    subLabel: probeResult
                      ? `Straight-line distance: ${probeResult.straightLineKm} KM`
                      : undefined,
                  }
                : null
            }
            draftCircle={
              isDraftValid
                ? {
                    lat: parsedLat,
                    lng: parsedLng,
                    radiusKm: parsedRadius,
                    label: name || picker.district || picker.state || 'Draft Service Area',
                  }
                : null
            }
            serviceAreas={serviceAreas}
            selectedServiceAreaId={selectedAreaId}
            onMapClick={handleMapClick}
            onSelectServiceArea={(area) => {
              setSelectedAreaId(area.id);
              setViewingArea(area);
            }}
            hintText={
              probeMode
                ? 'Click any test coordinate to check straight-line Haversine distance against your circle'
                : 'Click on the map to move the Service Area center pin & preview the radius circle'
            }
          />

          {probeResult && (
            <div
              className={`rounded-lg border px-3 py-2 font-body text-body-sm flex items-center justify-between gap-2 ${
                probeResult.inside
                  ? 'border-light-primary bg-brand-mint text-on-brand-mint'
                  : 'border-light-outline-variant bg-status-transit-bg text-status-transit-text'
              }`}
            >
              <span>
                Straight-line distance from center: <strong>{probeResult.straightLineKm} KM</strong>{' '}
                (Radius: {parsedRadius} KM)
              </span>
              <span className="font-bold">
                {probeResult.inside ? 'COVERED INSIDE RADIUS' : 'OUTSIDE RADIUS'}
              </span>
            </div>
          )}
        </div>

        {/* Service Area Configuration Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
        >
          <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                radar
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {editingId ? 'Edit Service Area' : 'Create Service Area'}
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
              Straight-Line KM
            </span>
          </header>

          <div className="flex flex-col gap-1">
            <label className="font-body text-label-sm text-light-on-surface-variant">
              Service Area Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pune Chakan Industrial Zone"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Center Latitude
              </label>
              <input
                type="number"
                step="0.000001"
                required
                value={centerLat}
                onChange={(e) => setCenterLat(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Center Longitude
              </label>
              <input
                type="number"
                step="0.000001"
                required
                value={centerLng}
                onChange={(e) => setCenterLng(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>
          </div>

          {/* Radius Presets + Unlimited Custom Radius (> 200 KM Supported) */}
          <div className="flex flex-col gap-1.5">
            <label className="font-body text-label-sm text-light-on-surface-variant">
              Service Radius in KM (Presets or Custom &gt; 200 KM)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_RADII_KM.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusKm(String(r))}
                  className={`px-2.5 py-1 rounded-full font-body text-label-sm cursor-pointer transition-colors ${
                    Number(radiusKm) === r
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-brand-mint'
                  }`}
                >
                  {r} KM
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              step="any"
              required
              value={radiusKm}
              onChange={(e) => setRadiusKm(e.target.value)}
              placeholder="Enter custom radius (e.g. 250, 500, 1200)"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            />
            {isDraftValid && (
              <span className="font-body text-label-sm text-light-primary">
                Covered Area: ~{coverageSqKm.toLocaleString('en-IN')} sq km (π × {parsedRadius}² straight-line radius)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RuleActiveStatus)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Hub or corridor note"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-label-lg cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg shadow-sm cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Service Area' : 'Add Service Area'}
            </button>
          </div>
        </form>
      </div>

      {/* Service Areas Table (No Firebase IDs Displayed) */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col">
        <div className="p-gutter-md border-b border-light-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['All', 'Active', 'Inactive'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-gutter-sm py-1 rounded-full font-body text-label-sm cursor-pointer ${
                  statusFilter === s
                    ? 'bg-brand-navy text-on-brand-navy'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-brand-mint'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search service area, district, radius..."
            className="w-full md:w-72 rounded-md border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          />
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[900px] text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th className="px-3 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Service Area
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Location Hierarchy
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Center Coordinates
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Radius (KM)
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Coverage Area
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Status
                </th>
                <th className="px-3 py-3 last:pr-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant text-center whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                    Loading service areas...
                  </td>
                </tr>
              ) : filteredAreas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                    No service areas configured yet. Create your first service area on the India map above.
                  </td>
                </tr>
              ) : (
                filteredAreas.map((area) => {
                  const sqKm = Math.round(Math.PI * area.radiusKm * area.radiusKm);
                  return (
                    <tr key={area.id} className="hover:bg-light-surface-container-low">
                      <td className="px-3 py-3 first:pl-gutter-md font-body text-label-lg text-light-on-surface whitespace-nowrap">
                        {area.name}
                      </td>
                      <td className="px-3 py-3 font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                        {[area.village, area.taluka, area.district, area.state]
                          .filter(Boolean)
                          .join(', ') || 'Custom Map Pin'}
                      </td>
                      <td className="px-3 py-3 font-mono text-mono-sm text-light-primary tabular-nums whitespace-nowrap">
                        {area.latitude.toFixed(4)}, {area.longitude.toFixed(4)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-mono text-mono-sm">
                          {area.radiusKm} KM
                        </span>
                      </td>
                      <td className="px-3 py-3 font-body text-body-sm text-light-on-surface tabular-nums whitespace-nowrap">
                        ~{sqKm.toLocaleString('en-IN')} sq km
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(area)}
                          className={`px-2.5 py-0.5 rounded-full font-body text-label-sm cursor-pointer ${
                            area.status === 'Active'
                              ? 'bg-status-delivered-bg text-status-delivered-text'
                              : 'bg-light-surface-container-low text-light-on-surface-variant'
                          }`}
                        >
                          {area.status}
                        </button>
                      </td>
                      <td className="px-3 py-3 last:pr-gutter-md text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAreaId(area.id);
                              setViewingArea(area);
                            }}
                            className="px-2.5 py-1 rounded-md bg-light-primary text-light-on-primary font-body text-label-sm cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEdit(area)}
                            className="px-2.5 py-1 rounded-md bg-brand-mint text-on-brand-mint font-body text-label-sm cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(area)}
                            className="px-2.5 py-1 rounded-md bg-light-error-container text-light-on-error-container font-body text-label-sm cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* View Service Area Details Modal */}
      {viewingArea && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-gutter-md bg-brand-navy/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-xl flex flex-col gap-gutter-sm">
            <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
              <div>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  {viewingArea.name}
                </h3>
                <span className="font-body text-label-sm text-light-primary">
                  Radius: {viewingArea.radiusKm} KM • {viewingArea.status}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingArea(null)}
                aria-label="Close service area details"
                className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <dl className="divide-y divide-light-outline-variant/70 text-body-sm">
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">State</dt>
                <dd className="font-semibold text-light-on-surface">{viewingArea.state || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">District</dt>
                <dd className="font-semibold text-light-on-surface">{viewingArea.district || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Taluka</dt>
                <dd className="font-semibold text-light-on-surface">{viewingArea.taluka || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Village</dt>
                <dd className="font-semibold text-light-on-surface">{viewingArea.village || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Center Lat / Lng</dt>
                <dd className="font-mono text-mono-sm text-light-primary">
                  {viewingArea.latitude.toFixed(5)}, {viewingArea.longitude.toFixed(5)}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Covered Area</dt>
                <dd className="font-semibold text-light-on-surface">
                  ~{Math.round(Math.PI * viewingArea.radiusKm * viewingArea.radiusKm).toLocaleString('en-IN')} sq km
                </dd>
              </div>
              {viewingArea.notes && (
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-light-on-surface-variant">Notes</dt>
                  <dd className="font-body text-light-on-surface text-right">{viewingArea.notes}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
};
