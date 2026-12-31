import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  Heart,
  MapPin,
  Phone,
  QrCode,
  Settings,
  Star,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import ReceiptQRModal from '../components/ReceiptQRModal';

export default function CustomerDashboard() {
  const { user, refreshMe, showToast } = useAuth();
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ total: 0, upcoming: 0, completed: 0, cancelled: 0 });
  const [payments, setPayments] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const [qrBooking, setQrBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Profile form
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [defaultVehicleType, setDefaultVehicleType] = useState(user?.vehicleInfo?.defaultVehicleType || 'car');
  const [vehicleNumber, setVehicleNumber] = useState(user?.vehicleInfo?.vehicleNumber || '');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bData, pData, lData] = await Promise.all([
        apiRequest('/bookings/my'),
        apiRequest('/payments/my'),
        apiRequest('/listings'),
      ]);
      setBookings(bData.bookings || []);
      setStats(bData.stats || { total: 0, upcoming: 0, completed: 0, cancelled: 0 });
      setPayments(pData.payments || []);
      const favSet = new Set((user?.favorites || []).map((id) => id.toString()));
      setFavorites((lData.listings || []).filter((l) => favSet.has(l._id)));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.favorites, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Cancel this booking? Refund will be calculated according to SmartPark cancellation rules.')) return;
    try {
      const res = await apiRequest(`/bookings/${bookingId}/cancel`, {
        method: 'POST',
        body: { reason: 'Cancelled by customer from dashboard' },
      });
      showToast(
        res.refundAmount > 0 ? `Booking cancelled. Refund of ₹${res.refundAmount} processed.` : 'Booking cancelled.',
        'info'
      );
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCompletePendingPayment = async (booking) => {
    try {
      const order = await apiRequest('/payments/create-order', {
        method: 'POST',
        body: { bookingId: booking._id },
      });
      const verified = await apiRequest('/payments/verify', {
        method: 'POST',
        body: { paymentId: order.paymentId },
      });
      showToast(verified.message, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        body: { bookingId: reviewBooking._id, rating: reviewRating, comment: reviewComment },
      });
      showToast('Review submitted! Thank you.', 'success');
      setReviewBooking(null);
      setReviewComment('');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/profile', {
        method: 'PUT',
        body: { fullName, mobile, defaultVehicleType, vehicleNumber },
      });
      await refreshMe();
      showToast('Profile settings updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const statusBadge = (status) => {
    const map = {
      Confirmed: 'bg-emerald-100 text-emerald-700',
      Pending: 'bg-amber-100 text-amber-800',
      Completed: 'bg-blue-100 text-blue-700',
      Cancelled: 'bg-red-100 text-red-700',
    };
    return map[status] || 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Welcome, {user?.fullName}</h1>
            <p className="text-sm text-slate-500">Manage your parking bookings, digital QR passes, payments & profile.</p>
          </div>
          <Link
            to="/find-parking"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 shadow-sm"
          >
            <Car className="w-4 h-4" /> Find New Parking
          </Link>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Bookings', value: stats.total, icon: CalendarCheck, color: 'text-blue-600 bg-blue-50' },
            { label: 'Upcoming Bookings', value: stats.upcoming, icon: Clock, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Completed Bookings', value: stats.completed, icon: CheckCircle2, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Cancelled Bookings', value: stats.cancelled, icon: XCircle, color: 'text-red-600 bg-red-50' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">{s.label}</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{s.value}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'bookings', label: 'My Bookings', icon: CalendarCheck },
            { id: 'payments', label: 'Payment History', icon: CreditCard },
            { id: 'favorites', label: 'Saved Spaces', icon: Heart },
            { id: 'profile', label: 'Profile Settings', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                  tab === t.id ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {loading ? (
          <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        ) : tab === 'bookings' ? (
          <div className="space-y-4">
            {bookings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <p className="text-slate-600 font-semibold">You haven't booked any parking spaces yet.</p>
                <Link to="/find-parking" className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold">
                  Explore Parking Nearby
                </Link>
              </div>
            ) : (
              bookings.map((b) => (
                <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                        {b.bookingCode}
                      </span>
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${statusBadge(b.status)}`}>
                        {b.status}
                      </span>
                      {b.ownerDecision === 'pending' && b.status !== 'Cancelled' && (
                        <span className="text-[11px] font-semibold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                          Awaiting Owner Acceptance
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900">{b.listingId?.title}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-500" />
                      {b.listingId?.address}, {b.listingId?.city} • Slot <strong>{b.slotId?.slotNumber}</strong> •{' '}
                      {b.vehicleNumber} ({b.vehicleType})
                    </p>
                    <p className="text-xs text-slate-600">
                      <strong>From:</strong> {new Date(b.startTime).toLocaleString()} &nbsp;→&nbsp;{' '}
                      <strong>To:</strong> {new Date(b.endTime).toLocaleString()}
                    </p>
                    {b.ownerId && (
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        Owner: {b.ownerId.fullName} ({b.ownerId.mobile})
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0">
                    <div className="text-left lg:text-right">
                      <p className="text-xl font-extrabold text-slate-900">₹{b.totalAmount}</p>
                      <p className="text-[11px] text-slate-500">{b.durationHours} hr(s)</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {b.status === 'Pending' && !b.payment?.status?.includes('paid') && (
                        <button
                          onClick={() => handleCompletePendingPayment(b)}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                        >
                          Pay Now (Demo)
                        </button>
                      )}
                      {['Confirmed', 'Completed'].includes(b.status) && (
                        <button
                          onClick={() => setQrBooking(b)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                        >
                          <QrCode className="w-3.5 h-3.5" /> QR Pass
                        </button>
                      )}
                      {['Confirmed', 'Completed'].includes(b.status) && (
                        <button
                          onClick={() => setReviewBooking(b)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100"
                        >
                          <Star className="w-3.5 h-3.5" /> Rate Space
                        </button>
                      )}
                      {['Pending', 'Confirmed'].includes(b.status) && (
                        <button
                          onClick={() => handleCancelBooking(b._id)}
                          className="px-3.5 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'payments' ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Booking</th>
                  <th className="px-5 py-3.5">Parking Space</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Mode</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">No payment transactions yet.</td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p._id}>
                      <td className="px-5 py-3.5 font-bold text-blue-700">{p.bookingId?.bookingCode || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-800">{p.bookingId?.listingId?.title || 'SmartPark Space'}</td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        ₹{p.amount}
                        {p.refundAmount > 0 && <span className="block text-[11px] text-emerald-600">Refunded: ₹{p.refundAmount}</span>}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {p.mode === 'demo' ? 'Demo Payment Mode' : 'Razorpay Test'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 capitalize">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : tab === 'favorites' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {favorites.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
                No saved spaces yet. Tap the heart icon on any parking listing to save it here.
              </div>
            ) : (
              favorites.map((l) => (
                <Link
                  key={l._id}
                  to={`/parking/${l._id}`}
                  className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-md transition-shadow flex gap-4 items-center"
                >
                  <img src={l.photos?.[0] || '/uploads/seed/driveway.svg'} alt="" className="w-20 h-20 rounded-xl object-cover" />
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{l.title}</h4>
                    <p className="text-xs text-slate-500">{l.area}, {l.city}</p>
                    <p className="text-sm font-extrabold text-blue-600 mt-1">₹{l.hourlyRate}/hr</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200 p-6 max-w-xl space-y-4 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Account & Vehicle Settings</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Default Vehicle</label>
                <select
                  value={defaultVehicleType}
                  onChange={(e) => setDefaultVehicleType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="car">Car</option>
                  <option value="bike">Bike</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Number</label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm uppercase"
                />
              </div>
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700">
              Save Changes
            </button>
          </form>
        )}
      </div>

      {qrBooking && <ReceiptQRModal booking={qrBooking} onClose={() => setQrBooking(null)} />}

      {/* Review Modal */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSubmitReview} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Rate {reviewBooking.listingId?.title}</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Rating (1–5 Stars)</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    className={`p-2 rounded-xl border ${
                      reviewRating >= n ? 'bg-amber-50 border-amber-300 text-amber-500' : 'border-slate-200 text-slate-300'
                    }`}
                  >
                    <Star className={`w-5 h-5 ${reviewRating >= n ? 'fill-amber-400' : ''}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Your Review</label>
              <textarea
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                required
                placeholder="How was the entry access, safety, and host responsiveness?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewBooking(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold">
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
