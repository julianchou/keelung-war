import { TransportMode } from '../types/game';
import { hasGoogleAuthFailed, loadGoogleRoutesLib, onGoogleAuthFailure } from './googleMapsLoader';

export interface RealRoadRoute {
  points: Array<[number, number]>;
  distanceKm: number;
  source: 'google_directions' | 'osrm' | 'fallback';
}

const routeCache = new Map<string, RealRoadRoute>();

function buildFallbackRoute(waypoints: Array<[number, number]>): RealRoadRoute {
  // Densify straight segments slightly as last-resort offline fallback
  const pts: Array<[number, number]> = [];
  let km = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dLat = (b[0] - a[0]) * 111;
    const dLng = (b[1] - a[1]) * 101;
    km += Math.hypot(dLat, dLng) * 1.25;
    for (let s = 0; s < 6; s++) {
      const t = s / 6;
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  if (waypoints.length > 0) pts.push(waypoints[waypoints.length - 1]);
  return { points: pts, distanceKm: Math.max(0.3, km), source: 'fallback' };
}

/**
 * Fetch a REAL curved road-following route along Keelung's actual street network.
 * Priority 1: Google DirectionsService (when API Key is provided & Directions API enabled)
 * Priority 2: OSRM public OpenStreetMap routing (real Keelung streets, free!)
 * Priority 3: Offline fallback polyline
 */
export async function fetchRealRoadRoute(
  waypoints: Array<[number, number]>,
  mode: TransportMode,
  googleMapsApiKey: string
): Promise<RealRoadRoute> {
  if (waypoints.length < 2) {
    return { points: waypoints, distanceKm: 0, source: 'fallback' };
  }

  const cacheKey = `${mode}|${googleMapsApiKey ? 'g' : 'o'}|${waypoints
    .map((c) => `${c[0].toFixed(4)},${c[1].toFixed(4)}`)
    .join(';')}`;
  const cached = routeCache.get(cacheKey);
  if (cached) return cached;

  // Priority 1: Try Google Maps DirectionsService if user entered an API Key (strict 2.5s timeout, auto-fallback!)
  if (googleMapsApiKey.trim() && !hasGoogleAuthFailed()) {
    try {
      const routesLib = await loadGoogleRoutesLib(googleMapsApiKey);
      if (routesLib.ok && routesLib.DirectionsService && !hasGoogleAuthFailed()) {
        const svc = new routesLib.DirectionsService();
        const origin = { lat: waypoints[0][0], lng: waypoints[0][1] };
        const destination = {
          lat: waypoints[waypoints.length - 1][0],
          lng: waypoints[waypoints.length - 1][1],
        };
        const middle = waypoints.slice(1, -1).map((c) => ({
          location: { lat: c[0], lng: c[1] },
          stopover: false,
        }));

        const gRoute = await new Promise<RealRoadRoute | null>((resolve) => {
          let settled = false;
          let timer: number | undefined;
          let unsubAuth: (() => void) | undefined;

          const finish = (val: RealRoadRoute | null) => {
            if (settled) return;
            settled = true;
            if (timer !== undefined) window.clearTimeout(timer);
            if (unsubAuth) unsubAuth();
            resolve(val);
          };

          timer = window.setTimeout(() => finish(null), 2500);
          unsubAuth = onGoogleAuthFailure(() => finish(null));

          try {
            const maybePromise = svc.route(
              {
                origin,
                destination,
                waypoints: middle,
                travelMode: mode === 'walk' ? 'WALKING' : 'DRIVING',
              },
              (res, status) => {
                if (status === 'OK' && res?.routes?.[0]?.overview_path?.length) {
                  const pts: Array<[number, number]> = res.routes[0].overview_path.map((p) => [
                    p.lat(),
                    p.lng(),
                  ]);
                  const totalMeters = (res.routes[0].legs || []).reduce(
                    (sum, leg) => sum + (leg.distance?.value || 0),
                    0
                  );
                  finish({
                    points: pts,
                    distanceKm: Math.max(0.2, totalMeters / 1000),
                    source: 'google_directions',
                  });
                } else {
                  finish(null);
                }
              }
            );
            // Modern Google Maps v3 DirectionsService.route() may return a rejected Promise if Directions API is disabled/blocked!
            if (maybePromise && typeof (maybePromise as Promise<unknown>).catch === 'function') {
              (maybePromise as Promise<unknown>).catch(() => finish(null));
            }
          } catch {
            finish(null);
          }
        });

        if (gRoute && gRoute.points.length >= 2) {
          routeCache.set(cacheKey, gRoute);
          return gRoute;
        }
      }
    } catch {
      // Fall through cleanly to OSRM real road routing
    }
  }

  // Priority 2: OSRM Real OpenStreetMap Road Routing (always follows real Keelung streets!)
  try {
    const profile = mode === 'walk' ? 'foot' : 'driving';
    const coordStr = waypoints.map((c) => `${c[1].toFixed(5)},${c[0].toFixed(5)}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/${profile}/${coordStr}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      const coords = route?.geometry?.coordinates as Array<[number, number]> | undefined;
      if (coords && coords.length >= 2) {
        const pts: Array<[number, number]> = coords.map(([lng, lat]) => [lat, lng]);
        const result: RealRoadRoute = {
          points: pts,
          distanceKm: Math.max(0.2, (route.distance || 0) / 1000),
          source: 'osrm',
        };
        routeCache.set(cacheKey, result);
        return result;
      }
    }
  } catch {
    // Fall through cleanly to fallback
  }

  const fb = buildFallbackRoute(waypoints);
  routeCache.set(cacheKey, fb);
  return fb;
}

/** Sample interpolated position and forward heading at progress t in [0, 1] along a curved road polyline */
export function samplePointAlongPolyline(
  points: Array<[number, number]>,
  t: number
): { pos: [number, number]; nextPos: [number, number]; index: number } {
  if (points.length === 0) {
    return { pos: [25.1319, 121.7392], nextPos: [25.1319, 121.7392], index: 0 };
  }
  if (points.length === 1) {
    return { pos: points[0], nextPos: points[0], index: 0 };
  }

  const clamped = Math.max(0, Math.min(1, t));
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    segLengths.push(len);
    totalLen += len;
  }

  if (totalLen <= 0) {
    return { pos: points[0], nextPos: points[1], index: 0 };
  }

  let targetDist = clamped * totalLen;
  for (let i = 0; i < segLengths.length; i++) {
    if (targetDist <= segLengths[i] || i === segLengths.length - 1) {
      const localT = segLengths[i] > 0 ? Math.max(0, Math.min(1, targetDist / segLengths[i])) : 0;
      const a = points[i];
      const b = points[i + 1];
      const pos: [number, number] = [a[0] + (b[0] - a[0]) * localT, a[1] + (b[1] - a[1]) * localT];
      const lookAhead = points[Math.min(points.length - 1, i + 2)];
      return { pos, nextPos: lookAhead || b, index: i };
    }
    targetDist -= segLengths[i];
  }

  const last = points[points.length - 1];
  return { pos: last, nextPos: last, index: points.length - 1 };
}
