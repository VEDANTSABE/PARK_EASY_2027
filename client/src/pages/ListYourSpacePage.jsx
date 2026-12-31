import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Home, IndianRupee, ShieldCheck, Store, Warehouse } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ListYourSpacePage() {
  const { user, getDashboardPath } = useAuth();
  const isOwner = user && (user.role === 'individual_owner' || user.role === 'commercial_owner');

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Header */}
      <section className="bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 text-white py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold text-blue-100">
            <IndianRupee className="w-3.5 h-3.5" /> Turn Empty Space Into Monthly Income
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Rent Out Your Unused Parking Space on SmartPark
          </h1>
          <p className="text-base sm:text-lg text-blue-100 max-w-2xl mx-auto">
            Whether you are an individual homeowner with an empty driveway or a commercial mall operator with 500 bays, SmartPark helps you monetize every square foot.
          </p>
          <div className="pt-3 flex flex-wrap justify-center gap-4">
            {isOwner ? (
              <Link
                to={getDashboardPath()}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-blue-700 font-bold text-sm hover:bg-blue-50 shadow-lg"
              >
                Open Your Owner Dashboard & Add Space <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register?role=individual_owner"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-blue-700 font-bold text-sm hover:bg-blue-50 shadow-lg"
                >
                  <Home className="w-4 h-4" /> Register as Individual Owner
                </Link>
                <Link
                  to="/register?role=commercial_owner"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 border border-blue-400 text-white font-bold text-sm hover:bg-blue-500 shadow-lg"
                >
                  <Building2 className="w-4 h-4" /> Register Commercial Business
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Who Can Earn */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 text-center mb-10">
          Spaces That Earn Every Day on SmartPark
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Home, title: 'Home Driveways', desc: 'Extra space outside your house or villa while you are at work.' },
            { icon: Warehouse, title: 'Private Garages', desc: 'Covered, locked residential garages in high-demand neighborhoods.' },
            { icon: Store, title: 'Shop Fronts', desc: 'Unused parking outside retail shops during off-hours or full day.' },
            { icon: Building2, title: 'Commercial Lots', desc: 'Malls, hospitals, offices & private lots with multi-slot management.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 bg-white rounded-3xl border border-slate-200 p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: 'You Control Timings & Price', text: 'Set hourly & daily rates, open days, and pause your listing anytime.' },
            { title: 'Verified Drivers & QR Entry', text: 'Every driver registers with phone & vehicle number and gets a QR pass.' },
            { title: 'Transparent Earnings & Payouts', text: 'Track every booking, commission, and withdraw your earnings anytime.' },
          ].map((feat) => (
            <div key={feat.title} className="flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{feat.title}</h4>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{feat.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
