export interface TruckBookingInquiry {
  id: string;
  shipperName: string;
  phone: string;
  companyName?: string;
  pickupCity: string;
  pickupArea?: string;
  dropCity: string;
  dropArea?: string;
  truckType: string;
  goodsCategory: string;
  weightTons: number | string;
  pickupDate: string;
  estimatedDistanceKm: number;
  estimatedCost: number;
  status: 'New' | 'Quoted' | 'Assigned' | 'In Transit' | 'Delivered' | 'Cancelled';
  assignedDriver?: string;
  assignedVehicleNumber?: string;
  createdAt: string;
  notes?: string;
}

export interface TruckOwnerRegistration {
  id: string;
  ownerName: string;
  phone: string;
  city: string;
  fleetSize: string;
  truckTypes: string[];
  vehicleNumbers: string;
  panNumber?: string;
  status: 'Pending' | 'Verified' | 'Rejected';
  createdAt: string;
}

export interface TruckCategory {
  id: string;
  name: string;
  category: 'all' | 'mini' | 'medium' | 'heavy' | 'trailer' | 'specialized';
  categoryLabel: string;
  tagline: string;
  capacity: string;
  dimensions: string;
  suitableFor: string[];
  baseRatePerKm: number;
  image: string;
  popularGoods: string;
  badge?: string;
}

export interface PopularRoute {
  id: string;
  origin: string;
  destination: string;
  distanceKm: number;
  transitTime: string;
  dailyTrucks: number;
  startingRate: number;
  tag?: string;
}

export interface DashboardCustomerRecord {
  id: string;
  name: string;
  phone?: string;
  isBlocked: boolean;
  status: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DashboardDriverRecord {
  id: string;
  name: string;
  phone?: string;
  truckNumber?: string;
  isBlocked: boolean;
  status: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DashboardBookingRecord {
  id: string;
  bookingId: string;
  customer: string;
  driver: string;
  pickup: string;
  destination: string;
  status: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DashboardTripRecord {
  id: string;
  tripId: string;
  driverName: string;
  truckNumber: string;
  pickupLocation: string;
  destination: string;
  tripStatus: string;
  tripDateKey: string;
  isActiveToday: boolean;
  createdAtMs: number;
}

export type DashboardActivityCategory =
  | 'customer_registered'
  | 'driver_registered'
  | 'customer_blocked'
  | 'customer_unblocked'
  | 'driver_blocked'
  | 'driver_unblocked'
  | 'new_booking'
  | 'booking_status_updated'
  | 'general';

export interface DashboardActivityRecord {
  id: string;
  type: string;
  category: DashboardActivityCategory;
  title: string;
  description: string;
  timestampMs: number;
}

export interface DashboardOverviewData {
  totalCustomers: number;
  totalDrivers: number;
  todaysActiveTripsCount: number;
  blockedAccountsCount: number;
  blockedCustomersCount: number;
  blockedDriversCount: number;
  recentBookings: DashboardBookingRecord[];
  todaysTrips: DashboardTripRecord[];
  recentActivities: DashboardActivityRecord[];
  loading: boolean;
  error: string | null;
  lastSyncedAt: number | null;
  isFirebaseReady: boolean;
}

export interface DriverKycDocument {
  label: string;
  url: string;
  storagePath?: string;
}

export interface DriverKycRecord {
  id: string;
  driverId: string;
  authUid?: string;
  sourceCollection: 'drivers' | 'users';
  name: string;
  profileImage?: string;
  phone?: string;
  email?: string;
  dateOfBirth?: string;
  address?: string;
  aadhaarNumber?: string;
  aadhaarDocumentUrl?: string;
  panNumber?: string;
  panDocumentUrl?: string;
  drivingLicenseNumber?: string;
  drivingLicenseDocumentUrl?: string;
  licenseExpiryDate?: string;
  kycStatus: string;
  accountStatus: string;
  isBlocked: boolean;
  registrationDateMs: number;
  truckNumber?: string;
  truckType?: string;
  truckModel?: string;
  truckCapacity?: string;
  rcNumber?: string;
  exclusiveStoragePaths: string[];
  rawFieldPresence: {
    hasName: boolean;
    hasProfileImage: boolean;
    hasDateOfBirth: boolean;
    hasPhone: boolean;
    hasEmail: boolean;
    hasAddress: boolean;
    hasAadhaar: boolean;
    hasPan: boolean;
    hasLicenseNumber: boolean;
    hasLicenseDocument: boolean;
    hasLicenseExpiry: boolean;
    hasKycStatus: boolean;
    hasRegistrationDate: boolean;
    hasAccountStatus: boolean;
    hasTruckDetails: boolean;
  };
  rawData: Record<string, unknown>;
}

export interface DriverProfileUpdateInput {
  name?: string;
  phone?: string;
  email?: string;
  dateOfBirth?: string;
  address?: string;
  aadhaarNumber?: string;
  panNumber?: string;
  drivingLicenseNumber?: string;
  licenseExpiryDate?: string;
  kycStatus?: string;
  accountStatus?: string;
  truckNumber?: string;
  truckType?: string;
}

export interface CustomerAccountRecord {
  id: string;
  customerId: string;
  authUid?: string;
  sourceCollection: 'customers' | 'users';
  name: string;
  phone?: string;
  email?: string;
  companyName?: string;
  address?: string;
  city?: string;
  accountStatus: string;
  isBlocked: boolean;
  registrationDateMs: number;
  rawFieldPresence: {
    hasName: boolean;
    hasPhone: boolean;
    hasEmail: boolean;
    hasCompanyName: boolean;
    hasAddress: boolean;
    hasCity: boolean;
    hasRegistrationDate: boolean;
    hasAccountStatus: boolean;
  };
  rawData: Record<string, unknown>;
}

export interface CustomerProfileUpdateInput {
  name?: string;
  phone?: string;
  email?: string;
  companyName?: string;
  address?: string;
  city?: string;
  accountStatus?: string;
}

export interface DailyBookingItem {
  id: string;
  bookingId: string;
  customerName: string;
  customerMobile: string;
  pickupLocation: string;
  dropLocation: string;
  vehicleDetails: string;
  bookingDateText: string;
  bookingTimeText: string;
  bookingStatus: string;
  kolkataDateKey: string;
  createdAtMs: number;
}

export interface DailyTripItem {
  id: string;
  tripId: string;
  bookingId: string;
  customerName: string;
  driverName: string;
  vehicleNumber: string;
  pickupLocation: string;
  dropLocation: string;
  tripStartTimeText: string;
  tripStatus: string;
  kolkataDateKey: string;
  startTimestampMs: number;
}

export type LocationHierarchyLevel = 'state' | 'district' | 'taluka' | 'village';

export type RuleActiveStatus = 'Active' | 'Inactive';

export interface IndiaStateInfo {
  code: string;
  name: string;
  type: 'State' | 'Union Territory';
  lat: number;
  lng: number;
  districts: string[];
}

export interface LocationSelection {
  country: 'India';
  state: string;
  district: string;
  taluka: string;
  village: string;
  pincode?: string;
  latitude: number | null;
  longitude: number | null;
  displayLabel: string;
}

export interface ManagedLocationRecord {
  id: string;
  level: LocationHierarchyLevel;
  country: 'India';
  state: string;
  district: string;
  taluka: string;
  village: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  status: RuleActiveStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ServiceAreaRecord {
  id: string;
  name: string;
  state: string;
  district: string;
  taluka: string;
  village: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  status: RuleActiveStatus;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AreaCommissionRecord {
  id: string;
  level: LocationHierarchyLevel;
  state: string;
  district: string;
  taluka: string;
  village: string;
  commissionPercent: number;
  status: RuleActiveStatus;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DistanceSlabRecord {
  id: string;
  label: string;
  minKm: number;
  maxKm: number | null;
  commissionPercent: number;
  status: RuleActiveStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export type CommissionAppliedSource = 'area_specific' | 'distance_slab';

export interface CommissionCalculationResult {
  bookingAmount: number;
  roadDistanceKm: number;
  matchedSlab: DistanceSlabRecord | null;
  matchedAreaRule: AreaCommissionRecord | null;
  appliedSource: CommissionAppliedSource;
  appliedCommissionPercent: number;
  commissionAmount: number;
  netPayableAfterCommission: number;
}

export interface CommissionReportRecord {
  id: string;
  bookingRef: string;
  bookingDateKey: string;
  state: string;
  district: string;
  taluka: string;
  village: string;
  originLabel: string;
  destinationLabel: string;
  bookingAmount: number;
  roadDistanceKm: number;
  distanceSource: 'OSRM Road Routing' | 'Estimated Road Route' | 'Manual Road Distance';
  selectedSlabLabel: string;
  slabCommissionPercent: number;
  areaRuleSummary: string;
  appliedSource: CommissionAppliedSource;
  commissionPercent: number;
  commissionAmount: number;
  status: 'Calculated' | 'Settled';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LocationCommissionSettings {
  defaultRadiusKm: number;
  minimumCommissionPercent: number;
  enableAreaWisePriority: boolean;
  preferLiveRoadRouting: boolean;
  autoRecordCalculations: boolean;
  updatedAtMs: number;
}

// =========================================================================
// RADIUS-BASED RENT MANAGEMENT TYPES
// =========================================================================

export interface AreaRentRecord {
  id: string;
  serviceAreaId: string;
  areaName: string;
  state: string;
  district: string;
  taluka: string;
  village: string;
  centerLatitude: number;
  centerLongitude: number;
  radiusKm: number;
  rentAmount: number;
  status: RuleActiveStatus;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RouteRentRuleRecord {
  id: string;
  ruleName: string;
  originAreaId: string;
  originAreaName: string;
  destinationAreaId: string;
  destinationAreaName: string;
  bidirectional: boolean;
  rentAmount: number;
  status: RuleActiveStatus;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type RentMatchStatus =
  | 'same_area_matched'
  | 'route_rule_matched'
  | 'different_areas_unconfigured'
  | 'outside_areas'
  | 'area_rent_unconfigured';

export interface RentMatchResult {
  status: RentMatchStatus;
  rentAmount: number | null;
  matchedArea: ServiceAreaRecord | null;
  matchedAreaRent: AreaRentRecord | null;
  matchedRouteRule: RouteRentRuleRecord | null;
  pickupAreas: Array<{ area: ServiceAreaRecord; distanceFromCenterKm: number }>;
  dropAreas: Array<{ area: ServiceAreaRecord; distanceFromCenterKm: number }>;
  reason: string;
}
