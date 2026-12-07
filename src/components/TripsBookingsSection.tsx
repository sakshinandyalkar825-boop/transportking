import React, { useState } from 'react';
import {
  deleteTripRecord,
  formatKolkataDate,
} from '../services/tripsBookingsService';
import type { DailyBookingItem, DailyTripItem } from '../types';

export type TripsBookingsSubView = 'bookings' | 'trips';

interface TripsBookingsSectionProps {
  subView: TripsBookingsSubView;
  onChangeSubView: (view: TripsBookingsSubView) => void;
  bookings: DailyBookingItem[];
  trips: DailyTripItem[];
  todayKolkataKey: string;
  loading: boolean;
  error: string | null;
  onRetrySync: () => void;
}

const getStatusBadgeClasses = (status: string) => {
  const norm = status.trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (
    norm === 'in transit' ||
    norm === 'ongoing' ||
    norm === 'en route' ||
    norm === 'active' ||
    norm === 'started' ||
    norm === 'dispatched' ||
    norm === 'running' ||
    norm === 'live'
  ) {
    return {
      pill: 'bg-status-transit-bg text-status-transit-text',
      dot: 'bg-status-transit-text',
    };
  }
  if (norm === 'assigned' || norm === 'confirmed' || norm === 'accepted') {
    return {
      pill: 'bg-status-assigned-bg text-status-assigned-text',
      dot: 'bg-status-assigned-text',
    };
  }
  if (norm === 'quoted' || norm === 'pending' || norm === 'loading' || norm === 'unloading') {
    return {
      pill: 'bg-status-quoted-bg text-status-quoted-text',
      dot: 'bg-status-quoted-text',
    };
  }
  if (norm === 'new') {
    return {
      pill: 'bg-status-new-bg text-status-new-text',
      dot: 'bg-status-new-text',
    };
  }
  if (norm === 'delivered' || norm === 'completed' || norm === 'complete') {
    return {
      pill: 'bg-status-delivered-bg text-status-delivered-text',
      dot: 'bg-status-delivered-text',
    };
  }
  if (norm === 'cancelled' || norm === 'canceled' || norm === 'rejected') {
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

const cleanLocation = (loc: string) =>
  loc
    .split(',')[0]
    .replace(/\s*\(.*?\)/g, '')
    .trim() || loc;

const StatusBadge: React.FC<{ value: string }> = ({ value }) => {
  const badge = getStatusBadgeClasses(value);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full font-body text-label-sm whitespace-nowrap ${badge.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} aria-hidden="true" />
      <span>{value}</span>
    </span>
  );
};

export const TripsBookingsSection: React.FC<TripsBookingsSectionProps> = ({
  subView,
  onChangeSubView,
  bookings,
  trips,
  todayKolkataKey,
  loading,
  error,
  onRetrySync,
}) => {
  const [deletingTrip, setDeletingTrip] = useState<DailyTripItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const todayDisplay = formatKolkataDate(null, todayKolkataKey);

  const handleRequestDeleteTrip = (trip: DailyTripItem) => {
    setDeleteError(null);
    setDeletingTrip(trip);
  };

  const handleConfirmDeleteTrip = async () => {
    if (!deletingTrip) return;
    setDeleteLoading(true);
    setDeleteError(null);
    const deletedTripId = deletingTrip.tripId;
    try {
      await deleteTripRecord(deletingTrip);
      setDeletingTrip(null);
      setFeedback({
        type: 'success',
        text: `Trip ${deletedTripId} has been deleted successfully. Associated customer, driver, booking, and payment records were preserved.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete trip record.';
      setDeleteError(msg);
      setFeedback({
        type: 'error',
        text: msg,
      });
    } finally {
      setDeleteLoading(false);
    }
  };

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

      {/* Top Segmented Toggle Bar + IST Date Badge */}
      <section
        aria-label="Trips and bookings view selector"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 sm:p-gutter-md shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-gutter-md"
      >
        <div
          role="tablist"
          aria-label="Toggle between Bookings and Trips"
          className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'bookings'}
            onClick={() => onChangeSubView('bookings')}
            className={`inline-flex items-center justify-center gap-2 px-gutter-md py-gutter-xs rounded-md font-body text-label-lg transition-colors duration-state-change cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              subView === 'bookings'
                ? 'bg-light-primary text-light-on-primary shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              receipt_long
            </span>
            <span>Bookings</span>
            <span
              className={`px-1.5 py-0.5 rounded-full font-body text-label-sm tabular-nums ${
                subView === 'bookings'
                  ? 'bg-brand-navy text-on-brand-navy'
                  : 'bg-light-surface-container text-light-on-surface-variant'
              }`}
            >
              {bookings.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subView === 'trips'}
            onClick={() => onChangeSubView('trips')}
            className={`inline-flex items-center justify-center gap-2 px-gutter-md py-gutter-xs rounded-md font-body text-label-lg transition-colors duration-state-change cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              subView === 'trips'
                ? 'bg-light-primary text-light-on-primary shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              local_shipping
            </span>
            <span>Trips</span>
            <span
              className={`px-1.5 py-0.5 rounded-full font-body text-label-sm tabular-nums ${
                subView === 'trips'
                  ? 'bg-brand-navy text-on-brand-navy'
                  : 'bg-light-surface-container text-light-on-surface-variant'
              }`}
            >
              {trips.length}
            </span>
          </button>
        </div>

        <div className="w-full sm:w-auto inline-flex items-center justify-center sm:justify-start gap-2 px-gutter-sm py-1.5 sm:py-1 rounded-md sm:rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            calendar_today
          </span>
          <span>Today (IST): {todayDisplay}</span>
        </div>
      </section>

      {/* =================================================================
          SUB-VIEW 1: TODAY'S BOOKINGS (NO DELETE OPTION)
          ================================================================= */}
      {subView === 'bookings' && (
        <section
          aria-label="Today's customer bookings"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col"
        >
          <header className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="min-w-0">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Today&apos;s Bookings
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Customer bookings created on {todayDisplay} (Asia/Kolkata)
              </p>
            </div>
            <span className="px-gutter-sm py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm tabular-nums shrink-0">
              {bookings.length} Today
            </span>
          </header>

          {/* Bookings Table (All Viewports with Horizontal Scroll on Narrow Screens) */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[960px] text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-2.5 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Booking ID
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Customer Name
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Customer Mobile
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Pickup Location
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Drop Location
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Truck / Vehicle
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Booking Date
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Booking Time
                  </th>
                  <th className="px-2.5 py-3 last:pr-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Booking Status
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
                      Loading today&apos;s bookings...
                    </td>
                  </tr>
                ) : bookings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                    >
                      No bookings for today
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr
                      key={b.id}
                      className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                    >
                      <td className="px-2.5 py-3 first:pl-gutter-md align-middle whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded bg-brand-mint text-on-brand-mint font-mono text-mono-sm tabular-nums">
                          {b.bookingId}
                        </span>
                      </td>
                      <td className="px-2.5 py-3 align-middle font-body text-label-lg text-light-on-surface whitespace-nowrap">
                        {b.customerName}
                      </td>
                      <td className="px-2.5 py-3 align-middle font-body text-body-sm text-light-on-surface tabular-nums whitespace-nowrap">
                        {b.customerMobile}
                      </td>
                      <td
                        title={b.pickupLocation}
                        className="px-2.5 py-3 align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap"
                      >
                        {cleanLocation(b.pickupLocation)}
                      </td>
                      <td
                        title={b.dropLocation}
                        className="px-2.5 py-3 align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap"
                      >
                        {cleanLocation(b.dropLocation)}
                      </td>
                      <td
                        title={b.vehicleDetails}
                        className="px-2.5 py-3 align-middle font-body text-body-sm text-light-on-surface-variant max-w-[170px] truncate"
                      >
                        {b.vehicleDetails}
                      </td>
                      <td className="px-2.5 py-3 align-middle font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {b.bookingDateText}
                      </td>
                      <td className="px-2.5 py-3 align-middle font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {b.bookingTimeText}
                      </td>
                      <td className="px-2.5 py-3 last:pr-gutter-md align-middle whitespace-nowrap">
                        <StatusBadge value={b.bookingStatus} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* =================================================================
          SUB-VIEW 2: TODAY'S TRIPS (WITH DELETE TRIP ACTION)
          ================================================================= */}
      {subView === 'trips' && (
        <section
          aria-label="Today's trips"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col"
        >
          <header className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="min-w-0">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Today&apos;s Trips
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Trips scheduled or running on {todayDisplay} (Asia/Kolkata)
              </p>
            </div>
            <span className="px-gutter-sm py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm tabular-nums shrink-0">
              {trips.length} Today
            </span>
          </header>

          {/* Trips Table (All Viewports with Horizontal Scroll on Narrow Screens) */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-2.5 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Trip ID
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Booking ID
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Customer Name
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Driver Name
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Vehicle Number
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Pickup Location
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Drop Location
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Trip Start Time
                  </th>
                  <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                    Trip Status
                  </th>
                  <th className="px-2.5 py-3 last:pr-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant text-center whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {loading ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                    >
                      Loading today&apos;s trips...
                    </td>
                  </tr>
                ) : trips.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-gutter-md py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                    >
                      No trips for today
                    </td>
                  </tr>
                ) : (
                  trips.map((t) => (
                    <tr
                      key={t.id}
                      className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                    >
                      <td className="px-2.5 py-3 first:pl-gutter-md align-middle whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded bg-brand-mint text-on-brand-mint font-mono text-mono-sm tabular-nums">
                          {t.tripId}
                        </span>
                      </td>
                      <td className="px-2.5 py-3 align-middle font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {t.bookingId}
                      </td>
                      <td className="px-2.5 py-3 align-middle font-body text-label-lg text-light-on-surface whitespace-nowrap">
                        {t.customerName}
                      </td>
                      <td className="px-2.5 py-3 align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap">
                        {t.driverName}
                      </td>
                      <td className="px-2.5 py-3 align-middle font-mono text-mono-sm text-light-primary whitespace-nowrap">
                        {t.vehicleNumber}
                      </td>
                      <td
                        title={t.pickupLocation}
                        className="px-2.5 py-3 align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap"
                      >
                        {cleanLocation(t.pickupLocation)}
                      </td>
                      <td
                        title={t.dropLocation}
                        className="px-2.5 py-3 align-middle font-body text-body-sm text-light-on-surface whitespace-nowrap"
                      >
                        {cleanLocation(t.dropLocation)}
                      </td>
                      <td className="px-2.5 py-3 align-middle font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {t.tripStartTimeText}
                      </td>
                      <td className="px-2.5 py-3 align-middle whitespace-nowrap">
                        <StatusBadge value={t.tripStatus} />
                      </td>
                      <td className="px-2.5 py-3 last:pr-gutter-md align-middle text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRequestDeleteTrip(t)}
                          title={`Delete Trip ${t.tripId}`}
                          aria-label={`Delete Trip ${t.tripId}`}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-light-error-container text-light-on-error-container hover:bg-red-700 hover:text-white font-body text-label-sm transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined !text-[15px]" aria-hidden="true">
                            delete
                          </span>
                          <span>Delete Trip</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Delete Trip Confirmation Modal */}
      {deletingTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-gutter-md bg-brand-navy/60 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md sm:p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-2 text-light-on-error-container">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  delete_forever
                </span>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Delete Trip Record
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !deleteLoading && setDeletingTrip(null)}
                aria-label="Close delete trip confirmation"
                className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="rounded-md bg-light-error-container/50 border border-light-error-container p-gutter-sm flex flex-col gap-1">
              <span className="font-mono text-mono-sm text-light-on-error-container">
                Trip ID: {deletingTrip.tripId}
              </span>
              <span className="font-body text-body-sm text-light-on-surface">
                {deletingTrip.pickupLocation} → {deletingTrip.dropLocation}
              </span>
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant leading-relaxed">
              Are you sure you want to delete trip <strong>{deletingTrip.tripId}</strong>? Only this
              trip record will be removed. Associated customer, driver, booking, and
              payment records will not be deleted.
            </p>

            {deleteError && (
              <div
                role="alert"
                className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-sm font-body text-label-sm break-words"
              >
                {deleteError}
              </div>
            )}

            <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col-reverse sm:flex-row sm:justify-end gap-gutter-sm">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setDeletingTrip(null)}
                className="w-full sm:w-auto px-gutter-md py-2 sm:py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleConfirmDeleteTrip}
                className="w-full sm:w-auto px-gutter-md py-2 sm:py-gutter-sm rounded bg-red-700 text-white font-body text-label-lg hover:bg-red-800 shadow-sm cursor-pointer disabled:opacity-60"
              >
                {deleteLoading ? 'Deleting...' : 'Confirm Delete Trip'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
