export interface GoogleStreetViewPanorama {
  setPosition: (pos: { lat: number; lng: number }) => void;
  setPano: (pano: string) => void;
  setPov: (pov: { heading: number; pitch: number }) => void;
  setVisible: (visible: boolean) => void;
  getPov: () => { heading: number; pitch: number };
  addListener: (eventName: string, handler: () => void) => { remove: () => void };
}

export interface GoogleStreetViewService {
  getPanorama: (
    request: {
      location: { lat: number; lng: number };
      radius?: number;
      sources?: string[];
      source?: string;
      preference?: string;
    },
    callback: (
      data: {
        copyright?: string;
        links?: Array<{ heading?: number; pano?: string; description?: string }>;
        location?: {
          pano?: string;
          description?: string;
          latLng?: { lat: () => number; lng: () => number };
        };
      } | null,
      status: string
    ) => void
  ) => void;
}

export interface LoadedStreetViewLib {
  StreetViewPanorama: new (
    container: HTMLElement,
    opts: Record<string, unknown>
  ) => GoogleStreetViewPanorama;
  StreetViewService: new () => GoogleStreetViewService;
  StreetViewSource?: { OUTDOOR: string; GOOGLE?: string; DEFAULT: string };
  StreetViewPreference?: { NEAREST: string; BEST: string };
}

export interface GoogleDirectionsService {
  route: (
    request: Record<string, unknown>,
    callback: (
      result: {
        routes?: Array<{
          overview_path?: Array<{ lat: () => number; lng: () => number }>;
          legs?: Array<{ distance?: { value?: number } }>;
        }>;
      } | null,
      status: string
    ) => void
  ) => unknown;
}

declare global {
  interface Window {
    google?: {
      maps?: {
        importLibrary?: (name: string) => Promise<Record<string, unknown>>;
        StreetViewPanorama?: LoadedStreetViewLib['StreetViewPanorama'];
        StreetViewService?: LoadedStreetViewLib['StreetViewService'];
      };
    };
    gm_authFailure?: () => void;
    __keelungGmapsReady?: () => void;
  }
}

let loadedKey: string | null = null;
let loadingPromise: Promise<{ ok: boolean; lib?: LoadedStreetViewLib; error?: string }> | null = null;
let authFailed = false;
const authFailureListeners = new Set<() => void>();

export function hasGoogleAuthFailed(): boolean {
  return authFailed;
}

export function onGoogleAuthFailure(listener: () => void): () => void {
  authFailureListeners.add(listener);
  if (authFailed) {
    try {
      listener();
    } catch {
      // ignore
    }
  }
  return () => {
    authFailureListeners.delete(listener);
  };
}

export function getLoadedGoogleMapsKey(): string | null {
  return loadedKey;
}

export function resetGoogleMapsLoader() {
  loadingPromise = null;
  authFailed = false;
}

function getAuthFailureMessage(): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '目前網站';
  return `Google 驗證失敗（gm_authFailure）：請確認 API Key 正確、已啟用 Maps JavaScript API、已綁定計費帳戶，並在 Google Cloud 金鑰「網站限制」允許 ${origin}/*。`;
}

function raceWithTimeout<T>(promise: Promise<T>, ms: number, onTimeout: () => T): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const finish = (val: T) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(val);
    };
    const timer = window.setTimeout(() => finish(onTimeout()), ms);
    promise.then(finish).catch(() => finish(onTimeout()));
  });
}

async function resolveStreetViewLibrary(): Promise<{ ok: boolean; lib?: LoadedStreetViewLib; error?: string }> {
  if (authFailed) {
    return { ok: false, error: getAuthFailureMessage() };
  }
  const gmaps = window.google?.maps;
  if (!gmaps) {
    return { ok: false, error: '無法載入 Google Maps JS SDK，請檢查網路連線。' };
  }

  // Prefer modern Google Maps JS importLibrary('streetView') with strict timeout
  if (typeof gmaps.importLibrary === 'function') {
    const svRes = await raceWithTimeout<{ ok: boolean; lib?: LoadedStreetViewLib; error?: string }>(
      (async () => {
        try {
          const svLib = (await gmaps.importLibrary!('streetView')) as unknown as LoadedStreetViewLib;
          if (authFailed) return { ok: false, error: getAuthFailureMessage() };
          if (svLib?.StreetViewPanorama && svLib?.StreetViewService) {
            return { ok: true, lib: svLib };
          }
          return { ok: false, error: 'Google Maps SDK 未回傳 StreetViewPanorama 介面。' };
        } catch (err) {
          return {
            ok: false,
            error: `載入 StreetView 模組失敗：${err instanceof Error ? err.message : String(err)}`,
          };
        }
      })(),
      4500,
      () => ({
        ok: false,
        error: authFailed
          ? getAuthFailureMessage()
          : '載入 Google StreetView 模組逾時（請確認 API Key 網域白名單設定）。',
      })
    );
    if (svRes.ok) return svRes;
    if (authFailed) return svRes;
  }

  // Classic fallback
  if (gmaps.StreetViewPanorama && gmaps.StreetViewService) {
    return {
      ok: true,
      lib: {
        StreetViewPanorama: gmaps.StreetViewPanorama,
        StreetViewService: gmaps.StreetViewService,
      },
    };
  }

  return { ok: false, error: 'Google Maps SDK 未回傳 StreetViewPanorama 介面。' };
}

export function loadGoogleStreetViewLib(
  apiKey: string
): Promise<{ ok: boolean; lib?: LoadedStreetViewLib; error?: string }> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return Promise.resolve({ ok: false, error: '尚未設定 API Key' });
  }

  if (loadedKey === cleanKey && loadingPromise && !authFailed) {
    return loadingPromise;
  }

  // If Google Maps SDK was ALREADY injected into this page with a DIFFERENT key,
  // re-injecting a second Google Maps script causes Google SDK to reject / hang.
  if (loadedKey && loadedKey !== cleanKey && window.google?.maps) {
    return Promise.resolve({
      ok: false,
      error: '已更新為新的 API Key！因 Google Maps SDK 單頁僅載入一次，請重新整理網頁套用新金鑰。',
    });
  }

  authFailed = false;
  loadedKey = cleanKey;

  window.gm_authFailure = () => {
    authFailed = true;
    authFailureListeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore
      }
    });
  };

  loadingPromise = new Promise((resolve) => {
    let settled = false;
    let timeout: number | undefined;
    let unsubAuth: (() => void) | undefined;

    const finish = (res: { ok: boolean; lib?: LoadedStreetViewLib; error?: string }) => {
      if (settled) return;
      settled = true;
      if (timeout !== undefined) window.clearTimeout(timeout);
      if (unsubAuth) unsubAuth();
      resolve(res);
    };

    timeout = window.setTimeout(() => {
      finish({
        ok: false,
        error: '載入 Google Maps API 逾時（請確認網路可連線 maps.googleapis.com，且金鑰未封鎖目前網址）。',
      });
    }, 6000);

    unsubAuth = onGoogleAuthFailure(() => {
      finish({ ok: false, error: getAuthFailureMessage() });
    });

    // If script already exists for the same key and google.maps is ready, resolve immediately
    if (window.google?.maps) {
      resolveStreetViewLibrary()
        .then(finish)
        .catch((err) =>
          finish({
            ok: false,
            error: `初始化 StreetView 失敗：${err instanceof Error ? err.message : String(err)}`,
          })
        );
      return;
    }

    const existing = document.getElementById('keelung-gmaps-sdk');
    if (existing) existing.remove();

    window.__keelungGmapsReady = () => {
      resolveStreetViewLibrary()
        .then(finish)
        .catch((err) =>
          finish({
            ok: false,
            error: `初始化 StreetView 失敗：${err instanceof Error ? err.message : String(err)}`,
          })
        );
    };

    const script = document.createElement('script');
    script.id = 'keelung-gmaps-sdk';
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      cleanKey
    )}&v=weekly&loading=async&language=zh-TW&region=TW&callback=__keelungGmapsReady`;
    script.onerror = () => {
      finish({ ok: false, error: '無法下載 maps.googleapis.com 腳本（可能被防火牆或網路阻擋）。' });
    };
    document.head.appendChild(script);
  });

  return loadingPromise;
}

export async function loadGoogleRoutesLib(
  apiKey: string
): Promise<{ ok: boolean; DirectionsService?: new () => GoogleDirectionsService }> {
  if (authFailed) return { ok: false };
  const base = await loadGoogleStreetViewLib(apiKey);
  if (!base.ok || authFailed || !window.google?.maps) return { ok: false };

  return raceWithTimeout<{ ok: boolean; DirectionsService?: new () => GoogleDirectionsService }>(
    (async () => {
      try {
        if (typeof window.google?.maps?.importLibrary === 'function') {
          const lib = (await window.google.maps.importLibrary('routes')) as {
            DirectionsService?: new () => GoogleDirectionsService;
          };
          if (!authFailed && lib?.DirectionsService) {
            return { ok: true, DirectionsService: lib.DirectionsService };
          }
        }
        const classic = (window.google?.maps as unknown as {
          DirectionsService?: new () => GoogleDirectionsService;
        })?.DirectionsService;
        if (!authFailed && classic) return { ok: true, DirectionsService: classic };
      } catch {
        return { ok: false };
      }
      return { ok: false };
    })(),
    2500,
    () => ({ ok: false })
  );
}

/** Calculate forward compass heading (0-359 deg) from GPS point A to GPS point B */
export function computeHeadingDeg(from: [number, number], to: [number, number]): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const lat1 = toRad(from[0]);
  const lat2 = toRad(to[0]);
  const dLon = toRad(to[1] - from[1]);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}
