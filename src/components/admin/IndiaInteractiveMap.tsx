import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { ServiceAreaRecord } from '../../types';
import { INDIA_BOUNDARY_RINGS, isPointInsideIndia } from '../../data/indiaBoundaryPolygon';

const INDIA_CENTER: [number, number] = [22.3511, 78.6677];
const INDIA_DEFAULT_ZOOM = 5;
const INDIA_TIGHT_BOUNDS = L.latLngBounds([6.5, 68.0], [37.3, 97.6]);
const INDIA_PAN_LIMIT_BOUNDS = L.latLngBounds([4.5, 64.5], [39.0, 100.5]);
const MASK_OUTER_RING: [number, number][] = [
  [-30, 10],
  [-30, 150],
  [65, 150],
  [65, 10],
];

const createPinIcon = (color: string, pulse = false) =>
  L.divIcon({
    className: 'tk-map-pin-wrapper',
    html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
      ${
        pulse
          ? `<span style="position:absolute;inset:-4px;border-radius:9999px;background:${color};opacity:0.25;"></span>`
          : ''
      }
      <span style="width:14px;height:14px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.45);display:block;"></span>
    </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });

export interface MapSelectedPoint {
  lat: number;
  lng: number;
  label?: string;
  subLabel?: string;
}

interface IndiaInteractiveMapProps {
  selectedPoint?: MapSelectedPoint | null;
  focusZoom?: number;
  serviceAreas?: ServiceAreaRecord[];
  selectedServiceAreaId?: string | null;
  draftCircle?: {
    lat: number;
    lng: number;
    radiusKm: number;
    label?: string;
  } | null;
  routePolyline?: [number, number][] | null;
  routeOrigin?: { lat: number; lng: number; label: string } | null;
  routeDestination?: { lat: number; lng: number; label: string } | null;
  onMapClick?: (lat: number, lng: number) => void;
  onSelectServiceArea?: (area: ServiceAreaRecord) => void;
  heightClassName?: string;
  hintText?: string;
}

export const IndiaInteractiveMap: React.FC<IndiaInteractiveMapProps> = ({
  selectedPoint = null,
  focusZoom = 10,
  serviceAreas = [],
  selectedServiceAreaId = null,
  draftCircle = null,
  routePolyline = null,
  routeOrigin = null,
  routeDestination = null,
  onMapClick,
  onSelectServiceArea,
  heightClassName = 'h-[320px] sm:h-[400px] lg:h-[460px]',
  hintText = 'Click anywhere on the India map to capture coordinates & location details',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const onSelectAreaRef = useRef(onSelectServiceArea);
  const [outsideIndiaNotice, setOutsideIndiaNotice] = useState(false);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
    onSelectAreaRef.current = onSelectServiceArea;
  }, [onMapClick, onSelectServiceArea]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: INDIA_CENTER,
      zoom: INDIA_DEFAULT_ZOOM,
      minZoom: 4,
      maxZoom: 18,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      maxBounds: INDIA_PAN_LIMIT_BOUNDS,
      maxBoundsViscosity: 1.0,
      worldCopyJump: false,
      zoomControl: true,
      attributionControl: true,
    });

    // Dedicated mask pane sits above map tiles (zIndex 200) and below overlays/markers (400/600)
    // so only India is displayed and neighboring countries are completely hidden.
    const maskPane = map.createPane('indiaMaskPane');
    maskPane.style.zIndex = '320';
    maskPane.style.pointerEvents = 'none';

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
      noWrap: true,
      bounds: INDIA_PAN_LIMIT_BOUNDS,
    }).addTo(map);

    // Inverse world-minus-India polygon mask + clean teal India border outline
    L.polygon([MASK_OUTER_RING, ...INDIA_BOUNDARY_RINGS], {
      pane: 'indiaMaskPane',
      interactive: false,
      stroke: true,
      color: '#0F766E',
      weight: 1.8,
      opacity: 0.9,
      fillColor: '#eef4f6',
      fillOpacity: 1,
      fillRule: 'evenodd',
    }).addTo(map);

    map.fitBounds(INDIA_TIGHT_BOUNDS, { padding: [14, 14] });

    const overlays = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if (!isPointInsideIndia(lat, lng)) {
        setOutsideIndiaNotice(true);
        return;
      }
      setOutsideIndiaNotice(false);
      if (onMapClickRef.current) {
        onMapClickRef.current(lat, lng);
      }
    });

    mapRef.current = map;
    overlayLayerRef.current = overlays;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize();
          })
        : null;
    ro?.observe(el);

    return () => {
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
    };
  }, []);

  // Re-render markers, service area circles, draft radius, and routes cleanly
  useEffect(() => {
    const map = mapRef.current;
    const layer = overlayLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // 1. Render saved Service Areas (straight-line geodesic circles)
    for (const area of serviceAreas) {
      const isSelected = area.id === selectedServiceAreaId;
      const isActive = area.status === 'Active';
      const strokeColor = isSelected ? '#0F172A' : isActive ? '#0F766E' : '#64748B';
      const fillColor = isActive ? '#14B8A6' : '#94A3B8';

      const circle = L.circle([area.latitude, area.longitude], {
        radius: Math.max(100, area.radiusKm * 1000),
        color: strokeColor,
        weight: isSelected ? 2.5 : 1.75,
        dashArray: isActive ? undefined : '6 5',
        fillColor,
        fillOpacity: isSelected ? 0.22 : isActive ? 0.14 : 0.08,
      });

      circle.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectAreaRef.current?.(area);
      });

      const areaLocationText = [area.village, area.taluka, area.district, area.state]
        .filter(Boolean)
        .join(', ');
      const approxCoverage = (Math.PI * area.radiusKm * area.radiusKm).toFixed(0);

      circle.bindPopup(
        `<div style="font-family:sans-serif;min-width:170px;">
          <div style="font-weight:700;color:#0F172A;font-size:13px;">${area.name}</div>
          <div style="color:#0F766E;font-weight:600;font-size:11px;margin-top:2px;">Radius: ${area.radiusKm} KM • ${area.status}</div>
          ${areaLocationText ? `<div style="color:#475569;font-size:11px;margin-top:2px;">${areaLocationText}</div>` : ''}
          <div style="color:#64748B;font-size:10px;margin-top:3px;">Coverage: ~${Number(approxCoverage).toLocaleString('en-IN')} sq km</div>
        </div>`
      );
      circle.addTo(layer);

      const centerPin = L.marker([area.latitude, area.longitude], {
        icon: createPinIcon(isActive ? '#0F766E' : '#64748B', isSelected),
      });
      centerPin.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectAreaRef.current?.(area);
      });
      centerPin.addTo(layer);
    }

    // 2. Render live Draft Radius preview circle
    if (draftCircle) {
      const circle = L.circle([draftCircle.lat, draftCircle.lng], {
        radius: Math.max(100, draftCircle.radiusKm * 1000),
        color: '#0F766E',
        weight: 2.5,
        dashArray: '5 4',
        fillColor: '#10B981',
        fillOpacity: 0.18,
      });
      circle.addTo(layer);

      L.marker([draftCircle.lat, draftCircle.lng], {
        icon: createPinIcon('#0F766E', true),
      })
        .bindPopup(
          `<div style="font-family:sans-serif;">
            <div style="font-weight:700;color:#0F172A;font-size:12px;">${draftCircle.label || 'Service Area Center'}</div>
            <div style="color:#0F766E;font-size:11px;">Radius: ${draftCircle.radiusKm} KM (Straight-Line)</div>
          </div>`
        )
        .addTo(layer);
    }

    // 3. Render Selected Map Location Marker
    if (selectedPoint) {
      const marker = L.marker([selectedPoint.lat, selectedPoint.lng], {
        icon: createPinIcon('#0F172A', true),
      });
      if (selectedPoint.label || selectedPoint.subLabel) {
        marker.bindPopup(
          `<div style="font-family:sans-serif;">
            <div style="font-weight:700;color:#0F172A;font-size:12px;">${selectedPoint.label || 'Selected Location'}</div>
            ${selectedPoint.subLabel ? `<div style="color:#475569;font-size:11px;margin-top:2px;">${selectedPoint.subLabel}</div>` : ''}
            <div style="color:#0F766E;font-family:monospace;font-size:10px;margin-top:3px;">${selectedPoint.lat.toFixed(5)}, ${selectedPoint.lng.toFixed(5)}</div>
          </div>`
        );
      }
      marker.addTo(layer);
    }

    // 4. Render Actual Road Route Polyline & Endpoints (for Distance & Commission Calculator)
    if (routePolyline && routePolyline.length >= 2) {
      L.polyline(routePolyline, {
        color: '#0F766E',
        weight: 4,
        opacity: 0.9,
      }).addTo(layer);
    }
    if (routeOrigin) {
      L.marker([routeOrigin.lat, routeOrigin.lng], {
        icon: createPinIcon('#0F766E', true),
      })
        .bindPopup(`<strong>Origin:</strong> ${routeOrigin.label}`)
        .addTo(layer);
    }
    if (routeDestination) {
      L.marker([routeDestination.lat, routeDestination.lng], {
        icon: createPinIcon('#0F172A', true),
      })
        .bindPopup(`<strong>Destination:</strong> ${routeDestination.label}`)
        .addTo(layer);
    }
  }, [
    serviceAreas,
    selectedServiceAreaId,
    draftCircle,
    selectedPoint,
    routePolyline,
    routeOrigin,
    routeDestination,
  ]);

  // Fly map view cleanly when selection or route changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routePolyline && routePolyline.length >= 2) {
      const bounds = L.latLngBounds(routePolyline);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
      return;
    }

    if (draftCircle) {
      const radiusZoom =
        draftCircle.radiusKm >= 300
          ? 6
          : draftCircle.radiusKm >= 150
            ? 7
            : draftCircle.radiusKm >= 80
              ? 8
              : draftCircle.radiusKm >= 40
                ? 9
                : 10;
      map.setView([draftCircle.lat, draftCircle.lng], radiusZoom, { animate: true });
      return;
    }

    if (selectedPoint) {
      map.setView([selectedPoint.lat, selectedPoint.lng], focusZoom, { animate: true });
    }
  }, [selectedPoint, draftCircle, routePolyline, focusZoom]);

  const handleResetIndiaView = () => {
    mapRef.current?.fitBounds(INDIA_TIGHT_BOUNDS, { padding: [14, 14], animate: true });
  };

  return (
    <div className="isolate z-0 relative rounded-lg border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden shadow-sm">
      <div
        ref={containerRef}
        style={{ backgroundColor: '#eef4f6' }}
        className={`w-full ${heightClassName} z-0 cursor-crosshair`}
        aria-label="Interactive India Map"
      />

      {outsideIndiaNotice && (
        <div
          role="status"
          className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-brand-navy text-on-brand-navy shadow-md font-body text-label-sm flex items-center gap-2 whitespace-nowrap"
        >
          <span>Please select a location inside India boundaries.</span>
          <button
            type="button"
            onClick={() => setOutsideIndiaNotice(false)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top-Right Compact Map Controls */}
      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleResetIndiaView}
          className="px-2.5 py-1.5 rounded-md bg-light-surface-container-lowest/95 border border-light-outline-variant shadow-sm font-body text-label-sm text-light-on-surface hover:border-light-primary transition-colors cursor-pointer flex items-center gap-1"
        >
          <span className="material-symbols-outlined !text-[15px] text-light-primary" aria-hidden="true">
            my_location
          </span>
          <span>Full India View</span>
        </button>
      </div>

      {/* Bottom Interactive Coordinates & Hint Strip */}
      <div className="border-t border-light-outline-variant bg-light-surface-container-low px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-body text-label-sm text-light-on-surface-variant flex items-center gap-1.5">
          <span className="material-symbols-outlined !text-[15px] text-light-primary" aria-hidden="true">
            touch_app
          </span>
          <span>{hintText}</span>
        </span>
        {(draftCircle || selectedPoint) && (
          <span className="font-mono text-mono-sm text-light-primary tabular-nums">
            Lat: {(draftCircle?.lat ?? selectedPoint?.lat ?? 0).toFixed(5)}, Lng:{' '}
            {(draftCircle?.lng ?? selectedPoint?.lng ?? 0).toFixed(5)}
          </span>
        )}
      </div>
    </div>
  );
};
