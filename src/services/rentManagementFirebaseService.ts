import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';
import type {
  AreaRentRecord,
  RouteRentRuleRecord,
  RuleActiveStatus,
  ServiceAreaRecord,
} from '../types';

export interface RentManagementSnapshot {
  areaRents: AreaRentRecord[];
  routeRents: RouteRentRuleRecord[];
  loading: boolean;
  error: string | null;
}

const toMs = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Timestamp) return value.toMillis();
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: unknown }).toMillis === 'function'
  ) {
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

export const subscribeToRentManagement = (
  onUpdate: (snapshot: RentManagementSnapshot) => void
): Unsubscribe => {
  const db = getFirestoreDb();
  if (!db || !isFirebaseConfigured()) {
    onUpdate({
      areaRents: [],
      routeRents: [],
      loading: false,
      error: 'Database service is not configured. Please verify your environment configuration.',
    });
    return () => {};
  }

  const state: RentManagementSnapshot = {
    areaRents: [],
    routeRents: [],
    loading: true,
    error: null,
  };

  const loaded = {
    areaRents: false,
    routeRents: false,
  };
  const errors: Partial<Record<keyof typeof loaded, string>> = {};

  const emit = () => {
    const allLoaded = loaded.areaRents && loaded.routeRents;
    const firstError = Object.values(errors).find((v): v is string => Boolean(v)) ?? null;
    onUpdate({
      ...state,
      loading: !allLoaded,
      error: firstError,
    });
  };

  const unsubAreaRents = onSnapshot(
    collection(db, 'area_rents'),
    (snap) => {
      state.areaRents = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            serviceAreaId: asStr(data.serviceAreaId),
            areaName: asStr(data.areaName, 'Configured Area'),
            state: asStr(data.state),
            district: asStr(data.district),
            taluka: asStr(data.taluka),
            village: asStr(data.village),
            centerLatitude: asNum(data.centerLatitude, 22.3511),
            centerLongitude: asNum(data.centerLongitude, 78.6677),
            radiusKm: asNum(data.radiusKm, 50),
            rentAmount: asNum(data.rentAmount, 0),
            status: asStatus(data.status),
            notes: asStr(data.notes),
            createdAtMs: toMs(data.createdAt) || asNum(data.createdAtMs, 0),
            updatedAtMs: toMs(data.updatedAt) || asNum(data.updatedAtMs, 0),
          };
        })
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      delete errors.areaRents;
      loaded.areaRents = true;
      emit();
    },
    (err) => {
      loaded.areaRents = true;
      errors.areaRents = err?.message || 'Unable to sync area rent rules.';
      emit();
    }
  );

  const unsubRouteRents = onSnapshot(
    collection(db, 'route_rents'),
    (snap) => {
      state.routeRents = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            ruleName: asStr(data.ruleName, 'Cross-Area Route Rule'),
            originAreaId: asStr(data.originAreaId),
            originAreaName: asStr(data.originAreaName),
            destinationAreaId: asStr(data.destinationAreaId),
            destinationAreaName: asStr(data.destinationAreaName),
            bidirectional: data.bidirectional !== false,
            rentAmount: asNum(data.rentAmount, 0),
            status: asStatus(data.status),
            notes: asStr(data.notes),
            createdAtMs: toMs(data.createdAt) || asNum(data.createdAtMs, 0),
            updatedAtMs: toMs(data.updatedAt) || asNum(data.updatedAtMs, 0),
          };
        })
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      delete errors.routeRents;
      loaded.routeRents = true;
      emit();
    },
    (err) => {
      loaded.routeRents = true;
      errors.routeRents = err?.message || 'Unable to sync cross-area route pricing rules.';
      emit();
    }
  );

  return () => {
    unsubAreaRents();
    unsubRouteRents();
  };
};

// =========================================================================
// RADIUS-BASED AREA CREATION (SHARED service_areas COLLECTION)
// =========================================================================

export const createRadiusAreaForRent = async (
  input: Omit<ServiceAreaRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<string> => {
  const db = requireDb();
  const now = Date.now();
  const docRef = await addDoc(collection(db, 'service_areas'), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdAtMs: now,
    updatedAtMs: now,
  });
  return docRef.id;
};

// =========================================================================
// AREA RENT CRUD
// =========================================================================

export const saveAreaRent = async (
  input: Omit<AreaRentRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> => {
  const db = requireDb();
  const now = Date.now();
  await addDoc(collection(db, 'area_rents'), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdAtMs: now,
    updatedAtMs: now,
  });
};

export const updateAreaRent = async (
  id: string,
  patch: Partial<Omit<AreaRentRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>>
): Promise<void> => {
  const db = requireDb();
  await updateDoc(doc(db, 'area_rents', id), {
    ...patch,
    updatedAt: serverTimestamp(),
    updatedAtMs: Date.now(),
  });
};

export const deleteAreaRent = async (id: string): Promise<void> => {
  const db = requireDb();
  await deleteDoc(doc(db, 'area_rents', id));
};

// =========================================================================
// CROSS-AREA ROUTE RENT RULE CRUD
// =========================================================================

export const saveRouteRentRule = async (
  input: Omit<RouteRentRuleRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> => {
  const db = requireDb();
  const now = Date.now();
  await addDoc(collection(db, 'route_rents'), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdAtMs: now,
    updatedAtMs: now,
  });
};

export const updateRouteRentRule = async (
  id: string,
  patch: Partial<Omit<RouteRentRuleRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>>
): Promise<void> => {
  const db = requireDb();
  await updateDoc(doc(db, 'route_rents', id), {
    ...patch,
    updatedAt: serverTimestamp(),
    updatedAtMs: Date.now(),
  });
};

export const deleteRouteRentRule = async (id: string): Promise<void> => {
  const db = requireDb();
  await deleteDoc(doc(db, 'route_rents', id));
};
