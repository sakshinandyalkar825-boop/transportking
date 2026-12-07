import {
  collection,
  onSnapshot,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';
import type {
  DashboardActivityCategory,
  DashboardActivityRecord,
  DashboardBookingRecord,
  DashboardCustomerRecord,
  DashboardDriverRecord,
  DashboardOverviewData,
  DashboardTripRecord,
} from '../types';

type RawDoc = {
  id: string;
  data: Record<string, unknown>;
};

const BLOCKED_STATUSES = new Set([
  'blocked',
  'suspended',
  'banned',
  'disabled',
  'deactivated',
]);

const EXCLUDED_TRIP_STATUSES = new Set([
  'completed',
  'complete',
  'delivered',
  'cancelled',
  'canceled',
  'closed',
  'rejected',
  'ended',
  'finished',
  'done',
  'failed',
]);

const ACTIVE_TRIP_STATUSES = new Set([
  'active',
  'ongoing',
  'in transit',
  'in progress',
  'started',
  'en route',
  'dispatched',
  'assigned',
  'picked up',
  'loading',
  'unloading',
  'on the way',
  'running',
  'live',
]);

/**
 * Formats a Date in local calendar YYYY-MM-DD so "today" checks match the admin's local day.
 */
export const getLocalDateKey = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const normalizeStatusToken = (value: unknown): string => {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
};

export const toDateSafe = (value: unknown): Date | null => {
  if (value == null) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    const d = (value as { toDate: () => Date }).toDate();
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
  }
  if (
    typeof value === 'object' &&
    'seconds' in value &&
    typeof (value as { seconds: unknown }).seconds === 'number'
  ) {
    const ms = (value as { seconds: number }).seconds * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    // Handle both epoch seconds (10 digits) and epoch milliseconds (13 digits)
    const ms = value < 1e12 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]) - 1;
      const day = Number(dateOnlyMatch[3]);
      return new Date(year, month, day);
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
};

export const toMillisSafe = (value: unknown): number => {
  const d = toDateSafe(value);
  return d ? d.getTime() : 0;
};

const extractDateKey = (value: unknown): string => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
  }
  const d = toDateSafe(value);
  return d ? getLocalDateKey(d) : '';
};

export const pickString = (...values: unknown[]): string => {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return '';
};

export const isAccountBlocked = (data: Record<string, unknown>): boolean => {
  if (data.isBlocked === true || data.blocked === true) {
    return true;
  }
  const statusToken = normalizeStatusToken(data.accountStatus ?? data.status);
  return BLOCKED_STATUSES.has(statusToken);
};

export const isActiveTripStatus = (statusValue: unknown): boolean => {
  const token = normalizeStatusToken(statusValue);
  if (!token || EXCLUDED_TRIP_STATUSES.has(token)) return false;
  return ACTIVE_TRIP_STATUSES.has(token);
};

const mapCustomerDoc = (id: string, data: Record<string, unknown>): DashboardCustomerRecord => {
  const createdAtMs = toMillisSafe(
    data.createdAt ?? data.registeredAt ?? data.joinedAt ?? data.timestamp
  );
  const updatedAtMs = toMillisSafe(
    data.updatedAt ?? data.blockedAt ?? data.unblockedAt ?? data.createdAt
  );
  const blocked = isAccountBlocked(data);
  return {
    id,
    name: pickString(
      data.name,
      data.fullName,
      data.customerName,
      data.shipperName,
      data.displayName,
      data.phone,
      data.email,
      id
    ),
    phone: pickString(data.phone, data.phoneNumber, data.mobile) || undefined,
    isBlocked: blocked,
    status: pickString(data.accountStatus, data.status) || (blocked ? 'Blocked' : 'Active'),
    createdAtMs,
    updatedAtMs,
  };
};

const mapDriverDoc = (id: string, data: Record<string, unknown>): DashboardDriverRecord => {
  const createdAtMs = toMillisSafe(
    data.createdAt ?? data.registeredAt ?? data.joinedAt ?? data.timestamp
  );
  const updatedAtMs = toMillisSafe(
    data.updatedAt ?? data.blockedAt ?? data.unblockedAt ?? data.createdAt
  );
  const blocked = isAccountBlocked(data);
  return {
    id,
    name: pickString(
      data.name,
      data.fullName,
      data.driverName,
      data.ownerName,
      data.displayName,
      data.phone,
      id
    ),
    phone: pickString(data.phone, data.phoneNumber, data.mobile) || undefined,
    truckNumber:
      pickString(
        data.truckNumber,
        data.vehicleNumber,
        data.rcNumber,
        data.vehicleNo
      ) || undefined,
    isBlocked: blocked,
    status: pickString(data.accountStatus, data.status) || (blocked ? 'Blocked' : 'Active'),
    createdAtMs,
    updatedAtMs,
  };
};

const mapBookingDoc = (id: string, data: Record<string, unknown>): DashboardBookingRecord => {
  const customerObj =
    data.customer && typeof data.customer === 'object'
      ? (data.customer as Record<string, unknown>)
      : undefined;
  const driverObj =
    data.driver && typeof data.driver === 'object'
      ? (data.driver as Record<string, unknown>)
      : undefined;

  const createdAtMs = toMillisSafe(
    data.createdAt ?? data.bookingDate ?? data.timestamp ?? data.updatedAt
  );
  const updatedAtMs = toMillisSafe(data.updatedAt ?? data.createdAt ?? data.bookingDate);

  return {
    id,
    bookingId: pickString(data.bookingId, data.bookingCode, data.referenceId, id),
    customer:
      pickString(
        data.customerName,
        data.shipperName,
        data.userName,
        customerObj?.name,
        data.customerPhone,
        data.customerId
      ) || '—',
    driver:
      pickString(
        data.driverName,
        data.assignedDriver,
        driverObj?.name,
        data.driverId
      ) || 'Unassigned',
    pickup:
      pickString(
        data.pickupLocation,
        data.pickupAddress,
        data.pickupCity,
        data.origin,
        data.from
      ) || '—',
    destination:
      pickString(
        data.destination,
        data.dropLocation,
        data.dropAddress,
        data.dropCity,
        data.to
      ) || '—',
    status: pickString(data.status, data.bookingStatus) || 'Pending',
    createdAtMs,
    updatedAtMs,
  };
};

const mapTripDoc = (
  id: string,
  data: Record<string, unknown>,
  todayKey: string
): DashboardTripRecord => {
  const driverObj =
    data.driver && typeof data.driver === 'object'
      ? (data.driver as Record<string, unknown>)
      : undefined;
  const vehicleObj =
    data.vehicle && typeof data.vehicle === 'object'
      ? (data.vehicle as Record<string, unknown>)
      : undefined;

  const tripStatus = pickString(data.tripStatus, data.status) || 'Unknown';
  const tripDateKey = extractDateKey(
    data.tripDate ??
      data.scheduledDate ??
      data.startDate ??
      data.date ??
      data.startedAt ??
      data.createdAt
  );

  const isActiveToday = Boolean(
    tripDateKey && tripDateKey === todayKey && isActiveTripStatus(tripStatus)
  );

  const createdAtMs = toMillisSafe(
    data.startedAt ?? data.createdAt ?? data.tripDate ?? data.updatedAt
  );

  return {
    id,
    tripId: pickString(data.tripId, data.tripCode, data.referenceId, id),
    driverName:
      pickString(
        data.driverName,
        data.assignedDriver,
        driverObj?.name,
        data.driverId
      ) || 'Unassigned',
    truckNumber:
      pickString(
        data.truckNumber,
        data.vehicleNumber,
        data.rcNumber,
        data.vehicleNo,
        vehicleObj?.number,
        vehicleObj?.registrationNumber
      ) || '—',
    pickupLocation:
      pickString(
        data.pickupLocation,
        data.pickupAddress,
        data.pickupCity,
        data.origin,
        data.from
      ) || '—',
    destination:
      pickString(
        data.destination,
        data.dropLocation,
        data.dropAddress,
        data.dropCity,
        data.to
      ) || '—',
    tripStatus,
    tripDateKey,
    isActiveToday,
    createdAtMs,
  };
};

const classifyActivityCategory = (
  typeValue: string,
  titleValue: string,
  data: Record<string, unknown>
): DashboardActivityCategory => {
  const combined = normalizeStatusToken(`${typeValue} ${titleValue} ${data.action ?? ''}`);
  if (combined.includes('customer') && combined.includes('unblock')) return 'customer_unblocked';
  if (combined.includes('customer') && combined.includes('block')) return 'customer_blocked';
  if (combined.includes('driver') && combined.includes('unblock')) return 'driver_unblocked';
  if (combined.includes('driver') && combined.includes('block')) return 'driver_blocked';
  if (combined.includes('customer') && (combined.includes('register') || combined.includes('new') || combined.includes('signup'))) {
    return 'customer_registered';
  }
  if (combined.includes('driver') && (combined.includes('register') || combined.includes('new') || combined.includes('signup'))) {
    return 'driver_registered';
  }
  if (combined.includes('booking') && combined.includes('status')) return 'booking_status_updated';
  if (combined.includes('booking')) return 'new_booking';
  return 'general';
};

const mapActivityDoc = (id: string, data: Record<string, unknown>): DashboardActivityRecord => {
  const type = pickString(data.type, data.eventType, data.action, 'Activity');
  const title = pickString(data.title, data.label, data.summary, type);
  const description = pickString(
    data.description,
    data.message,
    data.details,
    data.actorName,
    data.entityId
  );
  const timestampMs = toMillisSafe(data.createdAt ?? data.timestamp ?? data.occurredAt);
  return {
    id,
    type,
    category: classifyActivityCategory(type, title, data),
    title,
    description: description || 'System event recorded',
    timestampMs,
  };
};

const deriveActivitiesFromCollections = (
  customers: DashboardCustomerRecord[],
  drivers: DashboardDriverRecord[],
  bookings: DashboardBookingRecord[]
): DashboardActivityRecord[] => {
  const derived: DashboardActivityRecord[] = [];

  for (const c of customers) {
    if (c.createdAtMs > 0) {
      derived.push({
        id: `cust-reg-${c.id}`,
        type: 'New Customer Registration',
        category: 'customer_registered',
        title: 'New Customer Registration',
        description: `${c.name}${c.phone ? ` (${c.phone})` : ''} registered`,
        timestampMs: c.createdAtMs,
      });
    }
    if (c.isBlocked && (c.updatedAtMs > 0 || c.createdAtMs > 0)) {
      derived.push({
        id: `cust-blk-${c.id}`,
        type: 'Customer Account Block',
        category: 'customer_blocked',
        title: 'Customer Account Blocked',
        description: `${c.name} account status: ${c.status}`,
        timestampMs: c.updatedAtMs || c.createdAtMs,
      });
    }
  }

  for (const d of drivers) {
    if (d.createdAtMs > 0) {
      derived.push({
        id: `drv-reg-${d.id}`,
        type: 'New Driver Registration',
        category: 'driver_registered',
        title: 'New Driver Registration',
        description: `${d.name}${d.truckNumber ? ` • ${d.truckNumber}` : ''} registered`,
        timestampMs: d.createdAtMs,
      });
    }
    if (d.isBlocked && (d.updatedAtMs > 0 || d.createdAtMs > 0)) {
      derived.push({
        id: `drv-blk-${d.id}`,
        type: 'Driver Account Block',
        category: 'driver_blocked',
        title: 'Driver Account Blocked',
        description: `${d.name} account status: ${d.status}`,
        timestampMs: d.updatedAtMs || d.createdAtMs,
      });
    }
  }

  for (const b of bookings) {
    if (b.createdAtMs > 0) {
      derived.push({
        id: `bkg-new-${b.id}`,
        type: 'New Booking',
        category: 'new_booking',
        title: 'New Booking',
        description: `${b.bookingId} • ${b.customer} (${b.pickup} → ${b.destination})`,
        timestampMs: b.createdAtMs,
      });
    }
    if (b.updatedAtMs > b.createdAtMs && b.updatedAtMs > 0) {
      derived.push({
        id: `bkg-upd-${b.id}-${b.updatedAtMs}`,
        type: 'Booking Status Updates',
        category: 'booking_status_updated',
        title: 'Booking Status Updated',
        description: `${b.bookingId} marked as ${b.status}`,
        timestampMs: b.updatedAtMs,
      });
    }
  }

  return derived.sort((a, b) => b.timestampMs - a.timestampMs).slice(0, 12);
};

export interface DashboardSnapshotState {
  customerDocs: RawDoc[];
  driverDocs: RawDoc[];
  userDocs: RawDoc[];
  bookingDocs: RawDoc[];
  tripDocs: RawDoc[];
  activityDocs: RawDoc[];
}

export const computeDashboardOverview = (
  raw: DashboardSnapshotState,
  todayKey: string,
  meta: { loading: boolean; error: string | null; lastSyncedAt: number | null; isFirebaseReady: boolean }
): DashboardOverviewData => {
  // Merge dedicated `customers` / `drivers` collections with role-tagged `users` docs (deduplicated by ID).
  const customerMap = new Map<string, DashboardCustomerRecord>();
  for (const doc of raw.customerDocs) {
    customerMap.set(doc.id, mapCustomerDoc(doc.id, doc.data));
  }

  const driverMap = new Map<string, DashboardDriverRecord>();
  for (const doc of raw.driverDocs) {
    driverMap.set(doc.id, mapDriverDoc(doc.id, doc.data));
  }

  for (const doc of raw.userDocs) {
    const role = normalizeStatusToken(doc.data.role ?? doc.data.userType ?? doc.data.accountType);
    if (role === 'customer' || role === 'shipper' || role === 'user') {
      if (!customerMap.has(doc.id)) {
        customerMap.set(doc.id, mapCustomerDoc(doc.id, doc.data));
      }
    } else if (role === 'driver' || role === 'transporter' || role === 'owner') {
      if (!driverMap.has(doc.id)) {
        driverMap.set(doc.id, mapDriverDoc(doc.id, doc.data));
      }
    }
  }

  const customers = Array.from(customerMap.values());
  const drivers = Array.from(driverMap.values());

  const blockedCustomersCount = customers.filter((c) => c.isBlocked).length;
  const blockedDriversCount = drivers.filter((d) => d.isBlocked).length;

  const bookings = raw.bookingDocs
    .map((doc) => mapBookingDoc(doc.id, doc.data))
    .sort((a, b) => (b.createdAtMs || b.updatedAtMs) - (a.createdAtMs || a.updatedAtMs));

  const todaysTrips = raw.tripDocs
    .map((doc) => mapTripDoc(doc.id, doc.data, todayKey))
    .filter((trip) => trip.isActiveToday)
    .sort((a, b) => b.createdAtMs - a.createdAtMs);

  const explicitActivities = raw.activityDocs
    .map((doc) => mapActivityDoc(doc.id, doc.data))
    .sort((a, b) => b.timestampMs - a.timestampMs)
    .slice(0, 12);

  const recentActivities =
    explicitActivities.length > 0
      ? explicitActivities
      : deriveActivitiesFromCollections(customers, drivers, bookings);

  return {
    totalCustomers: customers.length,
    totalDrivers: drivers.length,
    todaysActiveTripsCount: todaysTrips.length,
    blockedAccountsCount: blockedCustomersCount + blockedDriversCount,
    blockedCustomersCount,
    blockedDriversCount,
    recentBookings: bookings.slice(0, 5),
    todaysTrips,
    recentActivities,
    loading: meta.loading,
    error: meta.error,
    lastSyncedAt: meta.lastSyncedAt,
    isFirebaseReady: meta.isFirebaseReady,
  };
};

/**
 * Subscribes to real-time Firestore updates for the Admin Dashboard Overview.
 */
export const subscribeToDashboardData = (
  onUpdate: (
    raw: DashboardSnapshotState,
    meta: { loading: boolean; error: string | null; lastSyncedAt: number | null }
  ) => void
): Unsubscribe => {
  const db: Firestore | null = getFirestoreDb();
  if (!db || !isFirebaseConfigured()) {
    onUpdate(
      {
        customerDocs: [],
        driverDocs: [],
        userDocs: [],
        bookingDocs: [],
        tripDocs: [],
        activityDocs: [],
      },
      {
        loading: false,
        error: 'Database service is not configured. Please check your environment settings.',
        lastSyncedAt: null,
      }
    );
    return () => {};
  }

  const state: DashboardSnapshotState = {
    customerDocs: [],
    driverDocs: [],
    userDocs: [],
    bookingDocs: [],
    tripDocs: [],
    activityDocs: [],
  };

  const loadedFlags = {
    customers: false,
    drivers: false,
    users: false,
    bookings: false,
    trips: false,
    activities: false,
  };

  const errors: Partial<Record<keyof typeof loadedFlags, string>> = {};

  const emit = () => {
    const allLoaded = Object.values(loadedFlags).every(Boolean);
    const activeError = Object.values(errors).find((msg): msg is string => Boolean(msg)) ?? null;
    onUpdate(
      { ...state },
      {
        loading: !allLoaded,
        error: activeError,
        lastSyncedAt: Date.now(),
      }
    );
  };

  const subscribeCollection = (
    collectionName: string,
    key: keyof typeof loadedFlags,
    assign: (docs: RawDoc[]) => void
  ): Unsubscribe => {
    return onSnapshot(
      collection(db, collectionName),
      (snapshot) => {
        assign(
          snapshot.docs.map((d) => ({
            id: d.id,
            data: d.data() as Record<string, unknown>,
          }))
        );
        delete errors[key];
        loadedFlags[key] = true;
        emit();
      },
      (err) => {
        loadedFlags[key] = true;
        if (err?.code === 'permission-denied') {
          errors[key] = `Permission denied while reading "${collectionName}".`;
        } else {
          errors[key] = err?.message || `Unable to sync "${collectionName}".`;
        }
        emit();
      }
    );
  };

  const unsubscribers = [
    subscribeCollection('customers', 'customers', (docs) => {
      state.customerDocs = docs;
    }),
    subscribeCollection('drivers', 'drivers', (docs) => {
      state.driverDocs = docs;
    }),
    subscribeCollection('users', 'users', (docs) => {
      state.userDocs = docs;
    }),
    subscribeCollection('bookings', 'bookings', (docs) => {
      state.bookingDocs = docs;
    }),
    subscribeCollection('trips', 'trips', (docs) => {
      state.tripDocs = docs;
    }),
    subscribeCollection('activities', 'activities', (docs) => {
      state.activityDocs = docs;
    }),
  ];

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
};

/**
 * Exports current Dashboard Overview bookings and today's active trips to CSV.
 */
export const exportOverviewToCSV = (data: DashboardOverviewData): void => {
  const lines: string[] = [];

  lines.push('SUMMARY METRICS');
  lines.push('Metric,Value');
  lines.push(`Total Customers,${data.totalCustomers}`);
  lines.push(`Total Drivers,${data.totalDrivers}`);
  lines.push(`Today's Active Trips,${data.todaysActiveTripsCount}`);
  lines.push(`Blocked Accounts,${data.blockedAccountsCount}`);
  lines.push('');

  lines.push('RECENT BOOKINGS (LATEST 5)');
  lines.push('Booking ID,Customer,Driver,Pickup,Destination,Status');
  for (const b of data.recentBookings) {
    lines.push(
      [
        `"${b.bookingId}"`,
        `"${b.customer.replace(/"/g, '""')}"`,
        `"${b.driver.replace(/"/g, '""')}"`,
        `"${b.pickup.replace(/"/g, '""')}"`,
        `"${b.destination.replace(/"/g, '""')}"`,
        `"${b.status.replace(/"/g, '""')}"`,
      ].join(',')
    );
  }
  lines.push('');

  lines.push("TODAY'S ACTIVE TRIPS");
  lines.push('Trip ID,Driver Name,Truck Number,Pickup Location,Destination,Trip Status');
  for (const t of data.todaysTrips) {
    lines.push(
      [
        `"${t.tripId}"`,
        `"${t.driverName.replace(/"/g, '""')}"`,
        `"${t.truckNumber.replace(/"/g, '""')}"`,
        `"${t.pickupLocation.replace(/"/g, '""')}"`,
        `"${t.destination.replace(/"/g, '""')}"`,
        `"${t.tripStatus.replace(/"/g, '""')}"`,
      ].join(',')
    );
  }

  const csvContent = 'data:text/csv;charset=utf-8,' + lines.join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `TransportKing_Dashboard_Overview_${getLocalDateKey()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
