import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { BELAGAVI_CENTER, CATEGORIES } from '../constants.js';

// Colored CSS pins (no image assets, so no bundler icon issues)
const pinIcon = (color) =>
  L.divIcon({
    className: '',
    iconSize: [26, 26],
    iconAnchor: [13, 26],
    popupAnchor: [0, -24],
    html: `<div style="width:26px;height:26px;background:${color};border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>`,
  });

function ClickToPick({ onPick }) {
  useMapEvents({ click: (e) => onPick([e.latlng.lat, e.latlng.lng]) });
  return null;
}

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target.center, target.zoom ?? 15, { duration: 0.8 });
  }, [target, map]);
  return null;
}

/**
 * Props
 *  pin        [lat,lng] | null  - the draggable-by-click pin (File Complaint)
 *  onPick     fn([lat,lng])     - enables click-to-drop-pin
 *  flyTo      {center, zoom}    - pans the map when the object changes
 *  markers    [{id, lat, lng, category, title, ticket_code, status}] - read-only pins (Admin/Track)
 *  onMarkerAction fn(id)        - shows an "Update / Resolve" button in popups
 */
export default function BelagaviMap({ pin = null, onPick, flyTo, markers = [], onMarkerAction, popupActions, heightClass = 'h-96', zoom = 13, showLegend = false }) {
  return (
    <div className="relative">
      <MapContainer center={pin || BELAGAVI_CENTER} zoom={zoom} scrollWheelZoom className={`${heightClass} w-full rounded-xl border border-slate-200`}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {onPick && <ClickToPick onPick={onPick} />}
        <FlyTo target={flyTo} />
        {pin && <Marker position={pin} icon={pinIcon('#DC2626')} />}
        {markers.map((m) => (
          <Marker key={m.id} position={[m.lat, m.lng]} icon={pinIcon(CATEGORIES[m.category]?.color || '#0F2942')}>
            <Popup>
              <div className="text-sm">
                <p className="font-bold text-navy">{m.ticket_code}</p>
                <p className="my-1">{m.title}</p>
                <p className="text-xs text-slate-500">{m.category} | {m.status}{m.votes != null ? ` | ${m.votes} affected` : ''}</p>
                {onMarkerAction && (
                  <button onClick={() => onMarkerAction(m.id)} className="mt-2 rounded-md bg-navy px-2.5 py-1 text-xs font-semibold text-white">
                    Update / Resolve
                  </button>
                )}
                {popupActions && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {popupActions(m).map((a) => (
                      <button key={a.label} onClick={a.onClick} className="rounded-md bg-navy px-2.5 py-1 text-xs font-semibold text-white">{a.label}</button>
                    ))}
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      {showLegend && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-lg bg-white/95 p-2.5 text-xs shadow">
          {Object.entries(CATEGORIES).map(([name, c]) => (
            <div key={name} className="flex items-center gap-2 py-0.5">
              <span className="inline-block h-3 w-3 rounded-full" style={{ background: c.color }} /> {name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
