const assert = require('assert');

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:5000';

async function req(path, { method = 'GET', token = '', body = null } = {}) {
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body !== null) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // plain text / CSV
  }
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('--- SmartPark E2E Verification Suite ---');

  // 1. Health check
  const health = await req('/api/health');
  assert.strictEqual(health.status, 200, 'Health check should return 200');
  assert.strictEqual(health.data.ok, true);
  console.log('PASS [1] Health check OK');

  // 2. Public listings & reviews
  const listingsRes = await req('/api/listings');
  assert.strictEqual(listingsRes.status, 200);
  assert.ok(listingsRes.data.listings.length >= 6, 'Should have seeded parking listings');
  console.log(`PASS [2] Public listings loaded (${listingsRes.data.listings.length} spaces)`);

  // 3. Login seeded Admin & Customer
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@smartpark.in', password: 'Admin@123' },
  });
  assert.strictEqual(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  const custReg = await req('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Test Driver E2E',
      email: `driver.${Date.now()}@smartpark.in`,
      mobile: '+91 99999 88888',
      password: 'Password@123',
      role: 'customer',
      defaultVehicleType: 'car',
      vehicleNumber: 'MH12XY9999',
    },
  });
  assert.strictEqual(custReg.status, 201);
  const custToken = custReg.data.token;
  console.log('PASS [3] Admin login & new Customer registration');

  // 4. Register Individual Owner, add listing, Admin approves both
  const ownerReg = await req('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Suresh Individual Host',
      email: `host.${Date.now()}@smartpark.in`,
      mobile: '+91 98888 77777',
      password: 'Password@123',
      role: 'individual_owner',
      propertyAddress: '99, 5th Cross, Jayanagar, Bengaluru',
      idDocumentType: 'Aadhaar Card',
    },
  });
  assert.strictEqual(ownerReg.status, 201);
  const ownerToken = ownerReg.data.token;
  const ownerProfileId = ownerReg.data.profile._id;

  const newListing = await req('/api/listings', {
    method: 'POST',
    token: ownerToken,
    body: {
      title: 'Jayanagar Private Villa Garage E2E',
      description: 'Clean gated garage with CCTV.',
      spaceCategory: 'Private Garage',
      address: '99, 5th Cross, Jayanagar 4th Block',
      city: 'Bengaluru',
      area: 'Jayanagar',
      lat: 12.9299,
      lng: 77.5838,
      vehicleTypes: ['car', 'bike'],
      totalSlots: 1,
      hourlyRate: 50,
      dailyRate: 300,
      facilities: ['CCTV', 'Covered'],
    },
  });
  assert.strictEqual(newListing.status, 201);
  const listingId = newListing.data.listing._id;

  const approveOwner = await req(`/api/admin/owners/individual/${ownerProfileId}/approval`, {
    method: 'PATCH',
    token: adminToken,
    body: { approvalStatus: 'approved' },
  });
  assert.strictEqual(approveOwner.status, 200);

  const approveListing = await req(`/api/admin/listings/${listingId}/approval`, {
    method: 'PATCH',
    token: adminToken,
    body: { approvalStatus: 'approved' },
  });
  assert.strictEqual(approveListing.status, 200);
  console.log('PASS [4] Individual Owner registration, listing creation & Admin approval');

  // 5. Quote, Book Slot, Double-booking Overlap Prevention
  const start = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
  const end = new Date(Date.now() + 6 * 3600 * 1000).toISOString();

  const quoteRes = await req('/api/bookings/quote', {
    method: 'POST',
    body: { listingId, vehicleType: 'car', startTime: start, endTime: end },
  });
  assert.strictEqual(quoteRes.status, 200);
  assert.strictEqual(quoteRes.data.availableSlotsCount, 1);
  const slotId = quoteRes.data.slots[0]._id;

  const booking1 = await req('/api/bookings', {
    method: 'POST',
    token: custToken,
    body: {
      listingId,
      slotId,
      vehicleType: 'car',
      vehicleNumber: 'MH12XY9999',
      startTime: start,
      endTime: end,
    },
  });
  assert.strictEqual(booking1.status, 201);
  const bookingId = booking1.data.booking._id;

  // Attempt overlapping double-booking on the same 1-slot listing
  const overlapAttempt = await req('/api/bookings', {
    method: 'POST',
    token: custToken,
    body: {
      listingId,
      slotId,
      vehicleType: 'car',
      vehicleNumber: 'KA02ZZ1111',
      startTime: start,
      endTime: end,
    },
  });
  assert.strictEqual(overlapAttempt.status, 409, 'Overlapping booking must be rejected with 409');
  console.log('PASS [5] Booking creation & double-booking overlap prevention');

  // 6. Payment Order + Verification (Demo Mode) + Owner Earnings + Withdrawal
  const orderRes = await req('/api/payments/create-order', {
    method: 'POST',
    token: custToken,
    body: { bookingId },
  });
  assert.strictEqual(orderRes.status, 200);
  assert.strictEqual(orderRes.data.mode, 'demo');

  const verifyRes = await req('/api/payments/verify', {
    method: 'POST',
    token: custToken,
    body: { paymentId: orderRes.data.paymentId },
  });
  assert.strictEqual(verifyRes.status, 200);
  assert.strictEqual(verifyRes.data.booking.status, 'Confirmed');

  const ownerDash = await req('/api/owners/dashboard', { token: ownerToken });
  assert.strictEqual(ownerDash.status, 200);
  assert.ok(ownerDash.data.stats.availableBalance > 0, 'Owner should have earned balance');

  const withdrawRes = await req('/api/owners/withdraw', {
    method: 'POST',
    token: ownerToken,
    body: {
      amount: ownerDash.data.stats.availableBalance,
      payoutMethod: 'UPI',
      payoutDestination: 'suresh@okaxis',
    },
  });
  assert.strictEqual(withdrawRes.status, 201);
  console.log('PASS [6] Demo payment verification, owner earnings credit & payout withdrawal');

  // 7. Review submission + Cancellation + Slot Release
  const revRes = await req('/api/reviews', {
    method: 'POST',
    token: custToken,
    body: { bookingId, rating: 5, comment: 'Smooth automated test parking!' },
  });
  assert.strictEqual(revRes.status, 201);

  const cancelRes = await req(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
    token: custToken,
    body: { reason: 'Testing cancellation and slot release' },
  });
  assert.strictEqual(cancelRes.status, 200);
  assert.ok(cancelRes.data.refundAmount > 0, 'Early cancellation should issue refund');

  const quoteAfterCancel = await req('/api/bookings/quote', {
    method: 'POST',
    body: { listingId, vehicleType: 'car', startTime: start, endTime: end },
  });
  assert.strictEqual(quoteAfterCancel.data.availableSlotsCount, 1, 'Cancelled slot must be released');
  console.log('PASS [7] Review, cancellation refund & automatic slot release');

  // 8. Commercial Staff + Notifications + Support + Admin CSV
  const comLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'metro.mall@smartpark.in', password: 'Business@123' },
  });
  assert.strictEqual(comLogin.status, 200);
  const staffRes = await req('/api/owners/staff', {
    method: 'POST',
    token: comLogin.data.token,
    body: { name: 'Kiran Attendant', role: 'Valet', phone: '+91 90000 11111' },
  });
  assert.strictEqual(staffRes.status, 201);

  const notifRes = await req('/api/notifications', { token: custToken });
  assert.strictEqual(notifRes.status, 200);
  assert.ok(notifRes.data.notifications.length > 0);

  const supportRes = await req('/api/support', {
    method: 'POST',
    body: {
      contactName: 'Visitor',
      contactEmail: 'visitor@example.com',
      subject: 'Question about EV charging',
      message: 'Do you support Type 2 chargers?',
    },
  });
  assert.strictEqual(supportRes.status, 201);

  const csvRes = await req('/api/admin/report.csv', { token: adminToken });
  assert.strictEqual(csvRes.status, 200);
  assert.ok(String(csvRes.data).includes('BookingCode'));
  console.log('PASS [8] Commercial staff, notifications, support ticket & Admin CSV report');

  console.log('ALL SMARTPARK E2E TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});
