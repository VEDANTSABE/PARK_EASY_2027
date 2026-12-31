import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { Navigation, Star } from 'lucide-react';

// Custom price tag marker using Leaflet DivIcon
function createPriceIcon(price, isSelected, ownerType) {
  const bg = isSelected ? '#1e3a8a' : ownerType === 'commercial' ? '#0f172a' : '#2563eb';
  return L.divIcon({
    className: 'smartpark-marker',
    html: `<div style="background:${bg};color:#fff;padding:4px 10px;border-radius:9999px;font-weight:700;font-size:12px;box-shadow:0 4px 10px rgba(0,0,0,0.22);border:2px solid #fff;white-space:nowrap;transform:translate(-50%,-50%);">₹${price}/hr</div>`,
    iconSize: [72, 30],
    iconAnchor: [36, 15],
  });
}

const pinIcon = L.divIcon({
  className: 'smartpark-pin',
  html: `<div style="width:26px;height:26px;border-radius:9999px;background:#2563eb;border:4px solid #fff;box-shadow:0 4px 12px rgba(37,99,235,0.5);transform:translate(-50%,-50%);"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

const userLocationIcon = L.divIcon({
  className: 'smartpark-user-loc',
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#16a34a;border:3px solid #fff;box-shadow:0 0 0 6px rgba(22,163,74,0.22);transform:translate(-50%,-50%);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

function ClickHandler({ onPickLocation }) {
  useMapEvents({
    click(e) {
      if (onPickLocation) {
        onPickLocation({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
      }
    },
  });
  return null;
}

export default function ParkingMap({
  listings = [],
  center = [12.9716, 77.5946],
  zoom = 12,
  selectedId = null,
  onSelectListing = null,
  userCoords = null,
  pickMode = false,
  pickedLocation = null,
  onPickLocation = null,
  heightClass = 'h-[460px]',
}) {
  const mapCenter =
    pickMode && pickedLocation
      ? [pickedLocation.lat, pickedLocation.lng]
      : userCoords
      ? [userCoords.lat, userCoords.lng]
      : listings.length > 0
      ? [listings[0].lat, listings[0].lng]
      : center;

  return (
    <div className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative z-10`}>
      <MapContainer center={mapCenter} zoom={zoom} scrollWheelZoom={true} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap center={mapCenter} />
        {pickMode && <ClickHandler onPickLocation={onPickLocation} />}

        {userCoords && (
          <Marker position={[userCoords.lat, userCoords.lng]} icon={userLocationIcon}>
            <Popup>
              <div className="text-xs font-semibold text-slate-800">Your Current Location</div>
            </Popup>
          </Marker>
        )}

        {pickMode && pickedLocation && (
          <Marker position={[pickedLocation.lat, pickedLocation.lng]} icon={pinIcon}>
            <Popup>
              <div className="text-xs font-semibold text-slate-800">
                Pinned Parking Location ({pickedLocation.lat}, {pickedLocation.lng})
              </div>
            </Popup>
          </Marker>
        )}

        {!pickMode &&
          listings.map((item) => (
            <Marker
              key={item._id}
              position={[item.lat, item.lng]}
              icon={createPriceIcon(item.hourlyRate, selectedId === item._id, item.ownerType)}
              eventHandlers={{
                click: () => onSelectListing && onSelectListing(item._id),
              }}
            >
              <Popup minWidth={230}>
                <div className="space-y-2 py-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-blue-600">
                      {item.ownerType === 'commercial' ? 'Commercial Lot' : 'Private Space'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {item.averageRating || 'New'}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm leading-snug">{item.title}</h4>
                  <p className="text-xs text-slate-500">{item.area}, {item.city}</p>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="font-bold text-slate-900">₹{item.hourlyRate}/hr</span>
                    <span className={item.availableSlots > 0 ? 'text-emerald-600 font-semibold' : 'text-red-500 font-semibold'}>
                      {item.availableSlots ?? item.totalSlots} slots open
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      to={`/parking/${item._id}`}
                      className="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                    >
                      Book Now
                    </Link>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50"
                    >
                      <Navigation className="w-3 h-3" /> Directions
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>

      {pickMode && (
        <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur px-3 py-1.5 rounded-xl shadow border border-slate-200 text-xs font-medium text-slate-700">
          Click anywhere on the map to pin your exact parking location
        </div>
      )}
    </div>
  );
}
