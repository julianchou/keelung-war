import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface MiniRouteMapProps {
  roadPoints: Array<[number, number]>;
  currentPos: [number, number];
  progressRatio: number;
  destName: string;
}

/**
 * Picture-in-Picture Live Keelung Road Route Mini-Map shown inside the Transit Street View!
 * Displays the real curved street route, walked progress trail, destination pin, and live moving explorer marker.
 */
export const MiniRouteMap: React.FC<MiniRouteMapProps> = ({
  roadPoints,
  currentPos,
  progressRatio,
  destName,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const walkedLineRef = useRef<L.Polyline | null>(null);
  const explorerMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: currentPos,
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
    });

    L.tileLayer('https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}', {
      maxZoom: 18,
    }).addTo(map);

    if (roadPoints.length >= 2) {
      // Full planned road route (white border + Google Maps blue)
      L.polyline(roadPoints, { color: '#ffffff', weight: 7, opacity: 0.9 }).addTo(map);
      L.polyline(roadPoints, { color: '#1a73e8', weight: 4.5, opacity: 0.95 }).addTo(map);

      // Walked portion highlighted in bright gold/green
      walkedLineRef.current = L.polyline([roadPoints[0]], {
        color: '#22c55e',
        weight: 5,
        opacity: 1,
      }).addTo(map);

      // Destination marker
      const dest = roadPoints[roadPoints.length - 1];
      L.circleMarker(dest, {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: '#ea4335',
        fillOpacity: 1,
      }).addTo(map);

      // Fit full road curve nicely
      const bounds = L.latLngBounds(roadPoints);
      map.fitBounds(bounds, { padding: [18, 18], maxZoom: 16 });
    }

    explorerMarkerRef.current = L.circleMarker(currentPos, {
      radius: 7,
      color: '#ffffff',
      weight: 3,
      fillColor: '#f59e0b',
      fillOpacity: 1,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [roadPoints]);

  // Smoothly move explorer dot & walked trail along the curved road!
  useEffect(() => {
    if (!mapRef.current) return;
    if (explorerMarkerRef.current) {
      explorerMarkerRef.current.setLatLng(currentPos);
    }
    if (walkedLineRef.current && roadPoints.length >= 2) {
      const cutIdx = Math.max(1, Math.floor(progressRatio * (roadPoints.length - 1)));
      const walkedPts = [...roadPoints.slice(0, cutIdx), currentPos];
      walkedLineRef.current.setLatLngs(walkedPts);
    }
    mapRef.current.panTo(currentPos, { animate: true, duration: 0.25 });
  }, [currentPos, progressRatio, roadPoints]);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 98,
        left: 18,
        zIndex: 26,
        width: 'min(270px, 44vw)',
        height: 176,
        borderRadius: 16,
        overflow: 'hidden',
        border: '2.5px solid rgba(255,255,255,0.88)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
        background: '#dbeafe',
      }}
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <div
        style={{
          position: 'absolute',
          top: 6,
          left: 6,
          zIndex: 500,
          background: 'rgba(15, 23, 42, 0.86)',
          color: '#fff',
          fontSize: 10,
          fontWeight: 800,
          padding: '3px 8px',
          borderRadius: 999,
          pointerEvents: 'none',
        }}
      >
        🗺️ 即時道路路線圖 → {destName.split('・')[0]}
      </div>
    </div>
  );
};
