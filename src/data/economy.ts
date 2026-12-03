import { TransportMode, TransportModeDefinition } from '../types/game';

export const DEFAULT_STARTING_MONEY = 500;

/** Speed in km/h for authentic Keelung travel time estimation (10 real minutes = 10 game seconds!) */
export const TRANSPORT_SPEED_KMH: Record<TransportMode, number> = {
  walk: 4.8,
  bus: 20.0,
  taxi: 36.0,
};

export function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * R * Math.asin(Math.sqrt(h)) * 1.28;
}

export interface RouteTimeMetrics {
  totalDistanceKm: number;
  realMinutes: number;
  gameSeconds: number;
  segmentDistancesKm: number[];
  segmentDurationsMs: number[];
}

export function calculateRouteTimeMetrics(
  coordsList: Array<[number, number]>,
  mode: TransportMode
): RouteTimeMetrics {
  if (coordsList.length < 2) {
    return {
      totalDistanceKm: 0,
      realMinutes: 0,
      gameSeconds: 0,
      segmentDistancesKm: [],
      segmentDurationsMs: [],
    };
  }

  const speedKmh = TRANSPORT_SPEED_KMH[mode];
  const segmentDistancesKm: number[] = [];
  const segmentDurationsMs: number[] = [];

  for (let i = 0; i < coordsList.length - 1; i++) {
    const dist = Math.max(0.22, haversineKm(coordsList[i], coordsList[i + 1]));
    segmentDistancesKm.push(dist);
    const segMinutes = (dist / speedKmh) * 60;
    const segMs = Math.max(mode === 'walk' ? 1800 : 950, Math.round(segMinutes * 1000));
    segmentDurationsMs.push(segMs);
  }

  const totalDistanceKm = segmentDistancesKm.reduce((s, d) => s + d, 0);
  const totalMs = segmentDurationsMs.reduce((s, t) => s + t, 0);
  const gameSeconds = Math.round(totalMs / 1000);
  const realMinutes = Math.max(1, gameSeconds);

  return {
    totalDistanceKm,
    realMinutes,
    gameSeconds,
    segmentDistancesKm,
    segmentDurationsMs,
  };
}

export const TRANSPORT_MODES: TransportModeDefinition[] = [
  {
    id: 'walk',
    name: '步行趴趴走',
    shortName: '步行',
    icon: '🚶',
    msPerSegment: 1650,
    baseFare: 0,
    farePerSegment: 0,
    speedLabel: '免費・漫步',
    description: '免費徒步漫遊基隆軍事古蹟步道與市區伴手禮老街，沿途隨時聽文史導覽員解說。',
    accentColor: '#10b981',
  },
  {
    id: 'bus',
    name: '基隆市公車',
    shortName: '公車',
    icon: '🚌',
    msPerSegment: 950,
    baseFare: 0,
    farePerSegment: 15,
    maxFare: 45,
    speedLabel: '中速・每段 $15',
    description: '搭乘基隆市公車串聯和平島、正濱、白米甕、大武崙與基隆廟口伴手禮商圈。',
    accentColor: '#3b82f6',
  },
  {
    id: 'taxi',
    name: '計程車直達',
    shortName: '計程車',
    icon: '🚕',
    msPerSegment: 520,
    baseFare: 85,
    farePerSegment: 25,
    maxFare: 185,
    speedLabel: '極速・起跳 $85',
    description: '快速直達各高地砲台入口或跨區伴手禮實體門市，省時又輕鬆。',
    accentColor: '#f59e0b',
  },
];

export const TRANSPORT_MAP: Record<TransportMode, TransportModeDefinition> = TRANSPORT_MODES.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<TransportMode, TransportModeDefinition>
);

export function calculateTransportFare(mode: TransportMode, segments: number): number {
  if (segments <= 0 || mode === 'walk') return 0;
  const def = TRANSPORT_MAP[mode];
  const raw = def.baseFare + def.farePerSegment * segments;
  return def.maxFare !== undefined ? Math.min(raw, def.maxFare) : raw;
}
