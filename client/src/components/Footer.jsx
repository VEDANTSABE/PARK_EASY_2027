import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg">
                P
              </div>
              <span className="text-xl font-extrabold text-white">
                Smart<span className="text-blue-400">Park</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Connecting drivers searching for safe, affordable parking with everyday homeowners, shopkeepers, and commercial parking operators.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-blue-300 bg-blue-950/60 px-3 py-1.5 rounded-full border border-blue-800/60">
              <ShieldCheck className="w-4 h-4" /> Verified Spaces & Secure Bookings
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/find-parking" className="hover:text-white transition-colors">Find Parking</Link></li>
              <li><Link to="/list-your-space" className="hover:text-white transition-colors">List Your Space</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Help & Contact</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">For Partners</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/register?role=individual_owner" className="hover:text-white transition-colors">Earn From Home Driveway</Link></li>
              <li><Link to="/register?role=commercial_owner" className="hover:text-white transition-colors">Commercial Lot Operators</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Owner Dashboard Login</Link></li>
              <li><a href="/#faq" className="hover:text-white transition-colors">Frequently Asked Questions</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Contact & Support</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                <a href="tel:+917620523927" className="hover:text-white transition-colors">
                  +91 7620523927 (24/7 Support)
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <a href="mailto:vedantsabe356@gmail.com" className="hover:text-white transition-colors">
                  vedantsabe356@gmail.com
                </a>
              </li>
            </ul>
            <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
              <a href="#top" className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 hover:text-white transition-colors">LinkedIn</a>
              <a href="#top" className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 hover:text-white transition-colors">X / Twitter</a>
              <a href="#top" className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 hover:text-white transition-colors">Instagram</a>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SmartPark Technologies. All rights reserved.</p>
          <p>Built for safer cities & smarter space sharing.</p>
        </div>
      </div>
    </footer>
  );
}
