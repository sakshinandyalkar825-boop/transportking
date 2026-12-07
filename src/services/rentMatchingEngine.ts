import type {
  AreaRentRecord,
  RentMatchResult,
  RouteRentRuleRecord,
  ServiceAreaRecord,
} from '../types';
import { isPointWithinServiceRadius } from './indiaLocationsService';

export interface GeoPointInput {
  lat: number;
  lng: number;
}

/**
 * Finds all Active radius-based Areas containing a given point (using straight-line radius).
 * Sorted by tightest radius first, then closest center distance.
 */
export const findMatchingAreasForPoint = (
  point: GeoPointInput,
  serviceAreas: ServiceAreaRecord[]
): Array<{ area: ServiceAreaRecord; distanceFromCenterKm: number }> => {
  const matches: Array<{ area: ServiceAreaRecord; distanceFromCenterKm: number }> = [];

  for (const area of serviceAreas) {
    if (area.status !== 'Active') continue;
    const check = isPointWithinServiceRadius(
      area.latitude,
      area.longitude,
      area.radiusKm,
      point.lat,
      point.lng
    );
    if (check.inside) {
      matches.push({
        area,
        distanceFromCenterKm: check.straightLineKm,
      });
    }
  }

  return matches.sort((a, b) => {
    if (a.area.radiusKm !== b.area.radiusKm) {
      return a.area.radiusKm - b.area.radiusKm;
    }
    return a.distanceFromCenterKm - b.distanceFromCenterKm;
  });
};

/**
 * Resolves the applicable Admin-configured Rent between a Pickup point and Drop point:
 * - Same Area match (both points fall within the same configured radius-based Area) -> applies that Area's Active Rent.
 * - Different Areas -> never assumes either Area's rent; applies an explicit Active Route Pricing Rule if configured,
 *   otherwise reports Pricing Not Configured.
 * - Outside all configured Areas -> reports Pricing Not Configured.
 */
export const matchPickupDropRent = (params: {
  pickup: GeoPointInput;
  drop: GeoPointInput;
  serviceAreas: ServiceAreaRecord[];
  areaRents: AreaRentRecord[];
  routeRules: RouteRentRuleRecord[];
}): RentMatchResult => {
  const { pickup, drop, serviceAreas, areaRents, routeRules } = params;

  const pickupAreas = findMatchingAreasForPoint(pickup, serviceAreas);
  const dropAreas = findMatchingAreasForPoint(drop, serviceAreas);

  if (pickupAreas.length === 0 || dropAreas.length === 0) {
    const missingParts: string[] = [];
    if (pickupAreas.length === 0) missingParts.push('Pickup location');
    if (dropAreas.length === 0) missingParts.push('Drop location');
    return {
      status: 'outside_areas',
      rentAmount: null,
      matchedArea: null,
      matchedAreaRent: null,
      matchedRouteRule: null,
      pickupAreas,
      dropAreas,
      reason: `Pricing Not Configured: ${missingParts.join(' and ')} ${
        missingParts.length === 2 ? 'are' : 'is'
      } outside all active configured radius-based Areas.`,
    };
  }

  const dropAreaIdSet = new Set(dropAreas.map((d) => d.area.id));
  const commonAreas = pickupAreas.filter((p) => dropAreaIdSet.has(p.area.id));

  // Case 1: Both Pickup & Drop belong to the SAME configured radius-based Area
  if (commonAreas.length > 0) {
    for (const candidate of commonAreas) {
      const activeRent = areaRents.find(
        (r) =>
          r.serviceAreaId === candidate.area.id &&
          r.status === 'Active' &&
          Number.isFinite(r.rentAmount) &&
          r.rentAmount > 0
      );
      if (activeRent) {
        return {
          status: 'same_area_matched',
          rentAmount: activeRent.rentAmount,
          matchedArea: candidate.area,
          matchedAreaRent: activeRent,
          matchedRouteRule: null,
          pickupAreas,
          dropAreas,
          reason: `Both Pickup & Drop fall within "${candidate.area.name}" (${candidate.area.radiusKm} KM radius). Applied Admin Area Rent.`,
        };
      }
    }

    const firstShared = commonAreas[0].area;
    return {
      status: 'area_rent_unconfigured',
      rentAmount: null,
      matchedArea: firstShared,
      matchedAreaRent: null,
      matchedRouteRule: null,
      pickupAreas,
      dropAreas,
      reason: `Pricing Not Configured: Both Pickup & Drop fall within "${firstShared.name}", but no Active Rent Amount is configured for this Area.`,
    };
  }

  // Case 2: Pickup and Drop fall under DIFFERENT configured Areas -> check explicit route rule ONLY
  const pickupIdSet = new Set(pickupAreas.map((p) => p.area.id));
  const dropIdSet = new Set(dropAreas.map((d) => d.area.id));

  const matchedRule = routeRules.find((rule) => {
    if (rule.status !== 'Active') return false;
    if (!Number.isFinite(rule.rentAmount) || rule.rentAmount <= 0) return false;
    const forward = pickupIdSet.has(rule.originAreaId) && dropIdSet.has(rule.destinationAreaId);
    const reverse =
      rule.bidirectional &&
      pickupIdSet.has(rule.destinationAreaId) &&
      dropIdSet.has(rule.originAreaId);
    return forward || reverse;
  });

  if (matchedRule) {
    return {
      status: 'route_rule_matched',
      rentAmount: matchedRule.rentAmount,
      matchedArea: null,
      matchedAreaRent: null,
      matchedRouteRule: matchedRule,
      pickupAreas,
      dropAreas,
      reason: `Pickup (${pickupAreas[0].area.name}) → Drop (${dropAreas[0].area.name}) matched explicit Route Pricing Rule "${matchedRule.ruleName}".`,
    };
  }

  return {
    status: 'different_areas_unconfigured',
    rentAmount: null,
    matchedArea: null,
    matchedAreaRent: null,
    matchedRouteRule: null,
    pickupAreas,
    dropAreas,
    reason: `Pricing Not Configured: Pickup belongs to "${pickupAreas[0].area.name}" and Drop belongs to "${dropAreas[0].area.name}" (different Areas), with no configured Route Pricing Rule.`,
  };
};
