import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Compass,
  Gift,
  Map as MapIcon,
  Radio,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import { FORT_MAP, FORT_SITES } from '../data/forts';
import { MAP_NODES, NPC_MAP } from '../data/routesAndNpcs';
import { SOUVENIR_STORE_MAP } from '../data/souvenirs';
import { STREET_VIEW_MAP } from '../data/streetViews';
import { TOOL_MAP } from '../data/tools';
import { GameSaveState, MissionStep, SceneHotspot, ToolId } from '../types/game';
import { sound } from '../utils/sound';
import { ExplorerStatusBar } from './ExplorerStatusBar';
import { RealGoogleStreetView } from './RealGoogleStreetView';

interface StreetViewModalProps {
  sceneId: string;
  gameState: GameSaveState;
  onCloseToMap: () => void;
  onChangeScene: (nextSceneId: string) => void;
  onSelectActiveTool: (toolId: ToolId) => void;
  onCompleteStep: (fortId: string, stepId: string) => void;
  onStartCannonShooting: (fortId: string) => void;
  onTalkToNpc: (npcId: string) => void;
  onOpenToolBelt: () => void;
  onOpenNotebook: () => void;
  onOpenSouvenirShop: (storeId?: string) => void;
  onOpenMyVouchers: () => void;
}

function normalizeBearing(deg: number): number {
  return ((Math.round(deg) % 360) + 360) % 360;
}

function bearingDiff(a: number, b: number): number {
  const diff = Math.abs(normalizeBearing(a) - normalizeBearing(b));
  return Math.min(diff, 360 - diff);
}

function getCardinalLabel(deg: number): string {
  const dirs = ['北 N', '東北 NE', '東 E', '東南 SE', '南 S', '西南 SW', '西 W', '西北 NW'];
  return dirs[Math.round(normalizeBearing(deg) / 45) % 8];
}

export const StreetViewModal: React.FC<StreetViewModalProps> = ({
  sceneId,
  gameState,
  onCloseToMap,
  onChangeScene,
  onSelectActiveTool,
  onCompleteStep,
  onStartCannonShooting,
  onTalkToNpc,
  onOpenToolBelt,
  onOpenNotebook,
  onOpenSouvenirShop,
  onOpenMyVouchers,
}) => {
  const scene = STREET_VIEW_MAP[sceneId];
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [panRatio, setPanRatio] = useState(0.5);
  const [isDragging, setIsDragging] = useState(false);
  const [realGsvHeading, setRealGsvHeading] = useState<number | null>(null);
  const [realGsvStatus, setRealGsvStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const isRoadScene = sceneId.startsWith('sv_road_') || sceneId.startsWith('sv_store_');
  const [preferRealGsv, setPreferRealGsv] = useState(isRoadScene);
  const dragStartX = useRef(0);
  const dragStartPan = useRef(0.5);
  const [cursorPos, setCursorPos] = useState({ x: 50, y: 50 });

  const [feedback, setFeedback] = useState<{ text: string; tone: 'info' | 'warn' | 'success' } | null>(null);
  const [flashActive, setFlashActive] = useState(false);
  const [scanningText, setScanningText] = useState<string | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<{
    fortId: string;
    step: MissionStep;
    wrongAttempt: boolean;
  } | null>(null);

  useEffect(() => {
    if (!scene) return;
    setPanRatio((((scene.initialYaw % 360) + 360) % 360) / 360);
    setPreferRealGsv(sceneId.startsWith('sv_road_') || sceneId.startsWith('sv_store_'));
    setRealGsvStatus('loading');
    setFeedback(null);
    setActiveQuiz(null);
  }, [sceneId, scene]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setPanRatio((p) => Math.max(0.05, p - 0.04));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setPanRatio((p) => Math.min(0.95, p + 0.04));
      } else if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        const tool = gameState.equippedTools[idx];
        if (tool) {
          sound.playClick();
          onSelectActiveTool(tool);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.equippedTools, onSelectActiveTool]);

  const currentFort = useMemo(() => {
    return FORT_SITES.find((f) => f.entrySceneId === sceneId || f.steps.some((s) => s.sceneId === sceneId)) || null;
  }, [sceneId]);

  const currentSouvenirStore = useMemo(() => {
    const node = MAP_NODES.find((n) => n.streetViewSceneId === sceneId && n.souvenirStoreId);
    return node?.souvenirStoreId ? SOUVENIR_STORE_MAP[node.souvenirStoreId] : null;
  }, [sceneId]);

  if (!scene) return null;

  const hasApiKey = Boolean(gameState.googleMapsApiKey.trim());
  const useRealGsv = hasApiKey && preferRealGsv && realGsvStatus === 'ready';
  const currentBearing = useRealGsv && realGsvHeading !== null ? normalizeBearing(realGsvHeading) : normalizeBearing(panRatio * 360);
  const activeTool = gameState.activeTool;

  const showToast = (text: string, tone: 'info' | 'warn' | 'success' = 'info') => {
    setFeedback({ text, tone });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const handleHotspotClick = (hs: SceneHotspot) => {
    if (hs.id.startsWith('hs_store_redeem_') && currentSouvenirStore) {
      sound.playClick();
      onOpenSouvenirShop(currentSouvenirStore.id);
      return;
    }

    if (hs.kind === 'npc' && hs.npcId) {
      sound.playClick();
      onTalkToNpc(hs.npcId);
      return;
    }

    if (hs.kind === 'inspect' && hs.inspectText) {
      sound.playClick();
      showToast(hs.inspectText, 'info');
      return;
    }

    if (hs.kind === 'mission' && hs.missionStepId && currentFort) {
      const step = currentFort.steps.find((s) => s.id === hs.missionStepId);
      if (!step) return;

      if (gameState.completedStepIds.includes(step.id)) {
        sound.playClick();
        showToast(`✅ 「${step.title}」已完成導覽紀錄！`, 'success');
        return;
      }

      const reqTool = TOOL_MAP[step.requiredTool];
      if (!gameState.equippedTools.includes(step.requiredTool)) {
        sound.playError();
        showToast(
          `需要【${reqTool.icon} ${reqTool.name}】！請點右上角「裝備整備」攜帶後再勘查。`,
          'warn'
        );
        return;
      }
      if (activeTool !== step.requiredTool) {
        sound.playError();
        showToast(`請先在下方裝備欄切換至【${reqTool.icon} ${reqTool.name}】再點擊此導覽點！`, 'warn');
        return;
      }

      if (step.targetBearing !== undefined && bearingDiff(currentBearing, step.targetBearing) > 35) {
        sound.playError();
        showToast(
          `羅盤方位尚未對準！目前 ${currentBearing}°，請左右拖曳畫面對準約 ${step.targetBearing}° 附近！`,
          'warn'
        );
        return;
      }

      // Play tool effect
      sound.playToolSound(step.requiredTool);
      if (step.requiredTool === 'uv_camera') {
        setFlashActive(true);
        window.setTimeout(() => setFlashActive(false), 320);
      } else if (step.requiredTool === 'rangefinder' || step.requiredTool === 'field_radio') {
        setScanningText(`${reqTool.icon} 正在執行：${step.title}...`);
        window.setTimeout(() => setScanningText(null), 900);
      }

      if (step.quiz) {
        setActiveQuiz({ fortId: currentFort.id, step, wrongAttempt: false });
      } else {
        sound.playClueUnlock();
        onCompleteStep(currentFort.id, step.id);
        showToast(`🎉 完成導覽紀錄「${step.title}」！獲得 +30 文化導覽積分！`, 'success');
      }
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2100,
        background: '#bae6fd',
        overflow: 'hidden',
        userSelect: 'none',
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setCursorPos({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
        if (isDragging && !useRealGsv) {
          const dx = e.clientX - dragStartX.current;
          const next = Math.max(0.02, Math.min(0.98, dragStartPan.current - dx / (rect.width * 1.3)));
          setPanRatio(next);
        }
      }}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        setIsDragging(true);
        dragStartX.current = e.clientX;
        dragStartPan.current = panRatio;
      }}
      onMouseUp={() => setIsDragging(false)}
      onMouseLeave={() => setIsDragging(false)}
    >
      {/* Real Google Street View if API key provided */}
      {hasApiKey && preferRealGsv && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 3,
            opacity: realGsvStatus === 'ready' ? 1 : 0,
          }}
        >
          <RealGoogleStreetView
            apiKey={gameState.googleMapsApiKey}
            lat={scene.coords[0]}
            lng={scene.coords[1]}
            heading={scene.initialYaw}
            interactive
            onHeadingChange={setRealGsvHeading}
            onStatusChange={(st) => setRealGsvStatus(st)}
          />
        </div>
      )}

      {/* Bright Daytime Panoramic Simulated Backdrop */}
      {!useRealGsv && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            cursor: isDragging ? 'grabbing' : 'grab',
          }}
        >
          <img
            src={scene.imageUrl}
            alt={scene.title}
            draggable={false}
            style={{
              width: '124%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center center',
              transform: `translateX(${-panRatio * 19}%)`,
              transition: isDragging ? 'none' : 'transform 0.12s ease-out',
              filter: 'brightness(1.03) saturate(1.06) contrast(1.02)',
            }}
          />
        </div>
      )}

      {/* Bright Daytime Tool Cursor Lens (no darkening!) */}
      {(activeTool === 'flashlight' || activeTool === 'uv_camera') && (
        <div
          style={{
            position: 'absolute',
            left: `${cursorPos.x}%`,
            top: `${cursorPos.y}%`,
            transform: 'translate(-50%, -50%)',
            width: 170,
            height: 170,
            borderRadius: '50%',
            zIndex: 12,
            pointerEvents: 'none',
            border:
              activeTool === 'uv_camera'
                ? '2px dashed rgba(192, 132, 252, 0.85)'
                : '2px solid rgba(253, 224, 71, 0.8)',
            background:
              activeTool === 'uv_camera'
                ? 'radial-gradient(circle, rgba(168, 85, 247, 0.18) 0%, transparent 72%)'
                : 'radial-gradient(circle, rgba(254, 249, 195, 0.28) 0%, transparent 72%)',
          }}
        />
      )}

      {/* UV Flash */}
      {flashActive && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 60,
            background: 'rgba(255, 255, 255, 0.5)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Interactive Hotspots (always bright & clear in daylight) */}
      {scene.hotspots.map((hs) => {
        const done = Boolean(hs.missionStepId && gameState.completedStepIds.includes(hs.missionStepId));
        const hiddenByBearing =
          hs.targetBearing !== undefined && !done && bearingDiff(currentBearing, hs.targetBearing) > 50;
        const shiftedX = hs.xPercent + (0.5 - panRatio) * 55;
        if (shiftedX < 4 || shiftedX > 96) return null;

        return (
          <button
            key={hs.id}
            className="hotspot-beacon"
            onClick={() => handleHotspotClick(hs)}
            style={{
              left: `${shiftedX}%`,
              top: `${hs.yPercent}%`,
              opacity: hiddenByBearing ? 0.5 : 1,
            }}
          >
            <div
              className={`hotspot-ring ${
                done ? 'done' : hs.kind === 'mission' ? 'mission' : hs.kind === 'npc' ? 'npc' : 'inspect'
              }`}
            >
              {done ? <CheckCircle2 size={15} /> : hs.requiredTool ? <span>{TOOL_MAP[hs.requiredTool].icon}</span> : null}
              <span>{done ? `✓ ${hs.label}` : hs.label}</span>
            </div>
          </button>
        );
      })}

      {/* TOP BAR */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          right: 14,
          zIndex: 30,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            background: 'rgba(10, 16, 28, 0.9)',
            border: '1px solid rgba(148,163,184,0.32)',
            borderRadius: 16,
            padding: '10px 14px',
            backdropFilter: 'blur(10px)',
            maxWidth: 'min(480px, 100%)',
            pointerEvents: 'auto',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                sound.playClick();
                onCloseToMap();
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 11px',
                borderRadius: 999,
                background: '#1a73e8',
                color: '#fff',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              <MapIcon size={13} /> 返回軍事地圖
            </button>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontFamily: 'var(--font-mono)',
                color: '#93c5fd',
                background: 'rgba(30, 58, 138, 0.45)',
                padding: '3px 9px',
                borderRadius: 999,
              }}
            >
              <Compass size={12} /> 方位 {currentBearing}° ({getCardinalLabel(currentBearing)})
            </span>
          </div>
          <div style={{ fontSize: 16, fontWeight: 900, color: '#fff' }}>{scene.title}</div>
          <div style={{ fontSize: 11, color: '#fde68a', marginTop: 2 }}>{scene.addressLabel}</div>
          <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4, lineHeight: 1.45 }}>{scene.description}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, pointerEvents: 'auto' }}>
          <ExplorerStatusBar
            gameState={gameState}
            compact
            onOpenSouvenirExchange={() => onOpenSouvenirShop(currentSouvenirStore?.id)}
            onOpenMyVouchers={onOpenMyVouchers}
            onQuickStartShooting={currentFort ? () => onStartCannonShooting(currentFort.id) : undefined}
          />
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                sound.playClick();
                onOpenToolBelt();
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '7px 12px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.9)',
                border: '1px solid rgba(148,163,184,0.35)',
                color: '#fff',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              <Wrench size={13} color="#f59e0b" /> 裝備整備
            </button>
            <button
              onClick={() => {
                sound.playClick();
                onOpenNotebook();
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '7px 12px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.9)',
                border: '1px solid rgba(59,130,246,0.45)',
                color: '#fff',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              <BookOpen size={13} color="#60a5fa" /> 軍事手札
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Toast */}
      {(feedback || scanningText) && (
        <div
          style={{
            position: 'absolute',
            top: 132,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 45,
            maxWidth: 'min(620px, 92vw)',
            padding: '11px 18px',
            borderRadius: 14,
            background:
              feedback?.tone === 'success'
                ? 'rgba(20, 83, 45, 0.95)'
                : feedback?.tone === 'warn'
                ? 'rgba(154, 52, 18, 0.95)'
                : 'rgba(15, 23, 42, 0.95)',
            border: `1.5px solid ${
              feedback?.tone === 'success' ? '#4ade80' : feedback?.tone === 'warn' ? '#fb923c' : '#60a5fa'
            }`,
            color: '#fff',
            fontSize: 13,
            fontWeight: 700,
            lineHeight: 1.6,
            whiteSpace: 'pre-line',
            boxShadow: '0 12px 32px rgba(0,0,0,0.55)',
          }}
        >
          {scanningText ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Radio size={15} color="#38bdf8" /> {scanningText}
            </span>
          ) : (
            feedback?.text
          )}
        </div>
      )}

      {/* Ground Navigation Arrows + Quick Fort Shooting / Store Voucher CTA */}
      <div
        style={{
          position: 'absolute',
          bottom: 84,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 30,
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          justifyContent: 'center',
          maxWidth: '94vw',
        }}
      >
        {currentFort && (
          <button
            onClick={() => {
              sound.playClick();
              onStartCannonShooting(currentFort.id);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '10px 18px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #dc2626, #ea580c)',
              border: '2px solid #fde047',
              color: '#fff',
              fontSize: 13,
              fontWeight: 900,
              boxShadow: '0 6px 22px rgba(220, 38, 38, 0.5)',
            }}
          >
            <Target size={16} /> 開始【{currentFort.shortName}】砲台射擊比賽（賺伴手禮積分！）
          </button>
        )}

        {currentSouvenirStore && (
          <button
            onClick={() => {
              sound.playClick();
              onOpenSouvenirShop(currentSouvenirStore.id);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '10px 18px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #ec4899, #f97316)',
              border: '2px solid #fef08a',
              color: '#fff',
              fontSize: 13,
              fontWeight: 900,
              boxShadow: '0 6px 22px rgba(236, 72, 153, 0.5)',
            }}
          >
            <Gift size={16} /> 兌換／核銷【{currentSouvenirStore.shortName}】折扣券
          </button>
        )}

        {scene.navArrows.map((arrow) => (
          <button
            key={arrow.targetSceneId + arrow.label}
            className="sv-chevron-btn"
            onClick={() => {
              sound.playClick();
              onChangeScene(arrow.targetSceneId);
            }}
          >
            {arrow.direction === 'forward' && <ArrowUp size={15} />}
            {arrow.direction === 'back' && <ArrowDown size={15} />}
            {arrow.direction === 'left' && <ArrowLeft size={15} />}
            {arrow.direction === 'right' && <ArrowRight size={15} />}
            <span>{arrow.label}</span>
          </button>
        ))}
      </div>

      {/* Bottom Tool Hotbar OR Souvenir Store 360° Controls */}
      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 14px',
          borderRadius: 999,
          background: 'rgba(10, 16, 28, 0.92)',
          border: '1px solid rgba(148,163,184,0.3)',
          backdropFilter: 'blur(10px)',
          maxWidth: '94vw',
          overflowX: 'auto',
        }}
      >
        <button
          onClick={() => {
            sound.playClick();
            setPanRatio((p) => (p - 0.14 + 1) % 1);
          }}
          style={{
            padding: '6px 11px',
            borderRadius: 999,
            background: 'rgba(30, 41, 59, 0.9)',
            border: '1px solid rgba(148,163,184,0.35)',
            color: '#fff',
            fontSize: 12,
            fontWeight: 800,
            whiteSpace: 'nowrap',
          }}
        >
          ◀ 左轉 360°
        </button>

        {currentSouvenirStore ? (
          <>
            <button
              onClick={() => {
                sound.playClick();
                onOpenSouvenirShop(currentSouvenirStore.id);
              }}
              style={{
                padding: '6px 13px',
                borderRadius: 999,
                background: 'linear-gradient(135deg, #ec4899, #f97316)',
                color: '#fff',
                fontSize: 12,
                fontWeight: 900,
                whiteSpace: 'nowrap',
              }}
            >
              🎁 兌換本店折扣券
            </button>
            <button
              onClick={() => {
                sound.playClick();
                onOpenMyVouchers();
              }}
              style={{
                padding: '6px 13px',
                borderRadius: 999,
                background: '#16a34a',
                color: '#fff',
                fontSize: 12,
                fontWeight: 900,
                whiteSpace: 'nowrap',
              }}
            >
              🏪 實體店出示核銷
            </button>
            <a
              href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${currentSouvenirStore.coords[0]},${currentSouvenirStore.coords[1]}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                background: '#1a73e8',
                color: '#fff',
                fontSize: 12,
                fontWeight: 800,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              🌐 Google 真實 360° 街景 ↗
            </a>
          </>
        ) : (
          <>
            <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 800, whiteSpace: 'nowrap' }}>導覽工具：</span>
            {gameState.equippedTools.map((toolId, idx) => {
              const tool = TOOL_MAP[toolId];
              if (!tool) return null;
              const active = activeTool === toolId;
              return (
                <button
                  key={toolId}
                  onClick={() => {
                    sound.playClick();
                    onSelectActiveTool(toolId);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 999,
                    background: active ? tool.color : 'rgba(30, 41, 59, 0.85)',
                    border: active ? '2px solid #fff' : '1px solid rgba(148,163,184,0.28)',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span>{tool.icon}</span>
                  <span>
                    {idx + 1}. {tool.shortName}
                  </span>
                </button>
              );
            })}
          </>
        )}

        <button
          onClick={() => {
            sound.playClick();
            setPanRatio((p) => (p + 0.14) % 1);
          }}
          style={{
            padding: '6px 11px',
            borderRadius: 999,
            background: 'rgba(30, 41, 59, 0.9)',
            border: '1px solid rgba(148,163,184,0.35)',
            color: '#fff',
            fontSize: 12,
            fontWeight: 800,
            whiteSpace: 'nowrap',
          }}
        >
          右轉 360° ▶
        </button>
      </div>

      {/* Quiz Deduction Modal */}
      {activeQuiz && activeQuiz.step.quiz && (
        <div className="modal-backdrop" style={{ zIndex: 80 }}>
          <div className="panel-card" style={{ width: 'min(520px, 100%)', padding: 24, border: '2px solid #f59e0b' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fbbf24', fontSize: 12, fontWeight: 900, marginBottom: 8 }}>
              <Sparkles size={15} /> 軍事文化導覽隨堂考證
            </div>
            <h3 style={{ fontSize: 17, fontWeight: 900, marginBottom: 12, lineHeight: 1.55 }}>
              {activeQuiz.step.quiz.question}
            </h3>
            {activeQuiz.wrongAttempt && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: 'rgba(234, 88, 12, 0.22)',
                  border: '1px solid #fb923c',
                  color: '#fed7aa',
                  fontSize: 12,
                  marginBottom: 12,
                }}
              >
                💡 小提示：{activeQuiz.step.quiz.hintText}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeQuiz.step.quiz.options.map((opt, idx) => (
                <button
                  key={opt}
                  onClick={() => {
                    if (idx === activeQuiz.step.quiz!.correctIndex) {
                      sound.playClueUnlock();
                      onCompleteStep(activeQuiz.fortId, activeQuiz.step.id);
                      showToast(`🎉 ${activeQuiz.step.quiz!.successText}（獲得 +30 積分！）`, 'success');
                      setActiveQuiz(null);
                    } else {
                      sound.playError();
                      setActiveQuiz((curr) => (curr ? { ...curr, wrongAttempt: true } : null));
                    }
                  }}
                  style={{
                    padding: '11px 14px',
                    borderRadius: 12,
                    textAlign: 'left',
                    background: 'rgba(30, 41, 59, 0.85)',
                    border: '1.5px solid rgba(148,163,184,0.32)',
                    color: '#f8fafc',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
