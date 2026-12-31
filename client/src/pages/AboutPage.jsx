import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Car, CheckCircle2, Home, MapPin, ShieldCheck, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm space-y-5">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">About SmartPark</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
            Solving Urban Parking Through Community Space Sharing
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Every day in crowded cities, drivers circle markets, hospitals, offices, and residential streets wasting fuel and time looking for safe parking—while right next door, thousands of private driveways, garages, shop fronts, and apartment slots sit completely empty.
          </p>
          <p className="text-base text-slate-600 leading-relaxed">
            SmartPark bridges that gap. Just like Airbnb unlocked spare rooms and Ola modernized urban rides, SmartPark lets ordinary property owners and commercial parking operators list unused parking spaces and earn steady income, while giving drivers guaranteed, affordable parking on demand.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <Car className="w-8 h-8 text-blue-600 mb-3" />
            <h3 className="font-bold text-slate-900 text-lg">Less Traffic & Pollution</h3>
            <p className="text-sm text-slate-600 mt-2">Pre-booked parking eliminates endless cruising around busy markets and hospitals.</p>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <Home className="w-8 h-8 text-blue-600 mb-3" />
            <h3 className="font-bold text-slate-900 text-lg">Income for Citizens</h3>
            <p className="text-sm text-slate-600 mt-2">Homeowners, shopkeepers, and apartment residents monetize idle spaces safely.</p>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <Building2 className="w-8 h-8 text-blue-600 mb-3" />
            <h3 className="font-bold text-slate-900 text-lg">Smart Commercial Ops</h3>
            <p className="text-sm text-slate-600 mt-2">Malls and commercial lots gain real-time occupancy tracking, QR passes, and revenue reports.</p>
          </div>
        </div>

        <div className="bg-blue-600 text-white rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-extrabold">Ready to park smarter or start earning?</h2>
            <p className="text-sm text-blue-100 mt-1">Join drivers and property owners across your city today.</p>
          </div>
          <div className="flex gap-3 shrink-0">
            <Link to="/find-parking" className="px-5 py-2.5 rounded-xl bg-white text-blue-700 font-bold text-sm">
              Find Parking
            </Link>
            <Link to="/register" className="px-5 py-2.5 rounded-xl bg-blue-800 text-white font-bold text-sm border border-blue-400">
              Register Free
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
