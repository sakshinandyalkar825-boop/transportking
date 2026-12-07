import React, { useMemo, useState } from 'react';
import type {
  AreaCommissionRecord,
  LocationSelection,
  ManagedLocationRecord,
  ServiceAreaRecord,
} from '../../types';
import {
  isPointWithinServiceRadius,
  reverseGeocodeIndianPoint,
} from '../../services/indiaLocationsService';
import { findMatchingAreaCommissionRule } from '../../services/commissionEngine';
import { IndiaInteractiveMap } from './IndiaInteractiveMap';
import { LocationHierarchyPicker } from './LocationHierarchyPicker';

interface IndiaMapManagementSectionProps {
  locations: ManagedLocationRecord[];
  serviceAreas: ServiceAreaRecord[];
  areaCommissions: AreaCommissionRecord[];
  onQuickSaveLocation: (selection: LocationSelection) => Promise<void>;
  onNavigateTab: (
    tab: 'locations' | 'service-areas' | 'area-commission',
    prefill?: LocationSelection
  ) => void;
}

const INITIAL_SELECTION: LocationSelection = {
  country: 'India',
  state: '',
  district: '',
  taluka: '',
  village: '',
  latitude: 22.5937,
  longitude: 78.9629,
  displayLabel: 'India',
};

export const IndiaMapManagementSection: React.FC<IndiaMapManagementSectionProps> = ({
  locations,
  serviceAreas,
  areaCommissions,
  onQuickSaveLocation,
  onNavigateTab,
}) => {
  const [selection, setSelection] = useState<LocationSelection>(INITIAL_SELECTION);
  const [resolvingClick, setResolvingClick] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const coveringAreas = useMemo(() => {
    if (selection.latitude === null || selection.longitude === null) return [];
    const lat = selection.latitude;
    const lng = selection.longitude;
    return serviceAreas
      .filter((a) => a.status === 'Active')
      .map((area) => {
        const check = isPointWithinServiceRadius(area.latitude, area.longitude, area.radiusKm, lat, lng);
        return { area, ...check };
      })
      .filter((entry) => entry.inside)
      .sort((a, b) => a.straightLineKm - b.straightLineKm);
  }, [selection.latitude, selection.longitude, serviceAreas]);

  const matchingAreaCommission = useMemo(
    () =>
      findMatchingAreaCommissionRule(areaCommissions, {
        state: selection.state,
        district: selection.district,
        taluka: selection.taluka,
        village: selection.village,
      }),
    [areaCommissions, selection.state, selection.district, selection.taluka, selection.village]
  );

  const handleMapClick = async (lat: number, lng: number) => {
    setFeedback(null);
    setResolvingClick(true);
    setSelection((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
      displayLabel: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    }));

    const resolved = await reverseGeocodeIndianPoint(lat, lng);
    setSelection((prev) => ({
      country: 'India',
      state: resolved.state || prev.state,
      district: resolved.district || '',
      taluka: resolved.taluka || '',
      village: resolved.village || '',
      pincode: resolved.pincode,
      latitude: lat,
      longitude: lng,
      displayLabel:
        resolved.displayLabel ||
        [resolved.village, resolved.taluka, resolved.district, resolved.state, 'India']
          .filter(Boolean)
          .join(' → ') ||
        `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    }));
    setResolvingClick(false);
  };

  const handleSaveSelectedToFirebase = async () => {
    if (!selection.state) {
      setFeedback({ type: 'error', text: 'Please select at least a State or click a location inside India first.' });
      return;
    }
    setSavingLocation(true);
    setFeedback(null);
    try {
      await onQuickSaveLocation(selection);
      setFeedback({
        type: 'success',
        text: `Saved "${selection.displayLabel}" (${selection.latitude?.toFixed(4)}, ${selection.longitude?.toFixed(4)}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save location.',
      });
    } finally {
      setSavingLocation(false);
    }
  };

  const focusZoom = selection.village
    ? 13
    : selection.taluka
      ? 11
      : selection.district
        ? 9
        : selection.state
          ? 7
          : 5;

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

      {/* India Hierarchy Picker + Search */}
      <LocationHierarchyPicker
        value={selection}
        onChange={(next) => {
          setFeedback(null);
          setSelection(next);
        }}
        savedLocations={locations}
      />

      {/* Interactive Map + Location Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-start">
        <div className="xl:col-span-8">
          <IndiaInteractiveMap
            selectedPoint={
              selection.latitude !== null && selection.longitude !== null && selection.state
                ? {
                    lat: selection.latitude,
                    lng: selection.longitude,
                    label:
                      selection.village ||
                      selection.taluka ||
                      selection.district ||
                      selection.state ||
                      'India',
                    subLabel: selection.displayLabel,
                  }
                : null
            }
            focusZoom={focusZoom}
            serviceAreas={serviceAreas}
            onMapClick={handleMapClick}
            hintText={
              resolvingClick
                ? 'Resolving Indian State / District / Taluka / Village for clicked point...'
                : 'Click anywhere on India Map to inspect coordinates, service radius coverage & active commission rules'
            }
          />
        </div>

        {/* Right Side Map Inspector Card */}
        <aside className="xl:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md">
          <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                location_on
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface truncate">
                Selected Map Inspector
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm shrink-0">
              {serviceAreas.filter((a) => a.status === 'Active').length} Active Zones
            </span>
          </header>

          <dl className="flex flex-col divide-y divide-light-outline-variant/70 text-body-sm">
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-light-on-surface-variant">State / UT</dt>
              <dd className="font-semibold text-light-on-surface text-right">
                {selection.state || '—'}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-light-on-surface-variant">District</dt>
              <dd className="font-semibold text-light-on-surface text-right">
                {selection.district || '—'}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-light-on-surface-variant">Taluka / Tehsil</dt>
              <dd className="font-semibold text-light-on-surface text-right">
                {selection.taluka || '—'}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-light-on-surface-variant">Village / Town</dt>
              <dd className="font-semibold text-light-on-surface text-right">
                {selection.village || '—'}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-light-on-surface-variant">Coordinates</dt>
              <dd className="font-mono text-mono-sm text-light-primary text-right tabular-nums">
                {selection.latitude !== null && selection.longitude !== null
                  ? `${selection.latitude.toFixed(5)}, ${selection.longitude.toFixed(5)}`
                  : '—'}
              </dd>
            </div>
          </dl>

          {/* Service Radius Coverage Check */}
          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-sm flex flex-col gap-1.5">
            <span className="font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Covering Service Areas (Straight-Line)
            </span>
            {coveringAreas.length === 0 ? (
              <span className="font-body text-body-sm text-light-on-surface-variant">
                No active service area currently covers these coordinates.
              </span>
            ) : (
              <ul className="space-y-1">
                {coveringAreas.map(({ area, straightLineKm }) => (
                  <li
                    key={area.id}
                    className="flex items-center justify-between gap-2 text-body-sm"
                  >
                    <span className="font-semibold text-light-on-surface truncate">{area.name}</span>
                    <span className="font-mono text-mono-sm text-light-primary shrink-0">
                      {straightLineKm} / {area.radiusKm} KM
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Active Area-Wise Priority Commission Check */}
          <div className="rounded-md bg-brand-mint/45 border border-light-primary/30 p-gutter-sm flex flex-col gap-1">
            <span className="font-body text-label-sm uppercase tracking-wider text-on-brand-mint">
              Area Commission Rule Status
            </span>
            {matchingAreaCommission ? (
              <div className="flex items-center justify-between gap-2">
                <span className="font-body text-body-sm font-semibold text-light-on-surface capitalize">
                  {matchingAreaCommission.level} Priority Override
                </span>
                <span className="px-2 py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm">
                  {matchingAreaCommission.commissionPercent}%
                </span>
              </div>
            ) : (
              <span className="font-body text-body-sm text-on-brand-mint">
                Uses default Road Distance Slab (starting from 3%)
              </span>
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              disabled={savingLocation || !selection.state}
              onClick={() => void handleSaveSelectedToFirebase()}
              className="w-full py-2 px-gutter-md rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined !text-[17px]" aria-hidden="true">
                bookmark_add
              </span>
              <span>{savingLocation ? 'Saving...' : 'Save Location'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('service-areas', selection)}
                className="py-2 px-2.5 rounded-md border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary font-body text-label-sm cursor-pointer text-center"
              >
                + Service Area
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('area-commission', selection)}
                className="py-2 px-2.5 rounded-md border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary font-body text-label-sm cursor-pointer text-center"
              >
                + Area Commission
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
