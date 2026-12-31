import React from 'react';
import { Link } from 'react-router-dom';
import { Bike, Car, Heart, MapPin, ShieldCheck, Star, Building2, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ParkingCard({ listing, compact = false }) {
  const { user, toggleFavorite } = useAuth();
  const isFav = user?.favorites?.some((id) => id === listing._id || id?._id === listing._id);
  const photo = listing.photos?.[0] || '/uploads/seed/driveway.svg';
  const slotsOpen = listing.availableSlots ?? listing.totalSlots ?? 0;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      {/* Image Header */}
      <div className="relative h-44 bg-slate-100 overflow-hidden">
        <img
          src={photo}
          alt={listing.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm ${
              listing.ownerType === 'commercial'
                ? 'bg-slate-900/90 text-white'
                : 'bg-blue-600/95 text-white'
            }`}
          >
            {listing.ownerType === 'commercial' ? <Building2 className="w-3 h-3" /> : <Home className="w-3 h-3" />}
            {listing.ownerType === 'commercial' ? 'Commercial Lot' : listing.spaceCategory || 'Private Space'}
          </span>
        </div>

        <button
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(listing._id);
          }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow hover:scale-110 transition-transform"
          title="Save to favourites"
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-red-500 text-red-500' : 'text-slate-600'}`} />
        </button>

        <div className="absolute bottom-3 left-3">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${
              slotsOpen > 0 ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
            }`}
          >
            {slotsOpen > 0 ? `${slotsOpen} Slots Open` : 'Full'}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-2">{listing.title}</h3>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {listing.averageRating > 0 ? listing.averageRating : 'New'}
            </span>
          </div>

          <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
            <span className="line-clamp-1">{listing.address}, {listing.area}, {listing.city}</span>
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {listing.vehicleTypes?.includes('car') && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                <Car className="w-3 h-3 text-blue-600" /> Car
              </span>
            )}
            {listing.vehicleTypes?.includes('bike') && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                <Bike className="w-3 h-3 text-blue-600" /> Bike
              </span>
            )}
            {listing.distanceKm !== null && listing.distanceKm !== undefined && (
              <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md">
                {listing.distanceKm} km away
              </span>
            )}
            {!compact && listing.facilities?.slice(0, 2).map((fac) => (
              <span key={fac} className="inline-flex items-center gap-1 text-[11px] font-medium bg-slate-50 border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md">
                <ShieldCheck className="w-3 h-3 text-emerald-600" /> {fac}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <span className="text-lg font-extrabold text-slate-900">₹{listing.hourlyRate}</span>
            <span className="text-xs text-slate-500 font-medium"> / hour</span>
            <p className="text-[11px] text-slate-400">₹{listing.dailyRate}/day</p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/parking/${listing._id}`}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              View Details
            </Link>
            <Link
              to={`/parking/${listing._id}?book=1`}
              className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm"
            >
              Book Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
