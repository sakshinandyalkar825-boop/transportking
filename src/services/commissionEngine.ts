import type {
  AreaCommissionRecord,
  CommissionCalculationResult,
  DistanceSlabRecord,
} from '../types';

export const MINIMUM_SLAB_COMMISSION_PERCENT = 3;

export const INITIAL_DEFAULT_SLABS: Array<Omit<DistanceSlabRecord, 'id' | 'createdAtMs' | 'updatedAtMs'>> = [
  { label: '0–25 KM', minKm: 0, maxKm: 25, commissionPercent: 3, status: 'Active' },
  { label: '26–50 KM', minKm: 26, maxKm: 50, commissionPercent: 4, status: 'Active' },
  { label: '51–100 KM', minKm: 51, maxKm: 100, commissionPercent: 5, status: 'Active' },
  { label: '101–200 KM', minKm: 101, maxKm: 200, commissionPercent: 6, status: 'Active' },
  { label: '201–500 KM', minKm: 201, maxKm: 500, commissionPercent: 7, status: 'Active' },
  { label: '501–1000 KM', minKm: 501, maxKm: 1000, commissionPercent: 8, status: 'Active' },
  { label: 'Above 1000 KM', minKm: 1001, maxKm: null, commissionPercent: 9, status: 'Active' },
];

export const formatSlabRangeLabel = (minKm: number, maxKm: number | null): string => {
  if (maxKm === null) {
    return minKm <= 0 ? 'All Distances' : `Above ${Math.max(0, minKm - 1)} KM`;
  }
  return `${minKm}–${maxKm} KM`;
};

export const sortDistanceSlabs = (slabs: DistanceSlabRecord[]): DistanceSlabRecord[] =>
  [...slabs].sort((a, b) => {
    if (a.minKm !== b.minKm) return a.minKm - b.minKm;
    if (a.maxKm === null && b.maxKm !== null) return 1;
    if (a.maxKm !== null && b.maxKm === null) return -1;
    return (a.maxKm ?? 0) - (b.maxKm ?? 0);
  });

/**
 * Validates a distance slab list (used when adding, editing, or deleting a slab)
 * to ensure commission >= 3%, zero overlapping ranges, and no missing distance gaps.
 */
export const validateDistanceSlabs = (
  candidateSlabs: Array<Pick<DistanceSlabRecord, 'id' | 'minKm' | 'maxKm' | 'commissionPercent' | 'status'>>
): string | null => {
  if (candidateSlabs.length === 0) {
    return 'At least one distance slab must exist.';
  }

  for (const s of candidateSlabs) {
    if (!Number.isFinite(s.minKm) || s.minKm < 0) {
      return 'Minimum distance must be 0 KM or greater.';
    }
    if (s.maxKm !== null && (!Number.isFinite(s.maxKm) || s.maxKm < s.minKm)) {
      return `Maximum distance (${s.maxKm}) cannot be less than minimum distance (${s.minKm}).`;
    }
    if (!Number.isFinite(s.commissionPercent) || s.commissionPercent < MINIMUM_SLAB_COMMISSION_PERCENT) {
      return `Commission percentage must start from ${MINIMUM_SLAB_COMMISSION_PERCENT}% or higher.`;
    }
    if (s.commissionPercent > 100) {
      return 'Commission percentage cannot exceed 100%.';
    }
  }

  // Validate contiguous coverage and overlap across active slabs (or all slabs if checking structural continuity)
  const activeOrAll = candidateSlabs.filter((s) => s.status === 'Active');
  const sorted = [...activeOrAll].sort((a, b) => a.minKm - b.minKm);
  if (sorted.length === 0) return null;

  if (sorted[0].minKm !== 0) {
    return `Missing starting range: active distance slabs must start at 0 KM (currently starts at ${sorted[0].minKm} KM).`;
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = sorted[i];
    const next = sorted[i + 1];

    if (curr.maxKm === null) {
      return `Overlapping slab: "${formatSlabRangeLabel(curr.minKm, curr.maxKm)}" is open-ended ("Above") and cannot appear before "${formatSlabRangeLabel(next.minKm, next.maxKm)}".`;
    }
    if (next.minKm <= curr.maxKm) {
      return `Overlapping range between ${curr.minKm}–${curr.maxKm} KM and ${formatSlabRangeLabel(next.minKm, next.maxKm)}.`;
    }
    if (next.minKm > curr.maxKm + 1) {
      return `Missing distance range between ${curr.maxKm} KM and ${next.minKm} KM. Next slab should start at ${curr.maxKm + 1} KM.`;
    }
  }

  const last = sorted[sorted.length - 1];
  if (last.maxKm !== null) {
    return `No upper open-ended slab found: add an "Above ${last.maxKm} KM" slab starting at ${last.maxKm + 1} KM so distances greater than ${last.maxKm} KM are covered.`;
  }

  return null;
};

/**
 * Finds the matching active distance slab for a given actual road distance (supports decimal KM cleanly).
 */
export const findMatchingDistanceSlab = (
  roadDistanceKm: number,
  slabs: DistanceSlabRecord[]
): DistanceSlabRecord | null => {
  const safeDist = Math.max(0, Number.isFinite(roadDistanceKm) ? roadDistanceKm : 0);
  const active = sortDistanceSlabs(slabs.filter((s) => s.status === 'Active'));
  if (active.length === 0) return null;

  const exact = active.find(
    (s) => safeDist >= s.minKm && (s.maxKm === null || safeDist <= s.maxKm)
  );
  if (exact) return exact;

  // Handle decimal road distances sitting between integer slab endpoints (e.g. 25.4 KM between 0-25 and 26-50)
  const rounded = Math.round(safeDist);
  const roundedMatch = active.find(
    (s) => rounded >= s.minKm && (s.maxKm === null || rounded <= s.maxKm)
  );
  if (roundedMatch) return roundedMatch;

  return active[active.length - 1];
};

const norm = (val: string | undefined | null) => (val || '').trim().toLowerCase();

/**
 * Resolves the highest-priority active area-wise commission rule for the location hierarchy:
 * Village -> Taluka -> District -> State.
 */
export const findMatchingAreaCommissionRule = (
  areaRules: AreaCommissionRecord[],
  location: { state?: string; district?: string; taluka?: string; village?: string }
): AreaCommissionRecord | null => {
  const active = areaRules.filter((r) => r.status === 'Active');
  const st = norm(location.state);
  const dist = norm(location.district);
  const tal = norm(location.taluka);
  const vil = norm(location.village);

  if (!st && !dist && !tal && !vil) return null;

  // 1. Village level
  if (vil) {
    const match = active.find(
      (r) =>
        r.level === 'village' &&
        norm(r.village) === vil &&
        (!norm(r.taluka) || !tal || norm(r.taluka) === tal) &&
        (!norm(r.district) || !dist || norm(r.district) === dist) &&
        (!norm(r.state) || !st || norm(r.state) === st)
    );
    if (match) return match;
  }

  // 2. Taluka level
  if (tal) {
    const match = active.find(
      (r) =>
        r.level === 'taluka' &&
        norm(r.taluka) === tal &&
        (!norm(r.district) || !dist || norm(r.district) === dist) &&
        (!norm(r.state) || !st || norm(r.state) === st)
    );
    if (match) return match;
  }

  // 3. District level
  if (dist) {
    const match = active.find(
      (r) =>
        r.level === 'district' &&
        norm(r.district) === dist &&
        (!norm(r.state) || !st || norm(r.state) === st)
    );
    if (match) return match;
  }

  // 4. State level
  if (st) {
    const match = active.find((r) => r.level === 'state' && norm(r.state) === st);
    if (match) return match;
  }

  return null;
};

/**
 * Calculates booking commission using:
 *   Commission Amount = Booking Amount × Commission Percentage ÷ 100
 * Respects priority: active Area-Wise Commission > active Distance Slab.
 */
export const calculateBookingCommission = (params: {
  bookingAmount: number;
  roadDistanceKm: number;
  slabs: DistanceSlabRecord[];
  areaRules: AreaCommissionRecord[];
  location: { state?: string; district?: string; taluka?: string; village?: string };
  enableAreaWisePriority?: boolean;
}): CommissionCalculationResult => {
  const bookingAmount = Math.max(0, Number.isFinite(params.bookingAmount) ? params.bookingAmount : 0);
  const roadDistanceKm = Math.max(0, Number.isFinite(params.roadDistanceKm) ? params.roadDistanceKm : 0);
  const useAreaPriority = params.enableAreaWisePriority !== false;

  const matchedSlab = findMatchingDistanceSlab(roadDistanceKm, params.slabs);
  const matchedAreaRule = useAreaPriority
    ? findMatchingAreaCommissionRule(params.areaRules, params.location)
    : null;

  const appliedSource = matchedAreaRule ? 'area_specific' : 'distance_slab';
  const appliedCommissionPercent = matchedAreaRule
    ? matchedAreaRule.commissionPercent
    : matchedSlab?.commissionPercent ?? MINIMUM_SLAB_COMMISSION_PERCENT;

  const commissionAmount = Number(((bookingAmount * appliedCommissionPercent) / 100).toFixed(2));
  const netPayableAfterCommission = Number(Math.max(0, bookingAmount - commissionAmount).toFixed(2));

  return {
    bookingAmount,
    roadDistanceKm,
    matchedSlab,
    matchedAreaRule,
    appliedSource,
    appliedCommissionPercent,
    commissionAmount,
    netPayableAfterCommission,
  };
};
