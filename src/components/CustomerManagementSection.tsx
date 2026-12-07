import React, { useMemo, useState } from 'react';
import {
  blockCustomerAccount,
  type CustomerAccountFilter,
  filterCustomerList,
  updateCustomerProfile,
} from '../services/customerManagementService';
import type { CustomerAccountRecord, CustomerProfileUpdateInput } from '../types';

interface CustomerManagementSectionProps {
  customers: CustomerAccountRecord[];
  loading: boolean;
  error: string | null;
  onRetrySync: () => void;
  selectedCustomerId: string | null;
  onSelectCustomer: (customerId: string | null) => void;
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
  if (parts.length === 0) return 'CU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getAccountBadgeStyle = (status: string) => {
  const norm = status.trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (norm === 'active' || norm === 'verified') {
    return {
      pill: 'bg-status-delivered-bg text-status-delivered-text',
      dot: 'bg-status-delivered-text',
    };
  }
  if (norm === 'blocked' || norm === 'suspended' || norm === 'banned') {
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

const CustomerStatusBadge: React.FC<{ value: string }> = ({ value }) => {
  const style = getAccountBadgeStyle(value);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full font-body text-label-sm whitespace-nowrap ${style.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      <span>{value}</span>
    </span>
  );
};

const CustomerFieldRow: React.FC<{ label: string; value?: React.ReactNode; mono?: boolean }> = ({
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

export const CustomerManagementSection: React.FC<CustomerManagementSectionProps> = ({
  customers,
  loading,
  error,
  onRetrySync,
  selectedCustomerId,
  onSelectCustomer,
}) => {
  // Search, filter & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [accountFilter, setAccountFilter] = useState<CustomerAccountFilter>('All');
  const [currentPage, setCurrentPage] = useState(1);

  // Feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Inline edit state inside the Customer Profile popup box
  const [isInlineEditing, setIsInlineEditing] = useState(false);
  const [openedDirectlyInEdit, setOpenedDirectlyInEdit] = useState(false);
  const [editForm, setEditForm] = useState<CustomerProfileUpdateInput>({});
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Block modal state (triggered from table row Block action)
  const [blockingCustomer, setBlockingCustomer] = useState<CustomerAccountRecord | null>(null);
  const [blockLoading, setBlockLoading] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerId ? customers.find((c) => c.id === selectedCustomerId) ?? null : null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(
    () =>
      filterCustomerList(customers, {
        searchQuery,
        accountFilter,
      }),
    [customers, searchQuery, accountFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedCustomers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCustomers.slice(start, start + PAGE_SIZE);
  }, [filteredCustomers, safePage]);

  const populateEditForm = (customer: CustomerAccountRecord) => {
    setEditError(null);
    setEditForm({
      name: customer.rawFieldPresence.hasName ? customer.name : '',
      phone: customer.phone ?? '',
      email: customer.email ?? '',
      companyName: customer.companyName,
      city: customer.city,
      address: customer.address,
      accountStatus: customer.accountStatus,
    });
  };

  const handleOpenView = (customer: CustomerAccountRecord) => {
    setFeedback(null);
    setEditError(null);
    setIsInlineEditing(false);
    setOpenedDirectlyInEdit(false);
    onSelectCustomer(customer.id);
  };

  const handleCancelView = () => {
    if (isInlineEditing && !openedDirectlyInEdit) {
      setIsInlineEditing(false);
      setEditError(null);
      return;
    }
    setFeedback(null);
    setEditError(null);
    setIsInlineEditing(false);
    setOpenedDirectlyInEdit(false);
    onSelectCustomer(null);
  };

  const handleCloseModal = () => {
    if (editSaving) return;
    setFeedback(null);
    setEditError(null);
    setIsInlineEditing(false);
    setOpenedDirectlyInEdit(false);
    onSelectCustomer(null);
  };

  const handleOpenEdit = (customer: CustomerAccountRecord, fromRow = false) => {
    setFeedback(null);
    populateEditForm(customer);
    setOpenedDirectlyInEdit(fromRow);
    setIsInlineEditing(true);
    if (selectedCustomerId !== customer.id) {
      onSelectCustomer(customer.id);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setEditSaving(true);
    setEditError(null);
    try {
      await updateCustomerProfile(selectedCustomer, editForm);
      const updatedName = editForm.name || selectedCustomer.name;
      const updatedId = selectedCustomer.customerId;
      setIsInlineEditing(false);
      setOpenedDirectlyInEdit(false);
      setFeedback({
        type: 'success',
        text: `Updated customer profile for ${updatedName} (${updatedId}).`,
      });
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to update customer information.'
      );
    } finally {
      setEditSaving(false);
    }
  };

  const handleOpenBlock = (customer: CustomerAccountRecord) => {
    setBlockError(null);
    setBlockingCustomer(customer);
  };

  const handleConfirmBlock = async () => {
    if (!blockingCustomer) return;
    setBlockLoading(true);
    setBlockError(null);
    const targetName = blockingCustomer.name;
    const targetId = blockingCustomer.customerId;
    try {
      const result = await blockCustomerAccount(blockingCustomer);
      setBlockingCustomer(null);
      setFeedback({
        type: 'success',
        text: result.authDisabledViaBackend
          ? `Blocked login access and updated status to Blocked for ${targetName} (${targetId}). Record retained.`
          : `Updated account status to Blocked for ${targetName} (${targetId}) and retained record.`,
      });
    } catch (err) {
      setBlockError(
        err instanceof Error ? err.message : 'Failed to block customer account.'
      );
    } finally {
      setBlockLoading(false);
    }
  };

  // =========================================================================
  // CUSTOMER PROFILE POPUP BOX (MODAL OVERLAY ABOVE THE CUSTOMERS LIST)
  // =========================================================================
  const renderSelectedCustomerModal = () => {
    if (!selectedCustomer) return null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Customer profile for ${selectedCustomer.name}`}
        className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-gutter-md bg-brand-navy/60 backdrop-blur-xs"
      >
        <form
          onSubmit={handleSaveEdit}
          className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-light-surface border border-light-outline-variant rounded-lg p-3 sm:p-gutter-lg shadow-2xl flex flex-col gap-gutter-md"
        >
          {/* Selected Customer Profile Header */}
          <section
            aria-label="Selected customer profile header"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 sm:p-gutter-md shadow-sm flex items-start sm:items-center justify-between gap-2.5 sm:gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <span
                aria-hidden="true"
                className="w-14 h-14 rounded-full bg-brand-mint text-on-brand-mint font-headline text-headline-md flex items-center justify-center border border-light-outline-variant shrink-0"
              >
                {getInitials(selectedCustomer.name)}
              </span>
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-gutter-sm flex-wrap">
                  <h2 className="font-headline text-headline-md text-light-on-surface truncate">
                    {selectedCustomer.name}
                  </h2>
                  <span className="px-1.5 py-0.5 rounded bg-brand-mint text-on-brand-mint font-mono text-mono-sm tabular-nums">
                    {selectedCustomer.customerId}
                  </span>
                </div>
                <div>
                  <CustomerStatusBadge value={selectedCustomer.accountStatus} />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Close customer profile"
              className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md">close</span>
            </button>
          </section>

          {/* Customer Details Card (Read-Only or Inline Editable inside the same box) */}
          <section
            aria-label="Customer profile details"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
          >
            <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                  person
                </span>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Customer Profile Details
                </h3>
              </div>
              {isInlineEditing && (
                <span className="px-gutter-sm py-0.5 rounded-full bg-status-transit-bg text-status-transit-text font-body text-label-sm">
                  Editing Mode
                </span>
              )}
            </header>

            {!isInlineEditing ? (
              <div className="flex flex-col">
                {selectedCustomer.rawFieldPresence.hasName && (
                  <CustomerFieldRow label="Customer Name" value={selectedCustomer.name} />
                )}
                <CustomerFieldRow label="Customer ID" value={selectedCustomer.customerId} mono />
                {selectedCustomer.rawFieldPresence.hasPhone && (
                  <CustomerFieldRow label="Mobile Number" value={selectedCustomer.phone} mono />
                )}
                {selectedCustomer.rawFieldPresence.hasEmail && (
                  <CustomerFieldRow label="Email" value={selectedCustomer.email} />
                )}
                {selectedCustomer.rawFieldPresence.hasCompanyName && (
                  <CustomerFieldRow label="Company Name" value={selectedCustomer.companyName} />
                )}
                {selectedCustomer.rawFieldPresence.hasCity && (
                  <CustomerFieldRow label="City" value={selectedCustomer.city} />
                )}
                {selectedCustomer.rawFieldPresence.hasAddress && (
                  <CustomerFieldRow label="Address" value={selectedCustomer.address} />
                )}
                {selectedCustomer.rawFieldPresence.hasRegistrationDate && (
                  <CustomerFieldRow
                    label="Registration Date"
                    value={formatRegDate(selectedCustomer.registrationDateMs)}
                  />
                )}
                <CustomerFieldRow
                  label="Account Status"
                  value={<CustomerStatusBadge value={selectedCustomer.accountStatus} />}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-xs">
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="font-body text-label-lg text-light-on-surface">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.name ?? ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-body text-label-lg text-light-on-surface">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={editForm.phone ?? ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-body text-label-lg text-light-on-surface">
                    Email
                  </label>
                  <input
                    type="email"
                    value={editForm.email ?? ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>

                {editForm.companyName !== undefined && (
                  <div className="flex flex-col gap-1">
                    <label className="font-body text-label-lg text-light-on-surface">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={editForm.companyName}
                      onChange={(e) => setEditForm((f) => ({ ...f, companyName: e.target.value }))}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>
                )}

                {editForm.city !== undefined && (
                  <div className="flex flex-col gap-1">
                    <label className="font-body text-label-lg text-light-on-surface">
                      City
                    </label>
                    <input
                      type="text"
                      value={editForm.city}
                      onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>
                )}

                {editForm.address !== undefined && (
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="font-body text-label-lg text-light-on-surface">
                      Address
                    </label>
                    <input
                      type="text"
                      value={editForm.address}
                      onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="font-body text-label-lg text-light-on-surface">
                    Account Status
                  </label>
                  <select
                    value={editForm.accountStatus || 'Active'}
                    onChange={(e) => setEditForm((f) => ({ ...f, accountStatus: e.target.value }))}
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-sm py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Blocked">Blocked</option>
                  </select>
                </div>
              </div>
            )}

            {editError && (
              <div
                role="alert"
                className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-sm font-body text-label-sm"
              >
                {editError}
              </div>
            )}
          </section>

          {/* Bottom Action Buttons Bar */}
          <footer
            aria-label="Customer profile actions"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 sm:p-gutter-md shadow-sm grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2 sm:gap-gutter-sm"
          >
            {!isInlineEditing ? (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenEdit(selectedCustomer, false)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-lg transition-colors duration-state-change shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    edit_square
                  </span>
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={handleCancelView}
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
                  onClick={handleCancelView}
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
    );
  };

  // =========================================================================
  // ALL CUSTOMERS TABLE (ALWAYS VISIBLE)
  // =========================================================================
  const startRow = filteredCustomers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endRow = Math.min(safePage * PAGE_SIZE, filteredCustomers.length);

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
        aria-label="Customers management table"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col"
      >
        {/* Search & Account Status Filter Toolbar */}
        <div className="p-gutter-md border-b border-light-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div
            className="flex items-center gap-gutter-xs flex-wrap"
            role="group"
            aria-label="Filter by account status"
          >
            <span className="font-body text-label-sm text-light-on-surface-variant mr-1">
              Status:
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
                    ? 'bg-brand-navy text-on-brand-navy'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-brand-mint hover:text-on-brand-mint'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <label className="relative flex items-center w-full md:w-80">
            <span className="sr-only">Search customers by name, ID, mobile, or email</span>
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
              placeholder="Search name, ID, mobile, email..."
              className="w-full rounded-md border border-light-outline-variant bg-light-surface pl-10 pr-gutter-md py-2 sm:py-gutter-xs font-body text-base sm:text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>
        </div>

        {/* Customer Directory Table (All Viewports with Horizontal Scroll on Narrow Screens) */}
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[860px] text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th className="px-3 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Customer Name
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Customer ID
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Mobile Number
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Email
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Registration Date
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Account Status
                </th>
                <th className="px-3 py-3 last:pr-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant text-center whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                  >
                    Loading registered customers...
                  </td>
                </tr>
              ) : paginatedCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                  >
                    {customers.length === 0
                      ? 'No registered customers found yet.'
                      : 'No customers match your current search or filter criteria.'}
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                  >
                    <td className="px-3 py-3 first:pl-gutter-md align-middle font-body text-label-lg text-light-on-surface whitespace-nowrap">
                      {c.name}
                    </td>
                    <td className="px-3 py-3 align-middle whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded bg-brand-mint text-on-brand-mint font-mono text-mono-sm tabular-nums">
                        {c.customerId}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-middle font-body text-body-sm text-light-on-surface tabular-nums whitespace-nowrap">
                      {c.phone || '—'}
                    </td>
                    <td
                      title={c.email || ''}
                      className="px-3 py-3 align-middle font-body text-body-sm text-light-on-surface-variant max-w-[200px] truncate"
                    >
                      {c.email || '—'}
                    </td>
                    <td className="px-3 py-3 align-middle font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatRegDate(c.registrationDateMs)}
                    </td>
                    <td className="px-3 py-3 align-middle whitespace-nowrap">
                      <CustomerStatusBadge value={c.accountStatus} />
                    </td>
                    <td className="px-3 py-3 last:pr-gutter-md align-middle text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => handleOpenView(c)}
                          className="px-2.5 py-1.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-sm hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(c, true)}
                          className="px-2.5 py-1.5 rounded-md bg-brand-mint text-on-brand-mint font-body text-label-sm hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={c.isBlocked}
                          title={c.isBlocked ? 'Customer account is already blocked' : 'Block customer login access'}
                          onClick={() => handleOpenBlock(c)}
                          className="px-2.5 py-1.5 rounded-md bg-light-error-container text-light-on-error-container font-body text-label-sm hover:bg-red-700 hover:text-white transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          Block
                        </button>
                      </div>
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
            Showing {startRow}–{endRow} of {filteredCustomers.length} customers
            {filteredCustomers.length !== customers.length
              ? ` (filtered from ${customers.length})`
              : ''}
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

      {renderSelectedCustomerModal()}

      {/* Block Customer Confirmation Modal */}
      {blockingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-gutter-md bg-brand-navy/60 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md sm:p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-2 text-light-on-error-container">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  block
                </span>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Confirm Customer Block
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !blockLoading && setBlockingCustomer(null)}
                aria-label="Close block confirmation"
                className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="rounded-md bg-light-error-container/50 border border-light-error-container p-gutter-sm flex flex-col gap-1">
              <span className="font-body text-label-lg text-light-on-surface">
                Customer Name: {blockingCustomer.name}
              </span>
              <span className="font-mono text-mono-sm text-light-on-error-container">
                Customer ID: {blockingCustomer.customerId}
              </span>
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant leading-relaxed">
              This will block this customer&apos;s login access and update their account status to{' '}
              <strong>Blocked</strong>. The customer record will be retained for
              admin records.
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
                onClick={() => setBlockingCustomer(null)}
                className="w-full sm:w-auto px-gutter-md py-2 sm:py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={blockLoading}
                onClick={handleConfirmBlock}
                className="w-full sm:w-auto px-gutter-md py-2 sm:py-gutter-sm rounded bg-red-700 text-white font-body text-label-lg hover:bg-red-800 shadow-sm cursor-pointer disabled:opacity-60"
              >
                {blockLoading ? 'Blocking...' : 'Confirm Block'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
