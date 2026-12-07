import React, { useEffect, useMemo, useState } from 'react';
import {
  type DriverAccountFilter,
  type DriverKycFilter,
  filterDriverKycList,
  permanentlyDeleteDriverAccount,
  sendDriverNotification,
  updateDriverProfile,
} from '../services/driverKycService';
import type { DriverKycRecord, DriverProfileUpdateInput } from '../types';

interface DriverKycSectionProps {
  drivers: DriverKycRecord[];
  loading: boolean;
  error: string | null;
  onRetrySync: () => void;
  selectedDriverId: string | null;
  onSelectDriver: (driverId: string | null) => void;
}

const PAGE_SIZE = 10;

const formatRegDate = (ms: number): string => {
  if (!ms) return '—';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getBadgeStyle = (value: string) => {
  const norm = value.trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (norm === 'verified' || norm === 'approved' || norm === 'active') {
    return {
      pill: 'bg-status-delivered-bg text-status-delivered-text',
      dot: 'bg-status-delivered-text',
    };
  }
  if (norm === 'pending' || norm === 'submitted' || norm === 'under review' || norm === 'in review') {
    return {
      pill: 'bg-status-transit-bg text-status-transit-text',
      dot: 'bg-status-transit-text',
    };
  }
  if (norm === 'rejected' || norm === 'declined' || norm === 'blocked' || norm === 'suspended') {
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

const DriverAvatar: React.FC<{ name: string; imageUrl?: string; size?: 'sm' | 'lg' }> = ({
  name,
  imageUrl,
  size = 'sm',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = size === 'lg' ? 'w-16 h-16 text-headline-md' : 'w-9 h-9 text-label-sm';

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-light-outline-variant shrink-0 bg-light-surface-container-low`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full bg-brand-mint text-on-brand-mint font-body font-semibold flex items-center justify-center border border-light-outline-variant shrink-0`}
    >
      {getInitials(name)}
    </span>
  );
};

const KycStatusBadge: React.FC<{ value: string }> = ({ value }) => {
  const style = getBadgeStyle(value);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full font-body text-label-sm whitespace-nowrap ${style.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      <span>{value}</span>
    </span>
  );
};

const ProfileFieldRow: React.FC<{ label: string; value?: React.ReactNode; mono?: boolean }> = ({
  label,
  value,
  mono = false,
}) => {
  if (value === undefined || value === null || value === '') return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1 sm:gap-4 py-2 border-b border-light-outline-variant/70 last:border-b-0">
      <span className="font-body text-body-sm text-light-on-surface-variant shrink-0">{label}</span>
      <span
        className={`font-body text-body-sm font-semibold text-light-on-surface sm:text-right break-words min-w-0 ${
          mono ? 'font-mono text-mono-sm' : ''
        }`}
      >
        {value}
      </span>
    </div>
  );
};

export const DriverKycSection: React.FC<DriverKycSectionProps> = ({
  drivers,
  loading,
  error,
  onRetrySync,
  selectedDriverId,
  onSelectDriver,
}) => {
  // List filters & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [kycFilter, setKycFilter] = useState<DriverKycFilter>('All');
  const [accountFilter, setAccountFilter] = useState<DriverAccountFilter>('All');
  const [currentPage, setCurrentPage] = useState(1);

  // Action feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Modals inside selected driver profile
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifSending, setNotifSending] = useState(false);
  const [notifError, setNotifError] = useState<string | null>(null);

  const [isInlineEditing, setIsInlineEditing] = useState(false);
  const [editForm, setEditForm] = useState<DriverProfileUpdateInput>({});
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const selectedDriver = useMemo(
    () => (selectedDriverId ? drivers.find((d) => d.id === selectedDriverId) ?? null : null),
    [drivers, selectedDriverId]
  );

  // If the selected driver was permanently deleted from Firestore, return cleanly to list
  useEffect(() => {
    if (selectedDriverId && !loading && !selectedDriver) {
      onSelectDriver(null);
    }
  }, [selectedDriverId, selectedDriver, loading, onSelectDriver]);

  const filteredDrivers = useMemo(
    () =>
      filterDriverKycList(drivers, {
        searchQuery,
        kycFilter,
        accountFilter,
      }),
    [drivers, searchQuery, kycFilter, accountFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredDrivers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedDrivers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredDrivers.slice(start, start + PAGE_SIZE);
  }, [filteredDrivers, safePage]);

  const handleOpenProfile = (driver: DriverKycRecord) => {
    setFeedback(null);
    setEditError(null);
    setShowBlockConfirm(false);
    setShowNotificationModal(false);
    setIsInlineEditing(false);
    onSelectDriver(driver.id);
  };

  const handleCancelProfile = () => {
    if (isInlineEditing) {
      setIsInlineEditing(false);
      setEditError(null);
      return;
    }
    setFeedback(null);
    setEditError(null);
    setShowBlockConfirm(false);
    setShowNotificationModal(false);
    setIsInlineEditing(false);
    onSelectDriver(null);
  };

  const handleCloseProfile = () => {
    if (editSaving) return;
    setFeedback(null);
    setEditError(null);
    setShowBlockConfirm(false);
    setShowNotificationModal(false);
    setIsInlineEditing(false);
    onSelectDriver(null);
  };

  const handleStartInlineEdit = (driver: DriverKycRecord) => {
    setEditError(null);
    setEditForm({
      name: driver.rawFieldPresence.hasName ? driver.name : undefined,
      phone: driver.phone,
      email: driver.email,
      dateOfBirth: driver.dateOfBirth,
      address: driver.address,
      aadhaarNumber: driver.aadhaarNumber,
      panNumber: driver.panNumber,
      drivingLicenseNumber: driver.drivingLicenseNumber,
      licenseExpiryDate: driver.licenseExpiryDate,
      kycStatus: driver.kycStatus,
      accountStatus: driver.accountStatus,
      truckNumber: driver.truckNumber,
      truckType: driver.truckType,
    });
    setIsInlineEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriver) return;
    setEditSaving(true);
    setEditError(null);
    try {
      await updateDriverProfile(selectedDriver, editForm);
      setIsInlineEditing(false);
      setFeedback({
        type: 'success',
        text: `Updated profile details for ${editForm.name || selectedDriver.name} (${selectedDriver.driverId}).`,
      });
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to update driver profile.'
      );
    } finally {
      setEditSaving(false);
    }
  };

  const handleOpenNotificationModal = () => {
    setNotifTitle('');
    setNotifMessage('');
    setNotifError(null);
    setShowNotificationModal(true);
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriver) return;
    setNotifSending(true);
    setNotifError(null);
    try {
      await sendDriverNotification(selectedDriver, {
        title: notifTitle,
        message: notifMessage,
      });
      setShowNotificationModal(false);
      setFeedback({
        type: 'success',
        text: `Notification sent to ${selectedDriver.name} (${selectedDriver.driverId}).`,
      });
    } catch (err) {
      setNotifError(
        err instanceof Error ? err.message : 'Failed to send notification.'
      );
    } finally {
      setNotifSending(false);
    }
  };

  const handleConfirmBlockAccount = async () => {
    if (!selectedDriver) return;
    setBlockLoading(true);
    setBlockError(null);
    const removedName = selectedDriver.name;
    const removedId = selectedDriver.driverId;
    try {
      await permanentlyDeleteDriverAccount(selectedDriver);
      setShowBlockConfirm(false);
      onSelectDriver(null);
      setFeedback({
        type: 'success',
        text: `Permanently removed driver account ${removedName} (${removedId}).`,
      });
    } catch (err) {
      setBlockError(
        err instanceof Error
          ? err.message
          : 'Failed to permanently remove the driver account.'
      );
    } finally {
      setBlockLoading(false);
    }
  };

  // =========================================================================
  // PROFILE POPUP BOX (MODAL OVERLAY ABOVE THE DRIVERS LIST)
  // =========================================================================
  const renderSelectedDriverModal = () => {
    if (!selectedDriver) return null;

    const truckSummaryParts = [
      selectedDriver.truckNumber,
      selectedDriver.truckType,
      selectedDriver.truckModel,
      selectedDriver.truckCapacity,
      selectedDriver.rcNumber ? `RC: ${selectedDriver.rcNumber}` : undefined,
    ].filter(Boolean);

    const hasAnyPersonalField =
      selectedDriver.rawFieldPresence.hasProfileImage ||
      selectedDriver.rawFieldPresence.hasName ||
      selectedDriver.rawFieldPresence.hasDateOfBirth ||
      selectedDriver.rawFieldPresence.hasPhone ||
      selectedDriver.rawFieldPresence.hasEmail ||
      selectedDriver.rawFieldPresence.hasAddress ||
      Boolean(selectedDriver.driverId);

    const hasAnyKycField =
      selectedDriver.rawFieldPresence.hasAadhaar ||
      selectedDriver.rawFieldPresence.hasPan ||
      selectedDriver.rawFieldPresence.hasLicenseNumber ||
      selectedDriver.rawFieldPresence.hasLicenseDocument ||
      selectedDriver.rawFieldPresence.hasLicenseExpiry ||
      selectedDriver.rawFieldPresence.hasKycStatus;

    const hasAnyAdditionalField =
      selectedDriver.rawFieldPresence.hasRegistrationDate ||
      selectedDriver.rawFieldPresence.hasAccountStatus ||
      selectedDriver.rawFieldPresence.hasTruckDetails;

    return (
      <>
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Driver profile for ${selectedDriver.name}`}
          className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-gutter-md bg-brand-navy/60 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-4xl max-h-[90dvh] overflow-y-auto bg-light-surface border border-light-outline-variant rounded-lg p-3 sm:p-gutter-lg shadow-2xl flex flex-col gap-gutter-md"
          >
            {/* Profile Summary Header */}
            <section
              aria-label="Selected driver profile header"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 sm:p-gutter-md shadow-sm flex items-start sm:items-center justify-between gap-2.5 sm:gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <DriverAvatar
                  name={selectedDriver.name}
                  imageUrl={selectedDriver.profileImage}
                  size="lg"
                />
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-gutter-sm flex-wrap">
                    <h2 className="font-headline text-headline-md text-light-on-surface truncate">
                      {selectedDriver.name}
                    </h2>
                    <span className="px-1.5 py-0.5 rounded bg-brand-mint text-on-brand-mint font-mono text-mono-sm tabular-nums">
                      {selectedDriver.driverId}
                    </span>
                    {isInlineEditing && (
                      <span className="px-gutter-sm py-0.5 rounded-full bg-status-transit-bg text-status-transit-text font-body text-label-sm">
                        Editing Mode
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-gutter-xs flex-wrap">
                    <KycStatusBadge value={`KYC: ${selectedDriver.kycStatus}`} />
                    <KycStatusBadge value={`Account: ${selectedDriver.accountStatus}`} />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseProfile}
                aria-label="Close driver profile"
                className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </section>

            {/* Profile Information Cards (Read-Only or Inline Editable inside the same box) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
              {/* Personal Information */}
              <section
                aria-label="Personal information"
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
              >
                <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                    person
                  </span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Personal Information
                  </h3>
                </header>

                {!isInlineEditing ? (
                  !hasAnyPersonalField ? (
                    <p className="font-body text-body-sm text-light-on-surface-variant py-gutter-sm">
                      No personal information fields stored for this driver.
                    </p>
                  ) : (
                    <div className="flex flex-col">
                      {selectedDriver.rawFieldPresence.hasName && (
                        <ProfileFieldRow label="Full Name" value={selectedDriver.name} />
                      )}
                      <ProfileFieldRow label="Driver ID" value={selectedDriver.driverId} mono />
                      {selectedDriver.rawFieldPresence.hasDateOfBirth && (
                        <ProfileFieldRow label="Date of Birth" value={selectedDriver.dateOfBirth} />
                      )}
                      {selectedDriver.rawFieldPresence.hasPhone && (
                        <ProfileFieldRow label="Mobile Number" value={selectedDriver.phone} mono />
                      )}
                      {selectedDriver.rawFieldPresence.hasEmail && (
                        <ProfileFieldRow label="Email Address" value={selectedDriver.email} />
                      )}
                      {selectedDriver.rawFieldPresence.hasAddress && (
                        <ProfileFieldRow label="Address" value={selectedDriver.address} />
                      )}
                    </div>
                  )
                ) : (
                  <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                    {editForm.name !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={editForm.name}
                          onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    <ProfileFieldRow label="Driver ID" value={selectedDriver.driverId} mono />
                    {editForm.dateOfBirth !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Date of Birth
                        </label>
                        <input
                          type="text"
                          value={editForm.dateOfBirth}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, dateOfBirth: e.target.value }))
                          }
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    {editForm.phone !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Mobile Number
                        </label>
                        <input
                          type="text"
                          value={editForm.phone}
                          onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    {editForm.email !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={editForm.email}
                          onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    {editForm.address !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Address
                        </label>
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* KYC Information */}
              <section
                aria-label="KYC information"
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
              >
                <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                    verified_user
                  </span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    KYC Information
                  </h3>
                </header>

                {!isInlineEditing ? (
                  !hasAnyKycField ? (
                    <p className="font-body text-body-sm text-light-on-surface-variant py-gutter-sm">
                      No KYC fields stored for this driver yet.
                    </p>
                  ) : (
                    <div className="flex flex-col">
                      {selectedDriver.rawFieldPresence.hasAadhaar && (
                        <ProfileFieldRow
                          label="Aadhaar Details"
                          value={
                            <span className="inline-flex flex-col sm:items-end gap-1">
                              {selectedDriver.aadhaarNumber && (
                                <span className="font-mono text-mono-sm">{selectedDriver.aadhaarNumber}</span>
                              )}
                              {selectedDriver.aadhaarDocumentUrl && (
                                <a
                                  href={selectedDriver.aadhaarDocumentUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-light-primary underline font-body text-label-sm"
                                >
                                  View Aadhaar Document
                                </a>
                              )}
                            </span>
                          }
                        />
                      )}
                      {selectedDriver.rawFieldPresence.hasPan && (
                        <ProfileFieldRow
                          label="PAN Details"
                          value={
                            <span className="inline-flex flex-col sm:items-end gap-1">
                              {selectedDriver.panNumber && (
                                <span className="font-mono text-mono-sm">{selectedDriver.panNumber}</span>
                              )}
                              {selectedDriver.panDocumentUrl && (
                                <a
                                  href={selectedDriver.panDocumentUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-light-primary underline font-body text-label-sm"
                                >
                                  View PAN Document
                                </a>
                              )}
                            </span>
                          }
                        />
                      )}
                      {selectedDriver.rawFieldPresence.hasLicenseNumber && (
                        <ProfileFieldRow
                          label="Driving License Number"
                          value={selectedDriver.drivingLicenseNumber}
                          mono
                        />
                      )}
                      {selectedDriver.rawFieldPresence.hasLicenseExpiry && (
                        <ProfileFieldRow
                          label="License Expiry Date"
                          value={selectedDriver.licenseExpiryDate}
                        />
                      )}
                      {selectedDriver.rawFieldPresence.hasKycStatus && (
                        <ProfileFieldRow
                          label="Verification Status"
                          value={<KycStatusBadge value={selectedDriver.kycStatus} />}
                        />
                      )}
                      {selectedDriver.rawFieldPresence.hasLicenseDocument &&
                        selectedDriver.drivingLicenseDocumentUrl && (
                          <div className="pt-gutter-sm flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-body text-body-sm text-light-on-surface-variant">
                                Driving License Document
                              </span>
                              <a
                                href={selectedDriver.drivingLicenseDocumentUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-body text-label-sm text-light-primary underline"
                              >
                                <span>Open Document</span>
                                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                  open_in_new
                                </span>
                              </a>
                            </div>
                            <a
                              href={selectedDriver.drivingLicenseDocumentUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-md border border-light-outline-variant overflow-hidden bg-light-surface p-2"
                            >
                              <img
                                src={selectedDriver.drivingLicenseDocumentUrl}
                                alt={`Driving license document for ${selectedDriver.name}`}
                                className="w-full h-auto max-h-64 object-contain"
                              />
                            </a>
                          </div>
                        )}
                    </div>
                  )
                ) : (
                  <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                    {editForm.aadhaarNumber !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Aadhaar Number
                        </label>
                        <input
                          type="text"
                          value={editForm.aadhaarNumber}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, aadhaarNumber: e.target.value }))
                          }
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-mono text-base sm:text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    {editForm.panNumber !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          PAN Number
                        </label>
                        <input
                          type="text"
                          value={editForm.panNumber}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, panNumber: e.target.value }))
                          }
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-mono text-base sm:text-mono-sm uppercase text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    {editForm.drivingLicenseNumber !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Driving License Number
                        </label>
                        <input
                          type="text"
                          value={editForm.drivingLicenseNumber}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, drivingLicenseNumber: e.target.value }))
                          }
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-mono text-base sm:text-mono-sm uppercase text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    {editForm.licenseExpiryDate !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          License Expiry Date
                        </label>
                        <input
                          type="text"
                          value={editForm.licenseExpiryDate}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, licenseExpiryDate: e.target.value }))
                          }
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      <label className="font-body text-label-sm text-light-on-surface-variant">
                        KYC Verification Status
                      </label>
                      <select
                        value={editForm.kycStatus || 'Pending'}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, kycStatus: e.target.value }))
                        }
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                      >
                        <option value="Verified">Verified</option>
                        <option value="Pending">Pending</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Additional Information */}
            {(hasAnyAdditionalField || isInlineEditing) && (
              <section
                aria-label="Additional information"
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
              >
                <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                    local_shipping
                  </span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Additional Information
                  </h3>
                </header>
                {!isInlineEditing ? (
                  <div className="flex flex-col">
                    {selectedDriver.rawFieldPresence.hasRegistrationDate && (
                      <ProfileFieldRow
                        label="Registration Date"
                        value={formatRegDate(selectedDriver.registrationDateMs)}
                      />
                    )}
                    {selectedDriver.rawFieldPresence.hasAccountStatus && (
                      <ProfileFieldRow
                        label="Account Status"
                        value={<KycStatusBadge value={selectedDriver.accountStatus} />}
                      />
                    )}
                    {selectedDriver.rawFieldPresence.hasTruckDetails && (
                      <ProfileFieldRow
                        label="Associated Truck Details"
                        value={truckSummaryParts.join(' • ')}
                      />
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm pt-gutter-xs">
                    <div className="flex flex-col gap-1">
                      <label className="font-body text-label-sm text-light-on-surface-variant">
                        Account Status
                      </label>
                      <select
                        value={editForm.accountStatus || 'Active'}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, accountStatus: e.target.value }))
                        }
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Blocked">Blocked</option>
                      </select>
                    </div>
                    {editForm.truckNumber !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Truck Number
                        </label>
                        <input
                          type="text"
                          value={editForm.truckNumber}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, truckNumber: e.target.value }))
                          }
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-mono text-base sm:text-mono-sm uppercase text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                    {editForm.truckType !== undefined && (
                      <div className="flex flex-col gap-1">
                        <label className="font-body text-label-sm text-light-on-surface-variant">
                          Truck Type
                        </label>
                        <input
                          type="text"
                          value={editForm.truckType}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, truckType: e.target.value }))
                          }
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {editError && (
              <div
                role="alert"
                className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-sm font-body text-label-sm"
              >
                {editError}
              </div>
            )}

            {/* Bottom Action Buttons Bar */}
            <footer
              aria-label="Driver profile actions"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 sm:p-gutter-md shadow-sm grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2 sm:gap-gutter-sm"
            >
              {!isInlineEditing ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setBlockError(null);
                      setShowBlockConfirm(true);
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-light-error-container text-light-on-error-container hover:bg-red-700 hover:text-white font-body text-label-lg transition-colors duration-state-change cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      block
                    </span>
                    <span>Block Account</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenNotificationModal}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-brand-navy text-on-brand-navy hover:bg-brand-navy-hover font-body text-label-lg transition-colors duration-state-change cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      notifications_active
                    </span>
                    <span>Send Notification</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartInlineEdit(selectedDriver)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg transition-colors duration-state-change shadow-sm cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      edit_square
                    </span>
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelProfile}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-body text-label-lg transition-colors duration-state-change cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      close
                    </span>
                    <span>Cancel</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg transition-colors duration-state-change shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      save
                    </span>
                    <span>{editSaving ? 'Saving...' : 'Save Updates'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={editSaving}
                    onClick={handleCancelProfile}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-body text-label-lg transition-colors duration-state-change cursor-pointer disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      close
                    </span>
                    <span>Cancel</span>
                  </button>
                </>
              )}
            </footer>
          </form>
        </div>

        {/* MODAL A: BLOCK ACCOUNT (PERMANENT REMOVAL CONFIRMATION) */}
        {showBlockConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-gutter-md bg-brand-navy/60 backdrop-blur-xs">
            <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md sm:p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
              <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
                <div className="flex items-center gap-2 text-light-on-error-container">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    warning
                  </span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Confirm Permanent Driver Removal
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => !blockLoading && setShowBlockConfirm(false)}
                  aria-label="Close confirmation dialog"
                  className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>

              <div className="rounded-md bg-light-error-container/50 border border-light-error-container p-gutter-sm flex flex-col gap-1">
                <span className="font-body text-label-lg text-light-on-surface">
                  Driver Name: {selectedDriver.name}
                </span>
                <span className="font-mono text-mono-sm text-light-on-error-container">
                  Driver ID: {selectedDriver.driverId}
                </span>
              </div>

              <p className="font-body text-body-sm text-light-on-surface-variant leading-relaxed">
                This will permanently delete this driver&apos;s account record, remove
                their exclusive KYC documents from storage, and revoke their
                authentication access so they cannot log in again. Historical booking and payment
                records will be preserved safely.
              </p>

              {blockError && (
                <div
                  role="alert"
                  className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-sm font-body text-label-sm break-words"
                >
                  {blockError}
                </div>
              )}

              <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col-reverse sm:flex-row sm:justify-end gap-gutter-sm">
                <button
                  type="button"
                  disabled={blockLoading}
                  onClick={() => setShowBlockConfirm(false)}
                  className="w-full sm:w-auto px-gutter-md py-2 sm:py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
                >
                  Keep Account
                </button>
                <button
                  type="button"
                  disabled={blockLoading}
                  onClick={handleConfirmBlockAccount}
                  className="w-full sm:w-auto px-gutter-md py-2 sm:py-gutter-sm rounded bg-red-700 text-white font-body text-label-lg hover:bg-red-800 shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {blockLoading ? 'Removing Permanently...' : 'Confirm Block & Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL B: SEND NOTIFICATION */}
        {showNotificationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-gutter-md bg-brand-navy/60 backdrop-blur-xs">
            <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md sm:p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
              <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
                <div className="min-w-0">
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Send Notification to Driver
                  </h3>
                  <span className="font-body text-label-sm text-light-primary">
                    Recipient: {selectedDriver.name} ({selectedDriver.driverId})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => !notifSending && setShowNotificationModal(false)}
                  aria-label="Close notification modal"
                  className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>

              <form onSubmit={handleSendNotification} className="flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-1">
                  <label className="font-body text-label-lg text-light-on-surface">
                    Notification Title
                  </label>
                  <input
                    type="text"
                    required
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="e.g. KYC Document Update Required"
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-body text-label-lg text-light-on-surface">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    placeholder="Write a message for this driver..."
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>

                {notifError && (
                  <div
                    role="alert"
                    className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-sm font-body text-label-sm"
                  >
                    {notifError}
                  </div>
                )}

                <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col-reverse sm:flex-row sm:justify-end gap-gutter-sm">
                  <button
                    type="button"
                    disabled={notifSending}
                    onClick={() => setShowNotificationModal(false)}
                    className="w-full sm:w-auto px-gutter-md py-2 sm:py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={notifSending}
                    className="w-full sm:w-auto px-gutter-md py-2 sm:py-gutter-sm rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {notifSending ? 'Sending...' : 'Send Notification'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </>
    );
  };

  // =========================================================================
  // ALL DRIVERS LIST (ALWAYS VISIBLE)
  // =========================================================================
  const startRow = filteredDrivers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endRow = Math.min(safePage * PAGE_SIZE, filteredDrivers.length);

  return (
    <div className="flex flex-col gap-gutter-md">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-light-outline-variant bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetrySync}
            className="px-gutter-sm py-1 rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm ${
            feedback.type === 'success'
              ? 'border-light-primary bg-brand-mint text-on-brand-mint'
              : 'border-light-outline-variant bg-light-error-container text-light-on-error-container'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-label-sm font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <section
        aria-label="Driver KYC registry"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col"
      >
        {/* Search & Filter Toolbar */}
        <div className="p-gutter-md border-b border-light-outline-variant flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <div
              className="flex items-center gap-gutter-xs flex-wrap xl:border-r xl:border-light-outline-variant xl:pr-gutter-md"
              role="group"
              aria-label="Filter by KYC status"
            >
              <span className="font-body text-label-sm text-light-on-surface-variant mr-1">
                KYC:
              </span>
              {(['All', 'Verified', 'Pending', 'Rejected'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setKycFilter(status);
                    setCurrentPage(1);
                  }}
                  className={`px-gutter-sm py-1 rounded-full font-body text-label-sm transition-colors duration-state-change cursor-pointer ${
                    kycFilter === status
                      ? 'bg-brand-navy text-on-brand-navy'
                      : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-brand-mint hover:text-on-brand-mint'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-gutter-xs flex-wrap" role="group" aria-label="Filter by account status">
              <span className="font-body text-label-sm text-light-on-surface-variant mr-1">
                Account:
              </span>
              {(['All', 'Active', 'Blocked', 'Inactive'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setAccountFilter(status);
                    setCurrentPage(1);
                  }}
                  className={`px-gutter-sm py-1 rounded-full font-body text-label-sm transition-colors duration-state-change cursor-pointer ${
                    accountFilter === status
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-brand-mint hover:text-on-brand-mint'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <label className="relative flex items-center w-full xl:w-80">
            <span className="sr-only">Search drivers by name, Driver ID, or mobile number</span>
            <span
              className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-headline-md pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, Driver ID, mobile..."
              className="w-full rounded-md border border-light-outline-variant bg-light-surface pl-10 pr-gutter-md py-2 sm:py-gutter-xs font-body text-base sm:text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>
        </div>

        {/* Driver KYC Table (All Viewports with Horizontal Scroll on Narrow Screens) */}
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[960px] text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th className="px-3 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Driver
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Driver ID
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Mobile Number
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Email Address
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Driving License No
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  KYC Status
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Registration Date
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Account Status
                </th>
                <th className="px-3 py-3 last:pr-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant text-center whitespace-nowrap">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {loading ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                  >
                    Loading registered drivers...
                  </td>
                </tr>
              ) : paginatedDrivers.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                  >
                    {drivers.length === 0
                      ? 'No registered drivers found yet.'
                      : 'No drivers match your current search or filter criteria.'}
                  </td>
                </tr>
              ) : (
                paginatedDrivers.map((d) => (
                  <tr
                    key={d.id}
                    className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                  >
                    <td className="px-3 py-3 first:pl-gutter-md align-middle whitespace-nowrap">
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <DriverAvatar name={d.name} imageUrl={d.profileImage} />
                        <span className="font-body text-label-lg text-light-on-surface">
                          {d.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 align-middle whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded bg-brand-mint text-on-brand-mint font-mono text-mono-sm tabular-nums">
                        {d.driverId}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-middle font-body text-body-sm text-light-on-surface tabular-nums whitespace-nowrap">
                      {d.phone || '—'}
                    </td>
                    <td
                      title={d.email || ''}
                      className="px-3 py-3 align-middle font-body text-body-sm text-light-on-surface-variant max-w-[175px] truncate"
                    >
                      {d.email || '—'}
                    </td>
                    <td className="px-3 py-3 align-middle font-mono text-mono-sm text-light-on-surface whitespace-nowrap">
                      {d.drivingLicenseNumber || '—'}
                    </td>
                    <td className="px-3 py-3 align-middle whitespace-nowrap">
                      <KycStatusBadge value={d.kycStatus} />
                    </td>
                    <td className="px-3 py-3 align-middle font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatRegDate(d.registrationDateMs)}
                    </td>
                    <td className="px-3 py-3 align-middle whitespace-nowrap">
                      <KycStatusBadge value={d.accountStatus} />
                    </td>
                    <td className="px-3 py-3 last:pr-gutter-md align-middle text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenProfile(d)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-sm hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">
                          visibility
                        </span>
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer with Pagination */}
        <footer className="border-t border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
            Showing {startRow}–{endRow} of {filteredDrivers.length} drivers
            {filteredDrivers.length !== drivers.length ? ` (filtered from ${drivers.length})` : ''}
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-label-sm text-light-on-surface hover:border-light-primary disabled:opacity-50 cursor-pointer"
              >
                Previous
              </button>
              <span className="px-gutter-sm font-body text-label-sm text-light-on-surface-variant tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-label-sm text-light-on-surface hover:border-light-primary disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </footer>
      </section>

      {renderSelectedDriverModal()}
    </div>
  );
};
