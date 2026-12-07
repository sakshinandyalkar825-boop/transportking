const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const bucket = admin.storage().bucket();

const ALLOWED_DRIVER_ROLES = new Set(['driver', 'transporter', 'owner']);

const verifyAdminCaller = async (req) => {
  const authHeader = req.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, message: 'Missing admin authorization token.' };
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return { ok: false, status: 401, message: 'Invalid authorization token.' };
  }

  try {
    const decoded = await admin.auth().verifyIdToken(idToken, true);
    const isAdmin =
      decoded.admin === true ||
      String(decoded.role || '').toLowerCase() === 'admin';
    if (!isAdmin) {
      return { ok: false, status: 403, message: 'Admin privileges are required for permanent driver deletion.' };
    }
    return { ok: true, uid: decoded.uid };
  } catch (err) {
    return { ok: false, status: 401, message: err.message || 'Authorization token verification failed.' };
  }
};

const updateHistoricalRefs = async (collectionName, fieldName, matchValue, driverSnapshot) => {
  if (!matchValue) return;
  const snap = await db.collection(collectionName).where(fieldName, '==', matchValue).get();
  if (snap.empty) return;

  const batch = db.batch();
  snap.docs.forEach((docSnap) => {
    batch.update(docSnap.ref, {
      driverDeleted: true,
      driverIdSnapshot: driverSnapshot.driverId,
      driverNameSnapshot: driverSnapshot.driverName,
      driverRemovedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });
  await batch.commit();
};

const deleteExclusiveStorageFiles = async (driverId, authUid, candidatePaths) => {
  const prefixes = [`drivers/${driverId}/`, `kyc/${driverId}/`];
  if (authUid && authUid !== driverId) {
    prefixes.push(`drivers/${authUid}/`, `kyc/${authUid}/`);
  }

  for (const prefix of prefixes) {
    try {
      await bucket.deleteFiles({ prefix });
    } catch {
      // Ignore missing prefix errors
    }
  }

  if (Array.isArray(candidatePaths)) {
    for (const rawPath of candidatePaths) {
      if (typeof rawPath !== 'string') continue;
      const cleanPath = rawPath.replace(/^\/+/, '');
      // Only delete files scoped strictly to this driver's ID or auth UID
      const belongsExclusivelyToDriver =
        cleanPath.includes(`/${driverId}/`) ||
        cleanPath.startsWith(`${driverId}/`) ||
        (authUid && (cleanPath.includes(`/${authUid}/`) || cleanPath.startsWith(`${authUid}/`)));
      if (!belongsExclusivelyToDriver) continue;
      try {
        await bucket.file(cleanPath).delete({ ignoreNotFound: true });
      } catch {
        // Continue removing remaining driver-scoped files
      }
    }
  }
};

exports.permanentlyDeleteDriverAccount = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const authCheck = await verifyAdminCaller(req);
  if (!authCheck.ok) {
    res.status(authCheck.status).json({ error: authCheck.message });
    return;
  }

  const { driverId, driverCode, authUid, storagePaths } = req.body || {};
  if (!driverId || typeof driverId !== 'string') {
    res.status(400).json({ error: 'driverId is required.' });
    return;
  }

  try {
    const driverRef = db.collection('drivers').doc(driverId);
    const driverSnap = await driverRef.get();
    const userRef = db.collection('users').doc(driverId);
    const userSnap = await userRef.get();

    if (!driverSnap.exists && !userSnap.exists) {
      res.status(404).json({ error: 'Driver account record not found.' });
      return;
    }

    const driverData = (driverSnap.exists ? driverSnap.data() : userSnap.data()) || {};
    const resolvedUid = String(authUid || driverData.uid || driverData.authUid || driverId);
    const driverName = String(
      driverData.fullName || driverData.name || driverData.driverName || driverCode || driverId
    );

    // 1. Preserve historical booking & trip records before deleting the driver account
    const snapshotMeta = { driverId: driverCode || driverId, driverName };
    await updateHistoricalRefs('bookings', 'driverId', driverId, snapshotMeta);
    await updateHistoricalRefs('trips', 'driverId', driverId, snapshotMeta);
    if (resolvedUid !== driverId) {
      await updateHistoricalRefs('bookings', 'driverUid', resolvedUid, snapshotMeta);
      await updateHistoricalRefs('trips', 'driverUid', resolvedUid, snapshotMeta);
    }

    // 2. Delete exclusive KYC files from Firebase Storage
    await deleteExclusiveStorageFiles(driverId, resolvedUid, storagePaths);

    // 3. Delete driver Firestore records
    if (driverSnap.exists) {
      await driverRef.delete();
    }
    if (userSnap.exists) {
      const userData = userSnap.data() || {};
      const role = String(userData.role || userData.userType || '').toLowerCase();
      if (ALLOWED_DRIVER_ROLES.has(role) || !driverSnap.exists) {
        await userRef.delete();
      }
    }

    // 4. Revoke Firebase Auth refresh tokens & permanently delete Auth user
    try {
      await admin.auth().revokeRefreshTokens(resolvedUid);
      await admin.auth().deleteUser(resolvedUid);
    } catch (authErr) {
      if (authErr?.code !== 'auth/user-not-found') {
        throw authErr;
      }
    }

    // 5. Log audit event
    await db.collection('activities').add({
      type: 'Driver Account Deleted',
      title: 'Driver Account Permanently Deleted',
      description: `${driverName} (${driverCode || driverId}) removed by admin`,
      actorId: authCheck.uid,
      driverId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(200).json({ ok: true, deletedDriverId: driverId });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Failed to permanently delete driver account.' });
  }
});

exports.blockCustomerAccount = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const authCheck = await verifyAdminCaller(req);
  if (!authCheck.ok) {
    res.status(authCheck.status).json({ error: authCheck.message });
    return;
  }

  const { customerId, customerCode, authUid } = req.body || {};
  if (!customerId || typeof customerId !== 'string') {
    res.status(400).json({ error: 'customerId is required.' });
    return;
  }

  try {
    const customerRef = db.collection('customers').doc(customerId);
    const customerSnap = await customerRef.get();
    const userRef = db.collection('users').doc(customerId);
    const userSnap = await userRef.get();

    if (!customerSnap.exists && !userSnap.exists) {
      res.status(404).json({ error: 'Customer account record not found.' });
      return;
    }

    const customerData = (customerSnap.exists ? customerSnap.data() : userSnap.data()) || {};
    const resolvedUid = String(authUid || customerData.uid || customerData.authUid || customerId);

    // Keep the customer record in Firestore and mark as Blocked
    const blockPayload = {
      isBlocked: true,
      blocked: true,
      accountStatus: 'Blocked',
      status: 'Blocked',
      blockedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    if (customerSnap.exists) {
      await customerRef.set(blockPayload, { merge: true });
    }
    if (userSnap.exists) {
      await userRef.set(blockPayload, { merge: true });
    }

    // Disable Firebase Auth login and revoke refresh tokens without deleting the user
    try {
      await admin.auth().updateUser(resolvedUid, { disabled: true });
      await admin.auth().revokeRefreshTokens(resolvedUid);
    } catch (authErr) {
      if (authErr?.code !== 'auth/user-not-found') {
        throw authErr;
      }
    }

    res.status(200).json({ ok: true, blockedCustomerId: customerCode || customerId });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Failed to block customer login access.' });
  }
});

exports.deleteTripRecord = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const authCheck = await verifyAdminCaller(req);
  if (!authCheck.ok) {
    res.status(authCheck.status).json({ error: authCheck.message });
    return;
  }

  const { tripDocId, tripId } = req.body || {};
  if (!tripDocId || typeof tripDocId !== 'string') {
    res.status(400).json({ error: 'tripDocId is required.' });
    return;
  }

  try {
    const tripRef = db.collection('trips').doc(tripDocId);
    const tripSnap = await tripRef.get();
    if (!tripSnap.exists) {
      res.status(404).json({ error: 'Trip record not found.' });
      return;
    }

    // Delete ONLY the selected trip document; preserve customer, driver, booking, and payment records
    await tripRef.delete();

    await db.collection('activities').add({
      type: 'Trip Deleted',
      title: 'Trip Record Deleted',
      description: `Trip ${tripId || tripDocId} deleted by admin`,
      actorId: authCheck.uid,
      tripId: tripId || tripDocId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(200).json({ ok: true, deletedTripId: tripDocId });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Failed to delete trip record.' });
  }
});
