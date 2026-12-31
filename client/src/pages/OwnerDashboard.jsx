import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertCircle,
  Banknote,
  BarChart3,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Edit3,
  Home,
  IndianRupee,
  ParkingSquare,
  Plus,
  Power,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import OwnerSpaceFormModal from '../components/OwnerSpaceFormModal';

export default function OwnerDashboard() {
  const { user, refreshMe, showToast } = useAuth();
  const isCommercial = user?.role === 'commercial_owner';
  const ownerType = isCommercial ? 'commercial' : 'individual';

  const [tab, setTab] = useState('spaces');
  const [dashboard, setDashboard] = useState(null);
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingListing, setEditingListing] = useState(null);

  // Withdrawal form
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('UPI');
  const [payoutDestination, setPayoutDestination] = useState('');

  // Commercial staff form
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('Gate Attendant');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffLocation, setStaffLocation] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dData, lData, bData] = await Promise.all([
        apiRequest('/owners/dashboard'),
        apiRequest('/listings/mine'),
        apiRequest('/bookings/owner'),
      ]);
      setDashboard(dData);
      setListings(lData.listings || []);
      setBookings(bData.bookings || []);
      if (dData.profile?.payoutDetails?.upiId && !payoutDestination) {
        setPayoutDestination(dData.profile.payoutDetails.upiId);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, payoutDestination]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleListingActive = async (listing) => {
    try {
      await apiRequest(`/listings/${listing._id}`, {
        method: 'PUT',
        body: { isActive: !listing.isActive },
      });
      showToast(listing.isActive ? 'Listing paused.' : 'Listing activated.', 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleSlotManual = async (listingId, slot) => {
    try {
      await apiRequest(`/listings/${listingId}/slots/${slot._id}`, {
        method: 'PATCH',
        body: { isOccupiedManual: !slot.isOccupiedManual },
      });
      showToast(`Slot ${slot.slotNumber} marked ${!slot.isOccupiedManual ? 'occupied' : 'available'}.`, 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBookingDecision = async (bookingId, decision) => {
    try {
      await apiRequest(`/bookings/${bookingId}/owner-decision`, {
        method: 'PATCH',
        body: { decision },
      });
      showToast(`Booking ${decision}.`, decision === 'approved' ? 'success' : 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/owners/withdraw', {
        method: 'POST',
        body: { amount: Number(withdrawAmount), payoutMethod, payoutDestination },
      });
      showToast(res.message, 'success');
      setWithdrawAmount('');
      await refreshMe();
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/owners/staff', {
        method: 'POST',
        body: { name: staffName, role: staffRole, phone: staffPhone, assignedLocation: staffLocation },
      });
      showToast('Staff member added!', 'success');
      setStaffName('');
      setStaffPhone('');
      setStaffLocation('');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveStaff = async (staffId) => {
    try {
      await apiRequest(`/owners/staff/${staffId}`, { method: 'DELETE' });
      showToast('Staff member removed.', 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const stats = dashboard?.stats || {};
  const monthly = dashboard?.monthlyRevenue || [];
  const maxEarnings = Math.max(100, ...monthly.map((m) => m.earnings || 0));
  const profile = dashboard?.profile;

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
              {isCommercial ? <Building2 className="w-4 h-4" /> : <Home className="w-4 h-4" />}
              {isCommercial ? 'Commercial Parking Operator Portal' : 'Individual Private Parking Owner Portal'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {isCommercial ? profile?.businessName || user?.fullName : user?.fullName}
            </h1>
          </div>

          <button
            onClick={() => {
              setEditingListing(null);
              setShowFormModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Parking Space
          </button>
        </div>

        {/* Account Verification Banner */}
        {profile && profile.approvalStatus !== 'approved' && (
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 text-sm ${
              profile.approvalStatus === 'rejected'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Owner Verification Status: {profile.approvalStatus === 'pending' ? 'Pending Admin Approval' : 'Rejected'}
              </p>
              <p className="text-xs mt-0.5">
                {profile.approvalStatus === 'pending'
                  ? 'You can add parking listings right now; they will go live as soon as an admin verifies your account and listing.'
                  : profile.rejectionReason || 'Please contact support for details.'}
              </p>
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Earnings', value: `₹${stats.totalEarnings || 0}`, icon: IndianRupee, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Available to Withdraw', value: `₹${stats.availableBalance || 0}`, icon: Wallet, color: 'text-blue-600 bg-blue-50' },
            { label: 'Active Parking Spaces', value: `${stats.approvedListings || 0} / ${stats.totalListings || 0}`, icon: ParkingSquare, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Total Bookings', value: stats.totalBookings || 0, icon: CalendarCheck, color: 'text-amber-600 bg-amber-50' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">{k.label}</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{k.value}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${k.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Revenue Analytics Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">6-Month Earnings & Booking Analytics</h2>
            </div>
            <span className="text-xs text-slate-500">Total Capacity: {stats.totalSlots || 0} slots</span>
          </div>
          <div className="grid grid-cols-6 gap-3 items-end h-36 pt-4">
            {monthly.map((m) => {
              const heightPct = Math.max(8, Math.round(((m.earnings || 0) / maxEarnings) * 100));
              return (
                <div key={m.month} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700">₹{m.earnings}</span>
                  <div className="w-full max-w-[44px] bg-blue-100 rounded-t-xl overflow-hidden flex items-end h-24">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-xl transition-all"
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">{m.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'spaces', label: `My Spaces (${listings.length})`, icon: ParkingSquare },
            { id: 'bookings', label: `Bookings (${bookings.length})`, icon: CalendarCheck },
            { id: 'earnings', label: 'Earnings & Payouts', icon: Banknote },
            ...(isCommercial ? [{ id: 'staff', label: 'Staff Management', icon: Users }] : []),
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

        {/* Tab Body */}
        {loading ? (
          <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        ) : tab === 'spaces' ? (
          <div className="space-y-4">
            {listings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <p className="font-semibold text-slate-700">You haven't listed any parking space yet.</p>
                <button
                  onClick={() => setShowFormModal(true)}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold"
                >
                  Add Your First Parking Space
                </button>
              </div>
            ) : (
              listings.map((l) => (
                <div key={l._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex gap-4">
                      <img
                        src={l.photos?.[0] || '/uploads/seed/driveway.svg'}
                        alt={l.title}
                        className="w-24 h-24 rounded-xl object-cover shrink-0 border border-slate-200"
                      />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                              l.approvalStatus === 'approved'
                                ? 'bg-emerald-100 text-emerald-700'
                                : l.approvalStatus === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {l.approvalStatus}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              l.isActive ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {l.isActive ? 'Active' : 'Paused'}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{l.title}</h3>
                        <p className="text-xs text-slate-500">{l.address}, {l.area}, {l.city}</p>
                        <p className="text-xs font-semibold text-slate-700">
                          ₹{l.hourlyRate}/hr • ₹{l.dailyRate}/day • {l.availableSlots}/{l.totalSlots} slots currently open
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-start gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setEditingListing(l);
                          setShowFormModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => handleToggleListingActive(l)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                          l.isActive
                            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" /> {l.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>

                  {/* Quick Slot Occupancy Manager */}
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-bold text-slate-600 mb-2">
                      Manage Individual Slots (Click a slot to toggle manual walk-in occupancy):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(l.slots || []).map((slot) => (
                        <button
                          key={slot._id}
                          onClick={() => handleToggleSlotManual(l._id, slot)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                            slot.isOccupiedManual
                              ? 'bg-red-50 border-red-200 text-red-700'
                              : slot.isAvailable
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-blue-50 border-blue-200 text-blue-700'
                          }`}
                        >
                          {slot.slotNumber}: {slot.isOccupiedManual ? 'Manual Occupied' : slot.isAvailable ? 'Open' : 'Booked'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'bookings' ? (
          <div className="space-y-3">
            {bookings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
                No bookings received yet.
              </div>
            ) : (
              bookings.map((b) => (
                <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">{b.bookingCode}</span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800">{b.status}</span>
                      {b.ownerDecision === 'pending' && b.status !== 'Cancelled' && (
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700">
                          Action Required
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-slate-900">{b.listingId?.title} • Slot {b.slotId?.slotNumber}</h4>
                    <p className="text-xs text-slate-600">
                      Customer: <strong>{b.customerId?.fullName}</strong> ({b.customerId?.mobile}) • Vehicle: {b.vehicleNumber} ({b.vehicleType})
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(b.startTime).toLocaleString()} → {new Date(b.endTime).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-col items-start md:items-end justify-between gap-2 shrink-0">
                    <div className="text-left md:text-right">
                      <p className="text-lg font-extrabold text-emerald-700">+₹{b.ownerEarnings}</p>
                      <p className="text-[11px] text-slate-500">Gross: ₹{b.totalAmount}</p>
                    </div>
                    {b.ownerDecision === 'pending' && b.status !== 'Cancelled' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleBookingDecision(b._id, 'approved')}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleBookingDecision(b._id, 'rejected')}
                          className="px-3.5 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'earnings' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleWithdraw} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">Withdraw Eligible Earnings</h3>
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                <p className="text-xs font-semibold text-blue-700">Available Balance</p>
                <p className="text-2xl font-extrabold text-blue-900">₹{stats.availableBalance || 0}</p>
                <p className="text-[11px] text-blue-700 mt-0.5">Total withdrawn so far: ₹{stats.withdrawnAmount || 0}</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  min={1}
                  max={stats.availableBalance || 0}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payout Method</label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="UPI">UPI Instant Transfer</option>
                  <option value="Bank IMPS">Bank Account (IMPS)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">UPI ID / Account Number</label>
                <input
                  type="text"
                  value={payoutDestination}
                  onChange={(e) => setPayoutDestination(e.target.value)}
                  required
                  placeholder="e.g. name@okaxis"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={!stats.availableBalance}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-sm"
              >
                Withdraw Now
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Withdrawal History</h3>
              {(dashboard?.withdrawals || []).length === 0 ? (
                <p className="text-sm text-slate-500">No withdrawals requested yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dashboard.withdrawals.map((w) => (
                    <div key={w._id} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <p className="font-bold text-slate-900">₹{w.amount} via {w.payoutMethod}</p>
                        <p className="text-xs text-slate-500">{w.payoutDestination} • Ref: {w.referenceId}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 capitalize">
                        {w.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Commercial Staff Management Tab */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleAddStaff} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">Add Parking Staff / Attendant</h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
                <input
                  type="text"
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Lot / Gate</label>
                <input
                  type="text"
                  value={staffLocation}
                  onChange={(e) => setStaffLocation(e.target.value)}
                  placeholder="e.g. MG Road Basement Gate 1"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">
                Add Staff Member
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Active Parking Staff</h3>
              {(profile?.staff || []).length === 0 ? (
                <p className="text-sm text-slate-500">No staff members added yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {profile.staff.map((st) => (
                    <div key={st._id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{st.name} <span className="text-xs font-normal text-blue-600">({st.role})</span></p>
                        <p className="text-xs text-slate-500">{st.phone} {st.assignedLocation ? `• ${st.assignedLocation}` : ''}</p>
                      </div>
                      <button
                        onClick={() => handleRemoveStaff(st._id)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                        title="Remove staff"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showFormModal && (
        <OwnerSpaceFormModal
          ownerType={ownerType}
          existingListing={editingListing}
          onClose={() => {
            setShowFormModal(false);
            setEditingListing(null);
          }}
          onSaved={() => {
            setShowFormModal(false);
            setEditingListing(null);
            loadAll();
          }}
        />
      )}
    </div>
  );
}
