import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, MapPin, Printer, X } from 'lucide-react';

export default function ReceiptQRModal({ booking, onClose }) {
  if (!booking) return null;

  const qrPayload = JSON.stringify({
    code: booking.bookingCode,
    token: booking.qrToken,
    vehicle: booking.vehicleNumber,
    slot: booking.slotId?.slotNumber,
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            <h3 className="font-bold text-base">Digital Parking Pass & Receipt</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/20">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col items-center text-center bg-slate-50 rounded-2xl p-5 border border-slate-200">
            <QRCodeSVG value={qrPayload} size={148} bgColor="#f8fafc" fgColor="#0f172a" />
            <p className="mt-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Booking Code</p>
            <p className="text-xl font-extrabold text-blue-700 tracking-wide">{booking.bookingCode}</p>
            <span className="mt-1 px-3 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
              Status: {booking.status}
            </span>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Parking Space</span>
              <span className="font-semibold text-slate-900 text-right">{booking.listingId?.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Slot & Vehicle</span>
              <span className="font-semibold text-slate-900">
                Slot {booking.slotId?.slotNumber || 'Assigned'} • {booking.vehicleNumber} ({booking.vehicleType})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Check-in</span>
              <span className="font-medium text-slate-800">{new Date(booking.startTime).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Check-out</span>
              <span className="font-medium text-slate-800">{new Date(booking.endTime).toLocaleString()}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
              <span className="font-semibold text-slate-700">Total Paid</span>
              <span className="text-lg font-extrabold text-slate-900">₹{booking.totalAmount}</span>
            </div>
            {booking.payment && (
              <p className="text-[11px] text-slate-500 text-right">
                Mode: {booking.payment.mode === 'demo' ? 'Demo Payment Mode (Test)' : 'Razorpay Test'} • Ref:{' '}
                {booking.payment.razorpayPaymentId || booking.payment._id}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="w-4 h-4" /> Print Receipt
            </button>
            {booking.listingId?.lat && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${booking.listingId.lat},${booking.listingId.lng}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                <MapPin className="w-4 h-4" /> Get Directions
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
