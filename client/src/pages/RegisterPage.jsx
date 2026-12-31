import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Car, FileUp, Home, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = ['customer', 'individual_owner', 'commercial_owner'].includes(searchParams.get('role'))
    ? searchParams.get('role')
    : 'customer';

  const { register, showToast, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Customer fields
  const [defaultVehicleType, setDefaultVehicleType] = useState('car');
  const [vehicleNumber, setVehicleNumber] = useState('');

  // Individual owner fields
  const [propertyAddress, setPropertyAddress] = useState('');
  const [idDocumentType, setIdDocumentType] = useState('Aadhaar Card');

  // Commercial business fields
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('Shopping Mall');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [headquartersAddress, setHeadquartersAddress] = useState('');

  // Shared document upload
  const [verificationDoc, setVerificationDoc] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('role', role);
      fd.append('fullName', fullName);
      fd.append('mobile', mobile);
      fd.append('email', email);
      fd.append('password', password);

      if (role === 'customer') {
        fd.append('defaultVehicleType', defaultVehicleType);
        fd.append('vehicleNumber', vehicleNumber);
      } else if (role === 'individual_owner') {
        fd.append('propertyAddress', propertyAddress);
        fd.append('idDocumentType', idDocumentType);
        if (verificationDoc) fd.append('verificationDoc', verificationDoc);
      } else if (role === 'commercial_owner') {
        fd.append('businessName', businessName);
        fd.append('businessType', businessType);
        fd.append('registrationNumber', registrationNumber);
        fd.append('headquartersAddress', headquartersAddress);
        if (verificationDoc) fd.append('verificationDoc', verificationDoc);
      }

      const data = await register(fd, true);
      showToast('Account created successfully!', 'success');
      navigate(getDashboardPath(data.user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const roleCards = [
    {
      id: 'customer',
      title: 'Customer / Driver',
      desc: 'Find & book safe parking nearby',
      icon: Car,
    },
    {
      id: 'individual_owner',
      title: 'Individual Owner',
      desc: 'Rent home driveway, garage or shop space',
      icon: Home,
    },
    {
      id: 'commercial_owner',
      title: 'Commercial Business',
      desc: 'Malls, hospitals, offices & parking lots',
      icon: Building2,
    },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-9 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Create Your SmartPark Account</h1>
          <p className="text-sm text-slate-500 mt-1">Choose how you want to use SmartPark</p>
        </div>

        {/* Account Type Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {roleCards.map((item) => {
            const Icon = item.icon;
            const active = role === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <Icon className={`w-5 h-5 mb-2 ${active ? 'text-blue-600' : 'text-slate-500'}`} />
                <p className={`text-sm font-bold ${active ? 'text-blue-900' : 'text-slate-900'}`}>{item.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.desc}</p>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="e.g. Rajesh Verma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password (min 6 chars) *</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Create a strong password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Customer Specific */}
          {role === 'customer' && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Default Vehicle Type</label>
                <select
                  value={defaultVehicleType}
                  onChange={(e) => setDefaultVehicleType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="car">Car</option>
                  <option value="bike">Bike / 2-Wheeler</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Number (Optional)</label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                  placeholder="KA01AB1234"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm uppercase"
                />
              </div>
            </div>
          )}

          {/* Individual Owner Specific */}
          {role === 'individual_owner' && (
            <div className="p-5 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-4">
              <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                Individual Property & Identity Verification
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Property Address *</label>
                <input
                  type="text"
                  value={propertyAddress}
                  onChange={(e) => setPropertyAddress(e.target.value)}
                  required
                  placeholder="House / Shop / Plot address where parking is located"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Identity Document Type</label>
                  <select
                    value={idDocumentType}
                    onChange={(e) => setIdDocumentType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="Aadhaar Card">Aadhaar Card</option>
                    <option value="PAN Card">PAN Card</option>
                    <option value="Driving License">Driving License</option>
                    <option value="Passport">Passport</option>
                    <option value="Property Proof">Property Tax / Utility Bill</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Upload ID / Property Proof (PDF/JPG/PNG)
                  </label>
                  <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-blue-300 bg-white text-xs font-semibold text-blue-700 cursor-pointer hover:bg-blue-50">
                    <FileUp className="w-4 h-4 shrink-0" />
                    <span className="truncate">{verificationDoc ? verificationDoc.name : 'Choose document file'}</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => setVerificationDoc(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Commercial Business Specific */}
          {role === 'commercial_owner' && (
            <div className="p-5 rounded-2xl bg-slate-100/80 border border-slate-300 space-y-4">
              <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Commercial Parking Business Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Business / Operator Name *</label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    required
                    placeholder="e.g. Metro Central Mall Parking"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Business Category</label>
                  <select
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="Shopping Mall">Shopping Mall</option>
                    <option value="Hospital">Hospital</option>
                    <option value="Office Building">Office Building</option>
                    <option value="Commercial Parking Lot">Commercial Parking Lot</option>
                    <option value="Public Parking Operator">Public Parking Operator</option>
                    <option value="Private Parking Company">Private Parking Company</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Business Reg. / GST Number</label>
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="Optional license / GST ID"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Business Verification Document</label>
                  <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
                    <FileUp className="w-4 h-4 shrink-0" />
                    <span className="truncate">{verificationDoc ? verificationDoc.name : 'Upload PDF/Image'}</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => setVerificationDoc(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Headquarters / Lot Address *</label>
                <input
                  type="text"
                  value={headquartersAddress}
                  onChange={(e) => setHeadquartersAddress(e.target.value)}
                  required
                  placeholder="Full commercial business address"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-md"
          >
            <UserCheck className="w-4 h-4" />
            {loading ? 'Creating Account...' : 'Create SmartPark Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
