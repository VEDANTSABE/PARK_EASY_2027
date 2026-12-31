import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bike, Car, Filter, LocateFixed, Map as MapIcon, LayoutGrid, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../utils/api';
import ParkingCard from '../components/ParkingCard';
import ParkingMap from '../components/ParkingMap';
import { useAuth } from '../context/AuthContext';

export default function FindParkingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useAuth();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [vehicleType, setVehicleType] = useState(searchParams.get('vehicleType') || '');
  const [ownerType, setOwnerType] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDistanceKm, setMaxDistanceKm] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sort, setSort] = useState('recommended');
  const [userCoords, setUserCoords] = useState(null);
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'list' | 'map'
  const [selectedId, setSelectedId] = useState(null);

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (vehicleType) params.set('vehicleType', vehicleType);
      if (ownerType) params.set('ownerType', ownerType);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (maxDistanceKm && userCoords) params.set('maxDistanceKm', maxDistanceKm);
      if (onlyAvailable) params.set('onlyAvailable', 'true');
      if (sort) params.set('sort', sort);
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lng', String(userCoords.lng));
      }
      const data = await apiRequest(`/listings?${params.toString()}`);
      setListings(data.listings || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [q, vehicleType, ownerType, maxPrice, maxDistanceKm, onlyAvailable, sort, userCoords, showToast]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort('distance');
        showToast('Showing distances from your current location!', 'success');
      },
      () => {
        showToast('Location permission denied. You can still search by city or landmark.', 'error');
      }
    );
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (vehicleType) next.set('vehicleType', vehicleType);
    setSearchParams(next);
    fetchListings();
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      {/* Top Search & Filter Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-2.5">
            <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by city, area, mall, hospital, or landmark..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-sm font-semibold hover:bg-blue-100 transition-colors"
            >
              <LocateFixed className="w-4 h-4" /> Near Me
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors"
            >
              Search
            </button>
          </form>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
                <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
              </span>

              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                <option value="">All Vehicles</option>
                <option value="car">Car Parking</option>
                <option value="bike">Bike / 2-Wheeler</option>
              </select>

              <select
                value={ownerType}
                onChange={(e) => setOwnerType(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                <option value="">All Space Types</option>
                <option value="individual">Private Home / Shop</option>
                <option value="commercial">Commercial / Mall / Hospital</option>
              </select>

              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                <option value="">Any Hourly Price</option>
                <option value="30">Up to ₹30/hr</option>
                <option value="50">Up to ₹50/hr</option>
                <option value="80">Up to ₹80/hr</option>
              </select>

              {userCoords && (
                <select
                  value={maxDistanceKm}
                  onChange={(e) => setMaxDistanceKm(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                >
                  <option value="">Any Distance</option>
                  <option value="2">Within 2 km</option>
                  <option value="5">Within 5 km</option>
                  <option value="15">Within 15 km</option>
                </select>
              )}

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="rounded text-blue-600"
                />
                Available Now
              </label>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                {userCoords && <option value="distance">Nearest First</option>}
              </select>

              <div className="hidden sm:flex items-center bg-slate-100 p-0.5 rounded-lg">
                <button
                  onClick={() => setViewMode('split')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    viewMode === 'split' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Split
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                    viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> List
                </button>
                <button
                  onClick={() => setViewMode('map')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                    viewMode === 'map' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" /> Map
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Results Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-semibold text-slate-700">
            {loading ? 'Searching parking spaces...' : `${listings.length} verified parking spaces found`}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <Filter className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">No matching parking spaces</h3>
            <p className="text-sm text-slate-500">Try clearing filters or searching a broader city or area name.</p>
            <button
              onClick={() => {
                setQ('');
                setVehicleType('');
                setOwnerType('');
                setMaxPrice('');
                setMaxDistanceKm('');
                setOnlyAvailable(false);
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            className={
              viewMode === 'split'
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
                : viewMode === 'map'
                ? 'block'
                : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            }
          >
            {viewMode !== 'map' && (
              <div
                className={
                  viewMode === 'split'
                    ? 'lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5'
                    : 'contents'
                }
              >
                {listings.map((item) => (
                  <div
                    key={item._id}
                    onMouseEnter={() => setSelectedId(item._id)}
                    className={selectedId === item._id ? 'ring-2 ring-blue-500 rounded-2xl' : ''}
                  >
                    <ParkingCard listing={item} compact={viewMode === 'split'} />
                  </div>
                ))}
              </div>
            )}

            {viewMode !== 'list' && (
              <div className={viewMode === 'split' ? 'lg:col-span-5 lg:sticky lg:top-44' : 'w-full'}>
                <ParkingMap
                  listings={listings}
                  selectedId={selectedId}
                  onSelectListing={setSelectedId}
                  userCoords={userCoords}
                  heightClass={viewMode === 'map' ? 'h-[620px]' : 'h-[540px]'}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
