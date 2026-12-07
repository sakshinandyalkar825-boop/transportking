import React, { useMemo, useState } from 'react';
import type {
  AreaCommissionRecord,
  LocationHierarchyLevel,
  LocationSelection,
  ManagedLocationRecord,
  RuleActiveStatus,
} from '../../types';
import { findMatchingAreaCommissionRule } from '../../services/commissionEngine';
import {
  deleteAreaCommissionRule,
  saveAreaCommissionRule,
  updateAreaCommissionRule,
} from '../../services/territoryCommissionFirebaseService';
import { LocationHierarchyPicker } from './LocationHierarchyPicker';

interface AreaCommissionSectionProps {
  areaCommissions: AreaCommissionRecord[];
  locations: ManagedLocationRecord[];
  loading: boolean;
  prefillSelection?: LocationSelection | null;
}

const EMPTY_PICKER: LocationSelection = {
  country: 'India',
  state: 'Maharashtra',
  district: 'Sangli',
  taluka: '',
  village: '',
  latitude: 16.8524,
  longitude: 74.5815,
  displayLabel: 'Sangli → Maharashtra → India',
};

export const AreaCommissionSection: React.FC<AreaCommissionSectionProps> = ({
  areaCommissions,
  locations,
  loading,
  prefillSelection = null,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingRule, setViewingRule] = useState<AreaCommissionRecord | null>(null);

  const [picker, setPicker] = useState<LocationSelection>(prefillSelection || EMPTY_PICKER);
  const [level, setLevel] = useState<LocationHierarchyLevel>('district');
  const [commissionPercent, setCommissionPercent] = useState<string>('5');
  const [status, setStatus] = useState<RuleActiveStatus>('Active');
  const [notes, setNotes] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RuleActiveStatus>('All');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [appliedPrefill, setAppliedPrefill] = useState(prefillSelection);
  if (prefillSelection && prefillSelection !== appliedPrefill && prefillSelection.state) {
    setAppliedPrefill(prefillSelection);
    setPicker(prefillSelection);
    if (prefillSelection.village) setLevel('village');
    else if (prefillSelection.taluka) setLevel('taluka');
    else if (prefillSelection.district) setLevel('district');
    else setLevel('state');
  }

  const handlePickerChange = (next: LocationSelection) => {
    setPicker(next);
    if (next.village) setLevel('village');
    else if (next.taluka) setLevel('taluka');
    else if (next.district) setLevel('district');
    else if (next.state) setLevel('state');
  };

  const activeMatchForSelectedArea = useMemo(
    () =>
      findMatchingAreaCommissionRule(areaCommissions, {
        state: picker.state,
        district: picker.district,
        taluka: picker.taluka,
        village: picker.village,
      }),
    [areaCommissions, picker.state, picker.district, picker.taluka, picker.village]
  );

  const resetForm = () => {
    setEditingId(null);
    setCommissionPercent('5');
    setStatus('Active');
    setNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const pct = Number(commissionPercent);
    if (!Number.isFinite(pct) || pct < 3 || pct > 100) {
      setFeedback({
        type: 'error',
        text: 'Commission percentage must be between 3% and 100%.',
      });
      return;
    }

    if (!picker.state) {
      setFeedback({ type: 'error', text: 'Please select a State / Union Territory.' });
      return;
    }
    if ((level === 'district' || level === 'taluka' || level === 'village') && !picker.district) {
      setFeedback({ type: 'error', text: 'Please select a District for this commission rule.' });
      return;
    }
    if ((level === 'taluka' || level === 'village') && !picker.taluka) {
      setFeedback({ type: 'error', text: 'Please select a Taluka for this commission rule.' });
      return;
    }
    if (level === 'village' && !picker.village) {
      setFeedback({ type: 'error', text: 'Please select a Village / Town for this commission rule.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        level,
        state: picker.state,
        district: level === 'state' ? '' : picker.district,
        taluka: level === 'state' || level === 'district' ? '' : picker.taluka,
        village: level === 'village' ? picker.village : '',
        commissionPercent: Number(pct.toFixed(2)),
        status,
        notes: notes.trim(),
      };

      if (editingId) {
        await updateAreaCommissionRule(editingId, payload);
        setFeedback({ type: 'success', text: `Updated area-wise commission rule (${payload.commissionPercent}%).` });
      } else {
        await saveAreaCommissionRule(payload);
        setFeedback({ type: 'success', text: `Added area-wise commission rule (${payload.commissionPercent}%).` });
      }
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save area commission rule.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (rule: AreaCommissionRecord) => {
    setEditingId(rule.id);
    setLevel(rule.level);
    setCommissionPercent(String(rule.commissionPercent));
    setStatus(rule.status);
    setNotes(rule.notes);
    setPicker({
      country: 'India',
      state: rule.state,
      district: rule.district,
      taluka: rule.taluka,
      village: rule.village,
      latitude: null,
      longitude: null,
      displayLabel: [rule.village, rule.taluka, rule.district, rule.state, 'India']
        .filter(Boolean)
        .join(' → '),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (rule: AreaCommissionRecord) => {
    try {
      await updateAreaCommissionRule(rule.id, {
        status: rule.status === 'Active' ? 'Inactive' : 'Active',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update rule status.',
      });
    }
  };

  const handleDelete = async (rule: AreaCommissionRecord) => {
    try {
      await deleteAreaCommissionRule(rule.id);
      if (editingId === rule.id) resetForm();
      if (viewingRule?.id === rule.id) setViewingRule(null);
      setFeedback({ type: 'success', text: 'Area commission rule deleted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete rule.',
      });
    }
  };

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return areaCommissions.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return [r.level, r.state, r.district, r.taluka, r.village, `${r.commissionPercent}%`]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    });
  }, [areaCommissions, statusFilter, searchQuery]);

  const formatAreaPath = (r: AreaCommissionRecord) =>
    [r.village, r.taluka, r.district, r.state].filter(Boolean).join(' → ');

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

      {/* Priority Rule Notice + Currently Active Percentage for Selected Area */}
      <div className="rounded-lg border border-light-primary/30 bg-brand-mint/45 px-gutter-md py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="font-body text-label-lg text-light-on-surface block">
            Area-Wise Priority Rule Active: {picker.displayLabel || 'Select an area below'}
          </span>
          <span className="font-body text-body-sm text-on-brand-mint">
            {activeMatchForSelectedArea
              ? `Configured ${activeMatchForSelectedArea.level.toUpperCase()} commission (${activeMatchForSelectedArea.commissionPercent}%) overrides default distance slabs.`
              : 'No active area-specific rule matches this selection yet — bookings will use the applicable Distance Slab (starting from 3%).'}
          </span>
        </div>
        <span className="px-3 py-1 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm shrink-0 w-fit">
          {activeMatchForSelectedArea
            ? `${activeMatchForSelectedArea.commissionPercent}% (Area Priority)`
            : 'Distance Slab Fallback'}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        <LocationHierarchyPicker
          value={picker}
          onChange={handlePickerChange}
          savedLocations={locations}
          title="Select Target Geographical Area (State, District, Taluka or Village)"
        />

        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Commission Scope Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as LocationHierarchyLevel)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="state">State / UT Wide</option>
                <option value="district">District Specific</option>
                <option value="taluka">Taluka Specific</option>
                <option value="village">Village / Town Specific (Highest Priority)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Commission Percentage (%) *
              </label>
              <input
                type="number"
                min={3}
                max={100}
                step="0.1"
                required
                value={commissionPercent}
                onChange={(e) => setCommissionPercent(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Rule Status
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
                placeholder="e.g. Industrial corridor override"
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
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg shadow-sm cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Commission Rule' : 'Add Area Commission Rule'}
            </button>
          </div>
        </section>
      </form>

      {/* Area-Wise Commission Rules Table (No Internal IDs Displayed) */}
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
            placeholder="Search area, state, district, %..."
            className="w-full md:w-72 rounded-md border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          />
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[860px] text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th className="px-3 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Priority Level
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Geographical Area
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Commission %
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Status
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Notes
                </th>
                <th className="px-3 py-3 last:pr-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant text-center whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                    Loading area commission rules...
                  </td>
                </tr>
              ) : filteredRules.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                    No area-wise commission rules configured yet.
                  </td>
                </tr>
              ) : (
                filteredRules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-light-surface-container-low">
                    <td className="px-3 py-3 first:pl-gutter-md whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm capitalize">
                        {rule.level}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-body text-label-lg text-light-on-surface whitespace-nowrap">
                      {formatAreaPath(rule)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm">
                        {rule.commissionPercent}%
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(rule)}
                        className={`px-2.5 py-0.5 rounded-full font-body text-label-sm cursor-pointer ${
                          rule.status === 'Active'
                            ? 'bg-status-delivered-bg text-status-delivered-text'
                            : 'bg-light-surface-container-low text-light-on-surface-variant'
                        }`}
                      >
                        {rule.status}
                      </button>
                    </td>
                    <td className="px-3 py-3 font-body text-body-sm text-light-on-surface-variant max-w-[220px] truncate">
                      {rule.notes || '—'}
                    </td>
                    <td className="px-3 py-3 last:pr-gutter-md text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingRule(rule)}
                          className="px-2.5 py-1 rounded-md bg-light-primary text-light-on-primary font-body text-label-sm cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(rule)}
                          className="px-2.5 py-1 rounded-md bg-brand-mint text-on-brand-mint font-body text-label-sm cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(rule)}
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

      {viewingRule && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-gutter-md bg-brand-navy/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-xl flex flex-col gap-gutter-sm">
            <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
              <div>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Area Commission Rule Details
                </h3>
                <span className="font-body text-label-sm text-light-primary">
                  Priority Level: {viewingRule.level} • {viewingRule.commissionPercent}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingRule(null)}
                aria-label="Close commission rule details"
                className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <dl className="divide-y divide-light-outline-variant/70 text-body-sm">
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">State / UT</dt>
                <dd className="font-semibold text-light-on-surface">{viewingRule.state}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">District</dt>
                <dd className="font-semibold text-light-on-surface">{viewingRule.district || 'All'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Taluka</dt>
                <dd className="font-semibold text-light-on-surface">{viewingRule.taluka || 'All'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Village</dt>
                <dd className="font-semibold text-light-on-surface">{viewingRule.village || 'All'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Commission Rate</dt>
                <dd className="font-mono text-mono-sm text-light-primary">
                  {viewingRule.commissionPercent}%
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Status</dt>
                <dd className="font-semibold text-light-on-surface">{viewingRule.status}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
};
