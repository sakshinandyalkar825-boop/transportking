import React, { useEffect, useMemo, useState } from 'react';
import type { LocationSelection, ManagedLocationRecord } from '../../types';
import {
  fetchDistrictSubdivisions,
  fetchTalukaVillages,
  findIndianState,
  geocodeIndianLocation,
  getAllIndianStatesAndUTs,
  getDistrictsForIndianState,
  searchIndiaLocations,
  type GeoSearchResult,
} from '../../services/indiaLocationsService';

interface LocationHierarchyPickerProps {
  value: LocationSelection;
  onChange: (next: LocationSelection) => void;
  savedLocations?: ManagedLocationRecord[];
  showSearch?: boolean;
  compact?: boolean;
  title?: string;
}

const buildDisplayLabel = (s: {
  state: string;
  district: string;
  taluka: string;
  village: string;
}): string => {
  const parts = [s.village, s.taluka, s.district, s.state, 'India'].filter(Boolean);
  return parts.join(' → ');
};

export const LocationHierarchyPicker: React.FC<LocationHierarchyPickerProps> = ({
  value,
  onChange,
  savedLocations = [],
  showSearch = true,
  compact = false,
  title = 'Select Location (India)',
}) => {
  const statesList = useMemo(() => getAllIndianStatesAndUTs(), []);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchState, setSearchState] = useState<{
    query: string;
    results: GeoSearchResult[];
  }>({ query: '', results: [] });

  const [talukaState, setTalukaState] = useState<{
    key: string;
    items: string[];
  }>({ key: '', items: [] });

  const [villageState, setVillageState] = useState<{
    key: string;
    items: string[];
  }>({ key: '', items: [] });

  const currentDistrictKey = value.district ? `${value.state}::${value.district}` : '';
  const currentTalukaKey =
    value.district && value.taluka ? `${value.state}::${value.district}::${value.taluka}` : '';
  const remoteTalukas = useMemo(
    () => (talukaState.key === currentDistrictKey ? talukaState.items : []),
    [talukaState, currentDistrictKey]
  );
  const remoteVillages = useMemo(
    () => (villageState.key === currentTalukaKey ? villageState.items : []),
    [villageState, currentTalukaKey]
  );
  const loadingSubdivisions =
    Boolean(currentDistrictKey) && talukaState.key !== currentDistrictKey;
  const loadingVillages =
    Boolean(currentTalukaKey) && villageState.key !== currentTalukaKey;
  const trimmedSearch = searchQuery.trim();
  const searching = trimmedSearch.length >= 2 && searchState.query !== trimmedSearch;
  const searchResults =
    trimmedSearch.length >= 2 && searchState.query === trimmedSearch ? searchState.results : [];

  // Merge official Districts + Admin's saved Firestore locations for selected State
  const districts = useMemo(() => {
    if (!value.state) return [];
    const set = new Set<string>(getDistrictsForIndianState(value.state));
    for (const loc of savedLocations) {
      if (loc.state.toLowerCase() === value.state.toLowerCase() && loc.district) {
        set.add(loc.district);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [value.state, savedLocations]);

  // Merge live fetched Talukas + Admin's saved Talukas for selected District
  const talukas = useMemo(() => {
    if (!value.district) return [];
    const set = new Set<string>(remoteTalukas);
    for (const loc of savedLocations) {
      if (
        loc.state.toLowerCase() === value.state.toLowerCase() &&
        loc.district.toLowerCase() === value.district.toLowerCase() &&
        loc.taluka
      ) {
        set.add(loc.taluka);
      }
    }
    if (value.taluka) set.add(value.taluka);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [remoteTalukas, savedLocations, value.state, value.district, value.taluka]);

  // Merge live fetched Villages + Admin's saved Villages for selected Taluka
  const villages = useMemo(() => {
    if (!value.district) return [];
    const set = new Set<string>(remoteVillages);
    for (const loc of savedLocations) {
      if (
        loc.state.toLowerCase() === value.state.toLowerCase() &&
        loc.district.toLowerCase() === value.district.toLowerCase() &&
        (!value.taluka || !loc.taluka || loc.taluka.toLowerCase() === value.taluka.toLowerCase()) &&
        loc.village
      ) {
        set.add(loc.village);
      }
    }
    if (value.village) set.add(value.village);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [remoteVillages, savedLocations, value.state, value.district, value.taluka, value.village]);

  // Load Talukas when State + District changes
  useEffect(() => {
    if (!value.district || !currentDistrictKey) return;
    let active = true;
    const key = currentDistrictKey;
    void fetchDistrictSubdivisions(value.state, value.district).then((res) => {
      if (!active) return;
      setTalukaState({ key, items: res.talukas });
    });
    return () => {
      active = false;
    };
  }, [value.state, value.district, currentDistrictKey]);

  // Load Villages when Taluka changes
  useEffect(() => {
    if (!value.district || !value.taluka || !currentTalukaKey) return;
    let active = true;
    const key = currentTalukaKey;
    void fetchTalukaVillages(value.state, value.district, value.taluka).then((list) => {
      if (!active) return;
      setVillageState({ key, items: list });
    });
    return () => {
      active = false;
    };
  }, [value.state, value.district, value.taluka, currentTalukaKey]);

  // Debounced search across India States, Districts, Talukas, Villages & Saved Locations
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const lower = q.toLowerCase();
      const customMatches: GeoSearchResult[] = savedLocations
        .filter((loc) =>
          [loc.state, loc.district, loc.taluka, loc.village, loc.pincode]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(lower))
        )
        .slice(0, 5)
        .map((loc) => ({
          key: `saved::${loc.state}::${loc.district}::${loc.taluka}::${loc.village}`,
          label: loc.village || loc.taluka || loc.district || loc.state,
          subLabel: [loc.taluka && `${loc.taluka} Taluka`, loc.district, loc.state, 'Saved']
            .filter(Boolean)
            .join(' • '),
          level: loc.level,
          state: loc.state,
          district: loc.district,
          taluka: loc.taluka,
          village: loc.village,
          pincode: loc.pincode,
          latitude: loc.latitude,
          longitude: loc.longitude,
        }));

      const live = await searchIndiaLocations(q);
      if (cancelled) return;
      const merged = [...customMatches];
      const keys = new Set(merged.map((m) => m.key));
      for (const item of live) {
        if (!keys.has(item.key)) {
          keys.add(item.key);
          merged.push(item);
        }
      }
      setSearchState({ query: q, results: merged.slice(0, 14) });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, savedLocations]);

  const resolveAndEmit = async (partial: {
    state: string;
    district: string;
    taluka: string;
    village: string;
    pincode?: string;
    latitude?: number | null;
    longitude?: number | null;
  }) => {
    let lat = partial.latitude ?? null;
    let lng = partial.longitude ?? null;

    const base: LocationSelection = {
      country: 'India',
      state: partial.state,
      district: partial.district,
      taluka: partial.taluka,
      village: partial.village,
      pincode: partial.pincode,
      latitude: lat,
      longitude: lng,
      displayLabel: buildDisplayLabel(partial),
    };
    onChange(base);

    if (lat === null || lng === null) {
      if (partial.state && !partial.district && !partial.taluka && !partial.village) {
        const st = findIndianState(partial.state);
        if (st) {
          onChange({ ...base, latitude: st.lat, longitude: st.lng });
          return;
        }
      }
      const coords = await geocodeIndianLocation(partial);
      if (coords) {
        onChange({ ...base, latitude: coords.lat, longitude: coords.lng });
      }
    }
  };

  const handleSelectSearchResult = async (item: GeoSearchResult) => {
    setSearchQuery('');
    setSearchState({ query: '', results: [] });
    await resolveAndEmit({
      state: item.state,
      district: item.district,
      taluka: item.taluka,
      village: item.village,
      pincode: item.pincode,
      latitude: item.latitude,
      longitude: item.longitude,
    });
  };

  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3.5 sm:p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-body text-label-lg text-light-on-surface flex items-center gap-1.5">
          <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
            account_tree
          </span>
          <span>{title}</span>
        </span>
        {value.state && (
          <button
            type="button"
            onClick={() =>
              onChange({
                country: 'India',
                state: '',
                district: '',
                taluka: '',
                village: '',
                latitude: 22.5937,
                longitude: 78.9629,
                displayLabel: 'India',
              })
            }
            className="font-body text-label-sm text-light-primary hover:underline cursor-pointer"
          >
            Clear Selection
          </button>
        )}
      </div>

      {/* Global Search across State, District, Taluka, Village or PIN Code */}
      {showSearch && (
        <div className="relative">
          <label className="relative flex items-center w-full">
            <span className="sr-only">Search any Indian State, District, Taluka, Village, or PIN Code</span>
            <span
              className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-md pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any State, District, Taluka, Village or 6-digit PIN Code..."
              className="w-full rounded-md border border-light-outline-variant bg-light-surface pl-9 pr-gutter-md py-2 font-body text-base sm:text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          {(searching || searchResults.length > 0) && (
            <div className="absolute left-0 right-0 mt-1 z-30 max-h-64 overflow-y-auto rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-lg divide-y divide-light-outline-variant">
              {searching && searchResults.length === 0 ? (
                <div className="px-3 py-2.5 font-body text-body-sm text-light-on-surface-variant">
                  Searching across India locations...
                </div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => void handleSelectSearchResult(item)}
                    className="w-full px-3 py-2 text-left hover:bg-light-surface-container-low flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-body text-label-lg text-light-on-surface truncate">
                        {item.label}
                      </div>
                      <div className="font-body text-label-sm text-light-on-surface-variant truncate">
                        {item.subLabel}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm uppercase shrink-0">
                      {item.level}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* 4-Level Hierarchy Controls */}
      <div
        className={`grid gap-2.5 ${
          compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        <div className="flex flex-col gap-1">
          <label className="font-body text-label-sm text-light-on-surface-variant">
            State / UT ({statesList.length})
          </label>
          <select
            value={value.state}
            onChange={(e) =>
              void resolveAndEmit({
                state: e.target.value,
                district: '',
                taluka: '',
                village: '',
              })
            }
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          >
            <option value="">Select State / UT</option>
            {statesList.map((st) => (
              <option key={st.code} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-body text-label-sm text-light-on-surface-variant">
            District {districts.length > 0 ? `(${districts.length})` : ''}
          </label>
          <select
            disabled={!value.state}
            value={value.district}
            onChange={(e) =>
              void resolveAndEmit({
                state: value.state,
                district: e.target.value,
                taluka: '',
                village: '',
              })
            }
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary disabled:opacity-60"
          >
            <option value="">Select District</option>
            {districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-body text-label-sm text-light-on-surface-variant">
            Taluka {loadingSubdivisions ? '(Loading...)' : talukas.length > 0 ? `(${talukas.length})` : ''}
          </label>
          <select
            disabled={!value.district}
            value={value.taluka}
            onChange={(e) =>
              void resolveAndEmit({
                state: value.state,
                district: value.district,
                taluka: e.target.value,
                village: '',
              })
            }
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary disabled:opacity-60"
          >
            <option value="">{loadingSubdivisions ? 'Loading...' : 'Select Taluka'}</option>
            {talukas.map((tal) => (
              <option key={tal} value={tal}>
                {tal}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-body text-label-sm text-light-on-surface-variant">
            Village / Town {loadingVillages ? '(Loading...)' : villages.length > 0 ? `(${villages.length})` : ''}
          </label>
          <select
            disabled={!value.district}
            value={value.village}
            onChange={(e) =>
              void resolveAndEmit({
                state: value.state,
                district: value.district,
                taluka: value.taluka,
                village: e.target.value,
              })
            }
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary disabled:opacity-60"
          >
            <option value="">{loadingVillages ? 'Loading...' : 'Select Village'}</option>
            {villages.map((vil) => (
              <option key={vil} value={vil}>
                {vil}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Hierarchy Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-light-outline-variant/60 text-label-sm">
        <span className="font-body text-light-on-surface-variant">
          Selected Path:{' '}
          <strong className="text-light-on-surface">
            {value.displayLabel || buildDisplayLabel(value) || 'India'}
          </strong>
        </span>
        {value.latitude !== null && value.longitude !== null && (
          <span className="font-mono text-mono-sm text-light-primary tabular-nums">
            {value.latitude.toFixed(5)}, {value.longitude.toFixed(5)}
          </span>
        )}
      </div>
    </div>
  );
};
