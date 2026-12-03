import React, { useEffect, useRef, useState } from 'react';
import { ApiKeyModal } from './components/ApiKeyModal';
import { AudioManagerModal } from './components/AudioManagerModal';
import { CannonShootingModal } from './components/CannonShootingModal';
import { ClueNotebook } from './components/ClueNotebook';
import { FoldingMapModal } from './components/FoldingMapModal';
import { FortCompleteModal } from './components/FortCompleteModal';
import { MapView } from './components/MapView';
import { NpcDialogModal } from './components/NpcDialogModal';
import { SouvenirVoucherModal } from './components/SouvenirVoucherModal';
import { StartScreen } from './components/StartScreen';
import { StreetViewModal } from './components/StreetViewModal';
import { ToolBeltModal } from './components/ToolBeltModal';
import { TransitStreetViewOverlay } from './components/TransitStreetViewOverlay';
import { BgmZoneId } from './data/bgmTracks';
import {
  RouteTimeMetrics,
  calculateRouteTimeMetrics,
  calculateTransportFare,
} from './data/economy';
import { FORT_MAP } from './data/forts';
import { MAP_NODES, MAP_NODE_MAP, NPC_MAP, findShortestPath } from './data/routesAndNpcs';
import {
  AMMO_MAP,
  SOUVENIR_STORE_MAP,
  generateVoucherCode,
} from './data/souvenirs';
import {
  AmmoUpgradeId,
  GameSaveState,
  ToolId,
  TransportMode,
  VoucherTier,
} from './types/game';
import { fetchRealRoadRoute } from './utils/roadRouting';
import { sound } from './utils/sound';
import { clearGameState, createInitialGameState, loadGameState, saveGameState } from './utils/storage';

interface ActiveTransitState {
  mode: TransportMode;
  path: string[];
  roadPoints: Array<[number, number]>;
  metrics: RouteTimeMetrics;
  totalFare: number;
}

export function App() {
  const [gameState, setGameState] = useState<GameSaveState>(() => loadGameState());
  const [showStartScreen, setShowStartScreen] = useState(true);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('node_fort_ershawan');
  const [activeStreetViewSceneId, setActiveStreetViewSceneId] = useState<string | null>(null);
  const [activeShootingFortId, setActiveShootingFortId] = useState<string | null>(null);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);

  const [showToolBelt, setShowToolBelt] = useState(false);
  const [showNotebook, setShowNotebook] = useState(false);
  const [souvenirModalState, setSouvenirModalState] = useState<{
    open: boolean;
    tab: 'exchange' | 'my_vouchers' | 'stores';
    storeId: string | null;
  }>({ open: false, tab: 'exchange', storeId: null });
  const [showFoldingMap, setShowFoldingMap] = useState(false);
  const [showAudioManager, setShowAudioManager] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [celebratingFortId, setCelebratingFortId] = useState<string | null>(null);

  const [activeTransit, setActiveTransit] = useState<ActiveTransitState | null>(null);
  const [showTransitStreetView, setShowTransitStreetView] = useState<boolean>(true);
  const [transitLivePos, setTransitLivePos] = useState<[number, number] | null>(null);
  const [transitProgressRatio, setTransitProgressRatio] = useState<number>(0);
  const [roadsideEncounters, setRoadsideEncounters] = useState<Array<{ npcId: string; nodeName: string }>>([]);
  const talkedNpcIdsRef = useRef<string[]>(gameState.talkedNpcIds);
  talkedNpcIdsRef.current = gameState.talkedNpcIds;

  useEffect(() => {
    sound.setEnabled(gameState.soundEnabled);
    saveGameState(gameState);
  }, [gameState]);

  // Adaptive BGM by current scene
  useEffect(() => {
    let nextZone: BgmZoneId = 'map';
    if (showStartScreen) {
      nextZone = 'title';
    } else if (activeShootingFortId) {
      nextZone = 'mine_3d';
    } else if (activeTransit) {
      nextZone =
        activeTransit.mode === 'walk'
          ? 'transit_walk'
          : activeTransit.mode === 'bus'
          ? 'transit_bus'
          : 'transit_taxi';
    } else if (souvenirModalState.open) {
      nextZone = 'trading_post';
    } else if (activeNpcId) {
      nextZone = 'npc_dialog';
    } else if (activeStreetViewSceneId) {
      nextZone = activeStreetViewSceneId.startsWith('sv_road_') ? 'map' : 'streetview_mine';
    }
    sound.playZoneBgm(nextZone);
  }, [
    showStartScreen,
    activeShootingFortId,
    activeTransit?.mode,
    Boolean(activeTransit),
    souvenirModalState.open,
    activeNpcId,
    activeStreetViewSceneId,
  ]);

  const hasSavedProgress =
    gameState.completedStepIds.length > 0 ||
    gameState.lifetimePoints > 0 ||
    gameState.vouchers.length > 0 ||
    gameState.visitedNodeIds.length > 1;

  const handleStartGame = () => {
    sound.playClick();
    setShowStartScreen(false);
  };

  const handleResetAndStart = () => {
    sound.playClick();
    clearGameState();
    const fresh = createInitialGameState();
    setGameState(fresh);
    setSelectedNodeId('node_fort_ershawan');
    setShowStartScreen(false);
  };

  const recordEncounterForNode = (nodeId: string) => {
    const node = MAP_NODE_MAP[nodeId];
    if (!node || node.npcIds.length === 0) return;
    const untalkedList = node.npcIds.filter((id) => !talkedNpcIdsRef.current.includes(id));
    if (untalkedList.length === 0) return;
    setRoadsideEncounters((prev) => {
      const existing = new Set(prev.map((e) => e.npcId));
      const additions = untalkedList
        .filter((id) => !existing.has(id))
        .map((npcId) => ({ npcId, nodeName: node.name }));
      return [...prev, ...additions];
    });
  };

  const isStartingTransitRef = useRef(false);

  const handleNavigateToNode = async (targetNodeId: string, mode: TransportMode) => {
    if (activeTransit || isStartingTransitRef.current || targetNodeId === gameState.currentNodeId) return;
    const path = findShortestPath(gameState.currentNodeId, targetNodeId);
    if (path.length < 2) return;

    const segments = path.length - 1;
    const fare = calculateTransportFare(mode, segments);
    if (gameState.money < fare) return;

    const coordsList = path
      .map((id) => MAP_NODE_MAP[id]?.coords)
      .filter((c): c is [number, number] => Boolean(c));

    isStartingTransitRef.current = true;
    let resolvedRoadPoints: Array<[number, number]> = coordsList;
    try {
      const realRoute = await Promise.race([
        fetchRealRoadRoute(coordsList, mode, gameState.googleMapsApiKey),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 4000)),
      ]);
      if (realRoute && realRoute.points.length >= 2) {
        resolvedRoadPoints = realRoute.points;
      }
    } catch {
      resolvedRoadPoints = coordsList;
    } finally {
      isStartingTransitRef.current = false;
    }

    const metrics = calculateRouteTimeMetrics(coordsList, mode);

    setGameState((prev) => ({
      ...prev,
      money: Math.max(0, prev.money - fare),
      preferredTransport: mode,
    }));

    setRoadsideEncounters([]);
    setTransitLivePos(resolvedRoadPoints[0] || null);
    setTransitProgressRatio(0);
    setActiveTransit({
      mode,
      path,
      roadPoints: resolvedRoadPoints,
      metrics,
      totalFare: fare,
    });
    sound.playVehicleStep(mode);
  };

  const handleReachTransitNode = (nodeId: string) => {
    setGameState((prev) => ({
      ...prev,
      currentNodeId: nodeId,
      visitedNodeIds: prev.visitedNodeIds.includes(nodeId)
        ? prev.visitedNodeIds
        : [...prev.visitedNodeIds, nodeId],
    }));
    recordEncounterForNode(nodeId);
  };

  const handleArriveTransitDestination = () => {
    if (!activeTransit) return;
    const destId = activeTransit.path[activeTransit.path.length - 1];
    activeTransit.path.slice(1).forEach((id) => recordEncounterForNode(id));
    setGameState((prev) => {
      const visitedSet = new Set(prev.visitedNodeIds);
      activeTransit.path.forEach((id) => visitedSet.add(id));
      return {
        ...prev,
        currentNodeId: destId,
        visitedNodeIds: Array.from(visitedSet),
      };
    });
    setActiveTransit(null);
    setTransitLivePos(null);
    setTransitProgressRatio(0);
    setSelectedNodeId(destId);
  };

  const handleStopTransitForNpc = (npcId: string, stopNodeId: string) => {
    setActiveTransit(null);
    setTransitLivePos(null);
    setTransitProgressRatio(0);
    setGameState((prev) => ({
      ...prev,
      currentNodeId: stopNodeId,
      visitedNodeIds: prev.visitedNodeIds.includes(stopNodeId)
        ? prev.visitedNodeIds
        : [...prev.visitedNodeIds, stopNodeId],
    }));
    setSelectedNodeId(stopNodeId);
    handleTalkToNpc(npcId);
  };

  const handleSkipTransit = () => {
    handleArriveTransitDestination();
  };

  const handleEnterStreetView = (sceneId: string, nodeId?: string) => {
    if (nodeId) {
      setGameState((prev) => ({
        ...prev,
        currentNodeId: nodeId,
        visitedNodeIds: prev.visitedNodeIds.includes(nodeId)
          ? prev.visitedNodeIds
          : [...prev.visitedNodeIds, nodeId],
      }));
    }
    setActiveStreetViewSceneId(sceneId);
  };

  const handleChangeStreetViewScene = (nextSceneId: string) => {
    setActiveStreetViewSceneId(nextSceneId);
    const linkedNode = MAP_NODES.find((n) => n.streetViewSceneId === nextSceneId);
    if (linkedNode) {
      setGameState((prev) => ({
        ...prev,
        currentNodeId: linkedNode.id,
        visitedNodeIds: prev.visitedNodeIds.includes(linkedNode.id)
          ? prev.visitedNodeIds
          : [...prev.visitedNodeIds, linkedNode.id],
      }));
      setSelectedNodeId(linkedNode.id);
    }
  };

  // Cannon Shooting Match Results -> Award Score Points!
  const handleCannonMatchComplete = (result: {
    fortId: string;
    pointsEarned: number;
    shotsFired: number;
    targetsHit: number;
    maxCombo: number;
  }) => {
    setGameState((prev) => ({
      ...prev,
      scorePoints: prev.scorePoints + result.pointsEarned,
      lifetimePoints: prev.lifetimePoints + result.pointsEarned,
      fortBestScores: {
        ...prev.fortBestScores,
        [result.fortId]: Math.max(prev.fortBestScores[result.fortId] || 0, result.pointsEarned),
      },
      totalShotsFired: prev.totalShotsFired + result.shotsFired,
      totalTargetsHit: prev.totalTargetsHit + result.targetsHit,
      bestCombo: Math.max(prev.bestCombo, result.maxCombo),
      gamesPlayed: prev.gamesPlayed + 1,
    }));
  };

  const handleUnlockAmmo = (ammoId: AmmoUpgradeId) => {
    const def = AMMO_MAP[ammoId];
    if (!def) return;
    setGameState((prev) => {
      if (prev.unlockedAmmo.includes(ammoId) || prev.scorePoints < def.costPoints) return prev;
      return {
        ...prev,
        scorePoints: prev.scorePoints - def.costPoints,
        unlockedAmmo: [...prev.unlockedAmmo, ammoId],
        equippedAmmo: ammoId,
      };
    });
  };

  // Souvenir Voucher Exchange & Physical Store Redemption
  const handleExchangeVoucher = (storeId: string, tier: VoucherTier) => {
    const store = SOUVENIR_STORE_MAP[storeId];
    if (!store) return;
    setGameState((prev) => {
      if (prev.scorePoints < tier.pointsCost) return prev;
      const now = Date.now();
      const newVoucher = {
        id: `voucher_${now}_${Math.random().toString(36).slice(2, 6)}`,
        code: generateVoucherCode(store.rank),
        storeId: store.id,
        storeName: store.name,
        storeAddress: store.address,
        storeEmoji: store.emoji,
        tierId: tier.id,
        tierName: tier.name,
        discountLabel: tier.discountLabel,
        minSpendText: tier.minSpendText,
        pointsSpent: tier.pointsCost,
        issuedAt: now,
        expiresAt: now + 30 * 24 * 60 * 60 * 1000,
        redeemedInStore: false,
      };
      return {
        ...prev,
        scorePoints: prev.scorePoints - tier.pointsCost,
        vouchers: [newVoucher, ...prev.vouchers],
      };
    });
  };

  const handleRedeemVoucherInStore = (voucherId: string) => {
    setGameState((prev) => ({
      ...prev,
      vouchers: prev.vouchers.map((v) =>
        v.id === voucherId ? { ...v, redeemedInStore: true, redeemedAt: Date.now() } : v
      ),
    }));
  };

  const handleToggleTool = (toolId: ToolId) => {
    setGameState((prev) => {
      const exists = prev.equippedTools.includes(toolId);
      if (exists) {
        if (prev.equippedTools.length <= 1) return prev;
        const nextTools = prev.equippedTools.filter((id) => id !== toolId);
        return {
          ...prev,
          equippedTools: nextTools,
          activeTool: prev.activeTool === toolId ? nextTools[0] : prev.activeTool,
        };
      }
      if (prev.equippedTools.length >= prev.maxToolSlots) {
        const nextTools = [...prev.equippedTools.slice(1), toolId];
        return { ...prev, equippedTools: nextTools, activeTool: toolId };
      }
      return { ...prev, equippedTools: [...prev.equippedTools, toolId], activeTool: toolId };
    });
  };

  const handleToggleMaxSlots = () => {
    setGameState((prev) => {
      const nextMax = prev.maxToolSlots === 6 ? 3 : 6;
      const nextTools: ToolId[] =
        nextMax === 6
          ? ['flashlight', 'rangefinder', 'masonry_kit', 'compass', 'uv_camera', 'field_radio']
          : prev.equippedTools.slice(0, 3);
      return {
        ...prev,
        maxToolSlots: nextMax,
        equippedTools: nextTools,
        activeTool: nextTools.includes(prev.activeTool || 'compass') ? prev.activeTool : nextTools[0],
      };
    });
  };

  const handleTalkToNpc = (npcId: string) => {
    setRoadsideEncounters((prev) => prev.filter((e) => e.npcId !== npcId));
    setActiveNpcId(npcId);
    setGameState((prev) => ({
      ...prev,
      talkedNpcIds: prev.talkedNpcIds.includes(npcId) ? prev.talkedNpcIds : [...prev.talkedNpcIds, npcId],
    }));
  };

  const handleUnlockClue = (clueId: string) => {
    setGameState((prev) => ({
      ...prev,
      unlockedClueIds: prev.unlockedClueIds.includes(clueId)
        ? prev.unlockedClueIds
        : [...prev.unlockedClueIds, clueId],
    }));
  };

  const handleCompleteStep = (fortId: string, stepId: string) => {
    const fort = FORT_MAP[fortId];
    if (!fort) return;
    setGameState((prev) => {
      const alreadyDone = prev.completedStepIds.includes(stepId);
      const nextSteps = alreadyDone ? prev.completedStepIds : [...prev.completedStepIds, stepId];
      const allDone = fort.steps.every((s) => nextSteps.includes(s.id));
      const newlyCompletedFort = allDone && !prev.completedFortIds.includes(fortId);

      const bonusPoints = (alreadyDone ? 0 : 30) + (newlyCompletedFort ? 80 : 0);

      if (newlyCompletedFort) {
        sound.playMissionComplete();
        window.setTimeout(() => setCelebratingFortId(fortId), 420);
      }

      return {
        ...prev,
        scorePoints: prev.scorePoints + bonusPoints,
        lifetimePoints: prev.lifetimePoints + bonusPoints,
        completedStepIds: nextSteps,
        completedFortIds: newlyCompletedFort ? [...prev.completedFortIds, fortId] : prev.completedFortIds,
        collectedRelicFortIds: newlyCompletedFort
          ? [...prev.collectedRelicFortIds, fortId]
          : prev.collectedRelicFortIds,
      };
    });
  };

  const handleJumpToFort = (fortId: string) => {
    const node = MAP_NODES.find((n) => n.fortId === fortId);
    if (node) {
      setActiveStreetViewSceneId(null);
      setActiveShootingFortId(null);
      setSelectedNodeId(node.id);
    }
  };

  const activeShootingFort = activeShootingFortId ? FORT_MAP[activeShootingFortId] : null;

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {showStartScreen && (
        <StartScreen
          hasSavedProgress={hasSavedProgress}
          completedFortsCount={gameState.completedFortIds.length}
          currentPoints={gameState.scorePoints}
          vouchersCount={gameState.vouchers.length}
          onStartGame={handleStartGame}
          onResetAndStart={handleResetAndStart}
          onViewFoldingMap={() => setShowFoldingMap(true)}
        />
      )}

      <MapView
        gameState={gameState}
        selectedNodeId={selectedNodeId}
        isTraveling={Boolean(activeTransit)}
        travelPath={activeTransit?.path || []}
        travelRoadPoints={activeTransit?.roadPoints || []}
        travelMode={activeTransit?.mode || gameState.preferredTransport}
        transitLivePos={transitLivePos}
        transitProgressRatio={transitProgressRatio}
        showTransitStreetView={showTransitStreetView}
        onToggleTransitStreetView={setShowTransitStreetView}
        onSelectNode={setSelectedNodeId}
        onSelectTransport={(mode) => setGameState((prev) => ({ ...prev, preferredTransport: mode }))}
        onNavigateToNode={handleNavigateToNode}
        onEnterStreetView={handleEnterStreetView}
        onStartCannonShooting={(fortId) => setActiveShootingFortId(fortId)}
        onOpenSouvenirExchange={(storeId) =>
          setSouvenirModalState({ open: true, tab: 'exchange', storeId: storeId || null })
        }
        onOpenMyVouchers={() =>
          setSouvenirModalState({ open: true, tab: 'my_vouchers', storeId: null })
        }
        onOpenFoldingMap={() => setShowFoldingMap(true)}
        onTalkToNpc={handleTalkToNpc}
        onOpenToolBelt={() => setShowToolBelt(true)}
        onOpenNotebook={() => setShowNotebook(true)}
        onOpenAudioManager={() => setShowAudioManager(true)}
        onToggleSound={() => setGameState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
        onOpenApiKeyModal={() => setShowApiKeyModal(true)}
      />

      {activeTransit && (
        <TransitStreetViewOverlay
          gameState={gameState}
          mode={activeTransit.mode}
          path={activeTransit.path}
          roadPoints={activeTransit.roadPoints}
          metrics={activeTransit.metrics}
          totalFare={activeTransit.totalFare}
          talkedNpcIds={gameState.talkedNpcIds}
          googleMapsApiKey={gameState.googleMapsApiKey}
          showStreetView={showTransitStreetView}
          onToggleStreetView={setShowTransitStreetView}
          onProgressUpdate={(pos, ratio) => {
            setTransitLivePos(pos);
            setTransitProgressRatio(ratio);
          }}
          onReachNode={handleReachTransitNode}
          onArriveDestination={handleArriveTransitDestination}
          onStopForNpc={handleStopTransitForNpc}
          onSkipToDestination={handleSkipTransit}
        />
      )}

      {roadsideEncounters.length > 0 && !activeStreetViewSceneId && !activeTransit && !activeShootingFort && (
        <div
          style={{
            position: 'fixed',
            top: 108,
            right: 14,
            zIndex: 1300,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            maxWidth: 'min(420px, calc(100vw - 28px))',
          }}
        >
          {roadsideEncounters.map((enc) => {
            const npc = NPC_MAP[enc.npcId];
            if (!npc) return null;
            return (
              <div
                key={enc.npcId}
                style={{
                  background: 'linear-gradient(135deg, rgba(30, 58, 138, 0.96), rgba(49, 46, 129, 0.96))',
                  border: '2px solid #fde047',
                  borderRadius: 16,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  boxShadow: '0 12px 32px rgba(0,0,0,0.5)',
                }}
              >
                <span style={{ fontSize: 26 }}>{npc.avatarEmoji}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: '#fde047', fontWeight: 800 }}>
                    沿途遇見文史導覽員（{enc.nodeName}）
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>
                    {npc.name} 有砲台導覽提示！
                  </div>
                </div>
                <button
                  onClick={() => handleTalkToNpc(enc.npcId)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    background: '#fbbc04',
                    color: '#111827',
                    fontSize: 12,
                    fontWeight: 900,
                  }}
                >
                  停下聆聽
                </button>
                <button
                  onClick={() => setRoadsideEncounters((prev) => prev.filter((e) => e.npcId !== enc.npcId))}
                  style={{ fontSize: 14, color: '#cbd5e1', padding: '2px 5px' }}
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}

      {activeStreetViewSceneId && !activeShootingFort && (
        <StreetViewModal
          sceneId={activeStreetViewSceneId}
          gameState={gameState}
          onCloseToMap={() => setActiveStreetViewSceneId(null)}
          onChangeScene={handleChangeStreetViewScene}
          onSelectActiveTool={(toolId) => setGameState((prev) => ({ ...prev, activeTool: toolId }))}
          onCompleteStep={handleCompleteStep}
          onStartCannonShooting={(fortId) => setActiveShootingFortId(fortId)}
          onTalkToNpc={handleTalkToNpc}
          onOpenToolBelt={() => setShowToolBelt(true)}
          onOpenNotebook={() => setShowNotebook(true)}
          onOpenSouvenirShop={(storeId) =>
            setSouvenirModalState({ open: true, tab: 'exchange', storeId: storeId || null })
          }
          onOpenMyVouchers={() =>
            setSouvenirModalState({ open: true, tab: 'my_vouchers', storeId: null })
          }
        />
      )}

      {activeShootingFort && (
        <CannonShootingModal
          fort={activeShootingFort}
          currentPoints={gameState.scorePoints}
          fortBestScore={gameState.fortBestScores[activeShootingFort.id] || 0}
          unlockedAmmo={gameState.unlockedAmmo}
          equippedAmmo={gameState.equippedAmmo}
          onUnlockAmmo={handleUnlockAmmo}
          onEquipAmmo={(ammoId) => setGameState((prev) => ({ ...prev, equippedAmmo: ammoId }))}
          onMatchComplete={handleCannonMatchComplete}
          onOpenSouvenirShop={() => {
            setActiveShootingFortId(null);
            setSouvenirModalState({ open: true, tab: 'exchange', storeId: null });
          }}
          onClose={() => setActiveShootingFortId(null)}
        />
      )}

      {souvenirModalState.open && (
        <SouvenirVoucherModal
          scorePoints={gameState.scorePoints}
          lifetimePoints={gameState.lifetimePoints}
          vouchers={gameState.vouchers}
          initialTab={souvenirModalState.tab}
          preselectedStoreId={souvenirModalState.storeId}
          currentNodeId={gameState.currentNodeId}
          onExchangeVoucher={handleExchangeVoucher}
          onRedeemVoucherInStore={handleRedeemVoucherInStore}
          onLocateStoreOnMap={(storeNodeId) => {
            setActiveStreetViewSceneId(null);
            setActiveShootingFortId(null);
            setSelectedNodeId(storeNodeId);
          }}
          onEnterStoreStreetView={(storeId, storeNodeId) => {
            setActiveShootingFortId(null);
            setSelectedNodeId(storeNodeId);
            handleEnterStreetView(`sv_store_${storeId}`, storeNodeId);
          }}
          onClose={() => setSouvenirModalState((prev) => ({ ...prev, open: false }))}
        />
      )}

      {showFoldingMap && <FoldingMapModal onClose={() => setShowFoldingMap(false)} />}

      {showToolBelt && (
        <ToolBeltModal
          equippedTools={gameState.equippedTools}
          maxToolSlots={gameState.maxToolSlots}
          onToggleTool={handleToggleTool}
          onToggleMaxSlots={handleToggleMaxSlots}
          onClose={() => setShowToolBelt(false)}
        />
      )}

      {activeNpcId && (
        <NpcDialogModal
          npcId={activeNpcId}
          soundEnabled={gameState.soundEnabled}
          unlockedClueIds={gameState.unlockedClueIds}
          completedFortIds={gameState.completedFortIds}
          onUnlockClue={handleUnlockClue}
          onClose={() => setActiveNpcId(null)}
        />
      )}

      {showNotebook && (
        <ClueNotebook
          gameState={gameState}
          onJumpToFort={handleJumpToFort}
          onStartFortShooting={(fortId) => setActiveShootingFortId(fortId)}
          onClose={() => setShowNotebook(false)}
        />
      )}

      {showAudioManager && (
        <AudioManagerModal
          soundEnabled={gameState.soundEnabled}
          onToggleSound={() => setGameState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
          onClose={() => setShowAudioManager(false)}
        />
      )}

      {showApiKeyModal && (
        <ApiKeyModal
          apiKey={gameState.googleMapsApiKey}
          onSaveApiKey={(key) =>
            setGameState((prev) => ({ ...prev, googleMapsApiKey: key, useRealGoogleMaps: Boolean(key) }))
          }
          onResetProgress={() => {
            clearGameState();
            setGameState(createInitialGameState());
            setActiveStreetViewSceneId(null);
            setActiveShootingFortId(null);
            setSelectedNodeId('node_fort_ershawan');
          }}
          onClose={() => setShowApiKeyModal(false)}
        />
      )}

      {celebratingFortId && (
        <FortCompleteModal
          fortId={celebratingFortId}
          completedCount={gameState.completedFortIds.length}
          onStartShooting={(fortId) => setActiveShootingFortId(fortId)}
          onOpenSouvenirShop={() =>
            setSouvenirModalState({ open: true, tab: 'exchange', storeId: null })
          }
          onClose={() => setCelebratingFortId(null)}
        />
      )}
    </div>
  );
}

export default App;
