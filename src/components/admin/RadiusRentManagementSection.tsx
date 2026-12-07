import React, { useEffect, useMemo, useState } from 'react';
import type {
  AreaCommissionRecord,
  AreaRentRecord,
  DistanceSlabRecord,
  LocationSelection,
  ManagedLocationRecord,
  RouteRentRuleRecord,
  RuleActiveStatus,
  ServiceAreaRecord,
} from '../../types';
import {
  calculateRoadDistance,
  reverseGeocodeIndianPoint,
  type RoadRouteResult,
} from '../../services/indiaLocationsService';
import { calculateBookingCommission } from '../../services/commissionEngine';
import {
  deleteAreaRent,
  deleteRouteRentRule,
  saveAreaRent,
  saveRouteRentRule,
  updateAreaRent,
  updateRouteRentRule,
} from '../../services/rentManagementFirebaseService';
import { matchPickupDropRent } from '../../services/rentMatchingEngine';
import { IndiaInteractiveMap } from './IndiaInteractiveMap';
import { LocationHierarchyPicker } from './LocationHierarchyPicker';

interface RadiusRentManagementSectionProps {
  serviceAreas: ServiceAreaRecord[];
  areaRents: AreaRentRecord[];
  routeRents: RouteRentRuleRecord[];
  locations: ManagedLocationRecord[];
  distanceSlabs: DistanceSlabRecord[];
  areaCommissions: AreaCommissionRecord[];
  enableAreaWisePriority: boolean;
  preferLiveRoadRouting: boolean;
  loading: boolean;
  onNavigateToServiceAreas?: () => void;
}

type RentSubView = 'area-rent' | 'route-rules' | 'pickup-drop-match';

const DEFAULT_PICKUP: LocationSelection = {
  country: 'India',
  state: 'Maharashtra',
  district: 'Pune',
  taluka: '',
  village: '',
  latitude: 18.5204,
  longitude: 73.8567,
  displayLabel: 'Pune → Maharashtra → India',
};

const DEFAULT_DROP: LocationSelection = {
  country: 'India',
  state: 'Maharashtra',
  district: 'Pune',
  taluka: 'Haveli',
  village: 'Pimpri-Chinchwad',
  latitude: 18.6298,
  longitude: 73.7997,
  displayLabel: 'Pimpri-Chinchwad → Haveli → Pune → Maharashtra → India',
};

const formatInr = (val: number) => `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const RadiusRentManagementSection: React.FC<RadiusRentManagementSectionProps> = ({
  serviceAreas,
  areaRents,
  routeRents,
  locations,
  distanceSlabs,
  areaCommissions,
  enableAreaWisePriority,
  preferLiveRoadRouting,
  loading,
  onNavigateToServiceAreas,
}) => {
  const [subView, setSubView] = useState<RentSubView>('area-rent');

  // -------------------------------------------------------------------------
  // Manual Area Rent Configuration State
  // -------------------------------------------------------------------------
  const [selectedServiceAreaId, setSelectedServiceAreaId] = useState<string>('');
  const [editingAreaRentId, setEditingAreaRentId] = useState<string | null>(null);

  // Admin must explicitly enter Rent Amount — never auto-generated or assumed
  const [rentAmountInput, setRentAmountInput] = useState<string>('');
  const [rentStatus, setRentStatus] = useState<RuleActiveStatus>('Active');
  const [rentNotes, setRentNotes] = useState<string>('');

  const [areaSearch, setAreaSearch] = useState('');
  const [areaStatusFilter, setAreaStatusFilter] = useState<'All' | RuleActiveStatus>('All');
  const [savingAreaRent, setSavingAreaRent] = useState(false);
  const [areaFeedback, setAreaFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // -------------------------------------------------------------------------
  // 2. Cross-Area Route Pricing Rules State
  // -------------------------------------------------------------------------
  const [editingRouteRuleId, setEditingRouteRuleId] = useState<string | null>(null);
  const [routeRuleName, setRouteRuleName] = useState('');
  const [originAreaId, setOriginAreaId] = useState('');
  const [destinationAreaId, setDestinationAreaId] = useState('');
  const [bidirectional, setBidirectional] = useState(true);
  const [routeRentInput, setRouteRentInput] = useState('');
  const [routeRuleStatus, setRouteRuleStatus] = useState<RuleActiveStatus>('Active');
  const [routeRuleNotes, setRouteRuleNotes] = useState('');
  const [savingRouteRule, setSavingRouteRule] = useState(false);
  const [routeFeedback, setRouteFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // -------------------------------------------------------------------------
  // 3. Pickup & Drop Matching + Existing Commission Integration State
  // -------------------------------------------------------------------------
  const [pickup, setPickup] = useState<LocationSelection>(DEFAULT_PICKUP);
  const [drop, setDrop] = useState<LocationSelection>(DEFAULT_DROP);
  const [mapClickTarget, setMapClickTarget] = useState<'pickup' | 'drop'>('pickup');
  const [routeRoadInfo, setRouteRoadInfo] = useState<RoadRouteResult | null>(null);
  const [calculatingRoute, setCalculatingRoute] = useState(false);

  // Resolve selected ServiceArea live object when in 'existing' mode
  const selectedExistingArea = useMemo(
    () => serviceAreas.find((a) => a.id === selectedServiceAreaId) || null,
    [serviceAreas, selectedServiceAreaId]
  );

  // Map preview draft circle when inspecting selected Area
  const activeDraftCircle = useMemo(() => {
    if (subView !== 'area-rent' || !selectedExistingArea) return null;
    return {
      lat: selectedExistingArea.latitude,
      lng: selectedExistingArea.longitude,
      radiusKm: selectedExistingArea.radiusKm,
      label: selectedExistingArea.name,
    };
  }, [subView, selectedExistingArea]);

  const handleSelectExistingAreaDropdown = (areaId: string) => {
    setSelectedServiceAreaId(areaId);
    setAreaFeedback(null);
    if (!areaId) {
      setEditingAreaRentId(null);
      setRentAmountInput('');
      setRentStatus('Active');
      setRentNotes('');
      return;
    }
    const existingRent = areaRents.find((r) => r.serviceAreaId === areaId);
    if (existingRent) {
      setEditingAreaRentId(existingRent.id);
      setRentAmountInput(String(existingRent.rentAmount));
      setRentStatus(existingRent.status);
      setRentNotes(existingRent.notes);
    } else {
      // Do NOT auto-generate or assume Rent Amount — keep blank for explicit Admin entry
      setEditingAreaRentId(null);
      setRentAmountInput('');
      setRentStatus('Active');
      setRentNotes('');
    }
  };

  const handleAreaMapClick = async (lat: number, lng: number) => {
    if (subView === 'pickup-drop-match') {
      const geo = await reverseGeocodeIndianPoint(lat, lng);
      const nextLoc: LocationSelection = {
        country: 'India',
        state: geo?.state || (mapClickTarget === 'pickup' ? pickup.state : drop.state),
        district: geo?.district || '',
        taluka: geo?.taluka || '',
        village: geo?.village || '',
        pincode: geo?.pincode,
        latitude: lat,
        longitude: lng,
        displayLabel:
          geo?.displayLabel || `${lat.toFixed(4)}, ${lng.toFixed(4)} (India)`,
      };
      if (mapClickTarget === 'pickup') {
        setPickup(nextLoc);
      } else {
        setDrop(nextLoc);
      }
      setRouteRoadInfo(null);
    }
  };

  const resetAreaRentForm = () => {
    setEditingAreaRentId(null);
    setSelectedServiceAreaId('');
    setRentAmountInput('');
    setRentStatus('Active');
    setRentNotes('');
  };

  const handleSaveAreaRent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAreaFeedback(null);

    const parsedRent = Number(rentAmountInput);
    if (!Number.isFinite(parsedRent) || parsedRent <= 0) {
      setAreaFeedback({
        type: 'error',
        text: 'Please manually enter a valid positive Rent Amount (in ₹).',
      });
      return;
    }

    if (!selectedExistingArea) {
      setAreaFeedback({
        type: 'error',
        text: 'Please select a Service Area first.',
      });
      return;
    }

    setSavingAreaRent(true);
    try {
      const existingRecord = editingAreaRentId
        ? areaRents.find((r) => r.id === editingAreaRentId)
        : areaRents.find((r) => r.serviceAreaId === selectedExistingArea.id);

      const payload = {
        serviceAreaId: selectedExistingArea.id,
        areaName: selectedExistingArea.name,
        state: selectedExistingArea.state,
        district: selectedExistingArea.district,
        taluka: selectedExistingArea.taluka,
        village: selectedExistingArea.village,
        centerLatitude: selectedExistingArea.latitude,
        centerLongitude: selectedExistingArea.longitude,
        radiusKm: selectedExistingArea.radiusKm,
        rentAmount: Number(parsedRent.toFixed(2)),
        status: rentStatus,
        notes: rentNotes.trim(),
      };

      if (existingRecord) {
        await updateAreaRent(existingRecord.id, payload);
        setAreaFeedback({
          type: 'success',
          text: `Updated Rent Amount (${formatInr(payload.rentAmount)}) for "${selectedExistingArea.name}".`,
        });
      } else {
        await saveAreaRent(payload);
        setAreaFeedback({
          type: 'success',
          text: `Saved Rent Amount (${formatInr(payload.rentAmount)}) for "${selectedExistingArea.name}".`,
        });
      }
      resetAreaRentForm();
    } catch (err) {
      setAreaFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save Area Rent.',
      });
    } finally {
      setSavingAreaRent(false);
    }
  };

  const handleEditAreaRentRow = (row: AreaRentRecord) => {
    setSubView('area-rent');
    setSelectedServiceAreaId(row.serviceAreaId);
    setEditingAreaRentId(row.id);
    setRentAmountInput(String(row.rentAmount));
    setRentStatus(row.status);
    setRentNotes(row.notes);
    setAreaFeedback(null);
  };

  const handleToggleAreaRentStatus = async (row: AreaRentRecord) => {
    setAreaFeedback(null);
    try {
      const nextStatus: RuleActiveStatus = row.status === 'Active' ? 'Inactive' : 'Active';
      await updateAreaRent(row.id, { status: nextStatus });
    } catch (err) {
      setAreaFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update rent status.',
      });
    }
  };

  const handleDeleteAreaRentRow = async (row: AreaRentRecord) => {
    setAreaFeedback(null);
    try {
      await deleteAreaRent(row.id);
      if (editingAreaRentId === row.id) resetAreaRentForm();
    } catch (err) {
      setAreaFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete Area Rent.',
      });
    }
  };

  // Enrich displayed Area Rent rows with live ServiceArea fields if synced
  const enrichedAreaRents = useMemo(() => {
    const areaMap = new Map(serviceAreas.map((a) => [a.id, a]));
    return areaRents.map((rent) => {
      const liveArea = areaMap.get(rent.serviceAreaId);
      return {
        rent,
        liveArea: liveArea || null,
        displayName: liveArea?.name || rent.areaName,
        radiusKm: liveArea?.radiusKm ?? rent.radiusKm,
        centerLat: liveArea?.latitude ?? rent.centerLatitude,
        centerLng: liveArea?.longitude ?? rent.centerLongitude,
        locationSummary: [
          liveArea?.village ?? rent.village,
          liveArea?.taluka ?? rent.taluka,
          liveArea?.district ?? rent.district,
          liveArea?.state ?? rent.state,
        ]
          .filter(Boolean)
          .join(', '),
      };
    });
  }, [areaRents, serviceAreas]);

  const filteredAreaRents = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    return enrichedAreaRents.filter(({ rent, displayName, locationSummary }) => {
      if (areaStatusFilter !== 'All' && rent.status !== areaStatusFilter) return false;
      if (!q) return true;
      return [displayName, locationSummary, rent.notes, String(rent.rentAmount)]
        .filter(Boolean)
        .some((f) => f.toLowerCase().includes(q));
    });
  }, [enrichedAreaRents, areaSearch, areaStatusFilter]);

  // -------------------------------------------------------------------------
  // Cross-Area Route Rule Handlers
  // -------------------------------------------------------------------------
  const resetRouteRuleForm = () => {
    setEditingRouteRuleId(null);
    setRouteRuleName('');
    setOriginAreaId('');
    setDestinationAreaId('');
    setBidirectional(true);
    setRouteRentInput('');
    setRouteRuleStatus('Active');
    setRouteRuleNotes('');
  };

  const handleSaveRouteRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setRouteFeedback(null);

    const originArea = serviceAreas.find((a) => a.id === originAreaId);
    const destArea = serviceAreas.find((a) => a.id === destinationAreaId);

    if (!originArea || !destArea) {
      setRouteFeedback({
        type: 'error',
        text: 'Select both Origin Area and Destination Area.',
      });
      return;
    }
    if (originArea.id === destArea.id) {
      setRouteFeedback({
        type: 'error',
        text: 'Origin and Destination must be two different Areas. Use Area Rent Configuration for same-area pricing.',
      });
      return;
    }

    const parsedRent = Number(routeRentInput);
    if (!Number.isFinite(parsedRent) || parsedRent <= 0) {
      setRouteFeedback({
        type: 'error',
        text: 'Manually enter a valid positive Rent Amount (in ₹) for this route rule.',
      });
      return;
    }

    setSavingRouteRule(true);
    try {
      const payload = {
        ruleName: routeRuleName.trim() || `${originArea.name} ↔ ${destArea.name}`,
        originAreaId: originArea.id,
        originAreaName: originArea.name,
        destinationAreaId: destArea.id,
        destinationAreaName: destArea.name,
        bidirectional,
        rentAmount: Number(parsedRent.toFixed(2)),
        status: routeRuleStatus,
        notes: routeRuleNotes.trim(),
      };

      if (editingRouteRuleId) {
        await updateRouteRentRule(editingRouteRuleId, payload);
        setRouteFeedback({
          type: 'success',
          text: `Updated route pricing rule "${payload.ruleName}".`,
        });
      } else {
        await saveRouteRentRule(payload);
        setRouteFeedback({
          type: 'success',
          text: `Saved route pricing rule "${payload.ruleName}" at ${formatInr(payload.rentAmount)}.`,
        });
      }
      resetRouteRuleForm();
    } catch (err) {
      setRouteFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save route pricing rule.',
      });
    } finally {
      setSavingRouteRule(false);
    }
  };

  // -------------------------------------------------------------------------
  // Pickup & Drop Area Match + Existing Commission Integration
  // -------------------------------------------------------------------------
  const rentMatch = useMemo(() => {
    if (
      pickup.latitude === null ||
      pickup.longitude === null ||
      drop.latitude === null ||
      drop.longitude === null
    ) {
      return null;
    }
    return matchPickupDropRent({
      pickup: { lat: pickup.latitude, lng: pickup.longitude },
      drop: { lat: drop.latitude, lng: drop.longitude },
      serviceAreas,
      areaRents,
      routeRules: routeRents,
    });
  }, [pickup.latitude, pickup.longitude, drop.latitude, drop.longitude, serviceAreas, areaRents, routeRents]);

  // Auto-calculate road distance when Pickup & Drop coordinates change in Matcher view
  useEffect(() => {
    const pLat = pickup.latitude;
    const pLng = pickup.longitude;
    const dLat = drop.latitude;
    const dLng = drop.longitude;
    if (
      subView !== 'pickup-drop-match' ||
      pLat === null ||
      pLng === null ||
      dLat === null ||
      dLng === null
    ) {
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const res = await calculateRoadDistance(pLat, pLng, dLat, dLng, preferLiveRoadRouting);
      if (!cancelled) {
        setRouteRoadInfo(res);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    subView,
    pickup.latitude,
    pickup.longitude,
    drop.latitude,
    drop.longitude,
    preferLiveRoadRouting,
  ]);

  const handleCalculateRoadAndCommission = async () => {
    if (
      pickup.latitude === null ||
      pickup.longitude === null ||
      drop.latitude === null ||
      drop.longitude === null
    ) {
      return;
    }
    setCalculatingRoute(true);
    try {
      const res = await calculateRoadDistance(
        pickup.latitude,
        pickup.longitude,
        drop.latitude,
        drop.longitude,
        preferLiveRoadRouting
      );
      setRouteRoadInfo(res);
    } finally {
      setCalculatingRoute(false);
    }
  };

  // Compute Admin Commission strictly using existing calculateBookingCommission (zero duplication)
  const integratedCommission = useMemo(() => {
    if (!rentMatch || rentMatch.rentAmount === null) return null;
    const roadKm = routeRoadInfo?.distanceKm ?? 15;
    return calculateBookingCommission({
      bookingAmount: rentMatch.rentAmount,
      roadDistanceKm: roadKm,
      slabs: distanceSlabs,
      areaRules: areaCommissions,
      location: {
        state: pickup.state,
        district: pickup.district,
        taluka: pickup.taluka,
        village: pickup.village,
      },
      enableAreaWisePriority,
    });
  }, [
    rentMatch,
    routeRoadInfo,
    distanceSlabs,
    areaCommissions,
    pickup.state,
    pickup.district,
    pickup.taluka,
    pickup.village,
    enableAreaWisePriority,
  ]);

  const mapHighlightedAreaId =
    subView === 'area-rent'
      ? selectedServiceAreaId || null
      : rentMatch?.matchedArea?.id || null;

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Top KPI Cards & Sub-View Switcher */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm sm:gap-gutter-md">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-xs">
          <div className="font-body text-label-sm text-light-on-surface-variant">
            Configured Radius Areas
          </div>
          <div className="font-display text-headline-lg text-light-on-surface tabular-nums mt-1">
            {serviceAreas.length}
          </div>
          <div className="font-body text-body-sm text-light-primary mt-0.5">
            Active: {serviceAreas.filter((a) => a.status === 'Active').length} zones
          </div>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-xs">
          <div className="font-body text-label-sm text-light-on-surface-variant">
            Area Rent Rules Configured
          </div>
          <div className="font-display text-headline-lg text-light-on-surface tabular-nums mt-1">
            {areaRents.length}
          </div>
          <div className="font-body text-body-sm text-light-primary mt-0.5">
            Active: {areaRents.filter((r) => r.status === 'Active').length} areas priced
          </div>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-xs">
          <div className="font-body text-label-sm text-light-on-surface-variant">
            Cross-Area Route Rules
          </div>
          <div className="font-display text-headline-lg text-light-on-surface tabular-nums mt-1">
            {routeRents.length}
          </div>
          <div className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
            Explicit inter-area pricing rules
          </div>
        </article>
      </section>

      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-2 shadow-xs">
        {(
          [
            {
              id: 'area-rent',
              label: 'Area Rent Setup',
              icon: 'payments',
            },
            {
              id: 'route-rules',
              label: 'Cross-Area Route Rules',
              icon: 'alt_route',
            },
            {
              id: 'pickup-drop-match',
              label: 'Rent & Commission Check',
              icon: 'calculate',
            },
          ] as Array<{ id: RentSubView; label: string; icon: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubView(tab.id)}
            className={`px-3 py-2 rounded-md font-body text-label-sm flex items-center gap-1.5 transition-colors cursor-pointer ${
              subView === tab.id
                ? 'bg-light-primary text-light-on-primary shadow-xs'
                : 'bg-light-surface-container-low text-light-on-surface hover:border-light-primary border border-transparent'
            }`}
          >
            <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">
              {tab.icon}
            </span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* =================================================================
          SUB-VIEW 1: AREA CREATION & MANUAL RENT MANAGEMENT
         ================================================================= */}
      {subView === 'area-rent' && (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-start">
            {/* Interactive India Map */}
            <div className="xl:col-span-7 flex flex-col gap-gutter-sm min-w-0">
              <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="font-headline text-title-sm text-light-on-surface">
                    India Map — Radius-Based Areas
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Click any existing Service Area circle on the map to configure or edit its Rent Amount.
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
                  Straight-Line KM Radius
                </span>
              </div>

              <IndiaInteractiveMap
                serviceAreas={serviceAreas}
                selectedServiceAreaId={mapHighlightedAreaId}
                draftCircle={activeDraftCircle}
                onMapClick={handleAreaMapClick}
                onSelectServiceArea={(area) => {
                  handleSelectExistingAreaDropdown(area.id);
                }}
                heightClassName="h-[320px] sm:h-[400px] lg:h-[470px]"
                hintText="Click any Area circle to load its Rent configuration"
              />
            </div>

            {/* Admin-Controlled Area Rent Form */}
            <form
              onSubmit={handleSaveAreaRent}
              className="xl:col-span-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-xs flex flex-col gap-3.5 min-w-0"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    {editingAreaRentId ? 'Edit Area Rent Amount' : 'Set Area Rent'}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Select a configured Service Area and set its fixed Rent manually.
                  </p>
                </div>
                {editingAreaRentId && (
                  <button
                    type="button"
                    onClick={resetAreaRentForm}
                    className="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm font-body hover:border-light-primary cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-body text-label-sm text-light-on-surface-variant">
                    Select Service Area *
                  </label>
                  {onNavigateToServiceAreas && (
                    <button
                      type="button"
                      onClick={onNavigateToServiceAreas}
                      className="text-label-sm font-semibold text-light-primary hover:underline cursor-pointer"
                    >
                      + Manage Service Areas
                    </button>
                  )}
                </div>
                <select
                  value={selectedServiceAreaId}
                  onChange={(e) => handleSelectExistingAreaDropdown(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                >
                  <option value="">-- Choose a Service Area --</option>
                  {serviceAreas.map((area) => {
                    const existingRent = areaRents.find((r) => r.serviceAreaId === area.id);
                    return (
                      <option key={area.id} value={area.id}>
                        {area.name} ({area.radiusKm} KM) —{' '}
                        {existingRent
                          ? `${formatInr(existingRent.rentAmount)} [${existingRent.status}]`
                          : 'Rent Not Set'}
                      </option>
                    );
                  })}
                </select>

                {selectedExistingArea && (
                  <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-2.5 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-label-lg text-light-on-surface">
                        {selectedExistingArea.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
                        {selectedExistingArea.radiusKm} KM Radius
                      </span>
                    </div>
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      {[
                        selectedExistingArea.village,
                        selectedExistingArea.taluka,
                        selectedExistingArea.district,
                        selectedExistingArea.state,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'India'}
                    </span>
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      Center: {selectedExistingArea.latitude.toFixed(5)},{' '}
                      {selectedExistingArea.longitude.toFixed(5)} • Zone Status:{' '}
                      {selectedExistingArea.status}
                    </span>
                  </div>
                )}
              </div>

              {/* Manual Rent Amount Entry */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-light-outline-variant">
                <div className="flex flex-col gap-1">
                  <label className="font-body text-label-sm text-light-on-surface-variant">
                    Rent Amount (₹) — Manual Entry *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={rentAmountInput}
                    onChange={(e) => setRentAmountInput(e.target.value)}
                    placeholder="Enter fixed Rent in ₹..."
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-body text-label-sm text-light-on-surface-variant">
                    Rent Status
                  </label>
                  <select
                    value={rentStatus}
                    onChange={(e) => setRentStatus(e.target.value as RuleActiveStatus)}
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-body text-label-sm text-light-on-surface-variant">
                  Admin Pricing Notes (Optional)
                </label>
                <input
                  type="text"
                  value={rentNotes}
                  onChange={(e) => setRentNotes(e.target.value)}
                  placeholder="e.g., Standard intra-zone truck rent"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>

              {areaFeedback && (
                <div
                  role="status"
                  className={`rounded-md px-3 py-2 font-body text-body-sm ${
                    areaFeedback.type === 'success'
                      ? 'bg-status-delivered-bg text-status-delivered-text'
                      : 'bg-light-error-container text-light-on-error-container'
                  }`}
                >
                  {areaFeedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={savingAreaRent}
                className="w-full px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-hover transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingAreaRent
                  ? 'Saving...'
                  : editingAreaRentId
                    ? 'Update Area Rent Amount'
                    : 'Save Area Rent Amount'}
              </button>
            </form>
          </div>

          {/* Configured Area Rents Table */}
          <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-xs overflow-hidden">
            <div className="px-3.5 sm:px-gutter-md py-gutter-md border-b border-light-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Configured Area Rents ({filteredAreaRents.length})
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Same-Area Pickup &amp; Drop Rent Amounts. Edit, activate, or deactivate anytime.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['All', 'Active', 'Inactive'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAreaStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-full font-body text-label-sm cursor-pointer ${
                      areaStatusFilter === st
                        ? 'bg-brand-navy text-on-brand-navy'
                        : 'bg-light-surface-container-low text-light-on-surface-variant'
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <input
                  type="search"
                  value={areaSearch}
                  onChange={(e) => setAreaSearch(e.target.value)}
                  placeholder="Search Area or Rent..."
                  className="rounded-full border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-body text-label-sm uppercase text-light-on-surface-variant">
                    <th className="py-3 px-4">Area Name</th>
                    <th className="py-3 px-4">Center Location</th>
                    <th className="py-3 px-4">Coordinates</th>
                    <th className="py-3 px-4">Radius</th>
                    <th className="py-3 px-4">Rent Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                  {loading && enrichedAreaRents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-light-on-surface-variant">
                        Loading Area Rent configurations...
                      </td>
                    </tr>
                  ) : filteredAreaRents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-light-on-surface-variant">
                        No Area Rent configurations saved yet. Select or create an Area above and enter its Rent Amount.
                      </td>
                    </tr>
                  ) : (
                    filteredAreaRents.map(
                      ({ rent, displayName, radiusKm: rKm, centerLat: cLat, centerLng: cLng, locationSummary }) => (
                        <tr key={rent.id} className="hover:bg-light-surface-container-low/60">
                          <td className="py-3 px-4 font-semibold text-light-on-surface">
                            {displayName}
                          </td>
                          <td className="py-3 px-4 text-light-on-surface-variant">
                            {locationSummary || 'India'}
                          </td>
                          <td className="py-3 px-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {cLat.toFixed(4)}, {cLng.toFixed(4)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-brand-mint text-on-brand-mint text-label-sm tabular-nums">
                              {rKm} KM
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono font-semibold text-light-primary tabular-nums">
                            {formatInr(rent.rentAmount)}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-label-sm ${
                                rent.status === 'Active'
                                  ? 'bg-status-delivered-bg text-status-delivered-text'
                                  : 'bg-light-error-container text-light-on-error-container'
                              }`}
                            >
                              {rent.status}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleEditAreaRentRow(rent)}
                                className="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:border-light-primary cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleAreaRentStatus(rent)}
                                className="px-2.5 py-1 rounded bg-light-surface-container-low text-label-sm hover:bg-brand-mint hover:text-on-brand-mint cursor-pointer"
                              >
                                {rent.status === 'Active' ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteAreaRentRow(rent)}
                                className="px-2.5 py-1 rounded bg-light-error-container text-light-on-error-container text-label-sm cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    )
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* =================================================================
          SUB-VIEW 2: EXPLICIT CROSS-AREA ROUTE PRICING RULES
         ================================================================= */}
      {subView === 'route-rules' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-start">
          <form
            onSubmit={handleSaveRouteRule}
            className="xl:col-span-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-xs flex flex-col gap-3 min-w-0"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  {editingRouteRuleId ? 'Edit Cross-Area Route Rule' : 'Add Cross-Area Route Rule'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Used when Pickup and Drop belong to two different radius-based Areas.
                </p>
              </div>
              {editingRouteRuleId && (
                <button
                  type="button"
                  onClick={resetRouteRuleForm}
                  className="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Origin Area *
              </label>
              <select
                value={originAreaId}
                onChange={(e) => setOriginAreaId(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface"
              >
                <option value="">-- Select Origin Area --</option>
                {serviceAreas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.radiusKm} KM)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Destination Area *
              </label>
              <select
                value={destinationAreaId}
                onChange={(e) => setDestinationAreaId(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface"
              >
                <option value="">-- Select Destination Area --</option>
                {serviceAreas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.radiusKm} KM)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-body text-label-sm text-light-on-surface-variant">
                Rule Name (Optional)
              </label>
              <input
                type="text"
                value={routeRuleName}
                onChange={(e) => setRouteRuleName(e.target.value)}
                placeholder="e.g., Pune Zone ↔ Mumbai Zone Express"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1">
                <label className="font-body text-label-sm text-light-on-surface-variant">
                  Route Rent Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={routeRentInput}
                  onChange={(e) => setRouteRentInput(e.target.value)}
                  placeholder="Enter Rent in ₹..."
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-base sm:text-body-sm text-light-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-body text-label-sm text-light-on-surface-variant">
                  Status
                </label>
                <select
                  value={routeRuleStatus}
                  onChange={(e) => setRouteRuleStatus(e.target.value as RuleActiveStatus)}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 font-body text-body-sm text-light-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={bidirectional}
                onChange={(e) => setBidirectional(e.target.checked)}
                className="w-4 h-4 accent-light-primary"
              />
              <span>Apply both directions (Origin ↔ Destination)</span>
            </label>

            <input
              type="text"
              value={routeRuleNotes}
              onChange={(e) => setRouteRuleNotes(e.target.value)}
              placeholder="Optional route notes..."
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface"
            />

            {routeFeedback && (
              <div
                role="status"
                className={`rounded-md px-3 py-2 font-body text-body-sm ${
                  routeFeedback.type === 'success'
                    ? 'bg-status-delivered-bg text-status-delivered-text'
                    : 'bg-light-error-container text-light-on-error-container'
                }`}
              >
                {routeFeedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={savingRouteRule}
              className="w-full px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-hover transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingRouteRule
                ? 'Saving...'
                : editingRouteRuleId
                  ? 'Update Route Pricing Rule'
                  : 'Save Route Pricing Rule'}
            </button>
          </form>

          <section className="xl:col-span-7 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-xs overflow-hidden min-w-0">
            <div className="px-gutter-md py-gutter-md border-b border-light-outline-variant">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Explicit Cross-Area Route Rules ({routeRents.length})
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                If no active route rule matches two different Areas, pricing stays unconfigured.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-body text-label-sm uppercase text-light-on-surface-variant">
                    <th className="py-3 px-4">Rule</th>
                    <th className="py-3 px-4">Corridor</th>
                    <th className="py-3 px-4">Rent Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                  {routeRents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-light-on-surface-variant">
                        No cross-area route pricing rules configured yet.
                      </td>
                    </tr>
                  ) : (
                    routeRents.map((rule) => (
                      <tr key={rule.id} className="hover:bg-light-surface-container-low/60">
                        <td className="py-3 px-4 font-semibold text-light-on-surface">
                          {rule.ruleName}
                        </td>
                        <td className="py-3 px-4 text-light-on-surface-variant">
                          {rule.originAreaName} {rule.bidirectional ? '↔' : '→'}{' '}
                          {rule.destinationAreaName}
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-light-primary tabular-nums">
                          {formatInr(rule.rentAmount)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-label-sm ${
                              rule.status === 'Active'
                                ? 'bg-status-delivered-bg text-status-delivered-text'
                                : 'bg-light-error-container text-light-on-error-container'
                            }`}
                          >
                            {rule.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRouteRuleId(rule.id);
                                setRouteRuleName(rule.ruleName);
                                setOriginAreaId(rule.originAreaId);
                                setDestinationAreaId(rule.destinationAreaId);
                                setBidirectional(rule.bidirectional);
                                setRouteRentInput(String(rule.rentAmount));
                                setRouteRuleStatus(rule.status);
                                setRouteRuleNotes(rule.notes);
                              }}
                              className="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:border-light-primary cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateRouteRentRule(rule.id, {
                                  status: rule.status === 'Active' ? 'Inactive' : 'Active',
                                })
                              }
                              className="px-2.5 py-1 rounded bg-light-surface-container-low text-label-sm cursor-pointer"
                            >
                              {rule.status === 'Active' ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteRouteRentRule(rule.id)}
                              className="px-2.5 py-1 rounded bg-light-error-container text-light-on-error-container text-label-sm cursor-pointer"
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
          SUB-VIEW 3: PICKUP & DROP MATCHING + EXISTING COMMISSION INTEGRATION
         ================================================================= */}
      {subView === 'pickup-drop-match' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-start">
          {/* Left: Interactive Map & Match Evaluation */}
          <div className="xl:col-span-7 flex flex-col gap-gutter-sm min-w-0">
            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-body text-body-sm text-light-on-surface">
                Click India Map Target:
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMapClickTarget('pickup')}
                  className={`px-3 py-1.5 rounded-md font-body text-label-sm cursor-pointer ${
                    mapClickTarget === 'pickup'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface'
                  }`}
                >
                  Set Pickup on Map
                </button>
                <button
                  type="button"
                  onClick={() => setMapClickTarget('drop')}
                  className={`px-3 py-1.5 rounded-md font-body text-label-sm cursor-pointer ${
                    mapClickTarget === 'drop'
                      ? 'bg-brand-navy text-on-brand-navy'
                      : 'bg-light-surface-container-low text-light-on-surface'
                  }`}
                >
                  Set Drop on Map
                </button>
              </div>
            </div>

            <IndiaInteractiveMap
              serviceAreas={serviceAreas}
              selectedServiceAreaId={mapHighlightedAreaId}
              routeOrigin={
                pickup.latitude !== null && pickup.longitude !== null
                  ? { lat: pickup.latitude, lng: pickup.longitude, label: `Pickup: ${pickup.displayLabel}` }
                  : null
              }
              routeDestination={
                drop.latitude !== null && drop.longitude !== null
                  ? { lat: drop.latitude, lng: drop.longitude, label: `Drop: ${drop.displayLabel}` }
                  : null
              }
              routePolyline={routeRoadInfo?.polyline ?? null}
              onMapClick={handleAreaMapClick}
              heightClassName="h-[320px] sm:h-[400px] lg:h-[450px]"
              hintText={`Click anywhere inside India to set ${mapClickTarget === 'pickup' ? 'Pickup' : 'Drop'} location`}
            />
          </div>

          {/* Right: Pickers & Live Rent + Commission Output */}
          <div className="xl:col-span-5 flex flex-col gap-gutter-md min-w-0">
            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-xs flex flex-col gap-3">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Pickup &amp; Drop Area Match Verification
              </h2>

              <LocationHierarchyPicker
                value={pickup}
                onChange={(next) => {
                  setPickup(next);
                  setRouteRoadInfo(null);
                }}
                savedLocations={locations}
                showSearch
                compact
                title="Pickup Location"
              />

              <LocationHierarchyPicker
                value={drop}
                onChange={(next) => {
                  setDrop(next);
                  setRouteRoadInfo(null);
                }}
                savedLocations={locations}
                showSearch
                compact
                title="Drop Location"
              />

              <button
                type="button"
                onClick={() => void handleCalculateRoadAndCommission()}
                disabled={calculatingRoute}
                className="w-full px-4 py-2.5 rounded-md bg-brand-navy text-on-brand-navy font-body text-label-lg hover:bg-brand-navy-hover transition-colors cursor-pointer disabled:opacity-60"
              >
                {calculatingRoute
                  ? 'Calculating Road Distance...'
                  : 'Verify Road Distance & Admin Commission'}
              </button>
            </div>

            {/* Pricing Resolution Card */}
            {rentMatch && (
              <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-xs flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-headline text-title-md text-light-on-surface">
                    Area Match &amp; Total Rent Result
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-body text-label-sm ${
                      rentMatch.rentAmount !== null
                        ? 'bg-status-delivered-bg text-status-delivered-text'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {rentMatch.status === 'same_area_matched'
                      ? 'Same Area Matched'
                      : rentMatch.status === 'route_rule_matched'
                        ? 'Route Rule Matched'
                        : 'Pricing Not Configured'}
                  </span>
                </div>

                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {rentMatch.reason}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-body-sm font-body bg-light-surface-container-low rounded-md p-2.5 border border-light-outline-variant">
                  <div>
                    <span className="text-label-sm text-light-on-surface-variant block">
                      Pickup Matching Areas
                    </span>
                    <span className="text-light-on-surface font-medium">
                      {rentMatch.pickupAreas.length > 0
                        ? rentMatch.pickupAreas.map((m) => m.area.name).join(', ')
                        : 'Outside All Configured Areas'}
                    </span>
                  </div>
                  <div>
                    <span className="text-label-sm text-light-on-surface-variant block">
                      Drop Matching Areas
                    </span>
                    <span className="text-light-on-surface font-medium">
                      {rentMatch.dropAreas.length > 0
                        ? rentMatch.dropAreas.map((m) => m.area.name).join(', ')
                        : 'Outside All Configured Areas'}
                    </span>
                  </div>
                </div>

                {rentMatch.rentAmount !== null && integratedCommission ? (
                  <div className="rounded-lg bg-gradient-to-br from-brand-navy to-light-primary text-on-brand-navy p-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-body-sm">
                      <span className="text-brand-mint">Applicable Total Amount (Rent)</span>
                      <span className="font-mono font-bold tabular-nums text-title-md">
                        {formatInr(integratedCommission.bookingAmount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                      <span className="text-brand-mint">
                        Existing Commission Rate (
                        {integratedCommission.appliedSource === 'area_specific'
                          ? 'Area-Wise Priority'
                          : integratedCommission.matchedSlab?.label || 'Distance Slab'}
                        )
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {integratedCommission.appliedCommissionPercent}%
                      </span>
                    </div>
                    {routeRoadInfo && (
                      <div className="flex items-center justify-between text-label-sm text-brand-mint/90">
                        <span>Road Distance ({routeRoadInfo.source})</span>
                        <span className="font-mono tabular-nums">
                          {routeRoadInfo.distanceKm} KM
                        </span>
                      </div>
                    )}
                    <div className="border-t border-white/20 pt-2 mt-1 flex items-center justify-between">
                      <span className="font-headline text-title-sm">Admin Commission</span>
                      <span className="font-display text-headline-md text-brand-mint tabular-nums">
                        {formatInr(integratedCommission.commissionAmount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-label-sm text-white/80">
                      <span>Remaining Operator Payout</span>
                      <span className="font-mono tabular-nums">
                        {formatInr(integratedCommission.netPayableAfterCommission)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border border-light-outline-variant bg-light-error-container/50 text-light-on-error-container p-3 font-body text-body-sm">
                    Total Rent Amount cannot be applied because pricing is not configured for this Pickup/Drop combination. Configure the Area Rent or Cross-Area Route Rule first.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
