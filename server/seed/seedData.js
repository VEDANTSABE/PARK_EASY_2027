const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const User = require('../models/User');
const IndividualOwner = require('../models/IndividualOwner');
const CommercialBusiness = require('../models/CommercialBusiness');
const ParkingListing = require('../models/ParkingListing');
const ParkingSlot = require('../models/ParkingSlot');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const PlatformConfig = require('../models/PlatformConfig');
const { seedDir } = require('../middleware/upload');

function generateParkingSvg({ filename, title, subtitle, badge, accent, bg1, bg2, slotsCount }) {
  const filePath = path.join(seedDir, filename);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="asphalt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#334155"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#sky)"/>
  <!-- Sun / Ambient glow -->
  <circle cx="670" cy="95" r="55" fill="#ffffff" opacity="0.16"/>
  <!-- Architectural structure -->
  <rect x="60" y="90" width="680" height="220" rx="18" fill="#ffffff" opacity="0.92"/>
  <rect x="60" y="90" width="680" height="28" rx="12" fill="${accent}"/>
  <!-- Pillars -->
  <rect x="95" y="118" width="22" height="192" fill="#cbd5e1"/>
  <rect x="389" y="118" width="22" height="192" fill="#cbd5e1"/>
  <rect x="683" y="118" width="22" height="192" fill="#cbd5e1"/>
  <!-- Parking bays -->
  <rect x="40" y="305" width="720" height="165" rx="14" fill="url(#asphalt)"/>
  <line x1="210" y1="320" x2="210" y2="455" stroke="#f8fafc" stroke-width="5" stroke-dasharray="12 8" opacity="0.8"/>
  <line x1="400" y1="320" x2="400" y2="455" stroke="#f8fafc" stroke-width="5" stroke-dasharray="12 8" opacity="0.8"/>
  <line x1="590" y1="320" x2="590" y2="455" stroke="#f8fafc" stroke-width="5" stroke-dasharray="12 8" opacity="0.8"/>
  <!-- Stylized parked cars & EV/CCTV icons -->
  <g transform="translate(88, 345)">
    <rect x="0" y="20" width="95" height="44" rx="12" fill="${accent}"/>
    <rect x="14" y="5" width="66" height="26" rx="8" fill="#93c5fd"/>
    <circle cx="22" cy="66" r="10" fill="#0f172a"/>
    <circle cx="73" cy="66" r="10" fill="#0f172a"/>
  </g>
  <g transform="translate(450, 345)">
    <rect x="0" y="20" width="95" height="44" rx="12" fill="#0ea5e9"/>
    <rect x="14" y="5" width="66" height="26" rx="8" fill="#bae6fd"/>
    <circle cx="22" cy="66" r="10" fill="#0f172a"/>
    <circle cx="73" cy="66" r="10" fill="#0f172a"/>
  </g>
  <!-- Open Bay indicator -->
  <rect x="242" y="335" width="126" height="105" rx="10" fill="#22c55e" opacity="0.18" stroke="#22c55e" stroke-width="3"/>
  <text x="305" y="395" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="700" fill="#86efac">OPEN BAY</text>
  <!-- Signboard -->
  <rect x="145" y="155" width="510" height="115" rx="14" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/>
  <rect x="168" y="177" width="62" height="62" rx="14" fill="${accent}"/>
  <text x="199" y="220" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="38" font-weight="800" fill="#ffffff">P</text>
  <text x="250" y="202" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="#0f172a">${title}</text>
  <text x="250" y="232" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="500" fill="#475569">${subtitle}</text>
  <rect x="520" y="176" width="115" height="28" rx="14" fill="#dbeafe"/>
  <text x="577" y="195" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700" fill="#1d4ed8">${badge}</text>
  <text x="577" y="234" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#16a34a">${slotsCount} Verified Bays</text>
</svg>`;
  fs.writeFileSync(filePath, svg, 'utf8');
  return `/uploads/seed/${filename}`;
}

async function seedIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    // Ensure seed images exist on disk
    ensureSeedImages();
    return;
  }

  console.log('[Seed] Initializing SmartPark starter dataset...');
  const images = ensureSeedImages();

  await PlatformConfig.findOneAndUpdate(
    { key: 'global' },
    {
      key: 'global',
      commissionRate: 0.1,
      platformFeeRate: 0.05,
      cancellationFreeHours: 2,
      lateCancellationRefundPercent: 50,
    },
    { upsert: true, new: true }
  );

  const hash = (pw) => bcrypt.hashSync(pw, 10);

  // 1. Admin Account
  const admin = await User.create({
    fullName: 'SmartPark Admin',
    email: 'admin@smartpark.in',
    mobile: '+91 98000 00001',
    passwordHash: hash('Admin@123'),
    role: 'admin',
  });

  // 2. Customer Accounts
  const customer1 = await User.create({
    fullName: 'Aarav Sharma',
    email: 'customer@smartpark.in',
    mobile: '+91 98765 43210',
    passwordHash: hash('Customer@123'),
    role: 'customer',
    vehicleInfo: { defaultVehicleType: 'car', vehicleNumber: 'KA01AB4521' },
  });

  const customer2 = await User.create({
    fullName: 'Priya Nair',
    email: 'priya.nair@smartpark.in',
    mobile: '+91 98765 11223',
    passwordHash: hash('Customer@123'),
    role: 'customer',
    vehicleInfo: { defaultVehicleType: 'bike', vehicleNumber: 'KA05MN7890' },
  });

  // 3. Individual Private Parking Owners
  const indUser1 = await User.create({
    fullName: 'Rajesh Verma',
    email: 'rajesh.owner@smartpark.in',
    mobile: '+91 98450 22334',
    passwordHash: hash('Owner@123'),
    role: 'individual_owner',
  });

  const indOwner1 = await IndividualOwner.create({
    userId: indUser1._id,
    propertyAddress: '42, 12th Main Road, Indiranagar, Bengaluru',
    idDocumentType: 'Aadhaar Card',
    idDocumentUrl: images.driveway,
    idDocumentOriginalName: 'verified-id-rajesh.svg',
    approvalStatus: 'approved',
    payoutDetails: {
      upiId: 'rajesh.verma@okaxis',
      accountHolderName: 'Rajesh Verma',
      bankName: 'HDFC Bank',
      accountNumberLast4: '4821',
    },
    totalEarnings: 1620,
    withdrawnAmount: 500,
  });

  const indUser2 = await User.create({
    fullName: 'Meera Kulkarni',
    email: 'meera.owner@smartpark.in',
    mobile: '+91 98450 66778',
    passwordHash: hash('Owner@123'),
    role: 'individual_owner',
  });

  await IndividualOwner.create({
    userId: indUser2._id,
    propertyAddress: '18, 4th Block Koramangala, Near Sony Signal, Bengaluru',
    idDocumentType: 'PAN Card',
    idDocumentUrl: images.garage,
    idDocumentOriginalName: 'verified-id-meera.svg',
    approvalStatus: 'approved',
    payoutDetails: {
      upiId: 'meera.k@ybl',
      accountHolderName: 'Meera Kulkarni',
      bankName: 'ICICI Bank',
      accountNumberLast4: '9103',
    },
    totalEarnings: 720,
    withdrawnAmount: 0,
  });

  // 4. Commercial Parking Business
  const comUser1 = await User.create({
    fullName: 'Vikram Singhania',
    email: 'metro.mall@smartpark.in',
    mobile: '+91 98111 55443',
    passwordHash: hash('Business@123'),
    role: 'commercial_owner',
  });

  await CommercialBusiness.create({
    userId: comUser1._id,
    businessName: 'Metro Central Parking Operators',
    businessType: 'Shopping Mall',
    registrationNumber: 'KA-PARK-2026-8812',
    contactPerson: 'Vikram Singhania',
    contactPhone: '+91 98111 55443',
    contactEmail: 'ops@metrocentralpark.in',
    headquartersAddress: 'MG Road & Brigade Junction, Bengaluru 560001',
    approvalStatus: 'approved',
    staff: [
      {
        name: 'Ramesh Babu',
        role: 'Shift Supervisor',
        phone: '+91 99001 11223',
        email: 'ramesh@metrocentralpark.in',
        assignedLocation: 'MG Road Plaza Basement',
      },
      {
        name: 'Suresh Gowda',
        role: 'Gate Attendant',
        phone: '+91 99001 44556',
        email: 'suresh@metrocentralpark.in',
        assignedLocation: 'City Care Hospital Annexe',
      },
    ],
    payoutDetails: {
      upiId: 'metrocentral@icici',
      accountHolderName: 'Metro Central Parking Pvt Ltd',
      bankName: 'ICICI Corporate',
      accountNumberLast4: '7740',
    },
    totalEarnings: 2880,
    withdrawnAmount: 1000,
  });

  // 5. Parking Listings (mix of Individual Private & Commercial)
  const listingPayloads = [
    {
      ownerId: indUser1._id,
      ownerType: 'individual',
      spaceCategory: 'Home Driveway',
      title: 'Covered Villa Driveway – Indiranagar 12th Main',
      description:
        'Safe, gated residential driveway right off 12th Main Indiranagar. Ideal for shoppers, cafe visitors, and nearby office commuters. Well-lit at night with 24/7 CCTV facing the gate.',
      address: '42, 12th Main Road, HAL 2nd Stage, Indiranagar',
      city: 'Bengaluru',
      area: 'Indiranagar',
      landmark: 'Near 100 Feet Road Metro Station',
      lat: 12.9718,
      lng: 77.6412,
      vehicleTypes: ['car', 'bike'],
      totalSlots: 3,
      hourlyRate: 40,
      dailyRate: 260,
      bikeHourlyRate: 15,
      bikeDailyRate: 90,
      is24x7: false,
      openTime: '06:00',
      closeTime: '23:00',
      facilities: ['CCTV', 'Covered', 'Lighting', 'Gated Entry'],
      rules: ['No overnight heavy trucks', 'Park inside marked bay lines', 'Ring bell on arrival if gate is closed'],
      photos: [images.driveway, images.garage],
      approvalStatus: 'approved',
      isActive: true,
      averageRating: 4.8,
      totalReviews: 2,
    },
    {
      ownerId: indUser2._id,
      ownerType: 'individual',
      spaceCategory: 'Private Garage',
      title: 'Private Enclosed Garage – Koramangala 4th Block',
      description:
        'Clean enclosed ground-floor garage behind our residence near Sony World Signal. Protects vehicles from sun and rain. Great for full-day office parking.',
      address: '18, 4th Block, Koramangala, Near Sony Signal',
      city: 'Bengaluru',
      area: 'Koramangala',
      landmark: 'Sony World Junction',
      lat: 12.9352,
      lng: 77.6245,
      vehicleTypes: ['car', 'bike'],
      totalSlots: 2,
      hourlyRate: 45,
      dailyRate: 300,
      bikeHourlyRate: 20,
      bikeDailyRate: 110,
      is24x7: true,
      openTime: '00:00',
      closeTime: '23:59',
      facilities: ['CCTV', 'Covered', '24/7 Access', 'EV Charging'],
      rules: ['Lock vehicle properly', 'EV fast charger available on request'],
      photos: [images.garage, images.driveway],
      approvalStatus: 'approved',
      isActive: true,
      averageRating: 4.9,
      totalReviews: 1,
    },
    {
      ownerId: indUser1._id,
      ownerType: 'individual',
      spaceCategory: 'Shop Front',
      title: 'Shopfront Evening & Daytime Bay – HSR Layout',
      description:
        'Spacious paved parking strip outside our hardware store in HSR Sector 2. Easy entry/exit directly from 27th Main Road.',
      address: '114, 27th Main Road, Sector 2, HSR Layout',
      city: 'Bengaluru',
      area: 'HSR Layout',
      landmark: 'Near HSR BDA Complex',
      lat: 12.9116,
      lng: 77.6389,
      vehicleTypes: ['car', 'bike'],
      totalSlots: 4,
      hourlyRate: 35,
      dailyRate: 220,
      bikeHourlyRate: 15,
      bikeDailyRate: 80,
      is24x7: false,
      openTime: '07:00',
      closeTime: '22:00',
      facilities: ['Lighting', 'CCTV', 'Easy Street Access'],
      rules: ['Do not block shop entrance shutter'],
      photos: [images.shopfront],
      approvalStatus: 'approved',
      isActive: true,
      averageRating: 4.6,
      totalReviews: 1,
    },
    {
      ownerId: comUser1._id,
      ownerType: 'commercial',
      spaceCategory: 'Shopping Mall',
      title: 'Metro Central Mall – Multi-Level Smart Parking',
      description:
        'Commercial multi-level basement parking in the heart of MG Road with automated QR entry, dedicated security guards, CCTV on every pillar, and EV charging pods.',
      address: '1, Brigade Junction, MG Road',
      city: 'Bengaluru',
      area: 'MG Road',
      landmark: 'MG Road Metro Station',
      lat: 12.9756,
      lng: 77.6066,
      vehicleTypes: ['car', 'bike'],
      totalSlots: 12,
      hourlyRate: 60,
      dailyRate: 420,
      bikeHourlyRate: 25,
      bikeDailyRate: 140,
      is24x7: true,
      openTime: '00:00',
      closeTime: '23:59',
      facilities: ['CCTV', 'Covered', 'Security Guard', 'EV Charging', '24/7 Access', 'Lighting'],
      rules: ['Speed limit 10 km/h inside basement', 'Keep QR pass ready at boom barrier'],
      photos: [images.mall, images.techpark],
      approvalStatus: 'approved',
      isActive: true,
      averageRating: 4.7,
      totalReviews: 2,
    },
    {
      ownerId: comUser1._id,
      ownerType: 'commercial',
      spaceCategory: 'Hospital Parking',
      title: 'City Care Hospital Visitor Parking Annexe',
      description:
        'Wheelchair-accessible, shaded commercial parking lot adjacent to City Care Hospital. Fast ambulance-clear lanes and 24/7 security staff.',
      address: '78, Richmond Road, Langford Gardens',
      city: 'Bengaluru',
      area: 'Richmond Road',
      landmark: 'City Care Hospital Gate 2',
      lat: 12.9635,
      lng: 77.6019,
      vehicleTypes: ['car', 'bike'],
      totalSlots: 8,
      hourlyRate: 50,
      dailyRate: 350,
      bikeHourlyRate: 20,
      bikeDailyRate: 120,
      is24x7: true,
      openTime: '00:00',
      closeTime: '23:59',
      facilities: ['Security Guard', 'CCTV', '24/7 Access', 'Wheelchair Friendly', 'Lighting'],
      rules: ['Priority lanes for emergency drop-off'],
      photos: [images.hospital, images.mall],
      approvalStatus: 'approved',
      isActive: true,
      averageRating: 4.5,
      totalReviews: 1,
    },
    {
      ownerId: comUser1._id,
      ownerType: 'commercial',
      spaceCategory: 'Office Complex',
      title: 'TechHub Commercial Parking Plaza – Whitefield',
      description:
        'High-capacity commercial parking lot serving IT parks and business visitors in Whitefield. Hourly and full-day passes with covered two-wheeler zone.',
      address: '210, ITPL Main Road, Whitefield',
      city: 'Bengaluru',
      area: 'Whitefield',
      landmark: 'Near ITPL Main Gate',
      lat: 12.9855,
      lng: 77.7363,
      vehicleTypes: ['car', 'bike'],
      totalSlots: 10,
      hourlyRate: 45,
      dailyRate: 280,
      bikeHourlyRate: 20,
      bikeDailyRate: 100,
      is24x7: false,
      openTime: '06:00',
      closeTime: '23:30',
      facilities: ['CCTV', 'Security Guard', 'EV Charging', 'Covered', 'Lighting'],
      rules: ['Follow attendant directions during peak hours (9 AM - 11 AM)'],
      photos: [images.techpark, images.mall],
      approvalStatus: 'approved',
      isActive: true,
      averageRating: 4.7,
      totalReviews: 0,
    },
  ];

  const createdListings = [];
  const createdSlotsByListing = new Map();

  for (const payload of listingPayloads) {
    const listing = await ParkingListing.create({
      ...payload,
      location: { type: 'Point', coordinates: [payload.lng, payload.lat] },
    });
    createdListings.push(listing);

    const slots = [];
    for (let i = 1; i <= payload.totalSlots; i++) {
      const slot = await ParkingSlot.create({
        listingId: listing._id,
        slotNumber: `${payload.ownerType === 'commercial' ? 'B' : 'P'}-${i}`,
        vehicleType: 'both',
        zone: payload.ownerType === 'commercial' ? 'Level B1' : 'Main Bay',
        isActive: true,
      });
      slots.push(slot);
    }
    createdSlotsByListing.set(listing._id.toString(), slots);
  }

  // 6. Seed Sample Completed & Upcoming Bookings + Payments + Reviews
  const now = Date.now();
  const hour = 60 * 60 * 1000;

  const sampleBooking1 = await Booking.create({
    bookingCode: 'SP-2026-1001',
    customerId: customer1._id,
    listingId: createdListings[0]._id,
    slotId: createdSlotsByListing.get(createdListings[0]._id.toString())[0]._id,
    ownerId: indUser1._id,
    vehicleType: 'car',
    vehicleNumber: 'KA01AB4521',
    startTime: new Date(now - 28 * hour),
    endTime: new Date(now - 24 * hour),
    durationHours: 4,
    pricingMode: 'hourly',
    baseAmount: 160,
    platformFee: 8,
    totalAmount: 168,
    commissionRate: 0.1,
    commissionAmount: 16,
    ownerEarnings: 144,
    status: 'Completed',
    ownerDecision: 'auto',
    qrToken: crypto.randomBytes(12).toString('hex'),
  });

  await Payment.create({
    bookingId: sampleBooking1._id,
    customerId: customer1._id,
    ownerId: indUser1._id,
    amount: 168,
    platformCommission: 24,
    ownerNetAmount: 144,
    mode: 'demo',
    razorpayPaymentId: 'demo_pay_1001',
    status: 'paid',
    paidAt: new Date(now - 29 * hour),
  });

  const sampleBooking2 = await Booking.create({
    bookingCode: 'SP-2026-1002',
    customerId: customer1._id,
    listingId: createdListings[3]._id,
    slotId: createdSlotsByListing.get(createdListings[3]._id.toString())[0]._id,
    ownerId: comUser1._id,
    vehicleType: 'car',
    vehicleNumber: 'KA01AB4521',
    startTime: new Date(now + 4 * hour),
    endTime: new Date(now + 7 * hour),
    durationHours: 3,
    pricingMode: 'hourly',
    baseAmount: 180,
    platformFee: 9,
    totalAmount: 189,
    commissionRate: 0.1,
    commissionAmount: 18,
    ownerEarnings: 162,
    status: 'Confirmed',
    ownerDecision: 'auto',
    qrToken: crypto.randomBytes(12).toString('hex'),
  });

  await Payment.create({
    bookingId: sampleBooking2._id,
    customerId: customer1._id,
    ownerId: comUser1._id,
    amount: 189,
    platformCommission: 27,
    ownerNetAmount: 162,
    mode: 'demo',
    razorpayPaymentId: 'demo_pay_1002',
    status: 'paid',
    paidAt: new Date(now - 1 * hour),
  });

  await Review.create([
    {
      listingId: createdListings[0]._id,
      bookingId: sampleBooking1._id,
      customerId: customer1._id,
      rating: 5,
      comment: 'Super easy to locate right off 12th Main. Rajesh was helpful and my SUV fit comfortably under cover!',
    },
  ]);

  await Notification.create([
    {
      userId: customer1._id,
      type: 'booking_confirmed',
      title: 'Upcoming Booking Confirmed (SP-2026-1002)',
      message: 'Your parking slot B-1 at Metro Central Mall is confirmed for today.',
      link: '/dashboard/customer',
    },
    {
      userId: indUser1._id,
      type: 'earnings_update',
      title: 'Payout Balance Updated',
      message: 'You earned ₹144 from booking SP-2026-1001. Your verified driveway is active.',
      link: '/dashboard/individual-owner',
    },
    {
      userId: admin._id,
      type: 'system',
      title: 'SmartPark Platform Ready',
      message: 'Seeded 6 verified parking spaces across Individual Owners and Commercial Operators.',
      link: '/dashboard/admin',
    },
  ]);

  console.log('[Seed] SmartPark starter data created successfully.');
}

function ensureSeedImages() {
  return {
    driveway: generateParkingSvg({
      filename: 'driveway.svg',
      title: 'Covered Villa Driveway',
      subtitle: 'Private Residential Parking • Indiranagar',
      badge: 'HOME OWNER',
      accent: '#2563eb',
      bg1: '#1e3a8a',
      bg2: '#3b82f6',
      slotsCount: 3,
    }),
    garage: generateParkingSvg({
      filename: 'garage.svg',
      title: 'Enclosed Private Garage',
      subtitle: '24/7 Safe Indoor Space • Koramangala',
      badge: 'GARAGE SPACE',
      accent: '#0284c7',
      bg1: '#0f172a',
      bg2: '#1d4ed8',
      slotsCount: 2,
    }),
    shopfront: generateParkingSvg({
      filename: 'shopfront.svg',
      title: 'Shopfront Paved Bay',
      subtitle: 'Direct Road Access • HSR Layout',
      badge: 'SHOP OWNER',
      accent: '#0d9488',
      bg1: '#134e4a',
      bg2: '#2563eb',
      slotsCount: 4,
    }),
    mall: generateParkingSvg({
      filename: 'mall.svg',
      title: 'Metro Central Mall Lot',
      subtitle: 'Multi-Level Commercial Basement • MG Road',
      badge: 'COMMERCIAL',
      accent: '#1d4ed8',
      bg1: '#172554',
      bg2: '#2563eb',
      slotsCount: 12,
    }),
    hospital: generateParkingSvg({
      filename: 'hospital.svg',
      title: 'City Care Hospital Annexe',
      subtitle: '24/7 Guarded Visitor Parking • Richmond Rd',
      badge: 'HOSPITAL LOT',
      accent: '#0369a1',
      bg1: '#0c4a6e',
      bg2: '#38bdf8',
      slotsCount: 8,
    }),
    techpark: generateParkingSvg({
      filename: 'techpark.svg',
      title: 'TechHub Commercial Plaza',
      subtitle: 'EV Charging & Guarded Bays • Whitefield',
      badge: 'TECH PARK',
      accent: '#4f46e5',
      bg1: '#1e1b4b',
      bg2: '#3b82f6',
      slotsCount: 10,
    }),
  };
}

module.exports = { seedIfEmpty };
