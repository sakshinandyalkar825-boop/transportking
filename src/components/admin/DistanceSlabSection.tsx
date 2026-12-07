import React, { useMemo, useState } from 'react';
import type {
  AreaCommissionRecord,
  DistanceSlabRecord,
  LocationSelection,
  ManagedLocationRecord,
  RuleActiveStatus,
} from '../../types';
import {
  calculateBookingCommission,
  formatSlabRangeLabel,
  MINIMUM_SLAB_COMMISSION_PERCENT,
  validateDistanceSlabs,
} from '../../services/commissionEngine';
import {
  calculateRoadDistance,
  type RoadRouteResult,
} from '../../services/indiaLocationsService';
import {
  deleteDistanceSlab,
  resetDefaultDistanceSlabs,
  saveCommissionReportRecord,
  saveDistanceSlab,
  updateDistanceSlab,
} from '../../services/territoryCommissionFirebaseService';
import { IndiaInteractiveMap } from './IndiaInteractiveMap';
import { LocationHierarchyPicker } from './LocationHierarchyPicker';

interface DistanceSlabSectionProps {
  distanceSlabs: DistanceSlabRecord[];
  areaCommissions: AreaCommissionRecord[];
  locations: ManagedLocationRecord[];
  enableAreaWisePriority: boolean;
  preferLiveRoadRouting: boolean;
  loading: boolean;
}

const ORIGIN_DEFAULT: LocationSelection = {
  country: 'India',
  state: 'Maharashtra',
  district: 'Sangli',
  taluka: 'Miraj',
  village: '',
  latitude: 16.8524,
  longitude: 74.5815,
  displayLabel: 'Miraj → Sangli → Maharashtra → India',
};

const DEST_DEFAULT: LocationSelection = {
  country: 'India',
  state: 'Maharashtra',
  district: 'Kolhapur',
  taluka: '',
  village: '',
  latitude: 16.705,
  longitude: 74.2433,
  displayLabel: 'Kolhapur → Maharashtra → India',
};

const getTodayKey = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const DistanceSlabSection: React.FC<DistanceSlabSectionProps> = ({
  distanceSlabs,
  areaCommissions,
  locations,
  enableAreaWisePriority,
  preferLiveRoadRouting,
  loading,
}) => {
  const [activeView, setActiveView] = useState<'slabs' | 'calculator'>('slabs');
  // Distance Slab CRUD form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [minKm, setMinKm] = useState<string>('0');
  const [maxKm, setMaxKm] = useState<string>('25');
  const [isOpenEnded, setIsOpenEnded] = useState<boolean>(false);
  const [commissionPercent, setCommissionPercent] = useState<string>('3');
  const [status, setStatus] = useState<RuleActiveStatus>('Active');
  const [savingSlab, setSavingSlab] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Live Road Distance & Commission Calculator State
  const [bookingAmountInput, setBookingAmountInput] = useState<string>('10000');
  const [manualRoadKmInput, setManualRoadKmInput] = useState<string>('20');
  const [useRouteCoordinates, setUseRouteCoordinates] = useState<boolean>(false);
  const [originSelection, setOriginSelection] = useState<LocationSelection>(ORIGIN_DEFAULT);
  const [destSelection, setDestSelection] = useState<LocationSelection>(DEST_DEFAULT);
  const [routeResult, setRouteResult] = useState<RoadRouteResult | null>(null);
  const [calculatingRoute, setCalculatingRoute] = useState<boolean>(false);
  const [bookingRef, setBookingRef] = useState<string>('Booking Quote');
  const [savingReport, setSavingReport] = useState<boolean>(false);

  const effectiveRoadDistanceKm = useRouteCoordinates && routeResult
    ? routeResult.distanceKm
    : Math.max(0, Number(manualRoadKmInput) || 0);

  const calculation = useMemo(
    () =>
      calculateBookingCommission({
        bookingAmount: Number(bookingAmountInput) || 0,
        roadDistanceKm: effectiveRoadDistanceKm,
        slabs: distanceSlabs,
        areaRules: areaCommissions,
        location: {
          state: originSelection.state,
          district: originSelection.district,
          taluka: originSelection.taluka,
          village: originSelection.village,
        },
        enableAreaWisePriority,
      }),
    [
      bookingAmountInput,
      effectiveRoadDistanceKm,
      distanceSlabs,
      areaCommissions,
      originSelection,
      enableAreaWisePriority,
    ]
  );

  const resetSlabForm = () => {
    setEditingId(null);
    setMinKm('0');
    setMaxKm('25');
    setIsOpenEnded(false);
    setCommissionPercent('3');
    setStatus('Active');
  };

  const handleEditSlab = (slab: DistanceSlabRecord) => {
    setEditingId(slab.id);
    setMinKm(String(slab.minKm));
    setMaxKm(slab.maxKm === null ? '' : String(slab.maxKm));
    setIsOpenEnded(slab.maxKm === null);
    setCommissionPercent(String(slab.commissionPercent));
    setStatus(slab.status);
    setFeedback(null);
  };

  const handleSaveSlab = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const parsedMin = Number(minKm);
    const parsedMax = isOpenEnded ? null : Number(maxKm);
    const parsedPct = Number(commissionPercent);

    if (!Number.isFinite(parsedMin) || parsedMin < 0) {
      setFeedback({ type: 'error', text: 'Minimum KM must be 0 or greater.' });
      return;
    }
    if (!isOpenEnded && (!Number.isFinite(parsedMax) || (parsedMax as number) < parsedMin)) {
      setFeedback({ type: 'error', text: 'Maximum KM must be greater than or equal to Minimum KM.' });
      return;
    }
    if (!Number.isFinite(parsedPct) || parsedPct < MINIMUM_SLAB_COMMISSION_PERCENT) {
      setFeedback({
        type: 'error',
        text: `Commission starts from ${MINIMUM_SLAB_COMMISSION_PERCENT}%. Enter ${MINIMUM_SLAB_COMMISSION_PERCENT}% or higher.`,
      });
      return;
    }

    const candidateList = editingId
      ? distanceSlabs.map((s) =>
          s.id === editingId
            ? {
                ...s,
                minKm: parsedMin,
                maxKm: parsedMax,
                commissionPercent: parsedPct,
                status,
              }
            : s
        )
      : [
          ...distanceSlabs,
          {
            id: 'new-slab-candidate',
            minKm: parsedMin,
            maxKm: parsedMax,
            commissionPercent: parsedPct,
            status,
          },
        ];

    const validationError = validateDistanceSlabs(candidateList);
    if (validationError) {
      setFeedback({ type: 'error', text: validationError });
      return;
    }

    setSavingSlab(true);
    try {
      const label = formatSlabRangeLabel(parsedMin, parsedMax);
      const payload = {
        label,
        minKm: parsedMin,
        maxKm: parsedMax,
        commissionPercent: Number(parsedPct.toFixed(2)),
        status,
      };
      if (editingId) {
        await updateDistanceSlab(editingId, payload);
        setFeedback({ type: 'success', text: `Updated slab "${label}" (${payload.commissionPercent}%).` });
      } else {
        await saveDistanceSlab(payload);
        setFeedback({ type: 'success', text: `Added new distance slab "${label}" (${payload.commissionPercent}%).` });
      }
      resetSlabForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save distance slab.',
      });
    } finally {
      setSavingSlab(false);
    }
  };

  const handleDeleteSlab = async (slab: DistanceSlabRecord) => {
    setFeedback(null);
    const remaining = distanceSlabs.filter((s) => s.id !== slab.id);
    const validationError = validateDistanceSlabs(remaining);
    if (validationError) {
      setFeedback({
        type: 'error',
        text: `Cannot delete "${slab.label}" directly because it creates a gap: ${validationError}`,
      });
      return;
    }
    try {
      await deleteDistanceSlab(slab.id);
      if (editingId === slab.id) resetSlabForm();
      setFeedback({ type: 'success', text: `Deleted distance slab "${slab.label}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete distance slab.',
      });
    }
  };

  const handleResetDefaults = async () => {
    setSavingSlab(true);
    setFeedback(null);
    try {
      await resetDefaultDistanceSlabs(distanceSlabs);
      resetSlabForm();
      setFeedback({
        type: 'success',
        text: 'Restored default 7 distance slabs starting from 3% (including Above 1000 KM).',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to reset default slabs.',
      });
    } finally {
      setSavingSlab(false);
    }
  };

  const handleCalculateLiveRoadRoute = async () => {
    if (
      originSelection.latitude === null ||
      originSelection.longitude === null ||
      destSelection.latitude === null ||
      destSelection.longitude === null
    ) {
      setFeedback({
        type: 'error',
        text: 'Please select both Origin and Destination locations so coordinates are available for road routing.',
      });
      return;
    }

    setCalculatingRoute(true);
    setFeedback(null);
    try {
      const route = await calculateRoadDistance(
        originSelection.latitude,
        originSelection.longitude,
        destSelection.latitude,
        destSelection.longitude,
        preferLiveRoadRouting
      );
      setRouteResult(route);
      setManualRoadKmInput(String(route.distanceKm));
      setUseRouteCoordinates(true);
    } finally {
      setCalculatingRoute(false);
    }
  };

  const handleSaveCalculationToReports = async () => {
    setSavingReport(true);
    setFeedback(null);
    try {
      await saveCommissionReportRecord({
        bookingRef: bookingRef.trim() || 'Booking Calc',
        bookingDateKey: getTodayKey(),
        state: originSelection.state || 'India',
        district: originSelection.district,
        taluka: originSelection.taluka,
        village: originSelection.village,
        originLabel:
          [originSelection.village, originSelection.taluka, originSelection.district, originSelection.state]
            .filter(Boolean)
            .join(', ') || 'Origin Point',
        destinationLabel: useRouteCoordinates
          ? [destSelection.village, destSelection.taluka, destSelection.district, destSelection.state]
              .filter(Boolean)
              .join(', ') || 'Destination Point'
          : `${effectiveRoadDistanceKm} KM Road Corridor`,
        bookingAmount: calculation.bookingAmount,
        roadDistanceKm: calculation.roadDistanceKm,
        distanceSource:
          useRouteCoordinates && routeResult ? routeResult.source : 'Manual Road Distance',
        selectedSlabLabel: calculation.matchedSlab?.label || 'Custom',
        slabCommissionPercent: calculation.matchedSlab?.commissionPercent ?? 3,
        areaRuleSummary: calculation.matchedAreaRule
          ? `${calculation.matchedAreaRule.level}: ${[
              calculation.matchedAreaRule.village,
              calculation.matchedAreaRule.taluka,
              calculation.matchedAreaRule.district,
              calculation.matchedAreaRule.state,
            ]
              .filter(Boolean)
              .join(', ')} (${calculation.matchedAreaRule.commissionPercent}%)`
          : 'None',
        appliedSource: calculation.appliedSource,
        commissionPercent: calculation.appliedCommissionPercent,
        commissionAmount: calculation.commissionAmount,
        status: 'Calculated',
      });
      setFeedback({
        type: 'success',
        text: `Saved commission calculation (₹${calculation.commissionAmount.toLocaleString('en-IN')} @ ${calculation.appliedCommissionPercent}%) to Commission Reports.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save calculation record.',
      });
    } finally {
      setSavingReport(false);
    }
  };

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

      {/* Clean Sub-View Switcher */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-2 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveView('slabs')}
          className={`px-3.5 py-2 rounded-md font-body text-label-sm flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeView === 'slabs'
              ? 'bg-light-primary text-light-on-primary shadow-xs'
              : 'bg-light-surface-container-low text-light-on-surface hover:border-light-primary border border-transparent'
          }`}
        >
          <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">
            straighten
          </span>
          <span>Distance Slabs ({distanceSlabs.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView('calculator')}
          className={`px-3.5 py-2 rounded-md font-body text-label-sm flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeView === 'calculator'
              ? 'bg-light-primary text-light-on-primary shadow-xs'
              : 'bg-light-surface-container-low text-light-on-surface hover:border-light-primary border border-transparent'
          }`}
        >
          <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">
            calculate
          </span>
          <span>Commission Calculator</span>
        </button>
      </div>

      {/* =================================================================
          1. DISTANCE SLAB CRUD & TABLE
          ================================================================= */}
      {activeView === 'slabs' && (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-start">
        <form
          onSubmit={handleSaveSlab}
          className="xl:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
        >
          <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {editingId ? 'Edit Distance Slab' : 'Add Distance Slab'}
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
              Starts at 3%
            </span>
          </header>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Min Distance (KM)
              </label>
              <input
                type="number"
                min={0}
                required
                value={minKm}
                onChange={(e) => setMinKm(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Max Distance (KM)
              </label>
              <input
                type="number"
                min={0}
                disabled={isOpenEnded}
                required={!isOpenEnded}
                value={isOpenEnded ? '' : maxKm}
                onChange={(e) => setMaxKm(e.target.value)}
                placeholder={isOpenEnded ? 'Unlimited' : 'e.g. 1500'}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary disabled:opacity-50"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 font-body text-body-sm text-light-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={isOpenEnded}
              onChange={(e) => setIsOpenEnded(e.target.checked)}
              className="rounded border-light-outline-variant text-light-primary"
            />
            <span>No upper limit (Above {Math.max(0, (Number(minKm) || 1) - 1)} KM)</span>
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Commission (%) *
              </label>
              <input
                type="number"
                min={MINIMUM_SLAB_COMMISSION_PERCENT}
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

          <p className="font-body text-label-sm text-light-on-surface-variant leading-snug">
            Keep KM ranges continuous with no gaps or overlaps (minimum 3%).
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
            <button
              type="button"
              disabled={savingSlab}
              onClick={() => void handleResetDefaults()}
              className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface font-body text-label-sm cursor-pointer"
            >
              Reset Default 7 Slabs
            </button>
            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetSlabForm}
                  className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-label-sm cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={savingSlab}
                className="px-gutter-md py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg shadow-sm cursor-pointer disabled:opacity-60"
              >
                {savingSlab ? 'Saving...' : editingId ? 'Update Slab' : 'Add Slab'}
              </button>
            </div>
          </div>
        </form>

        {/* Existing Distance Slabs Table */}
        <section className="xl:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col">
          <header className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Distance Slabs
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Commission % based on road distance (starts from 3%)
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
              {distanceSlabs.length} Slabs
            </span>
          </header>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-3 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Distance Range
                  </th>
                  <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Min KM
                  </th>
                  <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Max KM
                  </th>
                  <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Commission %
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
                    <td colSpan={6} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                      Loading distance slabs...
                    </td>
                  </tr>
                ) : (
                  distanceSlabs.map((slab) => (
                    <tr
                      key={slab.id}
                      className={`hover:bg-light-surface-container-low ${
                        calculation.matchedSlab?.id === slab.id ? 'bg-brand-mint/25' : ''
                      }`}
                    >
                      <td className="px-3 py-3 first:pl-gutter-md font-body text-label-lg text-light-on-surface whitespace-nowrap">
                        {slab.label}
                      </td>
                      <td className="px-3 py-3 font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                        {slab.minKm} KM
                      </td>
                      <td className="px-3 py-3 font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                        {slab.maxKm === null ? 'Unlimited' : `${slab.maxKm} KM`}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm">
                          {slab.commissionPercent}%
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full font-body text-label-sm ${
                            slab.status === 'Active'
                              ? 'bg-status-delivered-bg text-status-delivered-text'
                              : 'bg-light-surface-container-low text-light-on-surface-variant'
                          }`}
                        >
                          {slab.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 last:pr-gutter-md text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditSlab(slab)}
                            className="px-2.5 py-1 rounded-md bg-brand-mint text-on-brand-mint font-body text-label-sm cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSlab(slab)}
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
      )}

      {/* =================================================================
          2. ROAD DISTANCE & COMMISSION CALCULATOR
          ================================================================= */}
      {activeView === 'calculator' && (
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md">
        <header className="border-b border-light-outline-variant pb-gutter-sm flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Commission Calculator
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Commission = Booking Amount × Commission % ÷ 100 (Area Commission overrides Distance Slab)
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
            Road Distance
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1">
            <label className="font-body text-label-sm text-light-on-surface-variant">
              Booking Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={bookingAmountInput}
              onChange={(e) => setBookingAmountInput(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-body text-label-sm text-light-on-surface-variant">
              Road Distance (KM)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={useRouteCoordinates && routeResult ? String(routeResult.distanceKm) : manualRoadKmInput}
              onChange={(e) => {
                setUseRouteCoordinates(false);
                setManualRoadKmInput(e.target.value);
              }}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-body text-label-sm text-light-on-surface-variant">
              Booking Reference Label
            </label>
            <input
              type="text"
              value={bookingRef}
              onChange={(e) => setBookingRef(e.target.value)}
              placeholder="e.g. Miraj to Kolhapur Load"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            />
          </div>
        </div>

        {/* Route Pickup & Drop Pickers (Full Width so dropdowns never squish) */}
        <div className="flex flex-col gap-gutter-sm">
          <LocationHierarchyPicker
            value={originSelection}
            onChange={setOriginSelection}
            savedLocations={locations}
            title="Pickup Location (Origin)"
          />
          <LocationHierarchyPicker
            value={destSelection}
            onChange={setDestSelection}
            savedLocations={locations}
            title="Drop Location (Destination)"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={calculatingRoute}
            onClick={() => void handleCalculateLiveRoadRoute()}
            className="px-gutter-md py-2 rounded-md bg-brand-navy text-on-brand-navy hover:bg-brand-navy-hover font-body text-label-lg cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined !text-[17px]" aria-hidden="true">
              directions
            </span>
            <span>
              {calculatingRoute ? 'Calculating Road Route...' : 'Calculate Actual Road Distance'}
            </span>
          </button>

          <button
            type="button"
            disabled={savingReport}
            onClick={() => void handleSaveCalculationToReports()}
            className="px-gutter-md py-2 rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined !text-[17px]" aria-hidden="true">
              save
            </span>
            <span>{savingReport ? 'Saving Record...' : 'Save Calculation to Commission Reports'}</span>
          </button>
        </div>

        {routeResult && originSelection.latitude !== null && originSelection.longitude !== null && destSelection.latitude !== null && destSelection.longitude !== null && (
          <IndiaInteractiveMap
            routePolyline={routeResult.polyline}
            routeOrigin={{
              lat: originSelection.latitude,
              lng: originSelection.longitude,
              label: originSelection.displayLabel,
            }}
            routeDestination={{
              lat: destSelection.latitude,
              lng: destSelection.longitude,
              label: destSelection.displayLabel,
            }}
            heightClassName="h-[260px] sm:h-[320px]"
            hintText={`Actual Road Route (${routeResult.source}): ${routeResult.distanceKm} KM • Est. ${routeResult.durationMinutes} mins`}
          />
        )}

        {/* Required 5 Commission Breakdown Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="rounded-lg border border-light-outline-variant bg-light-surface p-3 flex flex-col gap-1">
            <span className="font-body text-label-sm text-light-on-surface-variant">Booking Amount</span>
            <span className="font-display text-headline-md text-light-on-surface tabular-nums">
              ₹{calculation.bookingAmount.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="rounded-lg border border-light-outline-variant bg-light-surface p-3 flex flex-col gap-1">
            <span className="font-body text-label-sm text-light-on-surface-variant">Calculated Distance</span>
            <span className="font-display text-headline-md text-light-on-surface tabular-nums">
              {calculation.roadDistanceKm} KM
            </span>
            <span className="font-body text-label-sm text-light-primary">
              {useRouteCoordinates && routeResult ? routeResult.source : 'Road Distance Input'}
            </span>
          </div>

          <div className="rounded-lg border border-light-outline-variant bg-light-surface p-3 flex flex-col gap-1">
            <span className="font-body text-label-sm text-light-on-surface-variant">Selected Distance Slab</span>
            <span className="font-display text-headline-md text-light-on-surface">
              {calculation.matchedSlab?.label || '—'}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Slab Rate: {calculation.matchedSlab?.commissionPercent ?? MINIMUM_SLAB_COMMISSION_PERCENT}%
            </span>
          </div>

          <div className="rounded-lg border border-light-outline-variant bg-light-surface p-3 flex flex-col gap-1">
            <span className="font-body text-label-sm text-light-on-surface-variant">Applicable Commission %</span>
            <span className="font-display text-headline-md text-light-primary tabular-nums">
              {calculation.appliedCommissionPercent}%
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              {calculation.appliedSource === 'area_specific'
                ? `Area Priority (${calculation.matchedAreaRule?.level})`
                : 'Distance Slab Applied'}
            </span>
          </div>

          <div className="rounded-lg bg-gradient-to-br from-brand-navy to-light-primary text-on-brand-navy p-3 flex flex-col gap-1 shadow-sm">
            <span className="font-body text-label-sm text-brand-mint">Total Commission Amount</span>
            <span className="font-display text-headline-lg text-white tabular-nums">
              ₹{calculation.commissionAmount.toLocaleString('en-IN')}
            </span>
            <span className="font-body text-label-sm text-brand-mint tabular-nums">
              Net Driver Payout: ₹{calculation.netPayableAfterCommission.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </section>
      )}
    </div>
  );
};
