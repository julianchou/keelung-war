import React, { useEffect, useState } from 'react';
import { Clock, Eye, FastForward, Map as MapIcon, MapPin, Navigation, StopCircle } from 'lucide-react';
import { RouteTimeMetrics, TRANSPORT_MAP } from '../data/economy';
import { MAP_NODE_MAP, NPC_MAP } from '../data/routesAndNpcs';
import { STREET_VIEW_MAP } from '../data/streetViews';
import { GameSaveState, TransportMode } from '../types/game';
import { computeHeadingDeg } from '../utils/googleMapsLoader';
import { samplePointAlongPolyline } from '../utils/roadRouting';
import { sound } from '../utils/sound';
import { ExplorerStatusBar } from './ExplorerStatusBar';
import { MiniRouteMap } from './MiniRouteMap';
import { RealGoogleStreetView } from './RealGoogleStreetView';

interface TransitStreetViewOverlayProps {
  gameState: GameSaveState;
  mode: TransportMode;
  path: string[];
  roadPoints: Array<[number, number]>;
  metrics: RouteTimeMetrics;
  totalFare: number;
  talkedNpcIds: string[];
  googleMapsApiKey: string;
  showStreetView: boolean;
  onToggleStreetView: (next: boolean) => void;
  onProgressUpdate?: (pos: [number, number], ratio: number) => void;
  onReachNode: (nodeId: string) => void;
  onArriveDestination: () => void;
  onStopForNpc: (npcId: string, nodeId: string) => void;
  onSkipToDestination: () => void;
}

export const TransitStreetViewOverlay: React.FC<TransitStreetViewOverlayProps> = ({
  gameState,
  mode,
  path,
  roadPoints,
  metrics,
  totalFare,
  talkedNpcIds,
  googleMapsApiKey,
  showStreetView,
  onToggleStreetView,
  onProgressUpdate,
  onReachNode,
  onArriveDestination,
  onStopForNpc,
  onSkipToDestination,
}) => {
  const transport = TRANSPORT_MAP[mode];
  const totalDurationMs = Math.max(
    1200,
    metrics.segmentDurationsMs.reduce((s, d) => s + d, 0)
  );

  const [elapsedMs, setElapsedMs] = useState(0);
  const [reachedStep, setReachedStep] = useState(0);
  const [gsvStatus, setGsvStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [gsvDetail, setGsvDetail] = useState<string>('');
  const onArriveRef = React.useRef(onArriveDestination);
  onArriveRef.current = onArriveDestination;
  const onReachRef = React.useRef(onReachNode);
  onReachRef.current = onReachNode;
  const onProgressRef = React.useRef(onProgressUpdate);
  onProgressRef.current = onProgressUpdate;

  // Smooth 80ms real-time travel clock + rhythmic footstep/vehicle audio (never resets on parent re-render!)
  useEffect(() => {
    const startTime = performance.now();
    let lastSoundAt = 0;

    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = Math.min(totalDurationMs, now - startTime);
      setElapsedMs(elapsed);

      const soundInterval = mode === 'walk' ? 900 : mode === 'bus' ? 1400 : 850;
      if (now - lastSoundAt >= soundInterval && elapsed < totalDurationMs) {
        lastSoundAt = now;
        sound.playVehicleStep(mode);
      }

      if (elapsed >= totalDurationMs) {
        window.clearInterval(timer);
        onArriveRef.current();
      }
    }, 80);

    return () => window.clearInterval(timer);
  }, [totalDurationMs, mode]);

  // Compute which segment (0..N-2) and local progress (0..1) we are currently on
  let segIndex = 0;
  let segStartMs = 0;
  for (let i = 0; i < metrics.segmentDurationsMs.length; i++) {
    const dur = metrics.segmentDurationsMs[i];
    if (elapsedMs <= segStartMs + dur || i === metrics.segmentDurationsMs.length - 1) {
      segIndex = i;
      break;
    }
    segStartMs += dur;
  }

  const segDurMs = Math.max(1000, metrics.segmentDurationsMs[segIndex] || 2000);
  const segLocalProgress = Math.max(0, Math.min(1, (elapsedMs - segStartMs) / segDurMs));

  // Notify parent whenever we cross into a new intermediate road node
  useEffect(() => {
    const currentReached = segLocalProgress >= 0.88 ? segIndex + 1 : segIndex;
    if (currentReached > reachedStep && currentReached < path.length) {
      setReachedStep(currentReached);
      onReachRef.current(path[currentReached]);
    }
  }, [segIndex, segLocalProgress, reachedStep, path]);

  const fromNode = MAP_NODE_MAP[path[segIndex]] || MAP_NODE_MAP[path[0]];
  const toNode = MAP_NODE_MAP[path[Math.min(segIndex + 1, path.length - 1)]] || fromNode;
  const destNode = MAP_NODE_MAP[path[path.length - 1]] || toNode;

  const fromScene = fromNode ? STREET_VIEW_MAP[fromNode.streetViewSceneId] : null;
  const toScene = toNode ? STREET_VIEW_MAP[toNode.streetViewSceneId] : null;

  // Choose evolving 3-stage Keelung Street View scenery per segment so scenery continuously shifts as you walk!
  const isMountainLeg =
    toNode?.district === '暖暖區' ||
    toNode?.district === '七堵區' ||
    toNode?.id.includes('yuemei') ||
    toNode?.id.includes('dawulun') ||
    toNode?.id.includes('daganlin') ||
    toNode?.id.includes('shiqiuling');

  const midRoadImage = isMountainLeg
    ? './scenes/keelung_mountain_trail.jpg'
    : './scenes/keelung_road_harbor.jpg';

  const stageIndex = segLocalProgress < 0.34 ? 0 : segLocalProgress < 0.68 ? 1 : 2;
  const activeImageUrl =
    stageIndex === 0
      ? fromScene?.imageUrl || midRoadImage
      : stageIndex === 1
      ? midRoadImage
      : toScene?.imageUrl || midRoadImage;

  const stageCaption =
    stageIndex === 0
      ? `離開 ${fromNode?.name}`
      : stageIndex === 1
      ? `沿基隆${toNode?.district || ''}道路前進中…`
      : `即將抵達 ${toNode?.name}`;

  // Smooth continuous forward zoom & pan within each visual stage
  const stageLocalT =
    stageIndex === 0
      ? segLocalProgress / 0.34
      : stageIndex === 1
      ? (segLocalProgress - 0.34) / 0.34
      : (segLocalProgress - 0.68) / 0.32;

  const zoomScale = 1.02 + Math.min(1, Math.max(0, stageLocalT)) * (mode === 'taxi' ? 0.24 : 0.16);
  const walkBobY = mode === 'walk' ? Math.sin(elapsedMs * 0.012) * 4 : 0;
  const panX = (stageLocalT - 0.5) * (mode === 'walk' ? 2.4 : 3.6);

  const overallRatio = Math.min(1, elapsedMs / totalDurationMs);
  const progressPercent = Math.round(overallRatio * 100);
  const remainingSec = Math.max(0, (totalDurationMs - elapsedMs) / 1000);
  const walkedKm = metrics.totalDistanceKm * overallRatio;

  // Sample exact live position & forward road heading along the REAL curved Keelung road polyline!
  const sampledLive = samplePointAlongPolyline(roadPoints, overallRatio);
  const liveLat = sampledLive.pos[0];
  const liveLng = sampledLive.pos[1];

  // Push smooth real-time GPS coordinate + progress back to main Leaflet map for live trajectory drawing
  useEffect(() => {
    onProgressRef.current?.([liveLat, liveLng], overallRatio);
  }, [liveLat, liveLng, overallRatio]);

  const liveTaxiMeter =
    mode === 'taxi'
      ? Math.min(totalFare, Math.round(transport.baseFare + (totalFare - transport.baseFare) * overallRatio))
      : totalFare;

  // Check if the node we're passing has an untalked NPC outside the street view!
  const candidateNode = stageIndex === 2 ? toNode : fromNode;
  const visibleNpcs = (candidateNode?.npcIds || [])
    .map((id) => NPC_MAP[id])
    .filter((npc): npc is NonNullable<typeof npc> => Boolean(npc));
  const untalkedHere = visibleNpcs.find((n) => !talkedNpcIds.includes(n.id));

  // Step real OUTDOOR Google Street View along the actual curved road pavement every ~1.4 seconds!
  const totalSteps = Math.max(4, Math.round(totalDurationMs / 1400));
  const quantizedT = Math.min(1, Math.floor(overallRatio * totalSteps) / totalSteps);
  const sampledGsv = samplePointAlongPolyline(roadPoints, quantizedT);
  const gsvLat = sampledGsv.pos[0];
  const gsvLng = sampledGsv.pos[1];
  const forwardHeading = computeHeadingDeg(sampledGsv.pos, sampledGsv.nextPos);
  const hasApiKey = Boolean(googleMapsApiKey.trim());
  const useRealGsv = showStreetView && hasApiKey && gsvStatus === 'ready';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1800,
        background: showStreetView ? '#05080f' : 'transparent',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        pointerEvents: showStreetView ? 'auto' : 'none',
      }}
    >
      {/* STREET VIEW LAYERS (only mounted when showStreetView is enabled!) */}
      {showStreetView && (
        <>
          {/* REAL GOOGLE STREET VIEW (when API Key is provided!) */}
          {hasApiKey && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 5,
                opacity: useRealGsv ? 1 : 0,
                transition: 'opacity 0.35s ease',
                pointerEvents: 'none',
              }}
            >
              <RealGoogleStreetView
                apiKey={googleMapsApiKey}
                lat={gsvLat}
                lng={gsvLng}
                heading={forwardHeading}
                pitch={2}
                interactive={false}
                onStatusChange={(st, detail) => {
                  setGsvStatus(st);
                  if (detail) setGsvDetail(detail);
                }}
              />
            </div>
          )}

          {/* FALLBACK SIMULATED PHOTO BACKDROP (shown when no API Key or while loading / unavailable) */}
          {!useRealGsv && (
            <div
              style={{
                position: 'absolute',
                inset: '-6%',
                width: '112%',
                height: '112%',
                zIndex: 2,
                transform: `scale(${zoomScale.toFixed(3)}) translate(${panX.toFixed(2)}%, ${walkBobY.toFixed(1)}px)`,
                transition: 'transform 0.12s linear',
              }}
            >
              <img
                key={`${segIndex}-${stageIndex}-${activeImageUrl}`}
                src={activeImageUrl}
                alt={stageCaption}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 46%',
                  animation: 'fadeIn 0.45s ease',
                  filter: mode === 'taxi' ? 'contrast(1.08) saturate(1.06)' : 'contrast(1.04)',
                }}
              />
            </div>
          )}

          {/* Rain & Speed Lines (subtle when Real Google Street View is active) */}
          <div
            className="keelung-rain-layer"
            style={{ zIndex: 8, opacity: useRealGsv ? 0.22 : mode === 'walk' ? 0.65 : 0.4 }}
          />
          {mode === 'taxi' && <div className="taxi-speed-lines" style={{ zIndex: 8 }} />}

          {/* Light Daytime Frame Vignette */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 9,
              pointerEvents: 'none',
              background:
                'linear-gradient(to bottom, rgba(15,23,42,0.28) 0%, transparent 16%, transparent 82%, rgba(15,23,42,0.42) 100%)',
            }}
          />

          {/* 3D Perspective Flowing Road Chevrons */}
          <div className="transit-road-perspective">
            <div className={`transit-road-lane ${mode}`}>
              <div className="road-chevron c1">▲</div>
              <div className="road-chevron c2">▲</div>
              <div className="road-chevron c3">▲</div>
            </div>
          </div>
        </>
      )}

      {/* TOP HUD */}
      <div
        style={{
          position: 'relative',
          zIndex: 20,
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        {/* Left: Live Street View / Map Trajectory Transit Card */}
        <div
          style={{
            background: 'rgba(10, 16, 28, 0.9)',
            border: `1.5px solid ${transport.accentColor}`,
            borderRadius: 16,
            padding: '10px 16px',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 8px 28px rgba(0,0,0,0.45)',
            maxWidth: 'min(520px, 100%)',
            pointerEvents: 'auto',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 900,
                padding: '2px 10px',
                borderRadius: 999,
                background: !showStreetView ? '#2563eb' : useRealGsv ? '#16a34a' : transport.accentColor,
                color: '#fff',
              }}
            >
              {transport.icon} {transport.name}・
              {!showStreetView
                ? '🗺️ 地圖移動軌跡模式'
                : useRealGsv
                ? '🌐 真實 Google Street View 前進中'
                : hasApiKey
                ? gsvStatus === 'loading'
                  ? '連線 Google 街景中…'
                  : '街景備援模式'
                : '模擬街景預覽'}
            </span>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#fde68a', fontFamily: 'var(--font-mono)' }}>
              {mode === 'walk' ? '免費 $0' : `車資 NT$ ${totalFare}`}
            </span>
            <span style={{ fontSize: 11, color: '#93c5fd', fontWeight: 700 }}>
              10分鐘路程 ＝ 10秒移動
            </span>
          </div>

          <div style={{ fontSize: 16, fontWeight: 900, color: '#fff' }}>
            {stageCaption}
          </div>
          <div style={{ fontSize: 11, color: '#cbd5e1', fontFamily: 'var(--font-mono)', marginTop: 3 }}>
            <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} color="#f59e0b" />
            即時 GPS：{liveLat.toFixed(4)}°N, {liveLng.toFixed(4)}°E｜已移動 {walkedKm.toFixed(2)} /{' '}
            {metrics.totalDistanceKm.toFixed(2)} km
          </div>
          {showStreetView && hasApiKey && gsvDetail && (
            <div style={{ fontSize: 11, color: useRealGsv ? '#86efac' : '#fca5a5', marginTop: 4 }}>
              {useRealGsv ? `🌐 Google 街景定位：${gsvDetail}` : `⚠️ ${gsvDetail}`}
            </div>
          )}
        </div>

        {/* Right: Persistent Explorer Status (HP, Money, Equipment) + Toggle Street View + Timer + Skip */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, pointerEvents: 'auto' }}>
          <ExplorerStatusBar gameState={gameState} compact />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button
            onClick={() => {
              sound.playClick();
              onToggleStreetView(!showStreetView);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 14px',
              borderRadius: 999,
              background: showStreetView
                ? 'rgba(15, 23, 42, 0.92)'
                : 'linear-gradient(135deg, #f59e0b, #ea580c)',
              border: showStreetView ? '1.5px solid #60a5fa' : '1.5px solid #fde047',
              color: '#fff',
              fontSize: 12,
              fontWeight: 900,
              boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
            }}
          >
            {showStreetView ? <MapIcon size={14} /> : <Eye size={14} />}
            <span>{showStreetView ? '關閉實景（看地圖軌跡）' : '開啟實景街道'}</span>
          </button>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.9)',
              border: '1.5px solid #60a5fa',
              borderRadius: 12,
              padding: '8px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontFamily: 'var(--font-mono)',
            }}
          >
            <Clock size={16} color="#60a5fa" />
            <div>
              <div style={{ fontSize: 14, fontWeight: 900, color: '#fff' }}>
                剩餘 {remainingSec.toFixed(1)} 秒
              </div>
              <div style={{ fontSize: 10, color: '#93c5fd' }}>
                真實路程約 {metrics.realMinutes} 分鐘
              </div>
            </div>
          </div>

          {mode === 'bus' && (
            <div
              style={{
                background: '#111827',
                border: '2px solid #f97316',
                borderRadius: 12,
                padding: '8px 14px',
                fontFamily: 'var(--font-mono)',
                color: '#fb923c',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              🚌 下一站：【{toNode?.name.split('・')[0]}】
            </div>
          )}

          {mode === 'taxi' && (
            <div
              style={{
                background: '#090d16',
                border: '2px solid #facc15',
                borderRadius: 12,
                padding: '8px 14px',
                fontFamily: 'var(--font-mono)',
                color: '#ef4444',
                fontSize: 13,
                fontWeight: 900,
              }}
            >
              🚕 跳錶：NT$ {liveTaxiMeter}
            </div>
          )}

          <button
            onClick={onSkipToDestination}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 14px',
              borderRadius: 999,
              background: 'rgba(15, 23, 42, 0.88)',
              border: '1px solid rgba(255,255,255,0.32)',
              color: '#e2e8f0',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <FastForward size={14} /> 略過動畫直達
          </button>
          </div>
        </div>
      </div>

      {/* MID-RIGHT: Live Roadside NPC Sighting right outside the Street View! */}
      {untalkedHere && candidateNode && candidateNode.id !== destNode.id && (
        <div
          style={{
            position: 'absolute',
            top: '38%',
            right: 22,
            zIndex: 25,
            background: 'linear-gradient(135deg, rgba(30, 58, 138, 0.95), rgba(49, 46, 129, 0.95))',
            border: '2px solid #fde047',
            borderRadius: 18,
            padding: '14px 18px',
            boxShadow: '0 14px 36px rgba(0,0,0,0.55)',
            maxWidth: 330,
            pointerEvents: 'auto',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 30 }}>{untalkedHere.avatarEmoji}</span>
            <div>
              <div style={{ fontSize: 11, color: '#fde047', fontWeight: 800 }}>
                路途遇見基隆在地人！
              </div>
              <div style={{ fontSize: 14, fontWeight: 900, color: '#fff' }}>{untalkedHere.name}</div>
              <div style={{ fontSize: 11, color: '#cbd5e1' }}>位於：{candidateNode.name}</div>
            </div>
          </div>
          <button
            onClick={() => onStopForNpc(untalkedHere.id, candidateNode.id)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '8px 12px',
              borderRadius: 999,
              background: '#fbbc04',
              color: '#111827',
              fontSize: 12,
              fontWeight: 900,
            }}
          >
            <StopCircle size={15} /> {mode === 'walk' ? '停下腳步向他打聽' : '在此站下車向他打聽'}
          </button>
        </div>
      )}

      {/* BOTTOM-LEFT: Picture-in-Picture Live Curved Road Route Mini-Map (only needed when Street View covers the main map!) */}
      {showStreetView && (
        <MiniRouteMap
          roadPoints={roadPoints}
          currentPos={[liveLat, liveLng]}
          progressRatio={overallRatio}
          destName={destNode?.name || '目的地'}
        />
      )}

      {/* BOTTOM: Smooth Live Route Timeline Progress Bar */}
      <div
        style={{
          marginTop: 'auto',
          position: 'relative',
          zIndex: 20,
          padding: '14px 20px 18px',
          background: showStreetView
            ? 'linear-gradient(to top, rgba(7, 11, 20, 0.96) 0%, rgba(7, 11, 20, 0.72) 70%, transparent 100%)'
            : 'linear-gradient(to top, rgba(7, 11, 20, 0.94) 0%, rgba(7, 11, 20, 0.78) 78%, transparent 100%)',
          pointerEvents: 'auto',
        }}
      >
        <div style={{ maxWidth: 880, margin: '0 auto' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#93c5fd' }}>
              <Navigation size={14} /> 目的地：{destNode?.name}（全程 {metrics.totalDistanceKm.toFixed(1)} km）
            </span>
            <span style={{ color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
              {progressPercent}%｜{showStreetView ? `街景階段 ${segIndex + 1}-${stageIndex + 1}` : '地圖即時軌跡'}
            </span>
          </div>

          <div
            style={{
              height: 7,
              borderRadius: 999,
              background: 'rgba(148,163,184,0.28)',
              overflow: 'hidden',
              marginBottom: 10,
            }}
          >
            <div
              style={{
                width: `${progressPercent}%`,
                height: '100%',
                background: `linear-gradient(90deg, #3b82f6, ${transport.accentColor})`,
                transition: 'width 80ms linear',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
            {path.map((nodeId, idx) => {
              const node = MAP_NODE_MAP[nodeId];
              const passed = idx < segIndex || (idx === segIndex && stageIndex >= 2);
              const isCurrent = idx === segIndex;
              return (
                <div
                  key={`${nodeId}-${idx}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    background: isCurrent
                      ? transport.accentColor
                      : passed
                      ? 'rgba(22, 163, 74, 0.3)'
                      : 'rgba(30, 41, 59, 0.8)',
                    border: `1px solid ${
                      isCurrent ? '#fff' : passed ? '#4ade80' : 'rgba(148,163,184,0.25)'
                    }`,
                    color: '#fff',
                  }}
                >
                  <span>{isCurrent ? transport.icon : passed ? '✓' : '○'}</span>
                  <span>{node?.name.split('・')[0] || nodeId}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
