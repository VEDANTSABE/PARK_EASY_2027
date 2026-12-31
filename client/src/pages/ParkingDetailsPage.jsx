import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Building2,
  CalendarClock,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  Heart,
  Home,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Star,
  User as UserIcon,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import ParkingMap from '../components/ParkingMap';
import ReceiptQRModal from '../components/ReceiptQRModal';

function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}`;
}

export default function ParkingDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, showToast, toggleFavorite } = useAuth();

  const [listing, setListing] = useState(null);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const [slots, setSlots] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);

  // Booking state
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const defaultStart = new Date(now.getTime() + 60 * 60 * 1000);
  const defaultEnd = new Date(defaultStart.getTime() + 2 * 60 * 60 * 1000);

  const [startTime, setStartTime] = useState(toLocalInputValue(defaultStart));
  const [endTime, setEndTime] = useState(toLocalInputValue(defaultEnd));
  const [vehicleType, setVehicleType] = useState('car');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');

  // Payment modal & receipt state
  const [paymentStep, setPaymentStep] = useState(null); // { booking, order }
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const loadDetails = useCallback(async () => {
    try {
      const data = await apiRequest(`/listings/${id}`);
      setListing(data.listing);
      setOwnerProfile(data.ownerProfile);
      setSlots(data.slots || []);
      setReviews(data.reviews || []);
      if (data.listing?.vehicleTypes?.length && !data.listing.vehicleTypes.includes(vehicleType)) {
        setVehicleType(data.listing.vehicleTypes[0]);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (user?.vehicleInfo?.vehicleNumber && !vehicleNumber) {
      setVehicleNumber(user.vehicleInfo.vehicleNumber);
    }
  }, [user, vehicleNumber]);

  const fetchQuote = useCallback(async () => {
    if (!listing) return;
    setQuoteError('');
    try {
      const data = await apiRequest('/bookings/quote', {
        method: 'POST',
        body: { listingId: listing._id, vehicleType, startTime, endTime },
      });
      setQuote(data);
      setSlots(data.slots || []);
      const firstOpen = (data.slots || []).find((s) => s.isAvailable);
      if (!selectedSlotId || !data.slots.some((s) => s._id === selectedSlotId && s.isAvailable)) {
        setSelectedSlotId(firstOpen ? firstOpen._id : '');
      }
    } catch (err) {
      setQuote(null);
      setQuoteError(err.message);
    }
  }, [listing, vehicleType, startTime, endTime]);

  useEffect(() => {
    if (listing) fetchQuote();
  }, [listing, vehicleType, startTime, endTime, fetchQuote]);

  const handleReserveAndPay = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please log in to book a parking space.', 'info');
      navigate(`/login?redirect=/parking/${id}`);
      return;
    }
    if (!vehicleNumber.trim()) {
      showToast('Please enter your vehicle registration number.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const { booking } = await apiRequest('/bookings', {
        method: 'POST',
        body: {
          listingId: listing._id,
          slotId: selectedSlotId || undefined,
          vehicleType,
          vehicleNumber,
          startTime,
          endTime,
        },
      });

      const order = await apiRequest('/payments/create-order', {
        method: 'POST',
        body: { bookingId: booking._id },
      });

      setPaymentStep({ booking, order });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompletePayment = async (simulateFailure = false) => {
    if (!paymentStep) return;
    setSubmitting(true);
    try {
      if (paymentStep.order.mode === 'razorpay_test' && window.Razorpay && !simulateFailure) {
        const options = {
          key: paymentStep.order.keyId,
          amount: paymentStep.order.amount,
          currency: paymentStep.order.currency,
          name: 'SmartPark',
          description: `Parking Booking ${paymentStep.order.bookingCode}`,
          order_id: paymentStep.order.orderId,
          handler: async function (response) {
            const verified = await apiRequest('/payments/verify', {
              method: 'POST',
              body: {
                paymentId: paymentStep.order.paymentId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            });
            setPaymentStep(null);
            setConfirmedBooking({ ...verified.booking, payment: verified.payment });
            showToast('Payment verified & parking confirmed!', 'success');
            fetchQuote();
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        setSubmitting(false);
        return;
      }

      const verified = await apiRequest('/payments/verify', {
        method: 'POST',
        body: {
          paymentId: paymentStep.order.paymentId,
          simulateFailure,
        },
      });
      setPaymentStep(null);
      setConfirmedBooking({ ...verified.booking, payment: verified.payment });
      showToast(verified.message, 'success');
      fetchQuote();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Parking space not found</h2>
        <Link to="/find-parking" className="mt-4 inline-block text-blue-600 font-semibold">
          Back to Find Parking
        </Link>
      </div>
    );
  }

  const photos = listing.photos?.length ? listing.photos : ['/uploads/seed/driveway.svg'];
  const isFav = user?.favorites?.some((fid) => fid === listing._id);

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/find-parking" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600 mb-5">
          <ArrowLeft className="w-4 h-4" /> Back to Parking Search
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Photos, Details, Facilities, Map, Reviews */}
          <div className="lg:col-span-7 space-y-6">
            {/* Gallery */}
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="relative h-72 sm:h-96 bg-slate-100">
                <img src={photos[activePhoto]} alt={listing.title} className="w-full h-full object-cover" />
                <button
                  onClick={() => toggleFavorite(listing._id)}
                  className="absolute top-4 right-4 px-3.5 py-2 rounded-full bg-white/95 shadow text-xs font-bold flex items-center gap-1.5"
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-red-500 text-red-500' : 'text-slate-600'}`} />
                  {isFav ? 'Saved' : 'Save'}
                </button>
              </div>
              {photos.length > 1 && (
                <div className="p-3 flex gap-2 overflow-x-auto bg-slate-50 border-t border-slate-100">
                  {photos.map((p, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActivePhoto(idx)}
                      className={`w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 ${
                        activePhoto === idx ? 'border-blue-600' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={p} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Overview */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                  {listing.ownerType === 'commercial' ? <Building2 className="w-3.5 h-3.5" /> : <Home className="w-3.5 h-3.5" />}
                  {listing.ownerType === 'commercial'
                    ? `${ownerProfile?.businessName || 'Commercial Operator'}`
                    : `Private Host • ${listing.spaceCategory}`}
                </span>
                <div className="inline-flex items-center gap-1 text-sm font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {listing.averageRating > 0 ? `${listing.averageRating} (${listing.totalReviews} reviews)` : 'New Space'}
                </div>
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{listing.title}</h1>
                <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
                  <MapPin className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <span>
                    {listing.address}, {listing.area}, {listing.city}
                    {listing.landmark ? ` (Near ${listing.landmark})` : ''}
                  </span>
                </p>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{listing.description}</p>

              {/* Facilities */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2.5">Facilities & Security</h3>
                <div className="flex flex-wrap gap-2">
                  {(listing.facilities?.length ? listing.facilities : ['Verified Space']).map((f) => (
                    <span
                      key={f}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> {f}
                    </span>
                  ))}
                </div>
              </div>

              {/* Timings & Rules */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
                    <Clock className="w-4 h-4 text-blue-600" /> Operating Hours
                  </div>
                  <p className="text-xs text-slate-600">
                    {listing.is24x7 ? 'Open 24/7 All Days' : `${listing.openTime} – ${listing.closeTime}`}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{listing.availableDays?.join(', ')}</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
                    <UserIcon className="w-4 h-4 text-blue-600" /> Parking Owner Contact
                  </div>
                  <p className="text-xs font-semibold text-slate-800">{listing.ownerId?.fullName}</p>
                  {user ? (
                    <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> {listing.ownerId?.mobile}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 mt-1">Log in to view owner phone number</p>
                  )}
                </div>
              </div>

              {listing.rules?.length > 0 && (
                <div className="pt-2">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Parking Rules</h3>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {listing.rules.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" /> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Map Location */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900">Exact Location & Directions</h3>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${listing.lat},${listing.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100"
                >
                  <Navigation className="w-3.5 h-3.5" /> Open Directions
                </a>
              </div>
              <ParkingMap listings={[listing]} center={[listing.lat, listing.lng]} zoom={15} heightClass="h-72" />
            </div>

            {/* Reviews */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Customer Reviews ({reviews.length})</h3>
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">No reviews yet. Book this space and be the first to leave feedback!</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">{rev.customerId?.fullName || 'Driver'}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rev.rating}/5
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{rev.comment}</p>
                      {rev.ownerReply && (
                        <div className="pl-3 border-l-2 border-blue-400 text-xs text-slate-600">
                          <span className="font-bold text-blue-700">Owner Reply:</span> {rev.ownerReply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Sticky Booking Widget */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-lg space-y-5">
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-3xl font-extrabold text-slate-900">
                    ₹{vehicleType === 'bike' && listing.bikeHourlyRate > 0 ? listing.bikeHourlyRate : listing.hourlyRate}
                  </span>
                  <span className="text-sm text-slate-500 font-medium"> / hour</span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Daily max: ₹{vehicleType === 'bike' && listing.bikeDailyRate > 0 ? listing.bikeDailyRate : listing.dailyRate}/day
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    (quote?.availableSlotsCount ?? listing.availableSlots) > 0
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {quote?.availableSlotsCount ?? listing.availableSlots} slots open
                </span>
              </div>

              <form onSubmit={handleReserveAndPay} className="space-y-4">
                {/* Vehicle Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Vehicle Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['car', 'bike'].map((vt) => {
                      const supported = listing.vehicleTypes?.includes(vt);
                      return (
                        <button
                          key={vt}
                          type="button"
                          disabled={!supported}
                          onClick={() => setVehicleType(vt)}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                            !supported
                              ? 'opacity-40 cursor-not-allowed bg-slate-100 border-slate-200'
                              : vehicleType === vt
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {vt === 'car' ? <Car className="w-4 h-4" /> : <Bike className="w-4 h-4" />}
                          {vt === 'car' ? 'Car' : 'Bike / 2W'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Date & Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Check-in</label>
                    <input
                      type="datetime-local"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Check-out</label>
                    <input
                      type="datetime-local"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Vehicle Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Registration Number</label>
                  <input
                    type="text"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                    placeholder="e.g. KA01AB1234"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold uppercase tracking-wide focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                {/* Interactive Slot Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Select Available Parking Slot
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto p-1">
                    {slots.map((slot) => (
                      <button
                        key={slot._id}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => setSelectedSlotId(slot._id)}
                        title={slot.unavailableReason || `Select ${slot.slotNumber}`}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all ${
                          !slot.isAvailable
                            ? 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                            : selectedSlotId === slot._id
                            ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        {slot.slotNumber}
                      </button>
                    ))}
                  </div>
                </div>

                {quoteError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {quoteError}
                  </div>
                )}

                {/* Price Breakdown */}
                {quote?.pricing && (
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>
                        Parking ({quote.pricing.durationHours} hr{quote.pricing.durationHours > 1 ? 's' : ''} •{' '}
                        {quote.pricing.pricingMode})
                      </span>
                      <span className="font-semibold text-slate-900">₹{quote.pricing.baseAmount}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Platform Service Fee</span>
                      <span className="font-semibold text-slate-900">₹{quote.pricing.platformFee}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-900">Total Payable</span>
                      <span className="text-xl font-extrabold text-blue-700">₹{quote.pricing.totalAmount}</span>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !quote || quote.availableSlotsCount === 0}
                  className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-sm transition-colors shadow-md flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  {submitting
                    ? 'Reserving Slot...'
                    : quote?.availableSlotsCount === 0
                    ? 'No Slots Available for Selected Time'
                    : 'Proceed to Payment'}
                </button>
                <p className="text-[11px] text-center text-slate-500">
                  Free cancellation up to {quote?.cancellationPolicy?.freeHoursBeforeStart ?? 2} hours before check-in.
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal (Razorpay Test or Clearly Labelled Demo Mode) */}
      {paymentStep && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Complete Booking Payment</h3>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                {paymentStep.order.bookingCode}
              </span>
            </div>

            {paymentStep.order.mode === 'demo' && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">DEMO PAYMENT MODE</p>
                  <p className="mt-0.5">
                    Razorpay test credentials are not configured in `.env`. This simulates payment verification safely without charging real money.
                  </p>
                </div>
              </div>
            )}

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Parking Location</span>
                <span className="font-semibold text-slate-900 text-right">{listing.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Selected Slot</span>
                <span className="font-semibold text-slate-900">{paymentStep.booking.slotId?.slotNumber}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-800">Amount Due</span>
                <span className="text-xl font-extrabold text-blue-700">₹{paymentStep.booking.totalAmount}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => handleCompletePayment(false)}
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors"
              >
                {submitting
                  ? 'Verifying Payment...'
                  : paymentStep.order.mode === 'razorpay_test'
                  ? `Pay ₹${paymentStep.booking.totalAmount} via Razorpay Test`
                  : `Complete Demo Payment (₹${paymentStep.booking.totalAmount})`}
              </button>

              {paymentStep.order.mode === 'demo' && (
                <button
                  onClick={() => handleCompletePayment(true)}
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold text-xs"
                >
                  Test Failed Payment Flow
                </button>
              )}

              <button
                onClick={() => setPaymentStep(null)}
                className="w-full py-2 rounded-xl text-slate-500 hover:text-slate-800 text-xs font-semibold"
              >
                Close (Booking stays Pending)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Confirmation Modal */}
      {confirmedBooking && <ReceiptQRModal booking={confirmedBooking} onClose={() => setConfirmedBooking(null)} />}
    </div>
  );
}
