import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeIndianRupee,
  Bike,
  Building2,
  CalendarClock,
  Car,
  CheckCircle2,
  ChevronDown,
  Home,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import ParkingCard from '../components/ParkingCard';

const FAQS = [
  {
    q: 'Who can list a parking space on SmartPark?',
    a: 'Anyone with an unused, safe parking spot! Homeowners with a driveway or garage, shopkeepers with open bays, apartment owners with an extra slot, and commercial mall/hospital parking operators can all register and earn.',
  },
  {
    q: 'How does SmartPark prevent double booking?',
    a: 'Every booking reserves a specific parking slot for your chosen date and time window with server-side overlap checks. Once booked, that slot cannot be reserved by anyone else for overlapping hours.',
  },
  {
    q: 'How do payments and refunds work?',
    a: 'Customers can pay online via Razorpay test mode (or our clearly labelled Demo Payment Mode when test keys are not configured). Cancellations made at least 2 hours before start time receive a 100% refund and automatically release the slot.',
  },
  {
    q: 'How and when do individual parking owners get paid?',
    a: 'Your net earnings (after a small platform commission) are credited to your SmartPark Owner Wallet as soon as a booking is paid. You can track booking stats and withdraw eligible earnings to your UPI ID or bank account anytime.',
  },
  {
    q: 'Are parked vehicles safe?',
    a: 'Every listing undergoes admin verification before going live. Listings clearly display security facilities like CCTV, gated entry, covered roof, lighting, and on-site guards along with verified customer reviews.',
  },
];

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleType, setVehicleType] = useState('car');
  const [featuredListings, setFeaturedListings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      apiRequest('/listings?featured=true').catch(() => ({ listings: [] })),
      apiRequest('/reviews/public').catch(() => ({ reviews: [] })),
    ]).then(([lData, rData]) => {
      setFeaturedListings(lData.listings || []);
      setReviews(rData.reviews || []);
      setLoadingFeatured(false);
    });
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (vehicleType) params.set('vehicleType', vehicleType);
    navigate(`/find-parking?${params.toString()}`);
  };

  return (
    <div id="top" className="bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 text-white">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,#60a5fa,transparent_50%),radial-gradient(circle_at_bottom_left,#3b82f6,transparent_45%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" /> India’s Peer-to-Peer & Commercial Parking Network
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Find Parking Easily. Park Smart. <span className="text-blue-400">Earn More.</span>
            </h1>
            <p className="mt-5 text-lg sm:text-xl text-blue-100/90 leading-relaxed max-w-2xl">
              Discover nearby parking spaces or turn your unused parking area into an earning opportunity.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 bg-white rounded-2xl p-2.5 shadow-2xl border border-white/20 flex flex-col md:flex-row items-stretch md:items-center gap-2.5 text-slate-900"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                <MapPin className="w-5 h-5 text-blue-600 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter city, area, mall, hospital or landmark (e.g. Indiranagar)"
                  className="w-full bg-transparent text-sm font-medium focus:outline-none placeholder:text-slate-400"
                />
              </div>

              <div className="flex items-center bg-slate-100 p-1 rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setVehicleType('car')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                    vehicleType === 'car' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Car className="w-4 h-4" /> Car
                </button>
                <button
                  type="button"
                  onClick={() => setVehicleType('bike')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                    vehicleType === 'bike' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Bike className="w-4 h-4" /> Bike
                </button>
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors shadow-md shrink-0"
              >
                <Search className="w-4 h-4" /> Search Parking
              </button>
            </form>

            {/* Secondary CTA + Quick Stats */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/list-your-space"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold transition-colors"
              >
                <Home className="w-4 h-4 text-blue-300" /> List Your Space & Earn Money
                <ArrowRight className="w-4 h-4" />
              </Link>
              <div className="flex items-center gap-5 text-xs sm:text-sm text-blue-200">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Verified Private Driveways
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Instant QR Confirmation
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Parking Spaces */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Live Availability</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Featured Parking Spaces</h2>
            <p className="text-sm text-slate-600 mt-1">Safe home driveways, private garages, and commercial lots ready to book right now.</p>
          </div>
          <Link
            to="/find-parking"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:text-blue-700"
          >
            Explore All on Interactive Map <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingFeatured ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : featuredListings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            No parking listings available yet. Be the first to list your space!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredListings.map((listing) => (
              <ParkingCard key={listing._id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {/* How SmartPark Works */}
      <section id="how-it-works" className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Simple 3-Step Process</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">How SmartPark Works</h2>
            <p className="text-sm text-slate-600 mt-2">Designed so anyone can find a spot or start earning from an unused space in under 3 minutes.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg mb-4">
                1
              </div>
              <h3 className="text-lg font-bold text-slate-900">Search Nearby on Map</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Enter your destination or use your live GPS location to view real-time prices, open slots, and distance on an interactive map.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg mb-4">
                2
              </div>
              <h3 className="text-lg font-bold text-slate-900">Select Slot & Pay Securely</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Pick your check-in and check-out time, select an available bay, and complete payment to lock in your slot with zero double-booking.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg mb-4">
                3
              </div>
              <h3 className="text-lg font-bold text-slate-900">Navigate & Park with QR</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Follow turn-by-turn directions right to the gate, show your instant digital QR pass, and enjoy stress-free parking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits for Customers & Owners */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Drivers */}
          <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-5">
                <Car className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">For Drivers & Commuters</h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" /> Guaranteed slot before you leave home</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" /> Affordable hourly & full-day pricing</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" /> Verified CCTV, covered & guarded options</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" /> Free cancellation up to 2 hours prior</li>
              </ul>
            </div>
            <Link to="/find-parking" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700">
              Find Parking Now <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Individual Private Owners */}
          <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white rounded-2xl p-7 shadow-lg flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-white/15 text-white flex items-center justify-center mb-5">
                <Wallet className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full">
                Earn Passive Income
              </span>
              <h3 className="text-xl font-extrabold mt-3">For Individual Property Owners</h3>
              <p className="text-xs text-blue-100 mt-1">Empty driveway, home garage, shop front, or apartment bay?</p>
              <ul className="mt-4 space-y-3 text-sm text-blue-50">
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" /> Set your own hourly/daily rates & timings</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" /> Accept or decline requests anytime</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" /> Instant earnings dashboard & UPI withdrawals</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" /> Zero listing fee to get started</li>
              </ul>
            </div>
            <Link
              to="/register?role=individual_owner"
              className="mt-6 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-700 text-sm font-bold hover:bg-blue-50 transition-colors"
            >
              Become a Private Host <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Commercial Parking Businesses */}
          <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center mb-5">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">For Commercial Operators</h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" /> Malls, hospitals, office complexes & lots</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" /> Manage multiple locations & dozens of slots</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" /> Real-time occupancy & revenue analytics</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" /> Staff & gate attendant management</li>
              </ul>
            </div>
            <Link
              to="/register?role=commercial_owner"
              className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-slate-900 hover:text-blue-600"
            >
              Register Commercial Business <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <section className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Trusted Community</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">What Drivers Say</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.map((rev) => (
                <div key={rev._id} className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-1 mb-3">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">“{rev.comment}”</p>
                  <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{rev.customerId?.fullName || 'Verified Driver'}</span>
                    <span className="text-slate-500">{rev.listingId?.area || rev.listingId?.city}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ Section */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Got Questions?</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-slate-900 text-sm sm:text-base hover:bg-slate-50"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && (
                <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
