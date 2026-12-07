import type { DashboardSnapshotState } from '../services/firebaseDashboardService';

const shiftDateKey = (dateKey: string, deltaDays: number): string => {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toIstIso = (dateKey: string, timeIst: string): string => {
  return `${dateKey}T${timeIst}+05:30`;
};

// Lightweight inline SVG preview for demo Driving License document inspection (no external network call)
const createSampleDlSvg = (driverName: string, dlNumber: string): string =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="260" viewBox="0 0 520 260">
      <rect width="520" height="260" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
      <rect x="0" y="0" width="520" height="48" rx="14" fill="#0F172A"/>
      <text x="22" y="30" font-family="sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">INDIAN UNION DRIVING LICENCE (SAMPLE PREVIEW)</text>
      <rect x="22" y="68" width="90" height="108" rx="8" fill="#CCFBF1" stroke="#0F766E" stroke-width="1.5"/>
      <circle cx="67" cy="106" r="18" fill="#0F766E"/>
      <rect x="43" y="132" width="48" height="30" rx="10" fill="#115E59"/>
      <text x="134" y="88" font-family="monospace" font-size="14" font-weight="700" fill="#0F172A">DL No: ${dlNumber}</text>
      <text x="134" y="116" font-family="sans-serif" font-size="14" fill="#334155">Name: ${driverName}</text>
      <text x="134" y="142" font-family="sans-serif" font-size="12" fill="#475569">Class: TRANS / HMV • Valid Commercial Permit</text>
      <text x="134" y="166" font-family="sans-serif" font-size="12" fill="#475569">Issuing Authority: RTO Maharashtra</text>
      <text x="22" y="232" font-family="sans-serif" font-size="11" fill="#64748B">Local demo preview image — not stored in database</text>
    </svg>`
  );

/**
 * Local in-memory demo snapshot for previewing Admin Dashboard columns and fields
 * without writing any data to Firebase.
 */
export const createAdminDemoSnapshot = (
  todayKolkataKey: string
): DashboardSnapshotState => {
  const yesterdayKey = shiftDateKey(todayKolkataKey, -1);
  const twoDaysAgoKey = shiftDateKey(todayKolkataKey, -2);
  const threeDaysAgoKey = shiftDateKey(todayKolkataKey, -3);

  return {
    customerDocs: [
      {
        id: 'demo_cust_1',
        data: {
          customerId: 'TB-CUST-101',
          fullName: 'Vikramaditya Rao',
          phone: '+91 98201 44120',
          email: 'vikram.rao@bharatsteel.in',
          companyName: 'Bharat Steel & Alloys Pvt Ltd',
          city: 'Pune, Maharashtra',
          address: 'Plot 42, MIDC Bhosari, Pune 411026',
          accountStatus: 'Active',
          isBlocked: false,
          createdAt: toIstIso(todayKolkataKey, '09:15:00'),
        },
      },
      {
        id: 'demo_cust_2',
        data: {
          customerId: 'TB-CUST-102',
          fullName: 'Ananya Deshmukh',
          phone: '+91 98220 77410',
          email: 'ananya@deccanagro.com',
          companyName: 'Deccan Agro Exports',
          city: 'Nagpur, Maharashtra',
          address: '18 Kalamna Market Yard, Nagpur 440035',
          accountStatus: 'Active',
          isBlocked: false,
          createdAt: toIstIso(yesterdayKey, '14:20:00'),
        },
      },
      {
        id: 'demo_cust_3',
        data: {
          customerId: 'TB-CUST-103',
          fullName: 'Meenakshi Iyer',
          phone: '+91 94440 22189',
          email: 'meenakshi@southernpharma.in',
          companyName: 'Southern Pharma Logistics',
          city: 'Hyderabad, Telangana',
          address: 'Genome Valley Phase 2, Hyderabad 500078',
          accountStatus: 'Active',
          isBlocked: false,
          createdAt: toIstIso(twoDaysAgoKey, '11:05:00'),
        },
      },
      {
        id: 'demo_cust_4',
        data: {
          customerId: 'TB-CUST-104',
          fullName: 'Karan Malhotra',
          phone: '+91 98110 55320',
          email: 'karan@malhotratextiles.in',
          companyName: 'Malhotra Textiles Hub',
          city: 'Surat, Gujarat',
          address: 'Ring Road Textile Market, Surat 395002',
          accountStatus: 'Inactive',
          isBlocked: false,
          createdAt: toIstIso(threeDaysAgoKey, '16:45:00'),
        },
      },
      {
        id: 'demo_cust_5',
        data: {
          customerId: 'TB-CUST-105',
          fullName: 'Rohit Bansal',
          phone: '+91 97114 33901',
          email: 'rohit.bansal@ncrtraders.com',
          companyName: 'NCR Bulk Traders',
          city: 'Delhi NCR',
          address: 'Okhla Industrial Phase 3, New Delhi 110020',
          accountStatus: 'Blocked',
          isBlocked: true,
          createdAt: toIstIso(threeDaysAgoKey, '10:30:00'),
          updatedAt: toIstIso(todayKolkataKey, '08:40:00'),
        },
      },
    ],

    driverDocs: [
      {
        id: 'demo_drv_1',
        data: {
          driverId: 'TB-DRV-201',
          fullName: 'Sukhwinder Singh',
          phone: '+91 94172 88201',
          email: 'sukhwinder.singh@transportking.demo',
          dateOfBirth: '1988-04-12',
          address: 'Transport Nagar Sector 4, Ludhiana, Punjab',
          aadhaarNumber: 'XXXX-XXXX-4821',
          panNumber: 'AAAPS4821R',
          drivingLicenseNumber: 'MH14-20190048219',
          drivingLicenseDocumentUrl: createSampleDlSvg('Sukhwinder Singh', 'MH14-20190048219'),
          licenseExpiryDate: '2031-08-18',
          kycStatus: 'Verified',
          accountStatus: 'Active',
          isBlocked: false,
          truckNumber: 'MH-14-GH-4921',
          truckType: '32ft Multi-Axle (MXL) Heavy Hauler',
          truckCapacity: '20 Ton',
          rcNumber: 'RC-MH14-4921',
          createdAt: toIstIso(threeDaysAgoKey, '09:00:00'),
        },
      },
      {
        id: 'demo_drv_2',
        data: {
          driverId: 'TB-DRV-202',
          fullName: 'Ramesh Yadav',
          phone: '+91 97120 44012',
          email: 'ramesh.yadav@transportking.demo',
          dateOfBirth: '1991-09-24',
          address: 'Wadi Highway Hub, Nagpur, Maharashtra',
          aadhaarNumber: 'XXXX-XXXX-7734',
          drivingLicenseNumber: 'MH31-20200077341',
          drivingLicenseDocumentUrl: createSampleDlSvg('Ramesh Yadav', 'MH31-20200077341'),
          licenseExpiryDate: '2030-05-10',
          kycStatus: 'Verified',
          accountStatus: 'Active',
          isBlocked: false,
          truckNumber: 'MH-31-CB-8492',
          truckType: 'Tata Signa / 6-Wheeler 20-24ft',
          truckCapacity: '12 Ton',
          createdAt: toIstIso(twoDaysAgoKey, '13:15:00'),
        },
      },
      {
        id: 'demo_drv_3',
        data: {
          driverId: 'TB-DRV-203',
          fullName: 'Mahesh Patil',
          phone: '+91 98220 54109',
          email: 'mahesh.patil@transportking.demo',
          address: 'Chakan MIDC Phase 1, Pune, Maharashtra',
          drivingLicenseNumber: 'MH12-20220019204',
          drivingLicenseDocumentUrl: createSampleDlSvg('Mahesh Patil', 'MH12-20220019204'),
          licenseExpiryDate: '2033-01-20',
          kycStatus: 'Pending',
          accountStatus: 'Active',
          isBlocked: false,
          truckNumber: 'MH-12-PQ-8402',
          truckType: 'Eicher Pro 14ft - 19ft (Canter)',
          createdAt: toIstIso(todayKolkataKey, '08:10:00'),
        },
      },
      {
        id: 'demo_drv_4',
        data: {
          driverId: 'TB-DRV-204',
          fullName: 'Ganesh Shinde',
          phone: '+91 98902 12345',
          email: 'ganesh.shinde@transportking.demo',
          drivingLicenseNumber: 'MH15-20180033490',
          licenseExpiryDate: '2028-11-15',
          kycStatus: 'Rejected',
          accountStatus: 'Inactive',
          isBlocked: false,
          truckNumber: 'MH-15-EG-2210',
          truckType: 'Mahindra Bolero Maxi Truck',
          createdAt: toIstIso(yesterdayKey, '17:00:00'),
        },
      },
      {
        id: 'demo_drv_5',
        data: {
          driverId: 'TB-DRV-205',
          fullName: 'Imran Khan',
          phone: '+91 96380 11842',
          email: 'imran.khan@transportking.demo',
          panNumber: 'ABCPK9912M',
          drivingLicenseNumber: 'GJ01-20170088123',
          kycStatus: 'Verified',
          accountStatus: 'Blocked',
          isBlocked: true,
          truckNumber: 'GJ-01-AZ-7741',
          truckType: '40ft High-Bed & Flatbed Trailer',
          createdAt: toIstIso(threeDaysAgoKey, '12:00:00'),
          updatedAt: toIstIso(yesterdayKey, '19:15:00'),
        },
      },
    ],

    userDocs: [],

    bookingDocs: [
      {
        id: 'demo_bkg_1',
        data: {
          bookingId: 'TB-98401',
          customerName: 'Vikramaditya Rao',
          customerMobile: '+91 98201 44120',
          driverName: 'Sukhwinder Singh',
          pickupLocation: 'Pune, Maharashtra',
          dropLocation: 'Ahmedabad, Gujarat',
          truckType: '32ft Multi-Axle (MXL)',
          vehicleNumber: 'MH-14-GH-4921',
          status: 'In Transit',
          createdAt: toIstIso(todayKolkataKey, '09:30:00'),
        },
      },
      {
        id: 'demo_bkg_2',
        data: {
          bookingId: 'TB-98402',
          customerName: 'Ananya Deshmukh',
          customerMobile: '+91 98220 77410',
          driverName: 'Ramesh Yadav',
          pickupLocation: 'Nagpur, Maharashtra',
          dropLocation: 'Kolkata, West Bengal',
          truckType: 'Tata Signa 24ft',
          vehicleNumber: 'MH-31-CB-8492',
          status: 'Assigned',
          createdAt: toIstIso(todayKolkataKey, '10:45:00'),
        },
      },
      {
        id: 'demo_bkg_3',
        data: {
          bookingId: 'TB-98403',
          customerName: 'Meenakshi Iyer',
          customerMobile: '+91 94440 22189',
          driverName: 'Unassigned',
          pickupLocation: 'Hyderabad, Telangana',
          dropLocation: 'Bengaluru, Karnataka',
          truckType: 'Reefer 24ft Container',
          status: 'New',
          createdAt: toIstIso(todayKolkataKey, '11:20:00'),
        },
      },
      {
        id: 'demo_bkg_4',
        data: {
          bookingId: 'TB-98395',
          customerName: 'Karan Malhotra',
          customerMobile: '+91 98110 55320',
          driverName: 'Mahesh Patil',
          pickupLocation: 'Surat, Gujarat',
          dropLocation: 'Delhi NCR',
          truckType: 'Eicher Pro 19ft',
          vehicleNumber: 'MH-12-PQ-8402',
          status: 'Quoted',
          createdAt: toIstIso(yesterdayKey, '16:10:00'),
        },
      },
      {
        id: 'demo_bkg_5',
        data: {
          bookingId: 'TB-98390',
          customerName: 'Vikramaditya Rao',
          customerMobile: '+91 98201 44120',
          driverName: 'Ganesh Shinde',
          pickupLocation: 'Nashik, Maharashtra',
          dropLocation: 'Mumbai, Maharashtra',
          truckType: 'Bolero Maxi Truck',
          vehicleNumber: 'MH-15-EG-2210',
          status: 'Delivered',
          createdAt: toIstIso(twoDaysAgoKey, '10:05:00'),
        },
      },
      {
        id: 'demo_bkg_6',
        data: {
          bookingId: 'TB-98384',
          customerName: 'Ananya Deshmukh',
          customerMobile: '+91 98220 77410',
          driverName: 'Ramesh Yadav',
          pickupLocation: 'Indore, Madhya Pradesh',
          dropLocation: 'Bhopal, Madhya Pradesh',
          truckType: 'Tata Ace Gold',
          status: 'Delivered',
          createdAt: toIstIso(threeDaysAgoKey, '15:00:00'),
        },
      },
    ],

    tripDocs: [
      {
        id: 'demo_trip_1',
        data: {
          tripId: 'TRP-501',
          bookingId: 'TB-98401',
          customerName: 'Vikramaditya Rao',
          driverName: 'Sukhwinder Singh',
          vehicleNumber: 'MH-14-GH-4921',
          pickupLocation: 'Pune, Maharashtra',
          dropLocation: 'Ahmedabad, Gujarat',
          tripDate: todayKolkataKey,
          startedAt: toIstIso(todayKolkataKey, '09:45:00'),
          tripStatus: 'In Transit',
        },
      },
      {
        id: 'demo_trip_2',
        data: {
          tripId: 'TRP-502',
          bookingId: 'TB-98402',
          customerName: 'Ananya Deshmukh',
          driverName: 'Ramesh Yadav',
          vehicleNumber: 'MH-31-CB-8492',
          pickupLocation: 'Nagpur, Maharashtra',
          dropLocation: 'Kolkata, West Bengal',
          tripDate: todayKolkataKey,
          startedAt: toIstIso(todayKolkataKey, '11:00:00'),
          tripStatus: 'Ongoing',
        },
      },
      {
        id: 'demo_trip_3',
        data: {
          tripId: 'TRP-503',
          bookingId: 'TB-98395',
          customerName: 'Karan Malhotra',
          driverName: 'Mahesh Patil',
          vehicleNumber: 'MH-12-PQ-8402',
          pickupLocation: 'Mumbai, Maharashtra',
          dropLocation: 'Pune, Maharashtra',
          tripDate: todayKolkataKey,
          startedAt: toIstIso(todayKolkataKey, '07:15:00'),
          tripStatus: 'Completed',
        },
      },
      {
        id: 'demo_trip_4',
        data: {
          tripId: 'TRP-498',
          bookingId: 'TB-98390',
          customerName: 'Vikramaditya Rao',
          driverName: 'Ganesh Shinde',
          vehicleNumber: 'MH-15-EG-2210',
          pickupLocation: 'Nashik, Maharashtra',
          dropLocation: 'Mumbai, Maharashtra',
          tripDate: yesterdayKey,
          startedAt: toIstIso(yesterdayKey, '10:30:00'),
          tripStatus: 'In Transit',
        },
      },
    ],

    activityDocs: [
      {
        id: 'demo_act_1',
        data: {
          type: 'New Booking',
          title: 'New Booking',
          description: 'TB-98403 created by Meenakshi Iyer (Hyderabad → Bengaluru)',
          createdAt: toIstIso(todayKolkataKey, '11:20:00'),
        },
      },
      {
        id: 'demo_act_2',
        data: {
          type: 'Booking Status Updates',
          title: 'Booking Status Updated',
          description: 'TB-98401 moved to In Transit with Sukhwinder Singh',
          createdAt: toIstIso(todayKolkataKey, '09:45:00'),
        },
      },
      {
        id: 'demo_act_3',
        data: {
          type: 'New Customer Registration',
          title: 'New Customer Registration',
          description: 'Vikramaditya Rao (Bharat Steel & Alloys) registered',
          createdAt: toIstIso(todayKolkataKey, '09:15:00'),
        },
      },
      {
        id: 'demo_act_4',
        data: {
          type: 'Customer Account Block',
          title: 'Customer Account Blocked',
          description: 'Rohit Bansal (TB-CUST-105) account blocked by admin',
          createdAt: toIstIso(todayKolkataKey, '08:40:00'),
        },
      },
      {
        id: 'demo_act_5',
        data: {
          type: 'New Driver Registration',
          title: 'New Driver Registration',
          description: 'Mahesh Patil (MH-12-PQ-8402) submitted KYC for verification',
          createdAt: toIstIso(todayKolkataKey, '08:10:00'),
        },
      },
      {
        id: 'demo_act_6',
        data: {
          type: 'Driver Account Block',
          title: 'Driver Account Blocked',
          description: 'Imran Khan (TB-DRV-205) account marked as Blocked',
          createdAt: toIstIso(yesterdayKey, '19:15:00'),
        },
      },
    ],
  };
};
