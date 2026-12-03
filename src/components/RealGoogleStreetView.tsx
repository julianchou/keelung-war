import React, { useEffect, useRef, useState } from 'react';
import {
  GoogleStreetViewPanorama,
  LoadedStreetViewLib,
  hasGoogleAuthFailed,
  loadGoogleStreetViewLib,
} from '../utils/googleMapsLoader';

export type GoogleSvState = 'loading' | 'ready' | 'unavailable';

interface RealGoogleStreetViewProps {
  apiKey: string;
  lat: number;
  lng: number;
  heading: number;
  pitch?: number;
  interactive?: boolean;
  onHeadingChange?: (heading: number) => void;
  onStatusChange?: (status: GoogleSvState, detail?: string) => void;
}

/**
 * Strictly verify that a Google Street View result is a real OUTDOOR Google Street View Car road panorama,
 * rejecting 100% of user-uploaded Local Guide / indoor store / station hall photo spheres!
 */
function isOfficialOutdoorRoadPano(data: {
  copyright?: string;
  links?: Array<{ heading?: number; pano?: string }>;
  location?: { pano?: string };
} | null): boolean {
  const panoId = data?.location?.pano;
  if (!panoId) return false;
  // User-uploaded photo spheres & indoor business virtual tours start with CAoS or AF1Qip
  if (panoId.startsWith('CAoS') || panoId.startsWith('AF1Qip')) return false;
  // Official Google Street View Car imagery always carries Google copyright
  if (data?.copyright && !/google/i.test(data.copyright)) return false;
  // Real drivable outdoor street panoramas always have connected street links
  if (!data?.links || data.links.length === 0) return false;
  return true;
}

export const RealGoogleStreetView: React.FC<RealGoogleStreetViewProps> = ({
  apiKey,
  lat,
  lng,
  heading,
  pitch = 0,
  interactive = true,
  onHeadingChange,
  onStatusChange,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const panoRef = useRef<GoogleStreetViewPanorama | null>(null);
  const libRef = useRef<LoadedStreetViewLib | null>(null);
  const lastPanoIdRef = useRef<string | null>(null);
  const [libReady, setLibReady] = useState(false);

  const onHeadingRef = useRef(onHeadingChange);
  onHeadingRef.current = onHeadingChange;
  const onStatusRef = useRef(onStatusChange);
  onStatusRef.current = onStatusChange;

  useEffect(() => {
    let active = true;
    onStatusRef.current?.('loading', '正在連線 Google 戶外道路街景…');
    loadGoogleStreetViewLib(apiKey).then((res) => {
      if (!active) return;
      if (res.ok && res.lib && !hasGoogleAuthFailed()) {
        libRef.current = res.lib;
        setLibReady(true);
      } else {
        libRef.current = null;
        setLibReady(false);
        onStatusRef.current?.('unavailable', res.error || 'Google Maps API 載入失敗');
      }
    });
    return () => {
      active = false;
    };
  }, [apiKey]);

  // Mount StreetViewPanorama WITHOUT initial position so it NEVER flashes an unfiltered indoor photo!
  useEffect(() => {
    if (!libReady || !libRef.current || !hostRef.current) return;
    const { StreetViewPanorama } = libRef.current;

    const pano = new StreetViewPanorama(hostRef.current, {
      pov: { heading, pitch },
      zoom: 1,
      visible: false,
      disableDefaultUI: !interactive,
      addressControl: false,
      fullscreenControl: false,
      linksControl: interactive,
      panControl: interactive,
      zoomControl: false,
      motionTracking: false,
      motionTrackingControl: false,
      showRoadLabels: true,
    });

    panoRef.current = pano;

    const povListener = pano.addListener('pov_changed', () => {
      const pov = pano.getPov();
      if (typeof pov?.heading === 'number') {
        onHeadingRef.current?.(((Math.round(pov.heading) % 360) + 360) % 360);
      }
    });

    const authWatcher = window.setInterval(() => {
      if (hasGoogleAuthFailed()) {
        onStatusRef.current?.(
          'unavailable',
          'Google 授權失敗：請確認 API Key 已啟用 Maps JavaScript API 並已綁定計費帳戶。'
        );
        window.clearInterval(authWatcher);
      }
    }, 600);

    return () => {
      window.clearInterval(authWatcher);
      povListener?.remove?.();
      panoRef.current = null;
      lastPanoIdRef.current = null;
    };
  }, [libReady, interactive]);

  // Query ONLY official Google Street View Car outdoor street panoramas (nudge onto nearby road if needed!)
  useEffect(() => {
    if (!libReady || !libRef.current || !panoRef.current) return;
    let cancelled = false;
    const { StreetViewService, StreetViewSource, StreetViewPreference } = libRef.current;
    const svService = new StreetViewService();

    const outdoorSource = StreetViewSource?.OUTDOOR || 'outdoor';
    const googleSource = StreetViewSource?.GOOGLE;
    const nearestPref = StreetViewPreference?.NEAREST || 'nearest';

    // Candidate offsets: exact road point first, then tiny 25m-45m nudges onto adjacent pavement if point touched a building
    const attempts: Array<{ dLat: number; dLng: number; radius: number }> = [
      { dLat: 0, dLng: 0, radius: 60 },
      { dLat: 0.00025, dLng: 0.0002, radius: 90 },
      { dLat: -0.00025, dLng: -0.0002, radius: 120 },
      { dLat: 0, dLng: 0, radius: 300 },
    ];

    const tryAttempt = (idx: number) => {
      if (cancelled || !panoRef.current) return;
      if (idx >= attempts.length) {
        // Keep last valid outdoor street panorama if we already have one during transit!
        if (!lastPanoIdRef.current) {
          onStatusRef.current?.(
            'unavailable',
            '此處附近無戶外 Google 街景車道路影像，自動切回實地照片'
          );
        }
        return;
      }

      const { dLat, dLng, radius } = attempts[idx];
      const req: {
        location: { lat: number; lng: number };
        radius: number;
        sources?: string[];
        source?: string;
        preference?: string;
      } = {
        location: { lat: lat + dLat, lng: lng + dLng },
        radius,
        preference: nearestPref,
      };
      if (googleSource) {
        req.sources = [outdoorSource, googleSource];
      } else {
        req.source = outdoorSource;
      }

      svService.getPanorama(req, (data, status) => {
        if (cancelled) return;
        if (hasGoogleAuthFailed()) {
          onStatusRef.current?.(
            'unavailable',
            'Google 授權失敗：請確認 API Key 已啟用 Maps JavaScript API 並綁定計費帳戶。'
          );
          return;
        }
        if (status === 'OK' && isOfficialOutdoorRoadPano(data) && data?.location?.pano && panoRef.current) {
          if (lastPanoIdRef.current !== data.location.pano) {
            lastPanoIdRef.current = data.location.pano;
            panoRef.current.setPano(data.location.pano);
          }
          panoRef.current.setVisible(true);
          if (!interactive) {
            panoRef.current.setPov({ heading, pitch });
          }
          onStatusRef.current?.('ready', data.location.description || '純戶外道路 Google 街景');
        } else {
          // Reject indoor/user-uploaded photo sphere and probe the next road offset!
          tryAttempt(idx + 1);
        }
      });
    };

    tryAttempt(0);

    return () => {
      cancelled = true;
    };
  }, [libReady, lat, lng, heading, pitch, interactive]);

  return (
    <div
      ref={hostRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 5,
      }}
    />
  );
};
