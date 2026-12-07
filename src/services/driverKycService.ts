import {
  addDoc,
  collection,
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
import type { DriverKycRecord, DriverProfileUpdateInput } from '../types';

export type DriverKycFilter = 'All' | 'Verified' | 'Pending' | 'Rejected';
export type DriverAccountFilter = 'All' | 'Active' | 'Blocked' | 'Inactive';

const asRecord = (val: unknown): Record<string, unknown> => {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : {};
};

const formatDateField = (val: unknown): string => {
  if (typeof val === 'string' && val.trim()) {
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const ms = toMillisSafe(trimmed);
    if (ms > 0) {
      return new Date(ms).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
    return trimmed;
  }
  const ms = toMillisSafe(val);
  if (ms > 0) {
    return new Date(ms).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return '';
};

const extractStoragePathFromUrl = (urlOrPath: string): string | null => {
  const trimmed = urlOrPath.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return trimmed;
  }
  // Parse Firebase Storage download URLs: .../o/<encodedPath>?alt=media...
  const match = /\/o\/([^?]+)/.exec(trimmed);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return null;
    }
  }
  return null;
};

const normalizeKycStatusLabel = (raw: string): string => {
  const norm = normalizeStatusToken(raw);
  if (!norm) return 'Pending';
  if (norm === 'verified' || norm === 'approved' || norm === 'kyc verified') return 'Verified';
  if (norm === 'rejected' || norm === 'declined' || norm === 'failed') return 'Rejected';
  if (norm === 'pending' || norm === 'submitted' || norm === 'under review' || norm === 'in review') {
    return 'Pending';
  }
  return raw;
};

const normalizeAccountStatusLabel = (raw: string, blocked: boolean): string => {
  if (blocked) return 'Blocked';
  const norm = normalizeStatusToken(raw);
  if (!norm || norm === 'active' || norm === 'enabled' || norm === 'verified') return 'Active';
  if (norm === 'inactive' || norm === 'offline' || norm === 'suspended') {
    return norm.charAt(0).toUpperCase() + norm.slice(1);
  }
  return raw;
};

const mapSingleDriverDoc = (
  id: string,
  data: Record<string, unknown>,
  sourceCollection: 'drivers' | 'users'
): DriverKycRecord => {
  const kycObj = asRecord(data.kyc ?? data.kycDetails);
  const docsObj = asRecord(data.documents ?? kycObj.documents);
  const truckObj = asRecord(data.truck ?? data.vehicle);

  const name = pickString(
    data.fullName,
    data.name,
    data.driverName,
    data.ownerName,
    data.displayName
  );
  const driverId = pickString(data.driverId, data.driverCode, data.code, id);
  const authUid = pickString(data.uid, data.authUid, data.userId) || undefined;
  const profileImage =
    pickString(
      data.profileImage,
      data.profilePhoto,
      data.photoUrl,
      data.photoURL,
      data.avatarUrl,
      data.avatar,
      data.imageUrl
    ) || undefined;
  const phone = pickString(data.phone, data.phoneNumber, data.mobile, data.mobileNumber) || undefined;
  const email = pickString(data.email, data.emailAddress) || undefined;
  const dateOfBirth = formatDateField(data.dateOfBirth ?? data.dob ?? kycObj.dob) || undefined;
  const address =
    pickString(
      data.address,
      data.fullAddress,
      data.residentialAddress,
      data.city,
      kycObj.address
    ) || undefined;

  const aadhaarNumber =
    pickString(
      data.aadhaarNumber,
      data.aadharNumber,
      data.aadhaar,
      kycObj.aadhaarNumber,
      kycObj.aadharNumber
    ) || undefined;
  const aadhaarDocumentUrl =
    pickString(
      data.aadhaarDocumentUrl,
      data.aadhaarFrontUrl,
      data.aadharImageUrl,
      docsObj.aadhaarUrl,
      docsObj.aadhaarFront,
      kycObj.aadhaarUrl
    ) || undefined;

  const panNumber =
    pickString(data.panNumber, data.pan, data.panCardNumber, kycObj.panNumber) || undefined;
  const panDocumentUrl =
    pickString(
      data.panDocumentUrl,
      data.panImageUrl,
      docsObj.panUrl,
      docsObj.pan,
      kycObj.panUrl
    ) || undefined;

  const drivingLicenseNumber =
    pickString(
      data.drivingLicenseNumber,
      data.licenseNumber,
      data.dlNumber,
      kycObj.drivingLicenseNumber,
      kycObj.licenseNumber,
      kycObj.dlNumber
    ) || undefined;

  const drivingLicenseDocumentUrl =
    pickString(
      data.drivingLicenseDocumentUrl,
      data.drivingLicenseUrl,
      data.licenseDocumentUrl,
      data.licenseImageUrl,
      data.dlUrl,
      data.dlImageUrl,
      docsObj.drivingLicenseUrl,
      docsObj.licenseUrl,
      docsObj.dlFront,
      kycObj.drivingLicenseUrl,
      kycObj.licenseDocumentUrl
    ) || undefined;

  const licenseExpiryDate =
    formatDateField(
      data.licenseExpiryDate ??
        data.dlExpiryDate ??
        data.drivingLicenseExpiry ??
        kycObj.licenseExpiryDate ??
        kycObj.dlExpiryDate
    ) || undefined;

  const rawKycStatus = pickString(
    data.kycStatus,
    data.verificationStatus,
    data.kycVerificationStatus,
    kycObj.status,
    kycObj.verificationStatus
  );
  const kycStatus = normalizeKycStatusLabel(rawKycStatus);

  const blocked = isAccountBlocked(data);
  const rawAccountStatus = pickString(data.accountStatus, data.status);
  const accountStatus = normalizeAccountStatusLabel(rawAccountStatus, blocked);

  const registrationDateMs = toMillisSafe(
    data.registrationDate ?? data.createdAt ?? data.registeredAt ?? data.joinedAt
  );

  const truckNumber =
    pickString(
      data.truckNumber,
      data.vehicleNumber,
      data.vehicleNo,
      truckObj.number,
      truckObj.truckNumber,
      truckObj.vehicleNumber,
      truckObj.registrationNumber
    ) || undefined;
  const truckType =
    pickString(data.truckType, data.vehicleType, truckObj.type, truckObj.truckType) || undefined;
  const truckModel =
    pickString(data.truckModel, data.vehicleModel, truckObj.model) || undefined;
  const truckCapacity =
    pickString(data.truckCapacity, data.capacity, truckObj.capacity) || undefined;
  const rcNumber =
    pickString(data.rcNumber, truckObj.rcNumber, docsObj.rcNumber) || undefined;

  // Collect only storage paths/URLs belonging to this driver
  const candidateDocUrls = [
    profileImage,
    aadhaarDocumentUrl,
    panDocumentUrl,
    drivingLicenseDocumentUrl,
    pickString(data.rcDocumentUrl, docsObj.rcUrl),
  ].filter((v): v is string => Boolean(v));

  const exclusiveStoragePaths = Array.from(
    new Set(
      candidateDocUrls
        .map(extractStoragePathFromUrl)
        .filter((p): p is string => Boolean(p))
    )
  );

  return {
    id,
    driverId,
    authUid,
    sourceCollection,
    name: name || driverId,
    profileImage,
    phone,
    email,
    dateOfBirth,
    address,
    aadhaarNumber,
    aadhaarDocumentUrl,
    panNumber,
    panDocumentUrl,
    drivingLicenseNumber,
    drivingLicenseDocumentUrl,
    licenseExpiryDate,
    kycStatus,
    accountStatus,
    isBlocked: blocked,
    registrationDateMs,
    truckNumber,
    truckType,
    truckModel,
    truckCapacity,
    rcNumber,
    exclusiveStoragePaths,
    rawFieldPresence: {
      hasName: Boolean(name),
      hasProfileImage: Boolean(profileImage),
      hasDateOfBirth: Boolean(dateOfBirth),
      hasPhone: Boolean(phone),
      hasEmail: Boolean(email),
      hasAddress: Boolean(address),
      hasAadhaar: Boolean(aadhaarNumber || aadhaarDocumentUrl),
      hasPan: Boolean(panNumber || panDocumentUrl),
      hasLicenseNumber: Boolean(drivingLicenseNumber),
      hasLicenseDocument: Boolean(drivingLicenseDocumentUrl),
      hasLicenseExpiry: Boolean(licenseExpiryDate),
      hasKycStatus: Boolean(rawKycStatus),
      hasRegistrationDate: registrationDateMs > 0,
      hasAccountStatus: Boolean(rawAccountStatus || data.isBlocked !== undefined || data.blocked !== undefined),
      hasTruckDetails: Boolean(truckNumber || truckType || truckModel || truckCapacity || rcNumber),
    },
    rawData: data,
  };
};

/**
 * Extracts and normalizes all driver records from the live Firestore snapshot.
 */
export const buildDriverKycList = (raw: DashboardSnapshotState): DriverKycRecord[] => {
  const driverMap = new Map<string, DriverKycRecord>();

  for (const docItem of raw.driverDocs) {
    driverMap.set(docItem.id, mapSingleDriverDoc(docItem.id, docItem.data, 'drivers'));
  }

  for (const docItem of raw.userDocs) {
    const role = normalizeStatusToken(
      docItem.data.role ?? docItem.data.userType ?? docItem.data.accountType
    );
    if (role === 'driver' || role === 'transporter' || role === 'owner') {
      if (!driverMap.has(docItem.id)) {
        driverMap.set(docItem.id, mapSingleDriverDoc(docItem.id, docItem.data, 'users'));
      }
    }
  }

  return Array.from(driverMap.values()).sort(
    (a, b) => b.registrationDateMs - a.registrationDateMs
  );
};

export const filterDriverKycList = (
  drivers: DriverKycRecord[],
  options: {
    searchQuery: string;
    kycFilter: DriverKycFilter;
    accountFilter: DriverAccountFilter;
  }
): DriverKycRecord[] => {
  const q = options.searchQuery.trim().toLowerCase();

  return drivers.filter((d) => {
    const matchesSearch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.driverId.toLowerCase().includes(q) ||
      d.id.toLowerCase().includes(q) ||
      (d.phone || '').toLowerCase().includes(q);

    const normKyc = normalizeStatusToken(d.kycStatus);
    const matchesKyc =
      options.kycFilter === 'All' ||
      (options.kycFilter === 'Verified' && (normKyc === 'verified' || normKyc === 'approved')) ||
      (options.kycFilter === 'Pending' &&
        (normKyc === 'pending' || normKyc === 'submitted' || normKyc === 'under review' || normKyc === 'in review')) ||
      (options.kycFilter === 'Rejected' && (normKyc === 'rejected' || normKyc === 'declined' || normKyc === 'failed'));

    const normAccount = normalizeStatusToken(d.accountStatus);
    const matchesAccount =
      options.accountFilter === 'All' ||
      (options.accountFilter === 'Blocked' && d.isBlocked) ||
      (options.accountFilter === 'Active' && !d.isBlocked && normAccount === 'active') ||
      (options.accountFilter === 'Inactive' && !d.isBlocked && normAccount !== 'active');

    return matchesSearch && matchesKyc && matchesAccount;
  });
};

/**
 * Updates only the selected driver's existing Firestore profile fields.
 */
export const updateDriverProfile = async (
  driver: DriverKycRecord,
  updates: DriverProfileUpdateInput
): Promise<void> => {
  const db = getFirestoreDb();
  if (!db) {
    throw new Error('Database service is not configured.');
  }

  const raw = driver.rawData;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) {
    if ('fullName' in raw) payload.fullName = updates.name;
    else if ('driverName' in raw) payload.driverName = updates.name;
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

  if (updates.dateOfBirth !== undefined) {
    if ('dob' in raw) payload.dob = updates.dateOfBirth;
    else payload.dateOfBirth = updates.dateOfBirth;
  }

  if (updates.address !== undefined) {
    if ('fullAddress' in raw) payload.fullAddress = updates.address;
    else if ('residentialAddress' in raw) payload.residentialAddress = updates.address;
    else payload.address = updates.address;
  }

  if (updates.aadhaarNumber !== undefined) {
    if ('aadharNumber' in raw) payload.aadharNumber = updates.aadhaarNumber;
    else payload.aadhaarNumber = updates.aadhaarNumber;
  }

  if (updates.panNumber !== undefined) {
    if ('pan' in raw && !('panNumber' in raw)) payload.pan = updates.panNumber;
    else payload.panNumber = updates.panNumber;
  }

  if (updates.drivingLicenseNumber !== undefined) {
    if ('licenseNumber' in raw) payload.licenseNumber = updates.drivingLicenseNumber;
    else if ('dlNumber' in raw) payload.dlNumber = updates.drivingLicenseNumber;
    else payload.drivingLicenseNumber = updates.drivingLicenseNumber;
  }

  if (updates.licenseExpiryDate !== undefined) {
    if ('dlExpiryDate' in raw) payload.dlExpiryDate = updates.licenseExpiryDate;
    else payload.licenseExpiryDate = updates.licenseExpiryDate;
  }

  if (updates.kycStatus !== undefined) {
    if ('verificationStatus' in raw && !('kycStatus' in raw)) {
      payload.verificationStatus = updates.kycStatus;
    } else {
      payload.kycStatus = updates.kycStatus;
    }
  }

  if (updates.accountStatus !== undefined) {
    const blocked = normalizeStatusToken(updates.accountStatus) === 'blocked';
    if ('accountStatus' in raw || !('status' in raw)) {
      payload.accountStatus = updates.accountStatus;
    } else {
      payload.status = updates.accountStatus;
    }
    if ('isBlocked' in raw || blocked) {
      payload.isBlocked = blocked;
    }
    if ('blocked' in raw) {
      payload.blocked = blocked;
    }
  }

  if (updates.truckNumber !== undefined) {
    if ('vehicleNumber' in raw && !('truckNumber' in raw)) {
      payload.vehicleNumber = updates.truckNumber;
    } else {
      payload.truckNumber = updates.truckNumber;
    }
  }

  if (updates.truckType !== undefined) {
    if ('vehicleType' in raw && !('truckType' in raw)) {
      payload.vehicleType = updates.truckType;
    } else {
      payload.truckType = updates.truckType;
    }
  }

  await updateDoc(doc(db, driver.sourceCollection, driver.id), payload);
};

/**
 * Sends a targeted notification document to Firebase for the selected driver only.
 */
export const sendDriverNotification = async (
  driver: DriverKycRecord,
  notification: { title: string; message: string }
): Promise<void> => {
  const db = getFirestoreDb();
  if (!db) {
    throw new Error('Database service is not configured.');
  }

  const title = notification.title.trim();
  const message = notification.message.trim();
  if (!title || !message) {
    throw new Error('Notification title and message are required.');
  }

  await addDoc(collection(db, 'notifications'), {
    recipientId: driver.id,
    driverId: driver.driverId,
    driverName: driver.name,
    recipientRole: 'driver',
    title,
    message,
    read: false,
    sentBy: 'Admin Desk',
    createdAt: serverTimestamp(),
  });
};

/**
 * Permanently removes the selected driver's account through an authorized backend endpoint.
 * Never embeds or exposes Firebase Admin credentials in frontend code.
 */
export const permanentlyDeleteDriverAccount = async (
  driver: DriverKycRecord
): Promise<void> => {
  const endpoint = (import.meta.env.VITE_ADMIN_DELETE_DRIVER_URL || '').trim();
  if (!endpoint) {
    throw new Error(
      'Authorized backend endpoint (VITE_ADMIN_DELETE_DRIVER_URL) is not configured. Deploy the Cloud Function in functions/index.js and set VITE_ADMIN_DELETE_DRIVER_URL to permanently delete driver records, storage KYC files, and auth access.'
    );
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
    // Proceed with backend request; backend enforces authorization rules.
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      driverId: driver.id,
      driverCode: driver.driverId,
      authUid: driver.authUid || driver.id,
      sourceCollection: driver.sourceCollection,
      storagePaths: driver.exclusiveStoragePaths,
    }),
  });

  let body: { error?: string; message?: string } = {};
  try {
    body = (await response.json()) as { error?: string; message?: string };
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    throw new Error(
      body.error ||
        body.message ||
        `Permanent driver removal failed with status ${response.status}.`
    );
  }
};

export const exportDriversToCSV = (drivers: DriverKycRecord[]): void => {
  const headers = [
    'Driver ID',
    'Driver Name',
    'Mobile Number',
    'Email Address',
    'Driving License Number',
    'KYC Verification Status',
    'Registration Date',
    'Account Status',
  ];

  const rows = drivers.map((d) => [
    `"${d.driverId.replace(/"/g, '""')}"`,
    `"${d.name.replace(/"/g, '""')}"`,
    `"${(d.phone || '').replace(/"/g, '""')}"`,
    `"${(d.email || '').replace(/"/g, '""')}"`,
    `"${(d.drivingLicenseNumber || '').replace(/"/g, '""')}"`,
    `"${d.kycStatus.replace(/"/g, '""')}"`,
    `"${d.registrationDateMs > 0 ? new Date(d.registrationDateMs).toLocaleDateString('en-IN') : ''}"`,
    `"${d.accountStatus.replace(/"/g, '""')}"`,
  ]);

  const csvContent =
    'data:text/csv;charset=utf-8,' +
    [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `TransportKing_Driver_KYC_${getLocalDateKey()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
