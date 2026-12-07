import React, { useState, useEffect, useMemo } from 'react';
import { AdminLoginView } from './AdminLoginView';
import { DriverKycSection } from './DriverKycSection';
import { CustomerManagementSection } from './CustomerManagementSection';
import {
  TripsBookingsSection,
  type TripsBookingsSubView,
} from './TripsBookingsSection';
import { LocationManagementSection } from './admin/LocationManagementSection';
import { ServiceAreaManagementSection } from './admin/ServiceAreaManagementSection';
import { AreaCommissionSection } from './admin/AreaCommissionSection';
import { DistanceSlabSection } from './admin/DistanceSlabSection';
import { CommissionReportsSection } from './admin/CommissionReportsSection';
import { LocationCommissionSettingsSection } from './admin/LocationCommissionSettingsSection';
import { RadiusRentManagementSection } from './admin/RadiusRentManagementSection';
import {
  DashboardActivityCategory,
  type LocationSelection,
} from '../types';
import {
  DEFAULT_LOCATION_COMMISSION_SETTINGS,
  subscribeToTerritoryAndCommission,
  type TerritoryCommissionSnapshot,
} from '../services/territoryCommissionFirebaseService';
import {
  subscribeToRentManagement,
  type RentManagementSnapshot,
} from '../services/rentManagementFirebaseService';
import { INITIAL_DEFAULT_SLABS } from '../services/commissionEngine';
import {
  computeDashboardOverview,
  type DashboardSnapshotState,
  getLocalDateKey,
  subscribeToDashboardData,
} from '../services/firebaseDashboardService';
import { buildDriverKycList } from '../services/driverKycService';
import { buildCustomerList } from '../services/customerManagementService';
import {
  buildTodaysBookings,
  buildTodaysTrips,
  getKolkataDateKey,
} from '../services/tripsBookingsService';
import { createAdminDemoSnapshot } from '../data/adminDemoSnapshot';

interface AdminDashboardProps {
  onBackToWebsite: () => void;
}

type AdminTab =
  | 'overview'
  | 'driver-kyc'
  | 'customers'
  | 'trips-bookings'
  | 'locations'
  | 'service-areas'
  | 'rent-management'
  | 'area-commission'
  | 'distance-slabs'
  | 'commission-reports'
  | 'location-commission-settings';

const cleanCity = (city: string) =>
  city
    .split(',')[0]
    .replace(/\s*\(.*?\)/g, '')
    .trim();

const formatTodayDisplay = (dateKey: string) => {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatActivityTimestamp = (timestampMs: number) => {
  if (!timestampMs) return 'Recently';
  const d = new Date(timestampMs);
  if (Number.isNaN(d.getTime())) return 'Recently';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getStatusBadgeClasses = (status: string) => {
  const norm = status.trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (
    norm === 'in transit' ||
    norm === 'ongoing' ||
    norm === 'en route' ||
    norm === 'active' ||
    norm === 'started' ||
    norm === 'dispatched' ||
    norm === 'running' ||
    norm === 'live'
  ) {
    return {
      pill: 'bg-status-transit-bg text-status-transit-text',
      dot: 'bg-status-transit-text',
    };
  }
  if (norm === 'assigned' || norm === 'confirmed' || norm === 'accepted') {
    return {
      pill: 'bg-status-assigned-bg text-status-assigned-text',
      dot: 'bg-status-assigned-text',
    };
  }
  if (norm === 'quoted' || norm === 'pending' || norm === 'loading' || norm === 'unloading') {
    return {
      pill: 'bg-status-quoted-bg text-status-quoted-text',
      dot: 'bg-status-quoted-text',
    };
  }
  if (norm === 'new') {
    return {
      pill: 'bg-status-new-bg text-status-new-text',
      dot: 'bg-status-new-text',
    };
  }
  if (norm === 'delivered' || norm === 'completed' || norm === 'complete') {
    return {
      pill: 'bg-status-delivered-bg text-status-delivered-text',
      dot: 'bg-status-delivered-text',
    };
  }
  if (norm === 'cancelled' || norm === 'canceled' || norm === 'rejected' || norm === 'blocked') {
    return {
      pill: 'bg-light-error-container text-light-on-error-container',
      dot: 'bg-light-on-error-container',
    };
  }
  return {
    pill: 'bg-light-surface-container-low text-light-on-surface-variant',
    dot: 'bg-light-on-surface-variant',
  };
};

const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const badge = getStatusBadgeClasses(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full font-body text-label-sm whitespace-nowrap ${badge.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};

const getActivityBadgeStyle = (category: DashboardActivityCategory) => {
  switch (category) {
    case 'customer_registered':
      return {
        icon: 'person_add',
        iconBox: 'bg-status-new-bg text-status-new-text',
        tag: 'Customer',
      };
    case 'driver_registered':
      return {
        icon: 'local_shipping',
        iconBox: 'bg-brand-mint text-on-brand-mint',
        tag: 'Driver',
      };
    case 'customer_blocked':
    case 'driver_blocked':
      return {
        icon: 'block',
        iconBox: 'bg-light-error-container text-light-on-error-container',
        tag: 'Account Blocked',
      };
    case 'customer_unblocked':
    case 'driver_unblocked':
      return {
        icon: 'check_circle',
        iconBox: 'bg-status-delivered-bg text-status-delivered-text',
        tag: 'Account Unblocked',
      };
    case 'new_booking':
      return {
        icon: 'receipt_long',
        iconBox: 'bg-status-assigned-bg text-status-assigned-text',
        tag: 'New Booking',
      };
    case 'booking_status_updated':
      return {
        icon: 'sync_alt',
        iconBox: 'bg-status-transit-bg text-status-transit-text',
        tag: 'Booking Update',
      };
    default:
      return {
        icon: 'notifications',
        iconBox: 'bg-light-surface-container-low text-light-on-surface-variant',
        tag: 'Activity',
      };
  }
};

const EMPTY_SNAPSHOT: DashboardSnapshotState = {
  customerDocs: [],
  driverDocs: [],
  userDocs: [],
  bookingDocs: [],
  tripDocs: [],
  activityDocs: [],
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBackToWebsite }) => {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('tb_admin_auth') === 'true';
  });

  // Dashboard Navigation State
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mapCommissionMenuOpen, setMapCommissionMenuOpen] = useState<boolean>(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [tripsBookingsSubView, setTripsBookingsSubView] =
    useState<TripsBookingsSubView>('bookings');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [territoryPrefill, setTerritoryPrefill] = useState<LocationSelection | null>(null);

  const [territoryState, setTerritoryState] = useState<TerritoryCommissionSnapshot>(() => ({
    locations: [],
    serviceAreas: [],
    areaCommissions: [],
    distanceSlabs: INITIAL_DEFAULT_SLABS.map((s, idx) => ({
      ...s,
      id: `default-slab-${idx}`,
      createdAtMs: 0,
      updatedAtMs: 0,
    })),
    commissionReports: [],
    settings: DEFAULT_LOCATION_COMMISSION_SETTINGS,
    loading: true,
    error: null,
  }));

  const [rentState, setRentState] = useState<RentManagementSnapshot>(() => ({
    areaRents: [],
    routeRents: [],
    loading: true,
    error: null,
  }));

  // Live Date & Firebase Snapshot State
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [todayKolkataKey, setTodayKolkataKey] = useState<string>(() => getKolkataDateKey());
  const [syncVersion, setSyncVersion] = useState(0);
  const [rawSnapshot, setRawSnapshot] = useState<DashboardSnapshotState>(EMPTY_SNAPSHOT);
  const [demoPreviewEnabled, setDemoPreviewEnabled] = useState(true);
  const [syncMeta, setSyncMeta] = useState<{
    loading: boolean;
    error: string | null;
    lastSyncedAt: number | null;
  }>({
    loading: true,
    error: null,
    lastSyncedAt: null,
  });

  // Automatically roll over today's date when midnight passes (including Asia/Kolkata IST)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const nextKey = getLocalDateKey();
      setTodayKey((prev) => (prev === nextKey ? prev : nextKey));
      const nextKolkataKey = getKolkataDateKey();
      setTodayKolkataKey((prev) => (prev === nextKolkataKey ? prev : nextKolkataKey));
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  // Real-time Firebase Firestore subscription
  useEffect(() => {
    if (!isAuthenticated) return;
    const unsubscribe = subscribeToDashboardData((raw, meta) => {
      setRawSnapshot(raw);
      setSyncMeta(meta);
    });
    const unsubscribeTerritory = subscribeToTerritoryAndCommission((snap) => {
      setTerritoryState(snap);
    });
    const unsubscribeRent = subscribeToRentManagement((snap) => {
      setRentState(snap);
    });
    return () => {
      unsubscribe();
      unsubscribeTerritory();
      unsubscribeRent();
    };
  }, [isAuthenticated, syncVersion]);

  const hasLiveFirebaseRecords = useMemo(
    () =>
      rawSnapshot.customerDocs.length > 0 ||
      rawSnapshot.driverDocs.length > 0 ||
      rawSnapshot.userDocs.length > 0 ||
      rawSnapshot.bookingDocs.length > 0 ||
      rawSnapshot.tripDocs.length > 0 ||
      rawSnapshot.activityDocs.length > 0,
    [rawSnapshot]
  );

  const isUsingDemoPreview =
    !syncMeta.loading && !hasLiveFirebaseRecords && demoPreviewEnabled;

  const effectiveSnapshot = useMemo(
    () =>
      isUsingDemoPreview
        ? createAdminDemoSnapshot(todayKolkataKey)
        : rawSnapshot,
    [isUsingDemoPreview, todayKolkataKey, rawSnapshot]
  );

  const overview = useMemo(
    () =>
      computeDashboardOverview(
        effectiveSnapshot,
        isUsingDemoPreview ? todayKolkataKey : todayKey,
        {
          ...syncMeta,
          isFirebaseReady: true,
        }
      ),
    [effectiveSnapshot, isUsingDemoPreview, todayKolkataKey, todayKey, syncMeta]
  );

  const driverKycList = useMemo(
    () => buildDriverKycList(effectiveSnapshot),
    [effectiveSnapshot]
  );
  const customerList = useMemo(
    () => buildCustomerList(effectiveSnapshot),
    [effectiveSnapshot]
  );
  const todaysDailyBookings = useMemo(
    () => buildTodaysBookings(effectiveSnapshot, todayKolkataKey),
    [effectiveSnapshot, todayKolkataKey]
  );
  const todaysDailyTrips = useMemo(
    () => buildTodaysTrips(effectiveSnapshot, todayKolkataKey),
    [effectiveSnapshot, todayKolkataKey]
  );

  const handleRefresh = () => {
    setSyncMeta((prev) => ({ ...prev, loading: true, error: null }));
    setTodayKey(getLocalDateKey());
    setTodayKolkataKey(getKolkataDateKey());
    setSyncVersion((v) => v + 1);
  };

  const handleLogout = () => {
    localStorage.removeItem('tb_admin_auth');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return (
      <AdminLoginView
        onSuccessLogin={() => {
          localStorage.setItem('tb_admin_auth', 'true');
          setIsAuthenticated(true);
        }}
        onBackToWebsite={onBackToWebsite}
      />
    );
  }

  const formattedTodayLabel = formatTodayDisplay(todayKey);

  const headerMeta: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Dashboard Overview',
      subtitle: 'Real-time overview of customers, drivers, active trips, and bookings',
    },
    'driver-kyc': {
      title: 'Driver KYC',
      subtitle: 'Manage registered drivers, KYC verification statuses, and driver accounts',
    },
    customers: {
      title: 'Customers',
      subtitle: 'Manage registered customers, account statuses, and access controls',
    },
    'trips-bookings': {
      title: 'Trips & Bookings',
      subtitle: "Daily view of today's customer bookings and trips (Asia/Kolkata)",
    },
    locations: {
      title: 'Locations',
      subtitle: 'Manage India geographical hierarchy (State, District, Taluka, Village & coordinates)',
    },
    'service-areas': {
      title: 'Service Areas',
      subtitle: 'Define straight-line KM radius service zones directly on the interactive India map',
    },
    'rent-management': {
      title: 'Rent Management',
      subtitle: 'Configure fixed Rent Amounts for radius-based Areas & cross-area routes integrated with commission rules',
    },
    'area-commission': {
      title: 'Area Commission',
      subtitle: 'Configure priority commission percentages per State, District, Taluka, or Village',
    },
    'distance-slabs': {
      title: 'Distance Slabs',
      subtitle: 'Configure road-distance commission slabs starting from 3% with unlimited range above 1000 KM',
    },
    'commission-reports': {
      title: 'Commission Reports',
      subtitle: 'Total, area-wise, distance-wise & date-wise commission analytics and ledger records',
    },
    'location-commission-settings': {
      title: 'Settings',
      subtitle: 'Global defaults for radius, minimum commission, priority mode, and road routing',
    },
  };

  const isTerritoryTab =
    activeTab === 'locations' ||
    activeTab === 'service-areas' ||
    activeTab === 'rent-management' ||
    activeTab === 'area-commission' ||
    activeTab === 'distance-slabs' ||
    activeTab === 'commission-reports' ||
    activeTab === 'location-commission-settings';

  const selectAdminTab = (tab: AdminTab, prefill?: LocationSelection | null) => {
    setActiveTab(tab);
    if (
      tab === 'locations' ||
      tab === 'service-areas' ||
      tab === 'rent-management' ||
      tab === 'area-commission' ||
      tab === 'distance-slabs' ||
      tab === 'commission-reports' ||
      tab === 'location-commission-settings'
    ) {
      setMapCommissionMenuOpen(true);
    }
    setSelectedDriverId(null);
    setSelectedCustomerId(null);
    if (prefill !== undefined) {
      setTerritoryPrefill(prefill);
    }
    setMobileSidebarOpen(false);
  };

  return (
    <div className="admin-desk-root bg-light-surface text-light-on-surface font-body antialiased min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Drawer Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-brand-navy/60 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Charcoal Slate Sidebar (Fixed on Desktop, Slide-Over Drawer on Mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[276px] max-w-[85vw] max-h-[100dvh] lg:w-64 shrink-0 bg-brand-navy text-on-brand-navy p-gutter-md flex flex-col justify-between gap-gutter-md transition-transform duration-200 ease-out overflow-y-auto ${
          mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-12 h-12 rounded-[16px] bg-white p-0.5 border border-slate-200/90 flex items-center justify-center shadow-lg shrink-0 overflow-hidden">
                <img
                  src="/transport-king-logo.jpg"
                  alt="TK Transport King"
                  className="w-full h-full object-contain rounded-[13px] select-none"
                />
              </div>

              <div className="min-w-0">
                <span className="font-black text-lg tracking-tight leading-tight text-white whitespace-nowrap block">
                  Transport <span className="text-emerald-400">King</span>
                </span>
                <p className="text-[10.5px] text-slate-300 font-bold tracking-tight leading-tight truncate mt-0.5">
                  We Drive Your Trust
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden w-7 h-7 rounded bg-brand-navy-hover text-on-brand-navy hover:bg-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md">close</span>
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <span className="px-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-inverse-on-surface">
              CONTROL TOWER
            </span>
            <nav aria-label="Operations navigation" className="flex flex-col gap-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('overview');
                  setSelectedDriverId(null);
                  setSelectedCustomerId(null);
                  setMobileSidebarOpen(false);
                }}
                aria-current={activeTab === 'overview' ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-md transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'text-light-inverse-on-surface hover:bg-brand-navy-hover'
                }`}
              >
                <span className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                    dashboard
                  </span>
                  <span className="font-body text-label-lg truncate">Dashboard Overview</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('driver-kyc');
                  setSelectedDriverId(null);
                  setSelectedCustomerId(null);
                  setMobileSidebarOpen(false);
                }}
                aria-current={activeTab === 'driver-kyc' ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-md transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'driver-kyc'
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'text-light-inverse-on-surface hover:bg-brand-navy-hover'
                }`}
              >
                <span className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                    badge
                  </span>
                  <span className="font-body text-label-lg truncate">Driver KYC</span>
                </span>
                <span
                  className={`px-gutter-sm py-0.5 rounded-full font-body text-label-sm tabular-nums ${
                    activeTab === 'driver-kyc'
                      ? 'bg-brand-navy text-on-brand-navy'
                      : 'bg-brand-navy-hover text-light-inverse-on-surface'
                  }`}
                >
                  {driverKycList.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('customers');
                  setSelectedDriverId(null);
                  setSelectedCustomerId(null);
                  setMobileSidebarOpen(false);
                }}
                aria-current={activeTab === 'customers' ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-md transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'customers'
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'text-light-inverse-on-surface hover:bg-brand-navy-hover'
                }`}
              >
                <span className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                    group
                  </span>
                  <span className="font-body text-label-lg truncate">Customers</span>
                </span>
                <span
                  className={`px-gutter-sm py-0.5 rounded-full font-body text-label-sm tabular-nums ${
                    activeTab === 'customers'
                      ? 'bg-brand-navy text-on-brand-navy'
                      : 'bg-brand-navy-hover text-light-inverse-on-surface'
                  }`}
                >
                  {customerList.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('trips-bookings');
                  setSelectedDriverId(null);
                  setSelectedCustomerId(null);
                  setMobileSidebarOpen(false);
                }}
                aria-current={activeTab === 'trips-bookings' ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-md transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'trips-bookings'
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'text-light-inverse-on-surface hover:bg-brand-navy-hover'
                }`}
              >
                <span className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                    route
                  </span>
                  <span className="font-body text-label-lg truncate">Trips &amp; Bookings</span>
                </span>
                <span
                  className={`px-gutter-sm py-0.5 rounded-full font-body text-label-sm tabular-nums ${
                    activeTab === 'trips-bookings'
                      ? 'bg-brand-navy text-on-brand-navy'
                      : 'bg-brand-navy-hover text-light-inverse-on-surface'
                  }`}
                >
                  {todaysDailyBookings.length + todaysDailyTrips.length}
                </span>
              </button>
            </nav>
          </div>

          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-brand-navy-hover">
            <button
              type="button"
              onClick={() => setMapCommissionMenuOpen((prev) => !prev)}
              aria-expanded={mapCommissionMenuOpen}
              aria-controls="map-commission-submenu"
              className={`w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-md transition-colors duration-state-change cursor-pointer ${
                isTerritoryTab
                  ? 'bg-brand-navy-hover text-on-brand-navy border border-slate-700/80 shadow-xs'
                  : 'text-light-inverse-on-surface hover:bg-brand-navy-hover border border-transparent'
              }`}
            >
              <span className="flex items-center gap-gutter-sm min-w-0">
                <span
                  className={`material-symbols-outlined text-title-md shrink-0 ${
                    isTerritoryTab ? 'text-emerald-400' : ''
                  }`}
                  aria-hidden="true"
                >
                  public
                </span>
                <span className="font-body text-label-lg truncate">Map &amp; Commission</span>
              </span>
              <span
                className={`material-symbols-outlined text-title-md shrink-0 transition-transform duration-200 ${
                  mapCommissionMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              >
                expand_more
              </span>
            </button>

            {mapCommissionMenuOpen && (
              <nav
                id="map-commission-submenu"
                aria-label="India map, service area and commission navigation"
                className="ml-3 pl-2.5 border-l border-slate-700/80 flex flex-col gap-1 pt-1"
              >
                {(
                  [
                    { id: 'locations', label: 'Locations', icon: 'location_city', count: territoryState.locations.length },
                    { id: 'service-areas', label: 'Service Areas', icon: 'radar', count: territoryState.serviceAreas.length },
                    { id: 'rent-management', label: 'Rent Management', icon: 'payments', count: rentState.areaRents.length },
                    { id: 'area-commission', label: 'Area Commission', icon: 'percent', count: territoryState.areaCommissions.length },
                    { id: 'distance-slabs', label: 'Distance Slabs', icon: 'straighten', count: territoryState.distanceSlabs.length },
                    { id: 'commission-reports', label: 'Reports', icon: 'analytics', count: territoryState.commissionReports.length },
                    { id: 'location-commission-settings', label: 'Settings', icon: 'tune' },
                  ] as Array<{ id: AdminTab; label: string; icon: string; count?: number }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.label}
                    onClick={() => selectAdminTab(item.id)}
                    aria-current={activeTab === item.id ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-md transition-colors duration-state-change cursor-pointer ${
                      activeTab === item.id
                        ? 'bg-light-primary text-light-on-primary shadow-sm'
                        : 'text-light-inverse-on-surface hover:bg-brand-navy-hover'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="material-symbols-outlined !text-[17px] shrink-0" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="font-body text-[12.5px] font-semibold truncate">
                        {item.label}
                      </span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span
                        className={`px-gutter-sm py-0.5 rounded-full font-body text-label-sm tabular-nums shrink-0 ${
                          activeTab === item.id
                            ? 'bg-brand-navy text-on-brand-navy'
                            : 'bg-brand-navy-hover text-light-inverse-on-surface'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-sm border-t border-brand-navy-hover pt-gutter-md">
          <div className="flex items-center gap-gutter-sm px-gutter-xs">
            <span className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary font-body text-label-sm flex items-center justify-center shrink-0">
              AD
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-body text-label-lg text-on-brand-navy">Admin Desk</span>
              <span className="font-body text-body-sm text-light-inverse-on-surface">Control Tower</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileSidebarOpen(false);
              onBackToWebsite();
            }}
            className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-md bg-brand-navy-hover text-on-brand-navy hover:bg-light-primary transition-colors duration-state-change text-left cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-body text-label-lg">Public Site</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileSidebarOpen(false);
              handleLogout();
            }}
            className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-md text-light-inverse-on-surface hover:bg-brand-navy-hover transition-colors duration-state-change text-left cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
            <span className="font-body text-label-lg">Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 w-full flex flex-col lg:pl-64 overflow-x-hidden">
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-3.5 sm:px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm sm:gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-sm w-full">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <div className="flex items-center gap-gutter-sm flex-wrap">
                <h1 className="font-headline text-[18px] min-[375px]:text-[20px] leading-tight sm:text-headline-lg text-light-on-surface">
                  {headerMeta[activeTab].title}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-light-primary" aria-hidden="true" />
                  <span>Control Tower Live</span>
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant leading-snug">
                {headerMeta[activeTab].subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden mt-0.5 w-9 h-9 rounded-md bg-brand-navy text-on-brand-navy flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-headline-md">menu</span>
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-3.5 sm:p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md lg:gap-gutter-lg">
          {!isTerritoryTab && !syncMeta.loading && !hasLiveFirebaseRecords && (
            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-3.5 sm:px-gutter-md py-3 sm:py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-gutter-sm shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full bg-status-quoted-bg text-status-quoted-text font-body text-label-sm shrink-0 w-fit">
                  {isUsingDemoPreview ? 'Demo Preview (Local Only)' : 'Live Mode (Empty)'}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant leading-snug">
                  {isUsingDemoPreview
                    ? 'Showing local preview records to inspect columns & fields. Nothing has been written to the database.'
                    : 'No records exist in the database yet. Showing live empty states.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDriverId(null);
                  setSelectedCustomerId(null);
                  setDemoPreviewEnabled((v) => !v);
                }}
                className="w-full sm:w-auto px-gutter-sm py-1.5 sm:py-1 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-label-sm hover:border-light-primary transition-colors cursor-pointer shrink-0 text-center"
              >
                {isUsingDemoPreview ? 'View Empty Live State' : 'Show Demo Preview'}
              </button>
            </div>
          )}

          {activeTab === 'driver-kyc' && (
            <DriverKycSection
              drivers={driverKycList}
              loading={syncMeta.loading}
              error={syncMeta.error}
              onRetrySync={handleRefresh}
              selectedDriverId={selectedDriverId}
              onSelectDriver={setSelectedDriverId}
            />
          )}

          {activeTab === 'customers' && (
            <CustomerManagementSection
              customers={customerList}
              loading={syncMeta.loading}
              error={syncMeta.error}
              onRetrySync={handleRefresh}
              selectedCustomerId={selectedCustomerId}
              onSelectCustomer={setSelectedCustomerId}
            />
          )}

          {activeTab === 'trips-bookings' && (
            <TripsBookingsSection
              subView={tripsBookingsSubView}
              onChangeSubView={setTripsBookingsSubView}
              bookings={todaysDailyBookings}
              trips={todaysDailyTrips}
              todayKolkataKey={todayKolkataKey}
              loading={syncMeta.loading}
              error={syncMeta.error}
              onRetrySync={handleRefresh}
            />
          )}

          {isTerritoryTab && territoryState.error && (
            <div
              role="alert"
              className="rounded-lg border border-light-outline-variant bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm"
            >
              <span className="break-words">{territoryState.error}</span>
              <button
                type="button"
                onClick={handleRefresh}
                className="px-gutter-sm py-1 rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === 'locations' && (
            <LocationManagementSection
              locations={territoryState.locations}
              loading={territoryState.loading}
              prefillSelection={territoryPrefill}
            />
          )}

          {activeTab === 'service-areas' && (
            <ServiceAreaManagementSection
              serviceAreas={territoryState.serviceAreas}
              locations={territoryState.locations}
              defaultRadiusKm={territoryState.settings.defaultRadiusKm}
              loading={territoryState.loading}
              prefillSelection={territoryPrefill}
            />
          )}

          {activeTab === 'rent-management' && (
            <>
              {rentState.error && (
                <div
                  role="alert"
                  className="rounded-lg border border-light-outline-variant bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm"
                >
                  <span className="break-words">{rentState.error}</span>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="px-gutter-sm py-1 rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}
              <RadiusRentManagementSection
                serviceAreas={territoryState.serviceAreas}
                areaRents={rentState.areaRents}
                routeRents={rentState.routeRents}
                locations={territoryState.locations}
                distanceSlabs={territoryState.distanceSlabs}
                areaCommissions={territoryState.areaCommissions}
                enableAreaWisePriority={territoryState.settings.enableAreaWisePriority}
                preferLiveRoadRouting={territoryState.settings.preferLiveRoadRouting}
                loading={territoryState.loading || rentState.loading}
                onNavigateToServiceAreas={() => selectAdminTab('service-areas')}
              />
            </>
          )}

          {activeTab === 'area-commission' && (
            <AreaCommissionSection
              areaCommissions={territoryState.areaCommissions}
              locations={territoryState.locations}
              loading={territoryState.loading}
              prefillSelection={territoryPrefill}
            />
          )}

          {activeTab === 'distance-slabs' && (
            <DistanceSlabSection
              distanceSlabs={territoryState.distanceSlabs}
              areaCommissions={territoryState.areaCommissions}
              locations={territoryState.locations}
              enableAreaWisePriority={territoryState.settings.enableAreaWisePriority}
              preferLiveRoadRouting={territoryState.settings.preferLiveRoadRouting}
              loading={territoryState.loading}
            />
          )}

          {activeTab === 'commission-reports' && (
            <CommissionReportsSection
              reports={territoryState.commissionReports}
              loading={territoryState.loading}
              onNavigateCalculator={() => selectAdminTab('distance-slabs')}
            />
          )}

          {activeTab === 'location-commission-settings' && (
            <LocationCommissionSettingsSection settings={territoryState.settings} />
          )}

          {activeTab === 'overview' && (
            <>
              {overview.error && (
            <div
              role="alert"
              className="rounded-lg border border-light-outline-variant bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  warning
                </span>
                <span className="break-words">{overview.error}</span>
              </span>
              <button
                type="button"
                onClick={handleRefresh}
                className="px-gutter-sm py-1 rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* =================================================================
              A. FOUR STATISTICS CARDS (LIVE FIREBASE METRICS)
              ================================================================= */}
          <section
            aria-label="Dashboard overview statistics"
            className="grid grid-cols-1 min-[360px]:grid-cols-2 xl:grid-cols-4 gap-gutter-sm sm:gap-gutter-md items-stretch"
          >
            {/* 1. Total Customers */}
            <article className="bg-gradient-to-br from-brand-navy to-light-primary text-on-brand-navy rounded-lg p-3 sm:p-gutter-md shadow-md flex flex-col justify-between gap-gutter-sm h-full">
              <div className="flex items-start justify-between gap-gutter-xs sm:gap-gutter-sm">
                <span className="font-body text-[11.5px] sm:text-body-sm text-brand-mint">
                  Total Customers
                </span>
                <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-light-surface-container-lowest text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    group
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-display text-[20px] min-[414px]:text-[22px] leading-tight sm:text-display-lg-mobile lg:text-display-lg text-on-brand-navy tabular-nums break-words">
                  {overview.loading ? '—' : overview.totalCustomers.toLocaleString('en-IN')}
                </span>
                <span className="font-body text-[10.5px] sm:text-label-sm text-brand-mint">
                  Registered customer accounts
                </span>
              </div>
            </article>

            {/* 2. Total Drivers */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 sm:p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm h-full">
              <div className="flex items-start justify-between gap-gutter-xs sm:gap-gutter-sm">
                <span className="font-body text-[11.5px] sm:text-body-sm text-light-on-surface-variant">
                  Total Drivers
                </span>
                <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-brand-mint text-on-brand-mint flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    local_shipping
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-display text-[20px] min-[414px]:text-[22px] leading-tight sm:text-display-lg-mobile lg:text-display-lg text-light-on-surface tabular-nums">
                  {overview.loading ? '—' : overview.totalDrivers.toLocaleString('en-IN')}
                </span>
                <span className="inline-flex items-center gap-1 font-body text-[10.5px] sm:text-label-sm text-light-primary leading-tight">
                  <span className="material-symbols-outlined text-body-md shrink-0" aria-hidden="true">
                    verified_user
                  </span>
                  <span>Registered driver accounts</span>
                </span>
              </div>
            </article>

            {/* 3. Today's Active Trips */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 sm:p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm h-full">
              <div className="flex items-start justify-between gap-gutter-xs sm:gap-gutter-sm">
                <span className="font-body text-[11.5px] sm:text-body-sm text-light-on-surface-variant">
                  Today&apos;s Active Trips
                </span>
                <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-brand-mint text-on-brand-mint flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    route
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-display text-[20px] min-[414px]:text-[22px] leading-tight sm:text-display-lg-mobile lg:text-display-lg text-light-on-surface tabular-nums">
                  {overview.loading ? '—' : overview.todaysActiveTripsCount.toLocaleString('en-IN')}
                </span>
                <span className="font-body text-[10.5px] sm:text-label-sm text-light-primary">
                  Active on {formattedTodayLabel}
                </span>
              </div>
            </article>

            {/* 4. Blocked Accounts */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 sm:p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm h-full">
              <div className="flex items-start justify-between gap-gutter-xs sm:gap-gutter-sm">
                <span className="font-body text-[11.5px] sm:text-body-sm text-light-on-surface-variant">
                  Blocked Accounts
                </span>
                <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-brand-navy text-on-brand-navy flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    block
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-display text-[20px] min-[414px]:text-[22px] leading-tight sm:text-display-lg-mobile lg:text-display-lg text-light-on-surface tabular-nums">
                  {overview.loading ? '—' : overview.blockedAccountsCount.toLocaleString('en-IN')}
                </span>
                <span className="font-body text-[10.5px] sm:text-label-sm text-light-on-surface-variant tabular-nums">
                  {overview.blockedCustomersCount} customers + {overview.blockedDriversCount} drivers
                </span>
              </div>
            </article>
          </section>

          {/* =================================================================
              B1. RECENT BOOKINGS (LATEST 5)
              ================================================================= */}
          <section
            aria-label="Recent bookings"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col"
          >
            <header className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Recent Bookings
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Latest 5 recorded bookings
                </p>
              </div>
              <span className="px-gutter-sm py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm tabular-nums shrink-0">
                {overview.recentBookings.length} Latest
              </span>
            </header>

            {/* Bookings Table (All Viewports with Horizontal Scroll on Narrow Screens) */}
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[720px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Booking ID
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Customer
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Driver
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Pickup
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Destination
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {overview.loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                      >
                        Loading bookings...
                      </td>
                    </tr>
                  ) : overview.recentBookings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                      >
                        No bookings found yet.
                      </td>
                    </tr>
                  ) : (
                    overview.recentBookings.map((b) => (
                      <tr
                        key={b.id}
                        className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                      >
                        <td className="px-gutter-md py-gutter-sm align-middle whitespace-nowrap">
                          <span className="px-1.5 py-0.5 rounded bg-brand-mint text-on-brand-mint font-mono text-mono-sm tabular-nums">
                            {b.bookingId}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle font-body text-label-lg text-light-on-surface whitespace-nowrap">
                          {b.customer}
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle font-body text-body-sm text-light-primary font-semibold whitespace-nowrap">
                          {b.driver}
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap">
                          {cleanCity(b.pickup)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap">
                          {cleanCity(b.destination)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle whitespace-nowrap">
                          <StatusPill status={b.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* =================================================================
              B2. TODAY'S TRIPS (CURRENT DATE ACTIVE TRIPS ONLY)
              ================================================================= */}
          <section
            aria-label="Today's active trips"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col"
          >
            <header className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Today&apos;s Trips
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Only trips active on {formattedTodayLabel} (excludes completed, cancelled &amp; previous dates)
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full bg-status-transit-bg text-status-transit-text font-body text-label-sm tabular-nums shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-status-transit-text" aria-hidden="true" />
                <span>{overview.todaysTrips.length} Active Today</span>
              </span>
            </header>

            {/* Today's Trips Table (All Viewports with Horizontal Scroll on Narrow Screens) */}
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[720px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Trip ID
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Driver Name
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Truck Number
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Pickup Location
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Destination
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                      Trip Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {overview.loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                      >
                        Loading today&apos;s active trips...
                      </td>
                    </tr>
                  ) : overview.todaysTrips.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                      >
                        No active trips scheduled for {formattedTodayLabel}.
                      </td>
                    </tr>
                  ) : (
                    overview.todaysTrips.map((t) => (
                      <tr
                        key={t.id}
                        className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                      >
                        <td className="px-gutter-md py-gutter-sm align-middle whitespace-nowrap">
                          <span className="px-1.5 py-0.5 rounded bg-brand-mint text-on-brand-mint font-mono text-mono-sm tabular-nums">
                            {t.tripId}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle font-body text-label-lg text-light-on-surface whitespace-nowrap">
                          {t.driverName}
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle font-mono text-mono-sm text-light-primary whitespace-nowrap">
                          {t.truckNumber}
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap">
                          {cleanCity(t.pickupLocation)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap">
                          {cleanCity(t.destination)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm align-middle whitespace-nowrap">
                          <StatusPill status={t.tripStatus} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* =================================================================
              B3. RECENT ACTIVITIES
              ================================================================= */}
          <section
            aria-label="Recent activities"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col"
          >
            <header className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Recent Activities
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Customer &amp; driver registrations, account blocks/unblocks, and booking updates
                </p>
              </div>
              <span className="px-gutter-sm py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm tabular-nums shrink-0">
                {overview.recentActivities.length} Events
              </span>
            </header>

            {overview.loading ? (
              <div className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant">
                Loading recent activities...
              </div>
            ) : overview.recentActivities.length === 0 ? (
              <div className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant">
                No recent activities recorded yet.
              </div>
            ) : (
              <div className="w-full overflow-x-auto">
                <ul className="min-w-[680px] divide-y divide-light-outline-variant">
                  {overview.recentActivities.map((activity) => {
                    const style = getActivityBadgeStyle(activity.category);
                    return (
                      <li
                        key={activity.id}
                        className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low transition-colors duration-state-change"
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <span
                            className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${style.iconBox}`}
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              {style.icon}
                            </span>
                          </span>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <span className="font-body text-label-lg text-light-on-surface">
                                {activity.title}
                              </span>
                              <span className="px-gutter-xs py-0.5 rounded bg-light-surface-container-low text-light-on-surface-variant font-body text-label-sm">
                                {style.tag}
                              </span>
                            </div>
                            <span className="font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                              {activity.description}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0 text-right whitespace-nowrap">
                          {formatActivityTimestamp(activity.timestampMs)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
};
