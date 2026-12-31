import React, { useState } from 'react';
import { ImagePlus, LocateFixed, X } from 'lucide-react';
import ParkingMap from './ParkingMap';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const FACILITY_OPTIONS = ['CCTV', 'Covered', 'Security Guard', 'EV Charging', 'Lighting', '24/7 Access', 'Gated Entry', 'Wheelchair Friendly'];
const DAY_OPTIONS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function OwnerSpaceFormModal({ ownerType = 'individual', existingListing = null, onClose, onSaved }) {
  const { showToast } = useAuth();
  const isEdit = Boolean(existingListing);

  const [title, setTitle] = useState(existingListing?.title || '');
  const [spaceCategory, setSpaceCategory] = useState(
    existingListing?.spaceCategory || (ownerType === 'commercial' ? 'Commercial Lot' : 'Home Driveway')
  );
  const [description, setDescription] = useState(existingListing?.description || '');
  const [address, setAddress] = useState(existingListing?.address || '');
  const [city, setCity] = useState(existingListing?.city || 'Bengaluru');
  const [area, setArea] = useState(existingListing?.area || '');
  const [landmark, setLandmark] = useState(existingListing?.landmark || '');
  const [lat, setLat] = useState(existingListing?.lat || 12.9716);
  const [lng, setLng] = useState(existingListing?.lng || 77.5946);
  const [vehicleMode, setVehicleMode] = useState(
    existingListing?.vehicleTypes?.length === 2 ? 'both' : existingListing?.vehicleTypes?.[0] || 'both'
  );
  const [totalSlots, setTotalSlots] = useState(existingListing?.totalSlots || (ownerType === 'commercial' ? 10 : 2));
  const [hourlyRate, setHourlyRate] = useState(existingListing?.hourlyRate || 40);
  const [dailyRate, setDailyRate] = useState(existingListing?.dailyRate || 250);
  const [bikeHourlyRate, setBikeHourlyRate] = useState(existingListing?.bikeHourlyRate || 15);
  const [bikeDailyRate, setBikeDailyRate] = useState(existingListing?.bikeDailyRate || 90);
  const [availableDays, setAvailableDays] = useState(existingListing?.availableDays || DAY_OPTIONS);
  const [is24x7, setIs24x7] = useState(existingListing?.is24x7 || false);
  const [openTime, setOpenTime] = useState(existingListing?.openTime || '06:00');
  const [closeTime, setCloseTime] = useState(existingListing?.closeTime || '23:00');
  const [requiresOwnerApproval, setRequiresOwnerApproval] = useState(existingListing?.requiresOwnerApproval || false);
  const [facilities, setFacilities] = useState(existingListing?.facilities || ['CCTV', 'Lighting']);
  const [rulesText, setRulesText] = useState((existingListing?.rules || []).join('\n'));
  const [photos, setPhotos] = useState([]);
  const [saving, setSaving] = useState(false);

  const toggleItem = (list, setList, val) => {
    setList(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        showToast('Pinned your current GPS location on the map!', 'success');
      },
      () => showToast('Could not access GPS location. Click the map to pin manually.', 'error')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const vehicleTypes = vehicleMode === 'both' ? ['car', 'bike'] : [vehicleMode];
      const rules = rulesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);

      if (isEdit) {
        await apiRequest(`/listings/${existingListing._id}`, {
          method: 'PUT',
          body: {
            title,
            spaceCategory,
            description,
            address,
            city,
            area,
            landmark,
            lat: Number(lat),
            lng: Number(lng),
            vehicleTypes,
            totalSlots: Number(totalSlots),
            hourlyRate: Number(hourlyRate),
            dailyRate: Number(dailyRate),
            bikeHourlyRate: Number(bikeHourlyRate),
            bikeDailyRate: Number(bikeDailyRate),
            availableDays,
            is24x7,
            openTime,
            closeTime,
            requiresOwnerApproval,
            facilities,
            rules,
          },
        });
        showToast('Parking space updated!', 'success');
      } else {
        const fd = new FormData();
        fd.append('title', title);
        fd.append('spaceCategory', spaceCategory);
        fd.append('description', description);
        fd.append('address', address);
        fd.append('city', city);
        fd.append('area', area);
        fd.append('landmark', landmark);
        fd.append('lat', String(lat));
        fd.append('lng', String(lng));
        fd.append('vehicleTypes', JSON.stringify(vehicleTypes));
        fd.append('totalSlots', String(totalSlots));
        fd.append('hourlyRate', String(hourlyRate));
        fd.append('dailyRate', String(dailyRate));
        fd.append('bikeHourlyRate', String(bikeHourlyRate));
        fd.append('bikeDailyRate', String(bikeDailyRate));
        fd.append('availableDays', JSON.stringify(availableDays));
        fd.append('is24x7', String(is24x7));
        fd.append('openTime', openTime);
        fd.append('closeTime', closeTime);
        fd.append('requiresOwnerApproval', String(requiresOwnerApproval));
        fd.append('facilities', JSON.stringify(facilities));
        fd.append('rules', JSON.stringify(rules));
        photos.forEach((file) => fd.append('photos', file));

        const res = await apiRequest('/listings', { method: 'POST', body: fd, isFormData: true });
        showToast(res.message, 'success');
      }
      onSaved();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const categoryChoices =
    ownerType === 'commercial'
      ? ['Shopping Mall', 'Hospital Parking', 'Office Complex', 'Commercial Lot']
      : ['Home Driveway', 'Private Garage', 'Shop Front', 'Apartment Slot', 'Empty Plot'];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full my-8 shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            {isEdit ? 'Edit Parking Space' : 'Add a New Parking Space'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Parking Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Safe Covered Driveway Near Metro Station"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Space Category</label>
              <select
                value={spaceCategory}
                onChange={(e) => setSpaceCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              >
                {categoryChoices.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Types Allowed</label>
              <select
                value={vehicleMode}
                onChange={(e) => setVehicleMode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              >
                <option value="both">Both Car & Bike</option>
                <option value="car">Car Only</option>
                <option value="bike">Bike / 2-Wheeler Only</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Description *</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                placeholder="Describe access instructions, gate width, lighting, and nearby landmarks..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          {/* Address & Map Pin */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Address & Exact Map Pin</span>
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700"
              >
                <LocateFixed className="w-3.5 h-3.5" /> Pin My GPS Location
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3">
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  placeholder="Complete street address *"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                required
                placeholder="Area / Locality *"
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                placeholder="City *"
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              />
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Nearby Landmark"
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>

            <ParkingMap
              pickMode={true}
              pickedLocation={{ lat: Number(lat), lng: Number(lng) }}
              onPickLocation={(coords) => {
                setLat(coords.lat);
                setLng(coords.lng);
              }}
              zoom={13}
              heightClass="h-56"
            />
            <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
              <div>Latitude: <span className="font-bold text-slate-900">{lat}</span></div>
              <div>Longitude: <span className="font-bold text-slate-900">{lng}</span></div>
            </div>
          </div>

          {/* Slots & Pricing */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Number of Slots *</label>
              <input
                type="number"
                min={1}
                max={2000}
                value={totalSlots}
                onChange={(e) => setTotalSlots(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Car Hourly Rate (₹) *</label>
              <input
                type="number"
                min={5}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Car Daily Rate (₹) *</label>
              <input
                type="number"
                min={20}
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            {(vehicleMode === 'both' || vehicleMode === 'bike') && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bike Hourly Rate (₹)</label>
                  <input
                    type="number"
                    min={5}
                    value={bikeHourlyRate}
                    onChange={(e) => setBikeHourlyRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bike Daily Rate (₹)</label>
                  <input
                    type="number"
                    min={15}
                    value={bikeDailyRate}
                    onChange={(e) => setBikeDailyRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </>
            )}
          </div>

          {/* Timings & Approval Mode */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={is24x7} onChange={(e) => setIs24x7(e.target.checked)} />
                Open 24/7
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiresOwnerApproval}
                  onChange={(e) => setRequiresOwnerApproval(e.target.checked)}
                />
                Require my manual approval for booking requests
              </label>
            </div>

            {!is24x7 && (
              <div className="grid grid-cols-2 gap-3 max-w-xs">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Open Time</label>
                  <input
                    type="time"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Close Time</label>
                  <input
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Available Days</label>
              <div className="flex flex-wrap gap-1.5">
                {DAY_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleItem(availableDays, setAvailableDays, d)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                      availableDays.includes(d)
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Facilities */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Security & Facilities</label>
            <div className="flex flex-wrap gap-2">
              {FACILITY_OPTIONS.map((fac) => (
                <button
                  key={fac}
                  type="button"
                  onClick={() => toggleItem(facilities, setFacilities, fac)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    facilities.includes(fac)
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {fac}
                </button>
              ))}
            </div>
          </div>

          {/* Rules */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Parking Rules (one per line)</label>
            <textarea
              rows={2}
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              placeholder="e.g. No heavy trucks&#10;Park inside yellow lines"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          {/* Photos */}
          {!isEdit && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Upload Real Parking Photos (Up to 8 JPG/PNG/WEBP images)
              </label>
              <label className="flex items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/40 text-sm font-semibold text-blue-700 cursor-pointer hover:bg-blue-50">
                <ImagePlus className="w-5 h-5" />
                <span>{photos.length > 0 ? `${photos.length} photo(s) selected` : 'Click to choose parking photos'}</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setPhotos(Array.from(e.target.files || []))}
                  className="hidden"
                />
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Submit Parking Space'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
