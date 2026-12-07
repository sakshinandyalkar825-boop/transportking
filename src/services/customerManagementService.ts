import {
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getFirebaseApp, getFirestoreDb } from './firebase';
import {
  type DashboardSnapshotState,
  getLocalDateKey,
  isAccountBlocked,
  normalizeStatusToken,
  pickString,
  toMillisSafe,
} from './firebaseDashboardService';
import type { CustomerAccountRecord, CustomerProfileUpdateInput } from '../types';

export type CustomerAccountFilter = 'All' | 'Active' | 'Blocked' | 'Inactive';

const normalizeCustomerAccountStatus = (raw: string, blocked: boolean): string => {
  if (blocked) return 'Blocked';
  const norm = normalizeStatusToken(raw);
  if (!norm || norm === 'active' || norm === 'enabled' || norm === 'verified') return 'Active';
  if (norm === 'inactive' || norm === 'disabled' || norm === 'suspended') {
    return norm.charAt(0).toUpperCase() + norm.slice(1);
  }
  return raw;
};

const mapSingleCustomerDoc = (
  id: string,
  data: Record<string, unknown>,
  sourceCollection: 'customers' | 'users'
): CustomerAccountRecord => {
  const name = pickString(
    data.fullName,
    data.name,
    data.customerName,
    data.shipperName,
    data.displayName
  );
  const customerId = pickString(data.customerId, data.customerCode, data.code, id);
  const authUid = pickString(data.uid, data.authUid, data.userId) || undefined;
  const phone = pickString(data.phone, data.phoneNumber, data.mobile, data.mobileNumber) || undefined;
  const email = pickString(data.email, data.emailAddress) || undefined;
  const companyName = pickString(data.companyName, data.company, data.businessName) || undefined;
  const address =
    pickString(data.address, data.fullAddress, data.residentialAddress) || undefined;
  const city = pickString(data.city, data.location) || undefined;

  const blocked = isAccountBlocked(data);
  const rawStatus = pickString(data.accountStatus, data.status);
  const accountStatus = normalizeCustomerAccountStatus(rawStatus, blocked);

  const registrationDateMs = toMillisSafe(
    data.registrationDate ?? data.createdAt ?? data.registeredAt ?? data.joinedAt
  );

  return {
    id,
    customerId,
    authUid,
    sourceCollection,
    name: name || customerId,
    phone,
    email,
    companyName,
    address,
    city,
    accountStatus,
    isBlocked: blocked,
    registrationDateMs,
    rawFieldPresence: {
      hasName: Boolean(name),
      hasPhone: Boolean(phone),
      hasEmail: Boolean(email),
      hasCompanyName: Boolean(companyName),
      hasAddress: Boolean(address),
      hasCity: Boolean(city),
      hasRegistrationDate: registrationDateMs > 0,
      hasAccountStatus: Boolean(rawStatus || data.isBlocked !== undefined || data.blocked !== undefined),
    },
    rawData: data,
  };
};

/**
 * Extracts and normalizes all registered customers from the live Firestore snapshot.
 */
export const buildCustomerList = (raw: DashboardSnapshotState): CustomerAccountRecord[] => {
  const customerMap = new Map<string, CustomerAccountRecord>();

  for (const docItem of raw.customerDocs) {
    customerMap.set(docItem.id, mapSingleCustomerDoc(docItem.id, docItem.data, 'customers'));
  }

  for (const docItem of raw.userDocs) {
    const role = normalizeStatusToken(
      docItem.data.role ?? docItem.data.userType ?? docItem.data.accountType
    );
    if (role === 'customer' || role === 'shipper' || role === 'user') {
      if (!customerMap.has(docItem.id)) {
        customerMap.set(docItem.id, mapSingleCustomerDoc(docItem.id, docItem.data, 'users'));
      }
    }
  }

  return Array.from(customerMap.values()).sort(
    (a, b) => b.registrationDateMs - a.registrationDateMs
  );
};

export const filterCustomerList = (
  customers: CustomerAccountRecord[],
  options: {
    searchQuery: string;
    accountFilter: CustomerAccountFilter;
  }
): CustomerAccountRecord[] => {
  const q = options.searchQuery.trim().toLowerCase();

  return customers.filter((c) => {
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.customerId.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q);

    const normStatus = normalizeStatusToken(c.accountStatus);
    const matchesStatus =
      options.accountFilter === 'All' ||
      (options.accountFilter === 'Blocked' && c.isBlocked) ||
      (options.accountFilter === 'Active' && !c.isBlocked && normStatus === 'active') ||
      (options.accountFilter === 'Inactive' && !c.isBlocked && normStatus !== 'active');

    return matchesSearch && matchesStatus;
  });
};

/**
 * Updates only the selected customer's Firestore document.
 */
export const updateCustomerProfile = async (
  customer: CustomerAccountRecord,
  updates: CustomerProfileUpdateInput
): Promise<void> => {
  const db = getFirestoreDb();
  if (!db) {
    throw new Error('Database service is not configured.');
  }

  const raw = customer.rawData;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) {
    if ('fullName' in raw) payload.fullName = updates.name;
    else if ('customerName' in raw) payload.customerName = updates.name;
    else if ('shipperName' in raw) payload.shipperName = updates.name;
    else payload.name = updates.name;
  }

  if (updates.phone !== undefined) {
    if ('phoneNumber' in raw) payload.phoneNumber = updates.phone;
    else if ('mobile' in raw) payload.mobile = updates.phone;
    else payload.phone = updates.phone;
  }

  if (updates.email !== undefined) {
    if ('emailAddress' in raw) payload.emailAddress = updates.email;
    else payload.email = updates.email;
  }

  if (updates.companyName !== undefined) {
    if ('company' in raw && !('companyName' in raw)) payload.company = updates.companyName;
    else payload.companyName = updates.companyName;
  }

  if (updates.address !== undefined) {
    if ('fullAddress' in raw) payload.fullAddress = updates.address;
    else if ('residentialAddress' in raw) payload.residentialAddress = updates.address;
    else payload.address = updates.address;
  }

  if (updates.city !== undefined) {
    payload.city = updates.city;
  }

  if (updates.accountStatus !== undefined) {
    const blocked = normalizeStatusToken(updates.accountStatus) === 'blocked';
    if ('accountStatus' in raw || !('status' in raw)) {
      payload.accountStatus = updates.accountStatus;
    } else {
      payload.status = updates.accountStatus;
    }
    if ('isBlocked' in raw || blocked || customer.isBlocked) {
      payload.isBlocked = blocked;
    }
    if ('blocked' in raw) {
      payload.blocked = blocked;
    }
  }

  await updateDoc(doc(db, customer.sourceCollection, customer.id), payload);
};

/**
 * Blocks the customer's login access while keeping their record in Firebase for admin records.
 */
export const blockCustomerAccount = async (
  customer: CustomerAccountRecord
): Promise<{ authDisabledViaBackend: boolean }> => {
  const db = getFirestoreDb();
  if (!db) {
    throw new Error('Database service is not configured.');
  }

  const raw = customer.rawData;
  const payload: Record<string, unknown> = {
    isBlocked: true,
    blocked: true,
    accountStatus: 'Blocked',
    blockedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if ('status' in raw) {
    payload.status = 'Blocked';
  }

  await updateDoc(doc(db, customer.sourceCollection, customer.id), payload);

  // If an authorized backend endpoint is configured, also disable Firebase Auth & revoke tokens.
  const endpoint = (import.meta.env.VITE_ADMIN_BLOCK_CUSTOMER_URL || '').trim();
  if (!endpoint) {
    return { authDisabledViaBackend: false };
  }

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
    // Proceed; backend enforces authorization.
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      customerId: customer.id,
      customerCode: customer.customerId,
      authUid: customer.authUid || customer.id,
      sourceCollection: customer.sourceCollection,
    }),
  });

  if (!response.ok) {
    let message = `Backend Auth disable failed with status ${response.status}.`;
    try {
      const body = (await response.json()) as { error?: string; message?: string };
      if (body.error || body.message) message = body.error || body.message || message;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(
      `Customer status updated to Blocked, but Auth revocation failed: ${message}`
    );
  }

  return { authDisabledViaBackend: true };
};

export const exportCustomersToCSV = (customers: CustomerAccountRecord[]): void => {
  const headers = [
    'Customer ID',
    'Customer Name',
    'Mobile Number',
    'Email',
    'Registration Date',
    'Account Status',
  ];

  const rows = customers.map((c) => [
    `"${c.customerId.replace(/"/g, '""')}"`,
    `"${c.name.replace(/"/g, '""')}"`,
    `"${(c.phone || '').replace(/"/g, '""')}"`,
    `"${(c.email || '').replace(/"/g, '""')}"`,
    `"${c.registrationDateMs > 0 ? new Date(c.registrationDateMs).toLocaleDateString('en-IN') : ''}"`,
    `"${c.accountStatus.replace(/"/g, '""')}"`,
  ]);

  const csvContent =
    'data:text/csv;charset=utf-8,' +
    [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `TransportKing_Customers_${getLocalDateKey()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
