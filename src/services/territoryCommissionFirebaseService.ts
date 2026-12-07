import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';
import {
  INITIAL_DEFAULT_SLABS,
  sortDistanceSlabs,
} from './commissionEngine';
import type {
  AreaCommissionRecord,
  CommissionReportRecord,
  DistanceSlabRecord,
  LocationCommissionSettings,
  ManagedLocationRecord,
  RuleActiveStatus,
  ServiceAreaRecord,
} from '../types';

export const DEFAULT_LOCATION_COMMISSION_SETTINGS: LocationCommissionSettings = {
  defaultRadiusKm: 50,
  minimumCommissionPercent: 3,
  enableAreaWisePriority: true,
  preferLiveRoadRouting: true,
  autoRecordCalculations: true,
  updatedAtMs: 0,
};

export interface TerritoryCommissionSnapshot {
  locations: ManagedLocationRecord[];
  serviceAreas: ServiceAreaRecord[];
  areaCommissions: AreaCommissionRecord[];
  distanceSlabs: DistanceSlabRecord[];
  commissionReports: CommissionReportRecord[];
  settings: LocationCommissionSettings;
  loading: boolean;
  error: string | null;
}

const toMs = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: unknown }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

const asStr = (val: unknown, fallback = ''): string =>
  typeof val === 'string' ? val.trim() : fallback;

const asNum = (val: unknown, fallback: number): number => {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
};

const asStatus = (val: unknown): RuleActiveStatus =>
  String(val).toLowerCase() === 'inactive' ? 'Inactive' : 'Active';

const requireDb = () => {
  const db = getFirestoreDb();
  if (!db || !isFirebaseConfigured()) {
    throw new Error('Database service is not configured. Check your existing project environment configuration.');
  }
  return db;
};

const getLocalDateKey = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

let slabsSeedAttempted = false;

const seedDefaultSlabsIfEmpty = async () => {
  if (slabsSeedAttempted) return;
  slabsSeedAttempted = true;
  try {
    const db = requireDb();
    const batch = writeBatch(db);
    const now = Date.now();
    for (const slab of INITIAL_DEFAULT_SLABS) {
      const ref = doc(collection(db, 'distance_slabs'));
      batch.set(ref, {
        ...slab,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdAtMs: now,
        updatedAtMs: now,
      });
    }
    await batch.commit();
  } catch {
    // Allow fallback default slabs in UI if Firestore write rules restrict automatic seeding
    slabsSeedAttempted = false;
  }
};

export const subscribeToTerritoryAndCommission = (
  onUpdate: (snapshot: TerritoryCommissionSnapshot) => void
): Unsubscribe => {
  const db = getFirestoreDb();
  const defaultSlabRecords: DistanceSlabRecord[] = INITIAL_DEFAULT_SLABS.map((s, idx) => ({
    ...s,
    id: `default-slab-${idx}`,
    createdAtMs: 0,
    updatedAtMs: 0,
  }));

  if (!db || !isFirebaseConfigured()) {
    onUpdate({
      locations: [],
      serviceAreas: [],
      areaCommissions: [],
      distanceSlabs: defaultSlabRecords,
      commissionReports: [],
      settings: DEFAULT_LOCATION_COMMISSION_SETTINGS,
      loading: false,
      error: 'Database service is not configured. Please verify your environment configuration.',
    });
    return () => {};
  }

  const state: TerritoryCommissionSnapshot = {
    locations: [],
    serviceAreas: [],
    areaCommissions: [],
    distanceSlabs: defaultSlabRecords,
    commissionReports: [],
    settings: DEFAULT_LOCATION_COMMISSION_SETTINGS,
    loading: true,
    error: null,
  };

  const loaded = {
    locations: false,
    serviceAreas: false,
    areaCommissions: false,
    distanceSlabs: false,
    commissionReports: false,
    settings: false,
  };

  const errors: Partial<Record<keyof typeof loaded, string>> = {};

  const emit = () => {
    const allLoaded = Object.values(loaded).every(Boolean);
    const firstError = Object.values(errors).find((v): v is string => Boolean(v)) ?? null;
    onUpdate({
      ...state,
      loading: !allLoaded,
      error: firstError,
    });
  };

  const unsubLocations = onSnapshot(
    collection(db, 'admin_locations'),
    (snap) => {
      state.locations = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            level: (asStr(data.level, 'district') as ManagedLocationRecord['level']),
            country: 'India' as const,
            state: asStr(data.state),
            district: asStr(data.district),
            taluka: asStr(data.taluka),
            village: asStr(data.village),
            pincode: asStr(data.pincode),
            latitude: typeof data.latitude === 'number' ? data.latitude : null,
            longitude: typeof data.longitude === 'number' ? data.longitude : null,
            status: asStatus(data.status),
            createdAtMs: toMs(data.createdAt) || asNum(data.createdAtMs, 0),
            updatedAtMs: toMs(data.updatedAt) || asNum(data.updatedAtMs, 0),
          };
        })
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      delete errors.locations;
      loaded.locations = true;
      emit();
    },
    (err) => {
      loaded.locations = true;
      errors.locations = err?.message || 'Unable to sync locations.';
      emit();
    }
  );

  const unsubServiceAreas = onSnapshot(
    collection(db, 'service_areas'),
    (snap) => {
      state.serviceAreas = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            name: asStr(data.name, 'Service Area'),
            state: asStr(data.state),
            district: asStr(data.district),
            taluka: asStr(data.taluka),
            village: asStr(data.village),
            latitude: asNum(data.latitude, 22.5937),
            longitude: asNum(data.longitude, 78.9629),
            radiusKm: asNum(data.radiusKm, 50),
            status: asStatus(data.status),
            notes: asStr(data.notes),
            createdAtMs: toMs(data.createdAt) || asNum(data.createdAtMs, 0),
            updatedAtMs: toMs(data.updatedAt) || asNum(data.updatedAtMs, 0),
          };
        })
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      delete errors.serviceAreas;
      loaded.serviceAreas = true;
      emit();
    },
    (err) => {
      loaded.serviceAreas = true;
      errors.serviceAreas = err?.message || 'Unable to sync service areas.';
      emit();
    }
  );

  const unsubAreaCommissions = onSnapshot(
    collection(db, 'area_commissions'),
    (snap) => {
      state.areaCommissions = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            level: (asStr(data.level, 'district') as AreaCommissionRecord['level']),
            state: asStr(data.state),
            district: asStr(data.district),
            taluka: asStr(data.taluka),
            village: asStr(data.village),
            commissionPercent: asNum(data.commissionPercent, 3),
            status: asStatus(data.status),
            notes: asStr(data.notes),
            createdAtMs: toMs(data.createdAt) || asNum(data.createdAtMs, 0),
            updatedAtMs: toMs(data.updatedAt) || asNum(data.updatedAtMs, 0),
          };
        })
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      delete errors.areaCommissions;
      loaded.areaCommissions = true;
      emit();
    },
    (err) => {
      loaded.areaCommissions = true;
      errors.areaCommissions = err?.message || 'Unable to sync area commission rules.';
      emit();
    }
  );

  const unsubSlabs = onSnapshot(
    collection(db, 'distance_slabs'),
    (snap) => {
      if (snap.empty) {
        void seedDefaultSlabsIfEmpty();
        state.distanceSlabs = defaultSlabRecords;
      } else {
        state.distanceSlabs = sortDistanceSlabs(
          snap.docs.map((d) => {
            const data = d.data() as Record<string, unknown>;
            const minKm = asNum(data.minKm, 0);
            const maxKm = data.maxKm === null || data.maxKm === undefined ? null : asNum(data.maxKm, minKm);
            return {
              id: d.id,
              label: asStr(data.label, maxKm === null ? `Above ${Math.max(0, minKm - 1)} KM` : `${minKm}–${maxKm} KM`),
              minKm,
              maxKm,
              commissionPercent: asNum(data.commissionPercent, 3),
              status: asStatus(data.status),
              createdAtMs: toMs(data.createdAt) || asNum(data.createdAtMs, 0),
              updatedAtMs: toMs(data.updatedAt) || asNum(data.updatedAtMs, 0),
            };
          })
        );
      }
      delete errors.distanceSlabs;
      loaded.distanceSlabs = true;
      emit();
    },
    (err) => {
      loaded.distanceSlabs = true;
      errors.distanceSlabs = err?.message || 'Unable to sync distance slabs.';
      emit();
    }
  );

  const unsubReports = onSnapshot(
    collection(db, 'commission_records'),
    (snap) => {
      state.commissionReports = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdAtMs = toMs(data.createdAt) || asNum(data.createdAtMs, Date.now());
          return {
            id: d.id,
            bookingRef: asStr(data.bookingRef, 'Booking Calc'),
            bookingDateKey: asStr(data.bookingDateKey, getLocalDateKey()),
            state: asStr(data.state),
            district: asStr(data.district),
            taluka: asStr(data.taluka),
            village: asStr(data.village),
            originLabel: asStr(data.originLabel),
            destinationLabel: asStr(data.destinationLabel),
            bookingAmount: asNum(data.bookingAmount, 0),
            roadDistanceKm: asNum(data.roadDistanceKm, 0),
            distanceSource: (asStr(
              data.distanceSource,
              'OSRM Road Routing'
            ) as CommissionReportRecord['distanceSource']),
            selectedSlabLabel: asStr(data.selectedSlabLabel, '0–25 KM'),
            slabCommissionPercent: asNum(data.slabCommissionPercent, 3),
            areaRuleSummary: asStr(data.areaRuleSummary, 'None'),
            appliedSource:
              data.appliedSource === 'area_specific' ? ('area_specific' as const) : ('distance_slab' as const),
            commissionPercent: asNum(data.commissionPercent, 3),
            commissionAmount: asNum(data.commissionAmount, 0),
            status: data.status === 'Settled' ? ('Settled' as const) : ('Calculated' as const),
            createdAtMs,
            updatedAtMs: toMs(data.updatedAt) || asNum(data.updatedAtMs, createdAtMs),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      delete errors.commissionReports;
      loaded.commissionReports = true;
      emit();
    },
    (err) => {
      loaded.commissionReports = true;
      errors.commissionReports = err?.message || 'Unable to sync commission reports.';
      emit();
    }
  );

  const unsubSettings = onSnapshot(
    doc(db, 'admin_settings', 'location_commission'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Record<string, unknown>;
        state.settings = {
          defaultRadiusKm: asNum(data.defaultRadiusKm, 50),
          minimumCommissionPercent: asNum(data.minimumCommissionPercent, 3),
          enableAreaWisePriority: data.enableAreaWisePriority !== false,
          preferLiveRoadRouting: data.preferLiveRoadRouting !== false,
          autoRecordCalculations: data.autoRecordCalculations !== false,
          updatedAtMs: toMs(data.updatedAt) || asNum(data.updatedAtMs, 0),
        };
      } else {
        state.settings = DEFAULT_LOCATION_COMMISSION_SETTINGS;
      }
      delete errors.settings;
      loaded.settings = true;
      emit();
    },
    (err) => {
      loaded.settings = true;
      errors.settings = err?.message || 'Unable to sync location & commission settings.';
      emit();
    }
  );

  return () => {
    unsubLocations();
    unsubServiceAreas();
    unsubAreaCommissions();
    unsubSlabs();
    unsubReports();
    unsubSettings();
  };
};

// =========================================================================
// LOCATION MANAGEMENT CRUD
// =========================================================================

export const saveManagedLocation = async (
  input: Omit<ManagedLocationRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> => {
  const db = requireDb();
  const now = Date.now();
  await addDoc(collection(db, 'admin_locations'), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdAtMs: now,
    updatedAtMs: now,
  });
};

export const updateManagedLocation = async (
  id: string,
  patch: Partial<Omit<ManagedLocationRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>>
): Promise<void> => {
  const db = requireDb();
  await updateDoc(doc(db, 'admin_locations', id), {
    ...patch,
    updatedAt: serverTimestamp(),
    updatedAtMs: Date.now(),
  });
};

export const deleteManagedLocation = async (id: string): Promise<void> => {
  const db = requireDb();
  await deleteDoc(doc(db, 'admin_locations', id));
};

// =========================================================================
// SERVICE AREA MANAGEMENT CRUD
// =========================================================================

export const saveServiceArea = async (
  input: Omit<ServiceAreaRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> => {
  const db = requireDb();
  const now = Date.now();
  await addDoc(collection(db, 'service_areas'), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdAtMs: now,
    updatedAtMs: now,
  });
};

export const updateServiceArea = async (
  id: string,
  patch: Partial<Omit<ServiceAreaRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>>
): Promise<void> => {
  const db = requireDb();
  await updateDoc(doc(db, 'service_areas', id), {
    ...patch,
    updatedAt: serverTimestamp(),
    updatedAtMs: Date.now(),
  });
};

export const deleteServiceArea = async (id: string): Promise<void> => {
  const db = requireDb();
  await deleteDoc(doc(db, 'service_areas', id));
};

// =========================================================================
// AREA-WISE COMMISSION CRUD
// =========================================================================

export const saveAreaCommissionRule = async (
  input: Omit<AreaCommissionRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> => {
  const db = requireDb();
  const now = Date.now();
  await addDoc(collection(db, 'area_commissions'), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdAtMs: now,
    updatedAtMs: now,
  });
};

export const updateAreaCommissionRule = async (
  id: string,
  patch: Partial<Omit<AreaCommissionRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>>
): Promise<void> => {
  const db = requireDb();
  await updateDoc(doc(db, 'area_commissions', id), {
    ...patch,
    updatedAt: serverTimestamp(),
    updatedAtMs: Date.now(),
  });
};

export const deleteAreaCommissionRule = async (id: string): Promise<void> => {
  const db = requireDb();
  await deleteDoc(doc(db, 'area_commissions', id));
};

// =========================================================================
// DISTANCE SLAB MANAGEMENT CRUD
// =========================================================================

export const saveDistanceSlab = async (
  input: Omit<DistanceSlabRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> => {
  const db = requireDb();
  const now = Date.now();
  await addDoc(collection(db, 'distance_slabs'), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdAtMs: now,
    updatedAtMs: now,
  });
};

export const updateDistanceSlab = async (
  id: string,
  patch: Partial<Omit<DistanceSlabRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>>
): Promise<void> => {
  const db = requireDb();
  if (id.startsWith('default-slab-')) {
    await seedDefaultSlabsIfEmpty();
    return;
  }
  await updateDoc(doc(db, 'distance_slabs', id), {
    ...patch,
    updatedAt: serverTimestamp(),
    updatedAtMs: Date.now(),
  });
};

export const deleteDistanceSlab = async (id: string): Promise<void> => {
  const db = requireDb();
  if (id.startsWith('default-slab-')) return;
  await deleteDoc(doc(db, 'distance_slabs', id));
};

export const resetDefaultDistanceSlabs = async (currentSlabs: DistanceSlabRecord[]): Promise<void> => {
  const db = requireDb();
  const batch = writeBatch(db);
  for (const s of currentSlabs) {
    if (!s.id.startsWith('default-slab-')) {
      batch.delete(doc(db, 'distance_slabs', s.id));
    }
  }
  const now = Date.now();
  for (const slab of INITIAL_DEFAULT_SLABS) {
    const ref = doc(collection(db, 'distance_slabs'));
    batch.set(ref, {
      ...slab,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdAtMs: now,
      updatedAtMs: now,
    });
  }
  await batch.commit();
};

// =========================================================================
// COMMISSION CALCULATION RECORDS & SETTINGS
// =========================================================================

export const saveCommissionReportRecord = async (
  input: Omit<CommissionReportRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> => {
  const db = requireDb();
  const now = Date.now();
  await addDoc(collection(db, 'commission_records'), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdAtMs: now,
    updatedAtMs: now,
  });
};

export const updateCommissionReportStatus = async (
  id: string,
  status: CommissionReportRecord['status']
): Promise<void> => {
  const db = requireDb();
  await updateDoc(doc(db, 'commission_records', id), {
    status,
    updatedAt: serverTimestamp(),
    updatedAtMs: Date.now(),
  });
};

export const deleteCommissionReportRecord = async (id: string): Promise<void> => {
  const db = requireDb();
  await deleteDoc(doc(db, 'commission_records', id));
};

export const saveLocationCommissionSettings = async (
  settings: Omit<LocationCommissionSettings, 'updatedAtMs'>
): Promise<void> => {
  const db = requireDb();
  await setDoc(
    doc(db, 'admin_settings', 'location_commission'),
    {
      ...settings,
      updatedAt: serverTimestamp(),
      updatedAtMs: Date.now(),
    },
    { merge: true }
  );
};

export const exportCommissionReportsCSV = (records: CommissionReportRecord[]): void => {
  const headers = [
    'Date',
    'Booking Ref',
    'Origin',
    'Destination',
    'State',
    'District',
    'Taluka',
    'Village',
    'Booking Amount (INR)',
    'Road Distance (KM)',
    'Distance Source',
    'Selected Distance Slab',
    'Applied Source',
    'Commission (%)',
    'Commission Amount (INR)',
    'Status',
  ];

  const rows = records.map((r) => [
    r.bookingDateKey,
    `"${r.bookingRef.replace(/"/g, '""')}"`,
    `"${r.originLabel.replace(/"/g, '""')}"`,
    `"${r.destinationLabel.replace(/"/g, '""')}"`,
    `"${r.state.replace(/"/g, '""')}"`,
    `"${r.district.replace(/"/g, '""')}"`,
    `"${r.taluka.replace(/"/g, '""')}"`,
    `"${r.village.replace(/"/g, '""')}"`,
    r.bookingAmount,
    r.roadDistanceKm,
    `"${r.distanceSource}"`,
    `"${r.selectedSlabLabel}"`,
    r.appliedSource === 'area_specific' ? 'Area-Wise Priority' : 'Distance Slab',
    r.commissionPercent,
    r.commissionAmount,
    r.status,
  ]);

  const csvContent =
    'data:text/csv;charset=utf-8,' +
    [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `TransportKing_Commission_Reports_${getLocalDateKey()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
