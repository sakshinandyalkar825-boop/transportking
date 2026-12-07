import { TruckBookingInquiry, TruckOwnerRegistration } from '../types';
import { INITIAL_BOOKINGS, INITIAL_OWNERS } from '../data/mockData';

const BOOKINGS_KEY = 'transbharat_bookings_v1';
const OWNERS_KEY = 'transbharat_owners_v1';

export const getStoredBookings = (): TruckBookingInquiry[] => {
  try {
    const raw = localStorage.getItem(BOOKINGS_KEY);
    if (!raw) {
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(INITIAL_BOOKINGS));
      return INITIAL_BOOKINGS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading bookings from localStorage', err);
    return INITIAL_BOOKINGS;
  }
};

export const saveBooking = (
  inquiry: Omit<TruckBookingInquiry, 'id' | 'createdAt' | 'status'>
): TruckBookingInquiry => {
  const current = getStoredBookings();
  const idNumber = Math.floor(10000 + Math.random() * 90000);
  const newBooking: TruckBookingInquiry = {
    ...inquiry,
    id: `TB-${idNumber}`,
    status: 'New',
    createdAt: new Date().toISOString(),
  };

  const updated = [newBooking, ...current];
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('tb-bookings-updated'));
  return newBooking;
};

export const updateBookingStatus = (
  id: string,
  status: TruckBookingInquiry['status'],
  assignedDriver?: string,
  assignedVehicleNumber?: string,
  notes?: string
): void => {
  const current = getStoredBookings();
  const updated = current.map((b) => {
    if (b.id === id) {
      return {
        ...b,
        status,
        ...(assignedDriver !== undefined ? { assignedDriver } : {}),
        ...(assignedVehicleNumber !== undefined ? { assignedVehicleNumber } : {}),
        ...(notes !== undefined ? { notes } : {}),
      };
    }
    return b;
  });
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('tb-bookings-updated'));
};

export const deleteBooking = (id: string): void => {
  const current = getStoredBookings();
  const updated = current.filter((b) => b.id !== id);
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('tb-bookings-updated'));
};

export const getStoredOwners = (): TruckOwnerRegistration[] => {
  try {
    const raw = localStorage.getItem(OWNERS_KEY);
    if (!raw) {
      localStorage.setItem(OWNERS_KEY, JSON.stringify(INITIAL_OWNERS));
      return INITIAL_OWNERS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading owners from localStorage', err);
    return INITIAL_OWNERS;
  }
};

export const saveOwner = (
  owner: Omit<TruckOwnerRegistration, 'id' | 'createdAt' | 'status'>
): TruckOwnerRegistration => {
  const current = getStoredOwners();
  const idNumber = Math.floor(100 + Math.random() * 900);
  const newOwner: TruckOwnerRegistration = {
    ...owner,
    id: `TB-OWNER-${idNumber}`,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  const updated = [newOwner, ...current];
  localStorage.setItem(OWNERS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('tb-owners-updated'));
  return newOwner;
};

export const updateOwnerStatus = (
  id: string,
  status: TruckOwnerRegistration['status']
): void => {
  const current = getStoredOwners();
  const updated = current.map((o) => (o.id === id ? { ...o, status } : o));
  localStorage.setItem(OWNERS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('tb-owners-updated'));
};

export const resetAllDemoData = (): void => {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(INITIAL_BOOKINGS));
  localStorage.setItem(OWNERS_KEY, JSON.stringify(INITIAL_OWNERS));
  window.dispatchEvent(new Event('tb-bookings-updated'));
  window.dispatchEvent(new Event('tb-owners-updated'));
};

export const exportBookingsToCSV = (): void => {
  const bookings = getStoredBookings();
  if (bookings.length === 0) {
    alert('No bookings to export.');
    return;
  }

  const headers = [
    'Booking ID',
    'Date Created',
    'Status',
    'Shipper Name',
    'Phone',
    'Company',
    'Pickup City',
    'Drop City',
    'Truck Type',
    'Goods Category',
    'Weight (Tons)',
    'Est. Distance (km)',
    'Est. Cost (INR)',
    'Assigned Driver',
    'Vehicle No',
  ];

  const rows = bookings.map((b) => [
    b.id,
    new Date(b.createdAt).toLocaleDateString(),
    b.status,
    `"${b.shipperName}"`,
    `"${b.phone}"`,
    `"${b.companyName || ''}"`,
    `"${b.pickupCity}"`,
    `"${b.dropCity}"`,
    `"${b.truckType}"`,
    `"${b.goodsCategory}"`,
    b.weightTons,
    b.estimatedDistanceKm,
    b.estimatedCost,
    `"${b.assignedDriver || 'Unassigned'}"`,
    `"${b.assignedVehicleNumber || 'Unassigned'}"`,
  ]);

  const csvContent =
    'data:text/csv;charset=utf-8,' +
    [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `TransportKing_Bookings_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
