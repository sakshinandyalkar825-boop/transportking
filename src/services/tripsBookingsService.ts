import { deleteDoc, doc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getFirebaseApp, getFirestoreDb } from './firebase';
import {
  type DashboardSnapshotState,
  pickString,
  toDateSafe,
  toMillisSafe,
} from './firebaseDashboardService';
import type { DailyBookingItem, DailyTripItem } from '../types';

export const KOLKATA_TIME_ZONE = 'Asia/Kolkata';

const asRecord = (val: unknown): Record<string, unknown> => {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : {};
};

/**
 * Returns YYYY-MM-DD in Asia/Kolkata (IST) for any Date instance.
 */
export const getKolkataDateKey = (date: Date = new Date()): string => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: KOLKATA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
};

export const formatKolkataDate = (value: unknown, fallbackDateKey?: string): string => {
  const d = toDateSafe(value);
  if (d) {
    return d.toLocaleDateString('en-IN', {
      timeZone: KOLKATA_TIME_ZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  if (fallbackDateKey && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDateKey)) {
    const [year, month, day] = fallbackDateKey.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).toLocaleDateString('en-IN', {
      timeZone: KOLKATA_TIME_ZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return '—';
};

export const formatKolkataTime = (value: unknown): string => {
  const d = toDateSafe(value);
  if (!d) return '—';
  return d.toLocaleTimeString('en-IN', {
    timeZone: KOLKATA_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const extractKolkataDateKey = (value: unknown): string => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
  }
  const d = toDateSafe(value);
  return d ? getKolkataDateKey(d) : '';
};

/**
 * Extracts today's bookings (Asia/Kolkata creation date === todayKolkataKey).
 * Excludes previous dates and future-date bookings without modifying Firebase records.
 */
export const buildTodaysBookings = (
  raw: DashboardSnapshotState,
  todayKolkataKey: string
): DailyBookingItem[] => {
  const items: DailyBookingItem[] = [];

  for (const docItem of raw.bookingDocs) {
    const data = docItem.data;
    const customerObj = asRecord(data.customer);
    const vehicleObj = asRecord(data.vehicle ?? data.truck);

    const createdField =
      data.createdAt ?? data.bookingCreatedAt ?? data.bookingDate ?? data.timestamp;
    const kolkataDateKey = extractKolkataDateKey(createdField);
    if (!kolkataDateKey || kolkataDateKey !== todayKolkataKey) {
      continue;
    }

    const createdAtMs = toMillisSafe(createdField);
    const truckType = pickString(
      data.truckType,
      data.vehicleType,
      vehicleObj.type,
      vehicleObj.name
    );
    const vehicleNumber = pickString(
      data.vehicleNumber,
      data.truckNumber,
      data.assignedVehicleNumber,
      vehicleObj.number,
      vehicleObj.registrationNumber
    );
    const vehicleDetails =
      [truckType, vehicleNumber].filter(Boolean).join(' • ') || '—';

    items.push({
      id: docItem.id,
      bookingId: pickString(data.bookingId, data.bookingCode, data.referenceId, docItem.id),
      customerName:
        pickString(
          data.customerName,
          data.shipperName,
          data.userName,
          customerObj.name,
          data.customerId
        ) || '—',
      customerMobile:
        pickString(
          data.customerMobile,
          data.customerPhone,
          data.phone,
          data.phoneNumber,
          data.mobile,
          customerObj.phone,
          customerObj.mobile
        ) || '—',
      pickupLocation:
        pickString(
          data.pickupLocation,
          data.pickupAddress,
          data.pickupCity,
          data.origin,
          data.from
        ) || '—',
      dropLocation:
        pickString(
          data.dropLocation,
          data.destination,
          data.dropAddress,
          data.dropCity,
          data.to
        ) || '—',
      vehicleDetails,
      bookingDateText: formatKolkataDate(createdField, kolkataDateKey),
      bookingTimeText: formatKolkataTime(createdField),
      bookingStatus: pickString(data.bookingStatus, data.status) || 'Pending',
      kolkataDateKey,
      createdAtMs,
    });
  }

  return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
};

/**
 * Extracts today's trips (Asia/Kolkata trip date === todayKolkataKey).
 * Excludes previous dates and future-date trips without modifying Firebase records.
 */
export const buildTodaysTrips = (
  raw: DashboardSnapshotState,
  todayKolkataKey: string
): DailyTripItem[] => {
  const items: DailyTripItem[] = [];

  for (const docItem of raw.tripDocs) {
    const data = docItem.data;
    const customerObj = asRecord(data.customer);
    const driverObj = asRecord(data.driver);
    const vehicleObj = asRecord(data.vehicle ?? data.truck);

    const tripDateField =
      data.tripDate ??
      data.scheduledDate ??
      data.startDate ??
      data.date ??
      data.startedAt ??
      data.createdAt;
    const kolkataDateKey = extractKolkataDateKey(tripDateField);
    if (!kolkataDateKey || kolkataDateKey !== todayKolkataKey) {
      continue;
    }

    const startTimeField = data.startedAt ?? data.startTime ?? data.tripStartTime ?? tripDateField;
    const startTimestampMs = toMillisSafe(startTimeField);

    items.push({
      id: docItem.id,
      tripId: pickString(data.tripId, data.tripCode, data.referenceId, docItem.id),
      bookingId: pickString(data.bookingId, data.bookingCode, data.orderId) || '—',
      customerName:
        pickString(
          data.customerName,
          data.shipperName,
          customerObj.name,
          data.customerId
        ) || '—',
      driverName:
        pickString(
          data.driverName,
          data.assignedDriver,
          driverObj.name,
          data.driverId
        ) || 'Unassigned',
      vehicleNumber:
        pickString(
          data.vehicleNumber,
          data.truckNumber,
          data.rcNumber,
          data.vehicleNo,
          vehicleObj.number,
          vehicleObj.registrationNumber
        ) || '—',
      pickupLocation:
        pickString(
          data.pickupLocation,
          data.pickupAddress,
          data.pickupCity,
          data.origin,
          data.from
        ) || '—',
      dropLocation:
        pickString(
          data.dropLocation,
          data.destination,
          data.dropAddress,
          data.dropCity,
          data.to
        ) || '—',
      tripStartTimeText: formatKolkataTime(startTimeField),
      tripStatus: pickString(data.tripStatus, data.status) || 'Pending',
      kolkataDateKey,
      startTimestampMs,
    });
  }

  return items.sort((a, b) => b.startTimestampMs - a.startTimestampMs);
};

/**
 * Deletes ONLY the selected trip document from Firebase without touching
 * associated customer, driver, booking, or payment records.
 */
export const deleteTripRecord = async (trip: DailyTripItem): Promise<void> => {
  if (typeof window !== 'undefined' && localStorage.getItem('tb_admin_auth') !== 'true') {
    throw new Error('Admin authorization is required to delete a trip.');
  }

  if (!trip.id || !trip.id.trim()) {
    throw new Error('Invalid Trip ID.');
  }

  const endpoint = (import.meta.env.VITE_ADMIN_DELETE_TRIP_URL || '').trim();
  if (endpoint) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    try {
      const app = getFirebaseApp();
      if (app) {
        const auth = getAuth(app);
        if (auth.currentUser) {
          const idToken = await auth.currentUser.getIdToken();
          headers.Authorization = `Bearer ${idToken}`;
        }
      }
    } catch {
      // Backend enforces authorization checks.
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        tripDocId: trip.id,
        tripId: trip.tripId,
      }),
    });

    if (!response.ok) {
      let message = `Trip deletion failed with status ${response.status}.`;
      try {
        const body = (await response.json()) as { error?: string; message?: string };
        if (body.error || body.message) message = body.error || body.message || message;
      } catch {
        // Non-JSON response
      }
      throw new Error(message);
    }
    return;
  }

  const db = getFirestoreDb();
  if (!db) {
    throw new Error('Database service is not configured.');
  }

  await deleteDoc(doc(db, 'trips', trip.id));
};

export const exportDailyTripsBookingsToCSV = (
  subView: 'bookings' | 'trips',
  bookings: DailyBookingItem[],
  trips: DailyTripItem[],
  todayKolkataKey: string
): void => {
  const lines: string[] = [];

  if (subView === 'bookings') {
    lines.push(
      'Booking ID,Customer Name,Customer Mobile,Pickup Location,Drop Location,Vehicle Details,Booking Date,Booking Time,Booking Status'
    );
    for (const b of bookings) {
      lines.push(
        [
          `"${b.bookingId.replace(/"/g, '""')}"`,
          `"${b.customerName.replace(/"/g, '""')}"`,
          `"${b.customerMobile.replace(/"/g, '""')}"`,
          `"${b.pickupLocation.replace(/"/g, '""')}"`,
          `"${b.dropLocation.replace(/"/g, '""')}"`,
          `"${b.vehicleDetails.replace(/"/g, '""')}"`,
          `"${b.bookingDateText.replace(/"/g, '""')}"`,
          `"${b.bookingTimeText.replace(/"/g, '""')}"`,
          `"${b.bookingStatus.replace(/"/g, '""')}"`,
        ].join(',')
      );
    }
  } else {
    lines.push(
      'Trip ID,Booking ID,Customer Name,Driver Name,Vehicle Number,Pickup Location,Drop Location,Trip Start Time,Trip Status'
    );
    for (const t of trips) {
      lines.push(
        [
          `"${t.tripId.replace(/"/g, '""')}"`,
          `"${t.bookingId.replace(/"/g, '""')}"`,
          `"${t.customerName.replace(/"/g, '""')}"`,
          `"${t.driverName.replace(/"/g, '""')}"`,
          `"${t.vehicleNumber.replace(/"/g, '""')}"`,
          `"${t.pickupLocation.replace(/"/g, '""')}"`,
          `"${t.dropLocation.replace(/"/g, '""')}"`,
          `"${t.tripStartTimeText.replace(/"/g, '""')}"`,
          `"${t.tripStatus.replace(/"/g, '""')}"`,
        ].join(',')
      );
    }
  }

  const csvContent = 'data:text/csv;charset=utf-8,' + lines.join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute(
    'download',
    `TransportKing_${subView === 'bookings' ? 'Todays_Bookings' : 'Todays_Trips'}_${todayKolkataKey}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
