import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail, ArrowRight, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@smartpark.in', pw: 'Customer@123', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { label: 'Individual Owner', email: 'rajesh.owner@smartpark.in', pw: 'Owner@123', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { label: 'Commercial Operator', email: 'metro.mall@smartpark.in', pw: 'Business@123', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { label: 'Admin', email: 'admin@smartpark.in', pw: 'Admin@123', color: 'bg-slate-100 text-slate-800 border-slate-300' },
];

export default function LoginPage() {
  const { login, showToast, getDashboardPath } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submitLogin = async (targetEmail, targetPassword) => {
    setError('');
    setLoading(true);
    try {
      const data = await login(targetEmail, targetPassword);
      showToast(`Welcome back, ${data.user.fullName}!`, 'success');
      const redirect = searchParams.get('redirect');
      navigate(redirect || getDashboardPath(data.user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitLogin(email, password);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-7 sm:p-8 space-y-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-extrabold text-xl flex items-center justify-center mx-auto mb-3 shadow">
              P
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">Sign in to SmartPark</h1>
            <p className="text-sm text-slate-500 mt-1">Access your customer, parking owner, or admin dashboard</p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500">
                <Mail className="w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500">
                <Lock className="w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              {loading ? 'Signing in...' : 'Sign In'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-center text-sm text-slate-600">
            New to SmartPark?{' '}
            <Link to="/register" className="font-bold text-blue-600 hover:text-blue-700">
              Create an account
            </Link>
          </p>
        </div>

        {/* Helpful Demo Login Box */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <KeyRound className="w-4 h-4 text-blue-600" /> Quick Demo Accounts (Seeded DB)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pw);
                  submitLogin(acc.email, acc.pw);
                }}
                className={`px-3 py-2 rounded-xl border text-left transition-transform hover:scale-[1.01] ${acc.color}`}
              >
                <p className="text-xs font-bold">{acc.label}</p>
                <p className="text-[10px] opacity-80 truncate">{acc.email}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
