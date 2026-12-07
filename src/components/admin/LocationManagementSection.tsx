import React, { useMemo, useState } from 'react';
import type {
  LocationHierarchyLevel,
  LocationSelection,
  ManagedLocationRecord,
  RuleActiveStatus,
} from '../../types';
import {
  deleteManagedLocation,
  saveManagedLocation,
  updateManagedLocation,
} from '../../services/territoryCommissionFirebaseService';
import { LocationHierarchyPicker } from './LocationHierarchyPicker';

interface LocationManagementSectionProps {
  locations: ManagedLocationRecord[];
  loading: boolean;
  prefillSelection?: LocationSelection | null;
}

const EMPTY_PICKER: LocationSelection = {
  country: 'India',
  state: '',
  district: '',
  taluka: '',
  village: '',
  pincode: '',
  latitude: null,
  longitude: null,
  displayLabel: 'India',
};

export const LocationManagementSection: React.FC<LocationManagementSectionProps> = ({
  locations,
  loading,
  prefillSelection = null,
}) => {
  const [picker, setPicker] = useState<LocationSelection>(prefillSelection || EMPTY_PICKER);
  const [customTaluka, setCustomTaluka] = useState('');
  const [customVillage, setCustomVillage] = useState('');
  const [pincode, setPincode] = useState('');
  const [level, setLevel] = useState<LocationHierarchyLevel>('district');
  const [status, setStatus] = useState<RuleActiveStatus>('Active');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | LocationHierarchyLevel>('all');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [appliedPrefill, setAppliedPrefill] = useState(prefillSelection);
  if (prefillSelection && prefillSelection !== appliedPrefill && prefillSelection.state) {
    setAppliedPrefill(prefillSelection);
    setPicker(prefillSelection);
    setCustomTaluka(prefillSelection.taluka || '');
    setCustomVillage(prefillSelection.village || '');
    setPincode(prefillSelection.pincode || '');
    if (prefillSelection.village) setLevel('village');
    else if (prefillSelection.taluka) setLevel('taluka');
    else if (prefillSelection.district) setLevel('district');
    else setLevel('state');
  }

  const handlePickerChange = (next: LocationSelection) => {
    setPicker(next);
    setCustomTaluka(next.taluka);
    setCustomVillage(next.village);
    if (next.pincode) setPincode(next.pincode);
    if (next.village) setLevel('village');
    else if (next.taluka) setLevel('taluka');
    else if (next.district) setLevel('district');
    else if (next.state) setLevel('state');
  };

  const resetForm = () => {
    setEditingId(null);
    setPicker(EMPTY_PICKER);
    setCustomTaluka('');
    setCustomVillage('');
    setPincode('');
    setLevel('district');
    setStatus('Active');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const finalState = picker.state.trim();
    const finalDistrict = picker.district.trim();
    const finalTaluka = customTaluka.trim() || picker.taluka.trim();
    const finalVillage = customVillage.trim() || picker.village.trim();

    if (!finalState) {
      setFeedback({ type: 'error', text: 'Please select a State / Union Territory.' });
      return;
    }
    if ((level === 'district' || level === 'taluka' || level === 'village') && !finalDistrict) {
      setFeedback({ type: 'error', text: 'Please select a District for this location level.' });
      return;
    }
    if ((level === 'taluka' || level === 'village') && !finalTaluka) {
      setFeedback({ type: 'error', text: 'Please select or enter a Taluka / Tehsil name.' });
      return;
    }
    if (level === 'village' && !finalVillage) {
      setFeedback({ type: 'error', text: 'Please select or enter a Village / Town name.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        level,
        country: 'India' as const,
        state: finalState,
        district: level === 'state' ? '' : finalDistrict,
        taluka: level === 'state' || level === 'district' ? '' : finalTaluka,
        village: level === 'village' ? finalVillage : '',
        pincode: pincode.trim(),
        latitude: picker.latitude,
        longitude: picker.longitude,
        status,
      };

      if (editingId) {
        await updateManagedLocation(editingId, payload);
        setFeedback({ type: 'success', text: 'Location record updated.' });
      } else {
        await saveManagedLocation(payload);
        setFeedback({ type: 'success', text: 'New India location record saved.' });
      }
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save location.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (loc: ManagedLocationRecord) => {
    setEditingId(loc.id);
    setLevel(loc.level);
    setStatus(loc.status);
    setCustomTaluka(loc.taluka);
    setCustomVillage(loc.village);
    setPincode(loc.pincode);
    setPicker({
      country: 'India',
      state: loc.state,
      district: loc.district,
      taluka: loc.taluka,
      village: loc.village,
      pincode: loc.pincode,
      latitude: loc.latitude,
      longitude: loc.longitude,
      displayLabel: [loc.village, loc.taluka, loc.district, loc.state, 'India']
        .filter(Boolean)
        .join(' → '),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (loc: ManagedLocationRecord) => {
    try {
      await updateManagedLocation(loc.id, {
        status: loc.status === 'Active' ? 'Inactive' : 'Active',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to toggle location status.',
      });
    }
  };

  const handleDelete = async (loc: ManagedLocationRecord) => {
    try {
      await deleteManagedLocation(loc.id);
      if (editingId === loc.id) resetForm();
      setFeedback({ type: 'success', text: 'Location deleted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete location.',
      });
    }
  };

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locations.filter((loc) => {
      if (levelFilter !== 'all' && loc.level !== levelFilter) return false;
      if (!q) return true;
      return [loc.state, loc.district, loc.taluka, loc.village, loc.pincode]
        .filter(Boolean)
        .some((f) => f.toLowerCase().includes(q));
    });
  }, [locations, levelFilter, searchQuery]);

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

      {/* Location Creation / Edit Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        <LocationHierarchyPicker
          value={picker}
          onChange={handlePickerChange}
          savedLocations={locations}
          title={
            editingId
              ? 'Edit Saved India Location'
              : 'Select or Search India Location to Save'
          }
        />

        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3.5 sm:p-gutter-md shadow-sm flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Location Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as LocationHierarchyLevel)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="state">State / UT</option>
                <option value="district">District</option>
                <option value="taluka">Taluka / Tehsil</option>
                <option value="village">Village / Town</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Taluka / Tehsil Name
              </label>
              <input
                type="text"
                value={customTaluka}
                onChange={(e) => setCustomTaluka(e.target.value)}
                placeholder="Select above or type Taluka..."
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Village / Hub Name
              </label>
              <input
                type="text"
                value={customVillage}
                onChange={(e) => setCustomVillage(e.target.value)}
                placeholder="Select above or type Village..."
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                PIN Code (Optional)
              </label>
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 416416"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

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
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-label-lg cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg shadow-sm cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Location' : 'Save Location'}
            </button>
          </div>
        </section>
      </form>

      {/* Saved Locations Table (No Firebase IDs Displayed) */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col">
        <div className="p-gutter-md border-b border-light-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['all', 'state', 'district', 'taluka', 'village'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevelFilter(lv)}
                className={`px-gutter-sm py-1 rounded-full font-body text-label-sm capitalize cursor-pointer ${
                  levelFilter === lv
                    ? 'bg-brand-navy text-on-brand-navy'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-brand-mint'
                }`}
              >
                {lv === 'all' ? 'All Levels' : lv}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter saved locations..."
            className="w-full md:w-72 rounded-md border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          />
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th className="px-3 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Level
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  State / UT
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  District
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Taluka
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Village / Town
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Coordinates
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
                  <td colSpan={8} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                    Loading India locations...
                  </td>
                </tr>
              ) : filteredLocations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                    No custom locations saved yet. Select any Indian State, District, Taluka, or Village above to save it.
                  </td>
                </tr>
              ) : (
                filteredLocations.map((loc) => (
                  <tr key={loc.id} className="hover:bg-light-surface-container-low">
                    <td className="px-3 py-3 first:pl-gutter-md whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm capitalize">
                        {loc.level}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-body text-label-lg text-light-on-surface whitespace-nowrap">
                      {loc.state}
                    </td>
                    <td className="px-3 py-3 font-body text-body-sm text-light-on-surface whitespace-nowrap">
                      {loc.district || '—'}
                    </td>
                    <td className="px-3 py-3 font-body text-body-sm text-light-on-surface whitespace-nowrap">
                      {loc.taluka || '—'}
                    </td>
                    <td className="px-3 py-3 font-body text-body-sm text-light-on-surface whitespace-nowrap">
                      {loc.village || '—'}
                    </td>
                    <td className="px-3 py-3 font-mono text-mono-sm text-light-primary tabular-nums whitespace-nowrap">
                      {loc.latitude !== null && loc.longitude !== null
                        ? `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`
                        : '—'}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(loc)}
                        className={`px-2 py-0.5 rounded-full font-body text-label-sm cursor-pointer ${
                          loc.status === 'Active'
                            ? 'bg-status-delivered-bg text-status-delivered-text'
                            : 'bg-light-surface-container-low text-light-on-surface-variant'
                        }`}
                      >
                        {loc.status}
                      </button>
                    </td>
                    <td className="px-3 py-3 last:pr-gutter-md text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(loc)}
                          className="px-2.5 py-1 rounded-md bg-brand-mint text-on-brand-mint font-body text-label-sm cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(loc)}
                          className="px-2.5 py-1 rounded-md bg-light-error-container text-light-on-error-container font-body text-label-sm cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
