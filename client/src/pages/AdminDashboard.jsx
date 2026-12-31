import React, { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  Download,
  IndianRupee,
  MessageSquareWarning,
  ParkingSquare,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { apiRequest, getToken } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { showToast } = useAuth();
  const [tab, setTab] = useState('listings');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Config state
  const [commissionRate, setCommissionRate] = useState(10);
  const [platformFeeRate, setPlatformFeeRate] = useState(5);
  const [cancellationFreeHours, setCancellationFreeHours] = useState(2);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/admin/overview');
      setData(res);
      if (res.config) {
        setCommissionRate(Math.round((res.config.commissionRate || 0.1) * 100));
        setPlatformFeeRate(Math.round((res.config.platformFeeRate || 0.05) * 100));
        setCancellationFreeHours(res.config.cancellationFreeHours ?? 2);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleListingApproval = async (id, approvalStatus) => {
    try {
      await apiRequest(`/admin/listings/${id}/approval`, {
        method: 'PATCH',
        body: { approvalStatus },
      });
      showToast(`Listing ${approvalStatus}.`, 'success');
      loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOwnerApproval = async (type, id, approvalStatus) => {
    try {
      await apiRequest(`/admin/owners/${type}/${id}/approval`, {
        method: 'PATCH',
        body: { approvalStatus },
      });
      showToast(`Owner ${approvalStatus}.`, 'success');
      loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSuspendUser = async (userId, isSuspended) => {
    try {
      await apiRequest(`/admin/users/${userId}/suspend`, {
        method: 'PATCH',
        body: { isSuspended, suspensionReason: isSuspended ? 'Flagged by SmartPark Admin' : '' },
      });
      showToast(isSuspended ? 'Account suspended.' : 'Account reinstated.', 'info');
      loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResolveComplaint = async (id, status) => {
    try {
      await apiRequest(`/admin/complaints/${id}`, {
        method: 'PATCH',
        body: { status },
      });
      showToast(`Ticket marked ${status}.`, 'success');
      loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleReview = async (id, isHidden) => {
    try {
      await apiRequest(`/admin/reviews/${id}`, {
        method: 'PATCH',
        body: { isHidden },
      });
      showToast(isHidden ? 'Review hidden.' : 'Review visible.', 'info');
      loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/config', {
        method: 'PUT',
        body: {
          commissionRate: Number(commissionRate) / 100,
          platformFeeRate: Number(platformFeeRate) / 100,
          cancellationFreeHours: Number(cancellationFreeHours),
        },
      });
      showToast('Platform commission & policy settings updated!', 'success');
      loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const res = await fetch('/api/admin/report.csv', {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'smartpark-bookings-report.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Failed to download CSV report.', 'error');
    }
  };

  const stats = data?.stats || {};

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600">
              <ShieldCheck className="w-4 h-4" /> Admin Control Center
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">SmartPark Platform Administration</h1>
          </div>

          <button
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-sm"
          >
            <Download className="w-4 h-4" /> Export Bookings CSV Report
          </button>
        </div>

        {/* Admin KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Total Users', val: stats.totalUsers || 0, icon: Users, color: 'text-blue-600 bg-blue-50' },
            { label: 'Total Owners', val: stats.totalOwners || 0, icon: Building2, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Parking Spaces', val: stats.totalListings || 0, icon: ParkingSquare, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Available Slots', val: stats.availableSlots || 0, icon: CheckCircle2, color: 'text-teal-600 bg-teal-50' },
            { label: 'Total Bookings', val: stats.totalBookings || 0, icon: CalendarCheck, color: 'text-amber-600 bg-amber-50' },
            { label: 'Platform Revenue', val: `₹${stats.totalRevenue || 0}`, icon: IndianRupee, color: 'text-blue-700 bg-blue-100' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${k.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <p className="text-xl font-extrabold text-slate-900">{k.val}</p>
                <p className="text-[11px] font-semibold text-slate-500">{k.label}</p>
              </div>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'listings', label: `Parking Spaces (${data?.listings?.length || 0})` },
            { id: 'owners', label: `Owners & Businesses (${stats.totalOwners || 0})` },
            { id: 'users', label: `All Users (${stats.totalUsers || 0})` },
            { id: 'bookings', label: `Bookings & Payments (${stats.totalBookings || 0})` },
            { id: 'support', label: `Complaints & Reviews (${(data?.complaints?.length || 0) + (data?.reviews?.length || 0)})` },
            { id: 'settings', label: 'Commission & Rules' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                tab === t.id ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading || !data ? (
          <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        ) : tab === 'listings' ? (
          <div className="space-y-3">
            {data.listings.map((l) => (
              <div key={l._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row justify-between gap-4 shadow-sm">
                <div className="flex gap-4">
                  <img src={l.photos?.[0] || '/uploads/seed/driveway.svg'} alt="" className="w-20 h-20 rounded-xl object-cover shrink-0" />
                  <div>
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
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 uppercase">
                        {l.ownerType}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 mt-1">{l.title}</h3>
                    <p className="text-xs text-slate-500">
                      {l.address}, {l.city} • Owner: {l.ownerId?.fullName} ({l.ownerId?.email})
                    </p>
                    <p className="text-xs font-semibold text-slate-700 mt-1">
                      ₹{l.hourlyRate}/hr • {l.totalSlots} slots
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {l.approvalStatus !== 'approved' && (
                    <button
                      onClick={() => handleListingApproval(l._id, 'approved')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                  )}
                  {l.approvalStatus !== 'rejected' && (
                    <button
                      onClick={() => handleListingApproval(l._id, 'rejected')}
                      className="px-3.5 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'owners' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h3 className="font-extrabold text-slate-900">Individual Private Owners</h3>
              {data.individualOwners.map((o) => (
                <div key={o._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm text-slate-900">{o.userId?.fullName}</p>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 uppercase">
                      {o.approvalStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{o.propertyAddress}</p>
                  <p className="text-xs text-slate-500">
                    ID: {o.idDocumentType} • Earnings: ₹{o.totalEarnings}
                    {o.idDocumentUrl && (
                      <>
                        {' '}•{' '}
                        <a href={o.idDocumentUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-semibold underline">
                          View Doc
                        </a>
                      </>
                    )}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleOwnerApproval('individual', o._id, 'approved')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleOwnerApproval('individual', o._id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-bold"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h3 className="font-extrabold text-slate-900">Commercial Parking Businesses</h3>
              {data.commercialBusinesses.map((b) => (
                <div key={b._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm text-slate-900">{b.businessName}</p>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 uppercase">
                      {b.approvalStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{b.businessType} • {b.headquartersAddress}</p>
                  <p className="text-xs text-slate-500">Reg: {b.registrationNumber || 'N/A'} • Earnings: ₹{b.totalEarnings}</p>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleOwnerApproval('commercial', b._id, 'approved')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleOwnerApproval('commercial', b._id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-bold"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : tab === 'users' ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email & Mobile</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-5 py-3 font-bold text-slate-900">{u.fullName}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {u.email}<br />{u.mobile}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold uppercase">{u.role.replace('_', ' ')}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${u.isSuspended ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {u.isSuspended ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleSuspendUser(u._id, !u.isSuspended)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                            u.isSuspended ? 'border-emerald-200 text-emerald-700' : 'border-red-200 text-red-600'
                          }`}
                        >
                          {u.isSuspended ? 'Reinstate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : tab === 'bookings' ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Parking Space</th>
                  <th className="px-5 py-3">Total / Commission</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="px-5 py-3 font-bold text-blue-700">{b.bookingCode}</td>
                    <td className="px-5 py-3 text-xs">{b.customerId?.fullName}</td>
                    <td className="px-5 py-3 text-xs">{b.listingId?.title} (Slot {b.slotId?.slotNumber})</td>
                    <td className="px-5 py-3 text-xs font-bold">
                      ₹{b.totalAmount} <span className="text-emerald-700">(Fee+Comm: ₹{(b.commissionAmount + b.platformFee).toFixed(2)})</span>
                    </td>
                    <td className="px-5 py-3 text-xs font-bold">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : tab === 'support' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-extrabold text-slate-900">Complaints & Support Tickets</h3>
              {data.complaints.length === 0 ? (
                <p className="text-sm text-slate-500">No complaints or support tickets.</p>
              ) : (
                data.complaints.map((c) => (
                  <div key={c._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm text-slate-900">{c.subject}</span>
                      <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">{c.status}</span>
                    </div>
                    <p className="text-xs text-slate-600">{c.message}</p>
                    <p className="text-[11px] text-slate-500">From: {c.contactName} ({c.contactEmail})</p>
                    {c.status !== 'resolved' && (
                      <button
                        onClick={() => handleResolveComplaint(c._id, 'resolved')}
                        className="mt-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-extrabold text-slate-900">Customer Reviews Moderation</h3>
              {data.reviews.map((r) => (
                <div key={r._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold">{r.customerId?.fullName} on {r.listingId?.title}</span>
                    <span className="font-bold text-amber-600">{r.rating}/5 ★</span>
                  </div>
                  <p className="text-xs text-slate-700">{r.comment}</p>
                  <button
                    onClick={() => handleToggleReview(r._id, !r.isHidden)}
                    className="text-xs font-bold text-blue-600 hover:underline"
                  >
                    {r.isHidden ? 'Unhide Review' : 'Hide Review'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveConfig} className="bg-white rounded-2xl border border-slate-200 p-6 max-w-lg space-y-4 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Platform Commission & Cancellation Policy</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Owner Commission Rate (%)</label>
              <input
                type="number"
                min={0}
                max={50}
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Customer Service Fee (%)</label>
              <input
                type="number"
                min={0}
                max={25}
                value={platformFeeRate}
                onChange={(e) => setPlatformFeeRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Free Cancellation Window (Hours before check-in)</label>
              <input
                type="number"
                min={0}
                max={72}
                value={cancellationFreeHours}
                onChange={(e) => setCancellationFreeHours(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700">
              Save Platform Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
