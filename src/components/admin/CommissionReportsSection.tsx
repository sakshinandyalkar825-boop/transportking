import React, { useMemo, useState } from 'react';
import type { CommissionAppliedSource, CommissionReportRecord } from '../../types';
import {
  deleteCommissionReportRecord,
  exportCommissionReportsCSV,
  updateCommissionReportStatus,
} from '../../services/territoryCommissionFirebaseService';

interface CommissionReportsSectionProps {
  reports: CommissionReportRecord[];
  loading: boolean;
  onNavigateCalculator: () => void;
}

export const CommissionReportsSection: React.FC<CommissionReportsSectionProps> = ({
  reports,
  loading,
  onNavigateCalculator,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | CommissionAppliedSource>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Calculated' | 'Settled'>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const uniqueStates = useMemo(
    () =>
      Array.from(new Set(reports.map((r) => r.state).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [reports]
  );

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (sourceFilter !== 'all' && r.appliedSource !== sourceFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (stateFilter !== 'all' && r.state !== stateFilter) return false;
      if (fromDate && r.bookingDateKey < fromDate) return false;
      if (toDate && r.bookingDateKey > toDate) return false;
      if (!q) return true;
      return [
        r.bookingRef,
        r.originLabel,
        r.destinationLabel,
        r.state,
        r.district,
        r.taluka,
        r.village,
        r.selectedSlabLabel,
        r.bookingDateKey,
      ]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    });
  }, [reports, searchQuery, sourceFilter, statusFilter, stateFilter, fromDate, toDate]);

  const summary = useMemo(() => {
    let totalCommission = 0;
    let totalBookingAmount = 0;
    let areaWiseCommission = 0;
    let distanceWiseCommission = 0;
    let areaCount = 0;
    let distanceCount = 0;

    for (const r of filteredReports) {
      totalCommission += r.commissionAmount;
      totalBookingAmount += r.bookingAmount;
      if (r.appliedSource === 'area_specific') {
        areaWiseCommission += r.commissionAmount;
        areaCount += 1;
      } else {
        distanceWiseCommission += r.commissionAmount;
        distanceCount += 1;
      }
    }

    return {
      totalCommission: Number(totalCommission.toFixed(2)),
      totalBookingAmount: Number(totalBookingAmount.toFixed(2)),
      areaWiseCommission: Number(areaWiseCommission.toFixed(2)),
      distanceWiseCommission: Number(distanceWiseCommission.toFixed(2)),
      areaCount,
      distanceCount,
    };
  }, [filteredReports]);

  // Date-Wise Commission Grouping
  const dateWiseSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        dateKey: string;
        count: number;
        bookingAmount: number;
        areaCommission: number;
        distanceCommission: number;
        totalCommission: number;
      }
    >();

    for (const r of filteredReports) {
      const existing = map.get(r.bookingDateKey) || {
        dateKey: r.bookingDateKey,
        count: 0,
        bookingAmount: 0,
        areaCommission: 0,
        distanceCommission: 0,
        totalCommission: 0,
      };
      existing.count += 1;
      existing.bookingAmount += r.bookingAmount;
      existing.totalCommission += r.commissionAmount;
      if (r.appliedSource === 'area_specific') {
        existing.areaCommission += r.commissionAmount;
      } else {
        existing.distanceCommission += r.commissionAmount;
      }
      map.set(r.bookingDateKey, existing);
    }

    return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [filteredReports]);

  const handleToggleSettled = async (rec: CommissionReportRecord) => {
    try {
      await updateCommissionReportStatus(
        rec.id,
        rec.status === 'Settled' ? 'Calculated' : 'Settled'
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update commission status.',
      });
    }
  };

  const handleDeleteRecord = async (rec: CommissionReportRecord) => {
    try {
      await deleteCommissionReportRecord(rec.id);
      setFeedback({ type: 'success', text: 'Commission record removed.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete record.',
      });
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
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

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-sm sm:gap-gutter-md">
        <article className="bg-gradient-to-br from-brand-navy to-light-primary text-on-brand-navy rounded-lg p-gutter-md shadow-md flex flex-col justify-between gap-2">
          <span className="font-body text-body-sm text-brand-mint">Total Commission</span>
          <div className="font-display text-display-lg-mobile text-white tabular-nums">
            ₹{summary.totalCommission.toLocaleString('en-IN')}
          </div>
          <span className="font-body text-label-sm text-brand-mint">
            Across {filteredReports.length} filtered calculation records
          </span>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Area-Wise Commission
          </span>
          <div className="font-display text-display-lg-mobile text-light-on-surface tabular-nums">
            ₹{summary.areaWiseCommission.toLocaleString('en-IN')}
          </div>
          <span className="font-body text-label-sm text-light-primary">
            {summary.areaCount} Area Priority overrides
          </span>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Distance-Wise Commission
          </span>
          <div className="font-display text-display-lg-mobile text-light-on-surface tabular-nums">
            ₹{summary.distanceWiseCommission.toLocaleString('en-IN')}
          </div>
          <span className="font-body text-label-sm text-light-primary">
            {summary.distanceCount} Road-Distance Slab calculations
          </span>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Total Booking Amount
          </span>
          <div className="font-display text-display-lg-mobile text-light-on-surface tabular-nums">
            ₹{summary.totalBookingAmount.toLocaleString('en-IN')}
          </div>
          <span className="font-body text-label-sm text-light-on-surface-variant">
            Gross freight volume in filtered range
          </span>
        </article>
      </section>

      {/* Search, Filters, Date-Range Selector & Export */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search route, area, slab..."
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          />

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | CommissionAppliedSource)}
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          >
            <option value="all">All Rule Types</option>
            <option value="area_specific">Area-Wise Priority Only</option>
            <option value="distance_slab">Distance-Wise Slab Only</option>
          </select>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          >
            <option value="all">All States</option>
            {uniqueStates.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="From Date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          />

          <input
            type="date"
            aria-label="To Date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['all', 'Calculated', 'Settled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-full font-body text-label-sm cursor-pointer ${
                  statusFilter === st
                    ? 'bg-brand-navy text-on-brand-navy'
                    : 'bg-light-surface-container-low text-light-on-surface-variant'
                }`}
              >
                {st === 'all' ? 'All Statuses' : st}
              </button>
            ))}
            {(fromDate || toDate || searchQuery || sourceFilter !== 'all' || stateFilter !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSourceFilter('all');
                  setStatusFilter('all');
                  setStateFilter('all');
                  setFromDate('');
                  setToDate('');
                }}
                className="px-2.5 py-1 font-body text-label-sm text-light-primary underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNavigateCalculator}
              className="px-3 py-1.5 rounded-md bg-brand-mint text-on-brand-mint font-body text-label-sm cursor-pointer"
            >
              + New Calculation
            </button>
            <button
              type="button"
              disabled={filteredReports.length === 0}
              onClick={() => exportCommissionReportsCSV(filteredReports)}
              className="px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-sm cursor-pointer disabled:opacity-50"
            >
              Export CSV
            </button>
          </div>
        </div>
      </section>

      {/* Date-Wise Commission Summary */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col">
        <header className="p-gutter-md border-b border-light-outline-variant flex items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Date-Wise Commission Summary
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Daily totals broken down into Area-Wise and Distance-Wise commissions
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-brand-mint text-on-brand-mint font-body text-label-sm">
            {dateWiseSummary.length} Days
          </span>
        </header>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th className="px-3 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Date
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Records
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Booking Amount
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Area-Wise Commission
                </th>
                <th className="px-3 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Distance-Wise Commission
                </th>
                <th className="px-3 py-3 last:pr-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Total Commission
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {dateWiseSummary.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-gutter-md py-gutter-lg text-center text-body-sm text-light-on-surface-variant">
                    No commission records in the selected date range yet. Use the Calculator in Distance Slab Management to calculate &amp; save booking commissions.
                  </td>
                </tr>
              ) : (
                dateWiseSummary.map((row) => (
                  <tr key={row.dateKey} className="hover:bg-light-surface-container-low">
                    <td className="px-3 py-3 first:pl-gutter-md font-mono text-mono-sm text-light-on-surface whitespace-nowrap">
                      {row.dateKey}
                    </td>
                    <td className="px-3 py-3 font-body text-body-sm text-light-on-surface tabular-nums whitespace-nowrap">
                      {row.count}
                    </td>
                    <td className="px-3 py-3 font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                      ₹{row.bookingAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-3 font-mono text-mono-sm text-light-primary tabular-nums whitespace-nowrap">
                      ₹{row.areaCommission.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-3 font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                      ₹{row.distanceCommission.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-3 last:pr-gutter-md font-mono text-mono-sm font-bold text-light-primary tabular-nums whitespace-nowrap">
                      ₹{row.totalCommission.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detailed Commission Ledger Table (Zero Internal Firebase Document IDs Displayed) */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col">
        <header className="p-gutter-md border-b border-light-outline-variant flex items-center justify-between gap-2">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Booking Commission Records
          </h2>
          <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
            Showing {filteredReports.length} records
          </span>
        </header>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th className="px-2.5 py-3 first:pl-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Date
                </th>
                <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Reference &amp; Route
                </th>
                <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Booking Amount
                </th>
                <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Road Distance
                </th>
                <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Rule Source
                </th>
                <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Commission %
                </th>
                <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Commission Amount
                </th>
                <th className="px-2.5 py-3 font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant whitespace-nowrap">
                  Status
                </th>
                <th className="px-2.5 py-3 last:pr-gutter-md font-body text-label-sm uppercase tracking-wider text-light-on-surface-variant text-center whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                    Loading commission reports...
                  </td>
                </tr>
              ) : filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-gutter-md py-gutter-xl text-center text-body-sm text-light-on-surface-variant">
                    No matching commission records found.
                  </td>
                </tr>
              ) : (
                filteredReports.map((r) => (
                  <tr key={r.id} className="hover:bg-light-surface-container-low">
                    <td className="px-2.5 py-3 first:pl-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {r.bookingDateKey}
                    </td>
                    <td className="px-2.5 py-3 whitespace-nowrap">
                      <div className="font-body text-label-lg text-light-on-surface">
                        {r.bookingRef}
                      </div>
                      <div className="font-body text-label-sm text-light-on-surface-variant">
                        {r.originLabel} → {r.destinationLabel}
                      </div>
                    </td>
                    <td className="px-2.5 py-3 font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                      ₹{r.bookingAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-2.5 py-3 font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                      {r.roadDistanceKm} KM
                    </td>
                    <td className="px-2.5 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full font-body text-label-sm ${
                          r.appliedSource === 'area_specific'
                            ? 'bg-status-assigned-bg text-status-assigned-text'
                            : 'bg-brand-mint text-on-brand-mint'
                        }`}
                      >
                        {r.appliedSource === 'area_specific'
                          ? 'Area-Wise Priority'
                          : `Slab: ${r.selectedSlabLabel}`}
                      </span>
                    </td>
                    <td className="px-2.5 py-3 font-mono text-mono-sm text-light-primary font-bold tabular-nums whitespace-nowrap">
                      {r.commissionPercent}%
                    </td>
                    <td className="px-2.5 py-3 font-mono text-mono-sm text-light-primary font-bold tabular-nums whitespace-nowrap">
                      ₹{r.commissionAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-2.5 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleToggleSettled(r)}
                        className={`px-2 py-0.5 rounded-full font-body text-label-sm cursor-pointer ${
                          r.status === 'Settled'
                            ? 'bg-status-delivered-bg text-status-delivered-text'
                            : 'bg-status-quoted-bg text-status-quoted-text'
                        }`}
                      >
                        {r.status}
                      </button>
                    </td>
                    <td className="px-2.5 py-3 last:pr-gutter-md text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleDeleteRecord(r)}
                        className="px-2.5 py-1 rounded-md bg-light-error-container text-light-on-error-container font-body text-label-sm cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
