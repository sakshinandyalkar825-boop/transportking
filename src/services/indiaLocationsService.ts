import { getAllStatesWithDistricts } from 'india-state-district';
import type { IndiaStateInfo, LocationSelection } from '../types';

export interface GeoSearchResult {
  key: string;
  label: string;
  subLabel: string;
  level: 'state' | 'district' | 'taluka' | 'village';
  state: string;
  district: string;
  taluka: string;
  village: string;
  pincode?: string;
  latitude: number | null;
  longitude: number | null;
}

export interface RoadRouteResult {
  distanceKm: number;
  durationMinutes: number;
  source: 'OSRM Road Routing' | 'Estimated Road Route';
  polyline: [number, number][];
}

const UNION_TERRITORY_CODES = new Set([
  'AN',
  'CH',
  'DN',
  'DD',
  'DL',
  'JK',
  'LA',
  'LD',
  'PY',
]);

const STATE_COORDS: Record<string, { lat: number; lng: number }> = {
  AN: { lat: 11.7401, lng: 92.6586 },
  AP: { lat: 15.9129, lng: 79.74 },
  AR: { lat: 28.218, lng: 94.7278 },
  AS: { lat: 26.2006, lng: 92.9376 },
  BR: { lat: 25.0961, lng: 85.3131 },
  CH: { lat: 30.7333, lng: 76.7794 },
  CG: { lat: 21.2787, lng: 81.8661 },
  DN: { lat: 20.1809, lng: 73.0169 },
  DD: { lat: 20.3974, lng: 72.8328 },
  DL: { lat: 28.7041, lng: 77.1025 },
  GA: { lat: 15.2993, lng: 74.124 },
  GJ: { lat: 22.2587, lng: 71.1924 },
  HR: { lat: 29.0588, lng: 76.0856 },
  HP: { lat: 31.1048, lng: 77.1734 },
  JK: { lat: 33.7782, lng: 76.5762 },
  JH: { lat: 23.6102, lng: 85.2799 },
  KA: { lat: 15.3173, lng: 75.7139 },
  KL: { lat: 10.8505, lng: 76.2711 },
  LA: { lat: 34.1526, lng: 77.577 },
  LD: { lat: 10.5667, lng: 72.6417 },
  MP: { lat: 22.9734, lng: 78.6569 },
  MH: { lat: 19.7515, lng: 75.7139 },
  MN: { lat: 24.6637, lng: 93.9063 },
  ML: { lat: 25.467, lng: 91.3662 },
  MZ: { lat: 23.1645, lng: 92.9376 },
  NL: { lat: 26.1584, lng: 94.5624 },
  OR: { lat: 20.9517, lng: 85.0985 },
  OD: { lat: 20.9517, lng: 85.0985 },
  PY: { lat: 11.9416, lng: 79.8083 },
  PB: { lat: 31.1471, lng: 75.3412 },
  RJ: { lat: 27.0238, lng: 74.2179 },
  SK: { lat: 27.533, lng: 88.5122 },
  TN: { lat: 11.1271, lng: 78.6569 },
  TS: { lat: 18.1124, lng: 79.0193 },
  TG: { lat: 18.1124, lng: 79.0193 },
  TR: { lat: 23.9408, lng: 91.9882 },
  UP: { lat: 26.8467, lng: 80.9462 },
  UK: { lat: 30.0668, lng: 79.0193 },
  UT: { lat: 30.0668, lng: 79.0193 },
  WB: { lat: 22.9868, lng: 87.855 },
};

const INDIA_STATES_CACHE: IndiaStateInfo[] = (() => {
  const raw = getAllStatesWithDistricts();
  const mapped: IndiaStateInfo[] = raw.map((item) => {
    const coords = STATE_COORDS[item.code] || { lat: 22.5937, lng: 78.9629 };
    const cleanName = item.name.trim();
    const isUT =
      UNION_TERRITORY_CODES.has(item.code) ||
      /andaman|chandigarh|dadra|daman|delhi|jammu|ladakh|lakshadweep|puducherry/i.test(cleanName);
    return {
      code: item.code,
      name: cleanName,
      type: isUT ? 'Union Territory' : 'State',
      lat: coords.lat,
      lng: coords.lng,
      districts: [...item.districts].sort((a, b) => a.localeCompare(b)),
    };
  });
  return mapped.sort((a, b) => a.name.localeCompare(b.name));
})();

export const getAllIndianStatesAndUTs = (): IndiaStateInfo[] => INDIA_STATES_CACHE;

export const findIndianState = (stateName: string): IndiaStateInfo | undefined => {
  const target = stateName.trim().toLowerCase();
  if (!target) return undefined;
  return INDIA_STATES_CACHE.find(
    (s) => s.name.toLowerCase() === target || s.code.toLowerCase() === target
  );
};

export const getDistrictsForIndianState = (stateName: string): string[] => {
  return findIndianState(stateName)?.districts ?? [];
};

/**
 * Calculates accurate straight-line (great-circle Haversine) distance in KM between two coordinates.
 * Used for geographical service-area radius coverage checks.
 */
export const calculateHaversineKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371.0088;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
};

export const isPointWithinServiceRadius = (
  centerLat: number,
  centerLng: number,
  radiusKm: number,
  targetLat: number,
  targetLng: number
): { inside: boolean; straightLineKm: number } => {
  const straightLineKm = calculateHaversineKm(centerLat, centerLng, targetLat, targetLng);
  return {
    inside: straightLineKm <= radiusKm,
    straightLineKm,
  };
};

// In-memory caches to keep location browsing responsive and respectful of public API limits
const postalDistrictCache = new Map<string, { talukas: string[]; villagesByTaluka: Record<string, string[]> }>();
const geocodeCache = new Map<string, { lat: number; lng: number; address?: Record<string, string> }>();

const normalizePlaceName = (value: string | undefined | null): string => {
  if (!value) return '';
  return value
    .replace(/\b(Taluka|Tehsil|Taluk|Block|Sub-District|District)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Fetches Talukas (Blocks) and Villages inside an Indian District using the official India Post API
 * supplemented by OpenStreetMap Photon/Nominatim lookups.
 */
export const fetchDistrictSubdivisions = async (
  stateName: string,
  districtName: string
): Promise<{ talukas: string[]; villagesByTaluka: Record<string, string[]> }> => {
  const cleanDist = districtName.trim();
  const cleanState = stateName.trim();
  if (!cleanDist) return { talukas: [], villagesByTaluka: {} };

  const cacheKey = `${cleanState.toLowerCase()}::${cleanDist.toLowerCase()}`;
  const cached = postalDistrictCache.get(cacheKey);
  if (cached) return cached;

  const talukaSet = new Set<string>();
  const villagesByTaluka: Record<string, Set<string>> = {};

  const addEntry = (talukaRaw: string, villageRaw: string) => {
    const taluka = normalizePlaceName(talukaRaw);
    const village = villageRaw.trim();
    if (!taluka || taluka.toLowerCase() === 'na' || taluka.toLowerCase() === 'not available') {
      return;
    }
    talukaSet.add(taluka);
    if (!villagesByTaluka[taluka]) {
      villagesByTaluka[taluka] = new Set<string>();
    }
    if (village) {
      villagesByTaluka[taluka].add(village);
    }
  };

  try {
    const poRes = await fetch(
      `https://api.postalpincode.in/postoffice/${encodeURIComponent(cleanDist)}`
    );
    if (poRes.ok) {
      const poJson = (await poRes.json()) as Array<{
        Status?: string;
        PostOffice?: Array<{
          Name?: string;
          District?: string;
          State?: string;
          Division?: string;
          Block?: string;
          Pincode?: string;
        }>;
      }>;

      const list = poJson?.[0]?.PostOffice || [];
      const matching = list.filter((po) => {
        const poState = (po.State || '').toLowerCase();
        const poDist = (po.District || '').toLowerCase();
        const targetState = cleanState.toLowerCase();
        const targetDist = cleanDist.toLowerCase();
        const stateMatches =
          !targetState || poState.includes(targetState) || targetState.includes(poState);
        const distMatches = poDist.includes(targetDist) || targetDist.includes(poDist);
        return stateMatches && distMatches;
      });

      const distinctPins = Array.from(
        new Set(matching.map((po) => po.Pincode).filter((pin): pin is string => Boolean(pin)))
      ).slice(0, 6);

      // Fetch sample PIN codes in parallel so Block (Taluka) + Village POs are resolved accurately
      const pinResponses = await Promise.allSettled(
        distinctPins.map(async (pin) => {
          const r = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pin)}`);
          if (!r.ok) return [];
          const j = (await r.json()) as Array<{
            PostOffice?: Array<{
              Name?: string;
              Block?: string;
              District?: string;
              State?: string;
            }>;
          }>;
          return j?.[0]?.PostOffice || [];
        })
      );

      for (const settled of pinResponses) {
        if (settled.status !== 'fulfilled') continue;
        for (const item of settled.value) {
          const block = item.Block || '';
          const name = item.Name || '';
          if (block && block.toLowerCase() !== 'na') {
            addEntry(block, name);
          }
        }
      }

      // Include direct post office names when block wasn't returned for those offices
      for (const po of matching) {
        if (po.Block && po.Block.toLowerCase() !== 'na') {
          addEntry(po.Block, po.Name || '');
        }
      }
    }
  } catch {
    // Ignore transient network failures; Photon lookup below acts as secondary source
  }

  // Secondary live lookup via Komoot Photon (OpenStreetMap) to discover additional Talukas/Villages
  try {
    const query = encodeURIComponent(`${cleanDist}, ${cleanState}, India`);
    const phRes = await fetch(`https://photon.komoot.io/api/?q=${query}&limit=18`);
    if (phRes.ok) {
      const phJson = (await phRes.json()) as {
        features?: Array<{
          properties?: {
            name?: string;
            county?: string;
            city?: string;
            town?: string;
            village?: string;
            state?: string;
            countrycode?: string;
          };
        }>;
      };
      for (const feat of phJson.features || []) {
        const p = feat.properties;
        if (!p || (p.countrycode && p.countrycode.toUpperCase() !== 'IN')) continue;
        const talukaCandidate = p.county || '';
        const villageCandidate = p.village || p.town || p.city || p.name || '';
        if (talukaCandidate) {
          addEntry(talukaCandidate, villageCandidate);
        }
      }
    }
  } catch {
    // Graceful offline handling
  }

  const normalizedMap: Record<string, string[]> = {};
  for (const [k, set] of Object.entries(villagesByTaluka)) {
    normalizedMap[k] = Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  const result = {
    talukas: Array.from(talukaSet).sort((a, b) => a.localeCompare(b)),
    villagesByTaluka: normalizedMap,
  };
  postalDistrictCache.set(cacheKey, result);
  return result;
};

/**
 * Queries live villages/towns for a specific Taluka inside a District & State.
 */
export const fetchTalukaVillages = async (
  stateName: string,
  districtName: string,
  talukaName: string
): Promise<string[]> => {
  const cleanTaluka = talukaName.trim();
  if (!cleanTaluka) return [];

  const sub = await fetchDistrictSubdivisions(stateName, districtName);
  const villages = new Set<string>(sub.villagesByTaluka[cleanTaluka] || []);

  try {
    const poRes = await fetch(
      `https://api.postalpincode.in/postoffice/${encodeURIComponent(cleanTaluka)}`
    );
    if (poRes.ok) {
      const poJson = (await poRes.json()) as Array<{
        PostOffice?: Array<{
          Name?: string;
          District?: string;
          State?: string;
        }>;
      }>;
      const list = poJson?.[0]?.PostOffice || [];
      for (const po of list) {
        const poDist = (po.District || '').toLowerCase();
        const poState = (po.State || '').toLowerCase();
        if (
          (!districtName || poDist.includes(districtName.toLowerCase())) &&
          (!stateName || poState.includes(stateName.toLowerCase())) &&
          po.Name
        ) {
          villages.add(po.Name.trim());
        }
      }
    }
  } catch {
    // Continue with Photon fallback
  }

  try {
    const q = encodeURIComponent(`${cleanTaluka}, ${districtName}, ${stateName}, India`);
    const phRes = await fetch(`https://photon.komoot.io/api/?q=${q}&limit=15`);
    if (phRes.ok) {
      const phJson = (await phRes.json()) as {
        features?: Array<{
          properties?: {
            name?: string;
            village?: string;
            town?: string;
            countrycode?: string;
          };
        }>;
      };
      for (const feat of phJson.features || []) {
        const p = feat.properties;
        if (!p || (p.countrycode && p.countrycode.toUpperCase() !== 'IN')) continue;
        const vName = p.village || p.town || p.name;
        if (vName && vName.toLowerCase() !== cleanTaluka.toLowerCase()) {
          villages.add(vName.trim());
        }
      }
    }
  } catch {
    // Graceful fallback
  }

  return Array.from(villages).sort((a, b) => a.localeCompare(b));
};

/**
 * Geocodes an Indian location hierarchy string via Nominatim to accurate lat/lng.
 */
export const geocodeIndianLocation = async (params: {
  state?: string;
  district?: string;
  taluka?: string;
  village?: string;
}): Promise<{ lat: number; lng: number } | null> => {
  const parts = [params.village, params.taluka, params.district, params.state, 'India']
    .map((p) => (p || '').trim())
    .filter(Boolean);

  if (parts.length <= 1) return { lat: 22.5937, lng: 78.9629 };

  const cacheKey = parts.join('::').toLowerCase();
  const cached = geocodeCache.get(cacheKey);
  if (cached) return { lat: cached.lat, lng: cached.lng };

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      parts.join(', ')
    )}&countrycodes=in&format=jsonv2&addressdetails=1&limit=1`;
    const res = await fetch(url);
    if (res.ok) {
      const data = (await res.json()) as Array<{ lat?: string; lon?: string }>;
      const first = data?.[0];
      if (first?.lat && first?.lon) {
        const lat = Number(first.lat);
        const lng = Number(first.lon);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          geocodeCache.set(cacheKey, { lat, lng });
          return { lat, lng };
        }
      }
    }
  } catch {
    // Fallback to state centroid below
  }

  if (params.state) {
    const st = findIndianState(params.state);
    if (st) return { lat: st.lat, lng: st.lng };
  }
  return null;
};

/**
 * Reverse geocodes a map click coordinate (lat, lng) into India State -> District -> Taluka -> Village.
 */
export const reverseGeocodeIndianPoint = async (
  lat: number,
  lng: number
): Promise<Partial<LocationSelection>> => {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1&zoom=14`;
    const res = await fetch(url);
    if (!res.ok) {
      return { latitude: lat, longitude: lng };
    }
    const data = (await res.json()) as {
      display_name?: string;
      address?: {
        state?: string;
        state_district?: string;
        county?: string;
        suburb?: string;
        village?: string;
        town?: string;
        city?: string;
        hamlet?: string;
        postcode?: string;
        country_code?: string;
      };
    };

    const addr = data?.address || {};
    const state = addr.state || '';
    const district = normalizePlaceName(addr.state_district || '');
    const taluka = normalizePlaceName(addr.county || '');
    const village = (
      addr.village ||
      addr.hamlet ||
      addr.town ||
      addr.suburb ||
      addr.city ||
      ''
    ).trim();

    return {
      country: 'India',
      state,
      district,
      taluka,
      village,
      pincode: addr.postcode || undefined,
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      displayLabel:
        [village, taluka, district, state].filter(Boolean).join(', ') ||
        data?.display_name ||
        `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    };
  } catch {
    return {
      country: 'India',
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
    };
  }
};

/**
 * Searches across local States/Districts + OpenStreetMap Nominatim + India Post API
 * for any State, District, Taluka, Village, or 6-digit PIN Code in India.
 */
export const searchIndiaLocations = async (query: string): Promise<GeoSearchResult[]> => {
  const q = query.trim();
  if (q.length < 2) return [];
  const lower = q.toLowerCase();
  const results: GeoSearchResult[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: GeoSearchResult) => {
    if (seen.has(item.key)) return;
    seen.add(item.key);
    results.push(item);
  };

  // 1. Instant match across all 36 States/UTs and ~750 Districts
  for (const state of INDIA_STATES_CACHE) {
    if (state.name.toLowerCase().includes(lower)) {
      pushUnique({
        key: `state::${state.name.toLowerCase()}`,
        label: state.name,
        subLabel: `${state.type} of India`,
        level: 'state',
        state: state.name,
        district: '',
        taluka: '',
        village: '',
        latitude: state.lat,
        longitude: state.lng,
      });
    }
    for (const dist of state.districts) {
      if (dist.toLowerCase().includes(lower)) {
        pushUnique({
          key: `dist::${state.name.toLowerCase()}::${dist.toLowerCase()}`,
          label: dist,
          subLabel: `District • ${state.name}`,
          level: 'district',
          state: state.name,
          district: dist,
          taluka: '',
          village: '',
          latitude: null,
          longitude: null,
        });
      }
      if (results.length >= 10) break;
    }
    if (results.length >= 12) break;
  }

  // 2. If 6-digit PIN code or place query, check official India Post API
  try {
    const isPin = /^\d{6}$/.test(q);
    const poUrl = isPin
      ? `https://api.postalpincode.in/pincode/${q}`
      : `https://api.postalpincode.in/postoffice/${encodeURIComponent(q)}`;
    const poRes = await fetch(poUrl);
    if (poRes.ok) {
      const poJson = (await poRes.json()) as Array<{
        PostOffice?: Array<{
          Name?: string;
          Block?: string;
          District?: string;
          State?: string;
          Pincode?: string;
        }>;
      }>;
      for (const po of (poJson?.[0]?.PostOffice || []).slice(0, 8)) {
        const st = (po.State || '').trim();
        const dist = (po.District || '').trim();
        const block = normalizePlaceName(po.Block || '');
        const village = (po.Name || '').trim();
        if (!st) continue;
        pushUnique({
          key: `po::${st.toLowerCase()}::${dist.toLowerCase()}::${block.toLowerCase()}::${village.toLowerCase()}`,
          label: village || block || dist,
          subLabel: [block && `${block} Taluka`, dist, st, po.Pincode].filter(Boolean).join(' • '),
          level: village ? 'village' : block ? 'taluka' : 'district',
          state: st,
          district: dist,
          taluka: block,
          village,
          pincode: po.Pincode,
          latitude: null,
          longitude: null,
        });
      }
    }
  } catch {
    // Graceful fallback
  }

  // 3. Live OpenStreetMap Nominatim search scoped to India (captures coordinates + Taluka/Village)
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      q
    )}&countrycodes=in&format=jsonv2&addressdetails=1&limit=8`;
    const nomRes = await fetch(nomUrl);
    if (nomRes.ok) {
      const list = (await nomRes.json()) as Array<{
        lat?: string;
        lon?: string;
        name?: string;
        addresstype?: string;
        address?: {
          state?: string;
          state_district?: string;
          county?: string;
          village?: string;
          town?: string;
          city?: string;
          hamlet?: string;
          postcode?: string;
        };
      }>;
      for (const item of list) {
        const addr = item.address || {};
        const st = (addr.state || '').trim();
        const dist = normalizePlaceName(addr.state_district || '');
        const taluka = normalizePlaceName(addr.county || '');
        const village = (
          addr.village ||
          addr.hamlet ||
          addr.town ||
          addr.city ||
          (item.addresstype !== 'state' && item.addresstype !== 'state_district' ? item.name : '') ||
          ''
        ).trim();
        if (!st) continue;
        const lat = item.lat ? Number(item.lat) : null;
        const lng = item.lon ? Number(item.lon) : null;
        const level: GeoSearchResult['level'] = village
          ? 'village'
          : taluka
            ? 'taluka'
            : dist
              ? 'district'
              : 'state';
        pushUnique({
          key: `nom::${st.toLowerCase()}::${dist.toLowerCase()}::${taluka.toLowerCase()}::${village.toLowerCase()}`,
          label: village || taluka || dist || st,
          subLabel: [taluka && `${taluka} Taluka`, dist, st].filter(Boolean).join(' • '),
          level,
          state: st,
          district: dist,
          taluka,
          village,
          pincode: addr.postcode,
          latitude: lat && Number.isFinite(lat) ? lat : null,
          longitude: lng && Number.isFinite(lng) ? lng : null,
        });
      }
    }
  } catch {
    // Graceful fallback
  }

  return results.slice(0, 18);
};

/**
 * Calculates actual road driving distance between two points via OSRM public routing service.
 * Falls back cleanly to highway-factored distance only if OSRM cannot be reached.
 */
export const calculateRoadDistance = async (
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  preferLiveRoadRouting = true
): Promise<RoadRouteResult> => {
  if (preferLiveRoadRouting) {
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      if (res.ok) {
        const json = (await res.json()) as {
          code?: string;
          routes?: Array<{
            distance?: number;
            duration?: number;
            geometry?: { coordinates?: [number, number][] };
          }>;
        };
        const route = json?.routes?.[0];
        if (json?.code === 'Ok' && route && typeof route.distance === 'number') {
          const coords = (route.geometry?.coordinates || []).map(
            ([lng, lat]): [number, number] => [lat, lng]
          );
          return {
            distanceKm: Number((route.distance / 1000).toFixed(2)),
            durationMinutes: Math.max(1, Math.round((route.duration || 0) / 60)),
            source: 'OSRM Road Routing',
            polyline:
              coords.length >= 2
                ? coords
                : [
                    [originLat, originLng],
                    [destLat, destLng],
                  ],
          };
        }
      }
    } catch {
      // Fallback below
    }
  }

  const straightKm = calculateHaversineKm(originLat, originLng, destLat, destLng);
  // Typical Indian road detour multiplier vs straight-line distance
  const estimatedRoadKm = Number((straightKm * 1.26).toFixed(2));
  return {
    distanceKm: estimatedRoadKm,
    durationMinutes: Math.max(1, Math.round((estimatedRoadKm / 48) * 60)),
    source: 'Estimated Road Route',
    polyline: [
      [originLat, originLng],
      [destLat, destLng],
    ],
  };
};
