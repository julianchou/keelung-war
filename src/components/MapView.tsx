import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  BookOpen,
  Clock,
  Eye,
  Gift,
  KeyRound,
  Layers,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Minus,
  Music,
  Navigation,
  Phone,
  Plus,
  Search,
  Sparkles,
  Target,
  Ticket,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  TRANSPORT_MAP,
  TRANSPORT_MODES,
  calculateRouteTimeMetrics,
  calculateTransportFare,
} from '../data/economy';
import { FORT_MAP, FORT_SITES } from '../data/forts';
import { MAP_NODES, MAP_NODE_MAP, NPC_MAP, findShortestPath } from '../data/routesAndNpcs';
import { SOUVENIR_STORES, SOUVENIR_STORE_MAP } from '../data/souvenirs';
import { TOOL_MAP } from '../data/tools';
import { GameSaveState, MapLayerMode, MapRoadNode, TransportMode } from '../types/game';
import { fetchRealRoadRoute } from '../utils/roadRouting';
import { sound } from '../utils/sound';
import { ExplorerStatusBar } from './ExplorerStatusBar';

interface MapViewProps {
  gameState: GameSaveState;
  selectedNodeId: string | null;
  isTraveling: boolean;
  travelPath: string[];
  travelRoadPoints: Array<[number, number]>;
  travelMode: TransportMode;
  transitLivePos: [number, number] | null;
  transitProgressRatio: number;
  showTransitStreetView: boolean;
  onToggleTransitStreetView: (next: boolean) => void;
  onSelectNode: (nodeId: string | null) => void;
  onSelectTransport: (mode: TransportMode) => void;
  onNavigateToNode: (targetNodeId: string, mode: TransportMode) => void;
  onEnterStreetView: (sceneId: string, nodeId?: string) => void;
  onStartCannonShooting: (fortId: string) => void;
  onOpenSouvenirExchange: (storeId?: string) => void;
  onOpenMyVouchers: () => void;
  onOpenFoldingMap: () => void;
  onTalkToNpc: (npcId: string) => void;
  onOpenToolBelt: () => void;
  onOpenNotebook: () => void;
  onOpenAudioManager: () => void;
  onToggleSound: () => void;
  onOpenApiKeyModal: () => void;
}

type QuickFilter = 'all' | 'forts' | 'souvenirs' | 'npc' | 'west' | 'east' | 'inland';

const TILE_LAYERS: Record<MapLayerMode, { url: string; attribution: string; label: string }> = {
  standard: {
    url: 'https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}',
    attribution: '&copy; 內政部國土測繪中心 NLSC｜基隆軍事文化導覽地圖',
    label: '標準地圖',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri Satellite｜基隆要塞衛星影像',
    label: '衛星影像',
  },
  historical: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap｜基隆要塞懷舊古圖',
    label: '要塞古圖',
  },
};

export const MapView: React.FC<MapViewProps> = ({
  gameState,
  selectedNodeId,
  isTraveling,
  travelPath,
  travelRoadPoints,
  travelMode,
  transitLivePos,
  transitProgressRatio,
  showTransitStreetView,
  onToggleTransitStreetView,
  onSelectNode,
  onSelectTransport,
  onNavigateToNode,
  onEnterStreetView,
  onStartCannonShooting,
  onOpenSouvenirExchange,
  onOpenMyVouchers,
  onOpenFoldingMap,
  onTalkToNpc,
  onOpenToolBelt,
  onOpenNotebook,
  onOpenAudioManager,
  onToggleSound,
  onOpenApiKeyModal,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const roadLinesLayerRef = useRef<L.LayerGroup | null>(null);
  const navRouteLayerRef = useRef<L.LayerGroup | null>(null);
  const travelTrailLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const explorerMarkerRef = useRef<L.Marker | null>(null);

  const [layerMode, setLayerMode] = useState<MapLayerMode>('standard');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [showFilterList, setShowFilterList] = useState(false);
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  const currentNode = MAP_NODE_MAP[gameState.currentNodeId] || MAP_NODES[0];
  const selectedNode = selectedNodeId ? MAP_NODE_MAP[selectedNodeId] : null;
  const selectedFort = selectedNode?.fortId ? FORT_MAP[selectedNode.fortId] : null;
  const selectedStore = selectedNode?.souvenirStoreId ? SOUVENIR_STORE_MAP[selectedNode.souvenirStoreId] : null;

  const previewPath = useMemo(() => {
    if (travelPath.length > 1) return travelPath;
    if (!selectedNodeId || selectedNodeId === gameState.currentNodeId) return [];
    return findShortestPath(gameState.currentNodeId, selectedNodeId);
  }, [gameState.currentNodeId, selectedNodeId, travelPath]);

  const filteredSearchNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MAP_NODES.filter((node) => {
      const fort = node.fortId ? FORT_MAP[node.fortId] : null;
      const store = node.souvenirStoreId ? SOUVENIR_STORE_MAP[node.souvenirStoreId] : null;

      if (quickFilter === 'forts' && !fort) return false;
      if (quickFilter === 'souvenirs' && !store) return false;
      if (quickFilter === 'npc' && node.npcIds.length === 0) return false;
      if (quickFilter === 'west' && fort?.defenseLine !== '西岸海防線') return false;
      if (quickFilter === 'east' && fort?.defenseLine !== '東岸要塞核心') return false;
      if (quickFilter === 'inland' && fort?.defenseLine !== '內陸山防線') return false;

      if (!q) return true;
      const npcMatch = node.npcIds.some(
        (id) =>
          NPC_MAP[id]?.name.toLowerCase().includes(q) ||
          NPC_MAP[id]?.role.toLowerCase().includes(q)
      );
      return (
        node.name.toLowerCase().includes(q) ||
        node.district.toLowerCase().includes(q) ||
        (fort && (fort.subtitle.toLowerCase().includes(q) || fort.heritageStatus.toLowerCase().includes(q))) ||
        (store &&
          (store.address.toLowerCase().includes(q) ||
            store.signatureItems.some((item) => item.toLowerCase().includes(q)))) ||
        npcMatch
      );
    });
  }, [searchQuery, quickFilter]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || leafletMapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [25.1395, 121.7495],
      zoom: 13,
      minZoom: 11,
      maxZoom: 18,
      zoomControl: false,
    });

    const tile = L.tileLayer(TILE_LAYERS.standard.url, {
      attribution: TILE_LAYERS.standard.attribution,
      maxZoom: 18,
    }).addTo(map);

    tileLayerRef.current = tile;
    roadLinesLayerRef.current = L.layerGroup().addTo(map);
    navRouteLayerRef.current = L.layerGroup().addTo(map);
    travelTrailLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    leafletMapRef.current = map;

    return () => {
      map.remove();
      leafletMapRef.current = null;
    };
  }, []);

  // Render background road lines & defense zone overlays respecting the active filter
  useEffect(() => {
    const layer = roadLinesLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const visibleIds = new Set(filteredSearchNodes.map((n) => n.id));
    const drawnPairs = new Set<string>();
    filteredSearchNodes.forEach((node) => {
      node.connectedTo.forEach((targetId) => {
        if (!visibleIds.has(targetId)) return;
        const key = [node.id, targetId].sort().join('--');
        if (drawnPairs.has(key)) return;
        drawnPairs.add(key);
        const target = MAP_NODE_MAP[targetId];
        if (!target) return;
        L.polyline([node.coords, target.coords], {
          color: node.type === 'souvenir' || target.type === 'souvenir' ? '#f472b6' : '#64748b',
          weight: node.type === 'souvenir' || target.type === 'souvenir' ? 2.2 : 2.8,
          opacity: 0.45,
          dashArray: node.type === 'fort' || target.type === 'fort' ? '5 6' : undefined,
        }).addTo(layer);
      });
    });

    if (quickFilter === 'all' || quickFilter === 'forts' || quickFilter === 'west') {
      L.polygon(
        [
          [25.163, 121.700],
          [25.162, 121.749],
          [25.146, 121.750],
          [25.148, 121.702],
        ],
        {
          color: '#3b82f6',
          weight: 1.5,
          dashArray: '5 6',
          fillColor: '#3b82f6',
          fillOpacity: 0.06,
        }
      )
        .bindTooltip('基隆要塞・西岸海防線（大武崙・木山・白米甕・萬人頭砲台）', { sticky: true })
        .addTo(layer);
    }

    if (quickFilter === 'all' || quickFilter === 'forts' || quickFilter === 'east') {
      L.polygon(
        [
          [25.162, 121.753],
          [25.158, 121.792],
          [25.131, 121.792],
          [25.132, 121.751],
        ],
        {
          color: '#ea580c',
          weight: 1.5,
          dashArray: '5 6',
          fillColor: '#ea580c',
          fillOpacity: 0.06,
        }
      )
        .bindTooltip('基隆要塞・東岸核心防線（社寮・頂石閣・八尺門・司令部・二沙灣・槓子寮・牛稠嶺）', { sticky: true })
        .addTo(layer);
    }
  }, [filteredSearchNodes, quickFilter]);

  // Switch tile layer
  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const cfg = TILE_LAYERS[layerMode];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 18,
    }).addTo(map);
  }, [layerMode]);

  // Render Map Markers — ONLY render nodes matching the active filter / search!
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    filteredSearchNodes.forEach((node) => {
      const isSelected = node.id === selectedNodeId;
      let html = '';
      let zOffset = 150;

      if (node.type === 'hq') {
        html = `<div class="keelung-marker-wrap"><div class="hq-pin">🎖️ 基隆火車站·軍事導覽中心</div></div>`;
        zOffset = 450;
      } else if (node.type === 'fort' && node.fortId) {
        const fort = FORT_MAP[node.fortId];
        const done = gameState.completedFortIds.includes(fort.id);
        const isUnreg = fort.heritageStatus === '未具文資遺構';
        const iconEmoji = done ? '✅' : isUnreg ? '🛡️' : '🏰';
        const bestScore = gameState.fortBestScores[fort.id];
        const badgeText = bestScore ? `🎯${bestScore}` : fort.heritageStatus === '國定古蹟' ? '國定' : isUnreg ? '遺構' : '古蹟';
        html = `<div class="keelung-marker-wrap"><div class="mine-pin ${done ? 'completed' : ''} ${
          isUnreg && !done ? 'unregistered' : ''
        } ${isSelected ? 'selected' : ''}">${iconEmoji} ${fort.shortName} <span style="opacity:0.92;font-size:10px;background:rgba(0,0,0,0.28);padding:1px 5px;border-radius:999px;">${badgeText}</span></div></div>`;
        zOffset = isSelected ? 600 : 320;
      } else if (node.type === 'souvenir' && node.souvenirStoreId) {
        const store = SOUVENIR_STORE_MAP[node.souvenirStoreId];
        const activeVouchersHere = gameState.vouchers.filter(
          (v) => v.storeId === store.id && !v.redeemedInStore
        ).length;
        const badge = activeVouchersHere > 0 ? `🎟️x${activeVouchersHere}` : `#${store.rank}`;
        html = `<div class="keelung-marker-wrap"><div class="souvenir-pin ${
          isSelected ? 'selected' : ''
        }">🎁 ${store.shortName} <span style="font-size:10px;background:rgba(0,0,0,0.28);padding:1px 5px;border-radius:999px;">${badge}</span></div></div>`;
        zOffset = isSelected ? 620 : 360;
      } else {
        const hasUntalkedNpc = node.npcIds.some((id) => !gameState.talkedNpcIds.includes(id));
        const npcIcon = node.npcIds.length > 0 ? (hasUntalkedNpc ? '💬' : '🗣️') : '📍';
        const shortRoad = node.name.split('・')[0];
        html = `<div class="keelung-marker-wrap"><div class="road-pin ${
          hasUntalkedNpc ? 'has-untalked-npc' : ''
        }" style="${isSelected ? 'border-width:3px;transform:scale(1.1);' : ''}">${npcIcon} ${shortRoad}</div></div>`;
        zOffset = 180;
      }

      const icon = L.divIcon({ html, className: '', iconSize: [0, 0] });
      const marker = L.marker(node.coords, { icon, zIndexOffset: zOffset }).addTo(layer);

      if (node.type === 'souvenir' && node.souvenirStoreId) {
        const store = SOUVENIR_STORE_MAP[node.souvenirStoreId];
        marker.bindTooltip(
          `🎁 基隆十大伴手禮 #${store.rank}：${store.name}<br/>📍 ${store.address}<br/>★ ${store.signatureItems.join('、')}`,
          { direction: 'top', offset: [0, -28] }
        );
      } else if (node.type === 'fort' && node.fortId) {
        const fort = FORT_MAP[node.fortId];
        marker.bindTooltip(
          `🏰 ${fort.name}（${fort.heritageStatus}）<br/>🎯 可進行砲台射擊比賽賺伴手禮積分！`,
          { direction: 'top', offset: [0, -28] }
        );
      } else if (node.npcIds.length > 0) {
        const npcLabels = node.npcIds
          .map((id) => NPC_MAP[id])
          .filter(Boolean)
          .map((npc) => `${npc.avatarEmoji} ${npc.name}`)
          .join('、');
        marker.bindTooltip(`💬 導覽員：${npcLabels}`, { direction: 'top', offset: [0, -28] });
      }

      marker.on('click', () => {
        sound.playClick();
        onSelectNode(node.id);
        leafletMapRef.current?.panTo(node.coords, { animate: true, duration: 0.5 });
      });
    });
  }, [
    filteredSearchNodes,
    gameState.completedFortIds,
    gameState.fortBestScores,
    gameState.talkedNpcIds,
    gameState.vouchers,
    selectedNodeId,
    onSelectNode,
  ]);

  // Auto-fit map view whenever filter changes so all matching pins are clearly centered
  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || isTraveling || filteredSearchNodes.length === 0) return;
    if (quickFilter === 'all' && searchQuery.trim() === '') return;

    try {
      const coords = filteredSearchNodes.map((n) => n.coords);
      if (coords.length === 1) {
        map.flyTo(coords[0], 15, { duration: 0.55 });
      } else {
        const bounds = L.latLngBounds(coords);
        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            paddingTopLeft: [60, 140],
            paddingBottomRight: [60, 100],
            maxZoom: 15,
            animate: true,
          });
        }
      }
    } catch {
      // ignore invalid bounds
    }
  }, [quickFilter, searchQuery, filteredSearchNodes, isTraveling]);

  // Render Explorer position pin
  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map) return;

    const targetCoords = isTraveling && transitLivePos ? transitLivePos : currentNode.coords;
    const pinEmoji = isTraveling ? TRANSPORT_MAP[travelMode]?.icon || '🧭' : '🧭';
    const badgeLabel = isTraveling ? '移動中' : '📍 我在這裡';
    const icon = L.divIcon({
      html: `<div class="explorer-pin-wrap"><div class="explorer-here-badge">${badgeLabel}</div><div class="explorer-radar-ring"></div><div class="explorer-pin">${pinEmoji}</div></div>`,
      className: '',
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    if (!explorerMarkerRef.current) {
      explorerMarkerRef.current = L.marker(targetCoords, { icon, zIndexOffset: 1200 }).addTo(map);
      explorerMarkerRef.current.on('click', () => {
        sound.playClick();
        leafletMapRef.current?.flyTo(currentNode.coords, 15, { duration: 0.6 });
      });
    } else {
      explorerMarkerRef.current.setLatLng(targetCoords);
      explorerMarkerRef.current.setIcon(icon);
      if (!isTraveling) {
        map.panTo(currentNode.coords, { animate: true, duration: 0.55 });
      }
    }
  }, [currentNode, isTraveling, transitLivePos, travelMode]);

  // Fit bounds on travel start
  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || !isTraveling || travelRoadPoints.length < 2) return;
    try {
      const bounds = L.latLngBounds(travelRoadPoints);
      if (bounds.isValid()) {
        map.fitBounds(bounds, {
          paddingTopLeft: [60, 120],
          paddingBottomRight: [60, 140],
          maxZoom: 15,
          animate: true,
        });
      }
    } catch {
      // ignore
    }
  }, [isTraveling, travelRoadPoints]);

  // Live traveled trail
  useEffect(() => {
    const layer = travelTrailLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!isTraveling || travelRoadPoints.length < 2 || !transitLivePos) return;

    const ratio = Math.max(0, Math.min(1, transitProgressRatio));
    const sliceIdx = Math.max(1, Math.floor(ratio * (travelRoadPoints.length - 1)));
    const traveledPts: Array<[number, number]> = [
      ...travelRoadPoints.slice(0, sliceIdx + 1),
      transitLivePos,
    ];

    L.polyline(traveledPts, { color: '#fde047', weight: 12, opacity: 0.36, lineJoin: 'round', lineCap: 'round' }).addTo(layer);
    L.polyline(traveledPts, { color: '#f59e0b', weight: 6, opacity: 0.98, lineJoin: 'round', lineCap: 'round' }).addTo(layer);
  }, [isTraveling, travelRoadPoints, transitLivePos, transitProgressRatio]);

  // Navigation preview route polyline
  useEffect(() => {
    const layer = navRouteLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (previewPath.length < 2) return;

    const waypoints = previewPath
      .map((id) => MAP_NODE_MAP[id]?.coords)
      .filter((c): c is [number, number] => Boolean(c));

    let cancelled = false;
    const drawRoute = (pts: Array<[number, number]>) => {
      if (cancelled || !navRouteLayerRef.current) return;
      navRouteLayerRef.current.clearLayers();
      L.polyline(pts, { color: '#ffffff', weight: 9, opacity: 0.92, lineJoin: 'round' }).addTo(navRouteLayerRef.current);
      L.polyline(pts, { color: isTraveling ? '#2563eb' : '#1a73e8', weight: 5.5, opacity: 0.95, lineJoin: 'round' }).addTo(navRouteLayerRef.current);
    };

    if (isTraveling && travelRoadPoints.length >= 2) {
      drawRoute(travelRoadPoints);
      return;
    }

    drawRoute(waypoints);
    fetchRealRoadRoute(waypoints, gameState.preferredTransport, gameState.googleMapsApiKey).then((realRoute) => {
      if (!cancelled && realRoute.points.length >= 2) {
        drawRoute(realRoute.points);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [previewPath, isTraveling, travelRoadPoints, gameState.preferredTransport, gameState.googleMapsApiKey]);

  const handleFocusNode = (node: MapRoadNode) => {
    sound.playClick();
    onSelectNode(node.id);
    leafletMapRef.current?.flyTo(node.coords, 15, { duration: 0.65 });
  };

  const completedCount = gameState.completedFortIds.length;
  const totalForts = FORT_SITES.length;
  const currentNpcs = currentNode.npcIds.map((id) => NPC_MAP[id]).filter(Boolean);

  const defaultQuickShootingFortId = selectedFort?.id || (currentNode.fortId ? currentNode.fortId : 'fort_ershawan');

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} className={`map-layer-${layerMode}`} style={{ width: '100%', height: '100%' }} />

      {!isTraveling && (
        <>
          {/* TOP-LEFT: Search Bar + Military & Souvenir Filter Chips */}
          <div
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              zIndex: 1120,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              width: 'min(410px, calc(100vw - 28px))',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: '#ffffff',
                color: '#1f2937',
                borderRadius: 999,
                padding: '10px 16px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.22)',
                pointerEvents: 'auto',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: '#dc2626',
                  color: '#fff',
                  fontSize: 14,
                  flexShrink: 0,
                }}
              >
                🏰
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋基隆砲台（海門天險、白米甕）或伴手禮門市（連珍、李鵠）"
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: 13,
                  color: '#111827',
                  background: 'transparent',
                }}
              />
              {searchQuery ? (
                <button onClick={() => setSearchQuery('')} style={{ color: '#6b7280', display: 'flex' }}>
                  <X size={18} />
                </button>
              ) : (
                <Search size={18} color="#5f6368" />
              )}
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', pointerEvents: 'auto' }}>
              {(
                [
                  { id: 'all', label: '全部據點' },
                  { id: 'forts', label: `🏰 軍事古蹟 (${totalForts})` },
                  { id: 'souvenirs', label: `🎁 十大伴手禮 (${SOUVENIR_STORES.length})` },
                  { id: 'npc', label: '💬 導覽員' },
                  { id: 'west', label: '西岸海防' },
                  { id: 'east', label: '東岸要塞' },
                  { id: 'inland', label: '內陸山防' },
                ] as { id: QuickFilter; label: string }[]
              ).map((chip) => {
                const active = quickFilter === chip.id;
                const isSouvenirChip = chip.id === 'souvenirs';
                return (
                  <button
                    key={chip.id}
                    onClick={() => {
                      sound.playClick();
                      setQuickFilter(chip.id);
                      setShowFilterList(false);
                      onSelectNode(null);
                      if (chip.id === 'all') {
                        leafletMapRef.current?.flyTo([25.1395, 121.7495], 13, { duration: 0.55 });
                      }
                    }}
                    style={{
                      padding: '6px 11px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 800,
                      background: active
                        ? isSouvenirChip
                          ? '#db2777'
                          : '#1a73e8'
                        : isSouvenirChip
                        ? 'rgba(253, 242, 248, 0.96)'
                        : 'rgba(255,255,255,0.95)',
                      color: active ? '#ffffff' : isSouvenirChip ? '#be185d' : '#374151',
                      border: isSouvenirChip && !active ? '1px solid #f472b6' : 'none',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.16)',
                    }}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Active Filter Status Pill (lets user toggle list without blocking map pins!) */}
            {quickFilter !== 'all' && searchQuery.trim() === '' && !selectedNode && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  alignSelf: 'flex-start',
                  padding: '5px 12px',
                  borderRadius: 999,
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(96, 165, 250, 0.5)',
                  color: '#fff',
                  fontSize: 11,
                  fontWeight: 800,
                  pointerEvents: 'auto',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.28)',
                }}
              >
                <span>地圖已僅顯示 {filteredSearchNodes.length} 個篩選據點</span>
                <button
                  onClick={() => setShowFilterList((v) => !v)}
                  style={{ color: '#fde047', fontWeight: 900, textDecoration: 'underline' }}
                >
                  {showFilterList ? '收合清單' : '展開清單'}
                </button>
              </div>
            )}

            {/* Dropdown Results */}
            {(searchQuery.trim() !== '' || (quickFilter !== 'all' && showFilterList)) && (!selectedNode || searchQuery.trim() !== '') && (
              <div
                style={{
                  background: 'rgba(255,255,255,0.98)',
                  color: '#111827',
                  borderRadius: 16,
                  boxShadow: '0 14px 36px rgba(0,0,0,0.32)',
                  maxHeight: 290,
                  overflowY: 'auto',
                  pointerEvents: 'auto',
                  padding: 6,
                }}
              >
                {filteredSearchNodes.length === 0 ? (
                  <div style={{ padding: 14, fontSize: 13, color: '#6b7280', textAlign: 'center' }}>
                    找不到相符的軍事據點或伴手禮門市
                  </div>
                ) : (
                  filteredSearchNodes.map((node) => {
                    const fort = node.fortId ? FORT_MAP[node.fortId] : null;
                    const store = node.souvenirStoreId ? SOUVENIR_STORE_MAP[node.souvenirStoreId] : null;
                    const done = fort && gameState.completedFortIds.includes(fort.id);
                    return (
                      <button
                        key={node.id}
                        onClick={() => {
                          setSearchQuery('');
                          handleFocusNode(node);
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '9px 10px',
                          borderRadius: 10,
                          textAlign: 'left',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#f3f4f6')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <span style={{ fontSize: 18 }}>
                          {fort ? (done ? '✅' : '🏰') : store ? store.emoji : node.type === 'hq' ? '🎖️' : '💬'}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 800, color: '#111827' }}>
                            {store ? `${store.rank}. ${store.name}` : node.name}
                          </div>
                          <div style={{ fontSize: 11, color: '#6b7280' }}>
                            {fort
                              ? `${fort.district}｜${fort.heritageStatus}｜${fort.defenseLine}`
                              : store
                              ? `📍 ${store.address}｜${store.signatureItems[0]}`
                              : `${node.district}｜導覽幹道`}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* TOP-RIGHT HUD */}
          <div
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              maxWidth: 'calc(100vw - 440px)',
            }}
          >
            <ExplorerStatusBar
              gameState={gameState}
              onOpenSouvenirExchange={() => onOpenSouvenirExchange()}
              onOpenMyVouchers={onOpenMyVouchers}
              onQuickStartShooting={() => onStartCannonShooting(defaultQuickShootingFortId)}
            />

            <button
              onClick={() => {
                sound.playClick();
                onOpenFoldingMap();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1px solid rgba(251, 191, 36, 0.5)',
                padding: '7px 12px',
                borderRadius: 999,
                boxShadow: '0 4px 14px rgba(0,0,0,0.28)',
                fontSize: 12,
                fontWeight: 800,
                color: '#fde68a',
              }}
            >
              <MapIcon size={14} color="#fbbf24" />
              <span>原版摺頁地圖</span>
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                padding: '7px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <Sparkles size={14} color="#f59e0b" />
              <span>
                古蹟 <strong style={{ color: '#fbbf24' }}>{completedCount}</strong>/{totalForts}
              </span>
            </div>

            <button
              onClick={() => {
                sound.playClick();
                onOpenToolBelt();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1px solid rgba(148,163,184,0.35)',
                padding: '7px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <Wrench size={14} color="#f59e0b" />
              <span>裝備 ({gameState.equippedTools.length}/{gameState.maxToolSlots})</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                onOpenNotebook();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1px solid rgba(59,130,246,0.45)',
                padding: '7px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <BookOpen size={14} color="#60a5fa" />
              <span>軍事手札</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                onOpenApiKeyModal();
              }}
              title="Google Maps API Key 設定（可選）"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                background: gameState.googleMapsApiKey ? '#188038' : 'rgba(255,255,255,0.95)',
                color: gameState.googleMapsApiKey ? '#fff' : '#374151',
                padding: '7px 11px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <KeyRound size={14} />
              <span className="desktop-only">{gameState.googleMapsApiKey ? 'Google Key' : 'API設定'}</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                onOpenAudioManager();
              }}
              title="背景音樂設定"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: 'rgba(88, 28, 135, 0.92)',
                border: '1px solid rgba(192, 132, 252, 0.55)',
                color: '#f3e8ff',
              }}
            >
              <Music size={15} />
            </button>

            <button
              onClick={onToggleSound}
              title={gameState.soundEnabled ? '靜音' : '開啟音效'}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1px solid rgba(148,163,184,0.35)',
                color: '#fff',
              }}
            >
              {gameState.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} color="#ef4444" />}
            </button>
          </div>
        </>
      )}

      {/* SELECTED PLACE DETAIL DRAWER (LEFT SIDE) */}
      {!isTraveling && selectedNode && (
        <div
          style={{
            position: 'absolute',
            left: 14,
            top: 126,
            bottom: 76,
            zIndex: 1080,
            width: 'min(390px, calc(100vw - 28px))',
            background: '#ffffff',
            color: '#111827',
            borderRadius: 18,
            boxShadow: '0 18px 46px rgba(0,0,0,0.38)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Drawer Header */}
          <div
            style={{
              padding: '14px 16px',
              background: selectedStore
                ? 'linear-gradient(135deg, #be185d, #db2777)'
                : selectedFort
                ? 'linear-gradient(135deg, #0f172a, #1e3a8a)'
                : 'linear-gradient(135deg, #1d4ed8, #1e40af)',
              color: '#fff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 10,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 900,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.2)',
                  }}
                >
                  {selectedStore
                    ? `🎁 基隆十大伴手禮 #${selectedStore.rank}`
                    : selectedFort
                    ? `${selectedFort.heritageStatus}・${selectedFort.defenseLine}`
                    : selectedNode.type === 'hq'
                    ? '🎖️ 導覽起點'
                    : '💬 文史導覽點'}
                </span>
                <span style={{ fontSize: 11, opacity: 0.9 }}>{selectedNode.district}</span>
              </div>
              <div style={{ fontSize: 17, fontWeight: 900, lineHeight: 1.25 }}>
                {selectedStore ? `${selectedStore.emoji} ${selectedStore.name}` : selectedNode.name}
              </div>
            </div>
            <button
              onClick={() => onSelectNode(null)}
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.18)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Drawer Scrollable Body */}
          <div style={{ padding: 14, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 11 }}>
            {/* CASE A: MILITARY FORT DETAIL */}
            {selectedFort && (
              <>
                <div
                  style={{
                    width: '100%',
                    height: 158,
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: '1px solid #e2e8f0',
                    background: '#e0f2fe',
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={`./scenes/forts/${selectedFort.id}.jpg`}
                    alt={selectedFort.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div style={{ fontSize: 12, color: '#475569', fontWeight: 700 }}>{selectedFort.subtitle}</div>
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: '#fff7ed',
                    border: '1px solid #fdba74',
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 900, color: '#9a3412', marginBottom: 3 }}>
                    🎯 砲台射擊配砲：{selectedFort.cannonName}
                  </div>
                  <div style={{ fontSize: 11, color: '#7c2d12', lineHeight: 1.5 }}>
                    {selectedFort.cannonEraDesc}（積分倍率 <strong>{selectedFort.scoreBonusMultiplier}x</strong>
                    {gameState.fortBestScores[selectedFort.id]
                      ? `｜本砲台最高分：${gameState.fortBestScores[selectedFort.id]} 分`
                      : ''}
                    ）
                  </div>
                </div>

                <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.6 }}>{selectedFort.historicalArchive}</div>

                {/* Guided Tour Checklist */}
                <div style={{ padding: 10, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>
                    📋 360° 實景導覽任務（每步驟 +30 分，全完成再贈 +80 分）
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selectedFort.steps.map((step) => {
                      const done = gameState.completedStepIds.includes(step.id);
                      const tool = TOOL_MAP[step.requiredTool];
                      return (
                        <div
                          key={step.id}
                          style={{
                            fontSize: 12,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            color: done ? '#15803d' : '#334155',
                            fontWeight: done ? 800 : 600,
                          }}
                        >
                          <span>
                            {done ? '✅' : '⬜'} {step.title}
                          </span>
                          <span style={{ fontSize: 10, background: '#e2e8f0', color: '#334155', padding: '2px 6px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                            {tool.icon} {tool.shortName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* CASE B: SOUVENIR STORE DETAIL */}
            {selectedStore && (
              <>
                <div
                  style={{
                    width: '100%',
                    height: 152,
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: '1px solid #f9a8d4',
                    background: '#fdf2f8',
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={`./scenes/stores/${selectedStore.id}.jpg`}
                    alt={selectedStore.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: '#fdf2f8',
                    border: '1px solid #f9a8d4',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 900, color: '#9d174d', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={14} /> {selectedStore.address}
                  </div>
                  <div style={{ fontSize: 11, color: '#831843', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> {selectedStore.hours}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Phone size={12} /> {selectedStore.phone}
                    </span>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>
                    ✨ 招牌必買伴手禮
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {selectedStore.signatureItems.map((item) => (
                      <span
                        key={item}
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: '#fce7f3',
                          color: '#be185d',
                        }}
                      >
                        ★ {item}
                      </span>
                    ))}
                  </div>
                </div>

                <p style={{ fontSize: 12, color: '#334155', lineHeight: 1.6 }}>{selectedStore.story}</p>

                {(() => {
                  const storeVouchers = gameState.vouchers.filter(
                    (v) => v.storeId === selectedStore.id && !v.redeemedInStore
                  );
                  return (
                    <div
                      style={{
                        padding: 10,
                        borderRadius: 12,
                        background: storeVouchers.length > 0 ? '#f0fdf4' : '#fffbeb',
                        border: `1px solid ${storeVouchers.length > 0 ? '#86efac' : '#fde68a'}`,
                        fontSize: 12,
                        color: storeVouchers.length > 0 ? '#166534' : '#92400e',
                        fontWeight: 700,
                      }}
                    >
                      {storeVouchers.length > 0
                        ? `🎟️ 你已持有 ${storeVouchers.length} 張本店電子折扣券！可直接點擊下方按鈕出示給實體店店員核銷。`
                        : `💡 你目前有 ${gameState.scorePoints} 積分（滿 100 分即可兌換本店折扣券至門市折抵）！`}
                    </div>
                  );
                })()}
              </>
            )}

            {/* CASE C: HQ OR ROAD HUB */}
            {!selectedFort && !selectedStore && (
              <>
                <p style={{ fontSize: 13, color: '#334155', lineHeight: 1.6 }}>{selectedNode.description}</p>
                {selectedNode.npcIds.length > 0 && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#1e3a8a', marginBottom: 6 }}>
                      💬 此處可遇見的在地文史導覽員
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {selectedNode.npcIds.map((npcId) => {
                        const npc = NPC_MAP[npcId];
                        if (!npc) return null;
                        const canTalkHere = selectedNode.id === gameState.currentNodeId;
                        return (
                          <div
                            key={npc.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              padding: 10,
                              borderRadius: 12,
                              background: '#eff6ff',
                              border: '1px solid #bfdbfe',
                            }}
                          >
                            <span style={{ fontSize: 24 }}>{npc.avatarEmoji}</span>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 13, fontWeight: 800, color: '#1e3a8a' }}>{npc.name}</div>
                              <div style={{ fontSize: 11, color: '#3b82f6' }}>{npc.role}</div>
                            </div>
                            {canTalkHere ? (
                              <button
                                onClick={() => onTalkToNpc(npc.id)}
                                style={{
                                  padding: '6px 12px',
                                  borderRadius: 999,
                                  background: '#1a73e8',
                                  color: '#fff',
                                  fontSize: 12,
                                  fontWeight: 800,
                                }}
                              >
                                開始導覽
                              </button>
                            ) : (
                              <span style={{ fontSize: 11, color: '#64748b' }}>抵達後可對話</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Drawer Action Footer */}
          <div
            style={{
              padding: 12,
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
              background: '#f9fafb',
            }}
          >
            {/* Primary instant action for Fort (can play Cannon Shooting right away!) */}
            {selectedFort && (
              <button
                onClick={() => {
                  sound.playClick();
                  onStartCannonShooting(selectedFort.id);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '11px 14px',
                  borderRadius: 999,
                  background: 'linear-gradient(135deg, #dc2626, #ea580c)',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 900,
                  boxShadow: '0 4px 16px rgba(220, 38, 38, 0.36)',
                }}
              >
                <Target size={16} />
                <span>開始砲台射擊比賽（射擊海上目標賺積分！）</span>
              </button>
            )}

            {/* Primary instant actions for Souvenir Store (including instant 360° Street View!) */}
            {selectedStore && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <button
                  onClick={() => {
                    sound.playClick();
                    onEnterStreetView(selectedNode.streetViewSceneId, selectedNode.id);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '10px 14px',
                    borderRadius: 999,
                    background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 900,
                    boxShadow: '0 4px 14px rgba(234, 88, 12, 0.35)',
                  }}
                >
                  <Eye size={16} /> 進入【{selectedStore.shortName}】360° 門市實景
                </button>
                <div style={{ display: 'flex', gap: 7 }}>
                  <button
                    onClick={() => {
                      sound.playClick();
                      onOpenSouvenirExchange(selectedStore.id);
                    }}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '10px 12px',
                      borderRadius: 999,
                      background: 'linear-gradient(135deg, #ec4899, #f97316)',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  >
                    <Gift size={15} /> 換本店折扣券
                  </button>
                  <button
                    onClick={() => {
                      sound.playClick();
                      onOpenMyVouchers();
                    }}
                    style={{
                      padding: '10px 13px',
                      borderRadius: 999,
                      background: '#16a34a',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 900,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Ticket size={14} /> 出示核銷
                  </button>
                </div>
              </div>
            )}

            {/* Navigation controls if not currently at this node */}
            {selectedNode.id !== gameState.currentNodeId ? (
              (() => {
                const segments = Math.max(1, previewPath.length - 1);
                const routeCoords = previewPath
                  .map((id) => MAP_NODE_MAP[id]?.coords)
                  .filter((c): c is [number, number] => Boolean(c));
                const selectedMode = gameState.preferredTransport;
                const selectedMetrics = calculateRouteTimeMetrics(routeCoords, selectedMode);
                const currentFare = calculateTransportFare(selectedMode, segments);
                const canAfford = gameState.money >= currentFare;
                const modeDef = TRANSPORT_MAP[selectedMode];

                return (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                      {TRANSPORT_MODES.map((m) => {
                        const fare = calculateTransportFare(m.id, segments);
                        const metrics = calculateRouteTimeMetrics(routeCoords, m.id);
                        const active = selectedMode === m.id;
                        return (
                          <button
                            key={m.id}
                            onClick={() => {
                              sound.playClick();
                              onSelectTransport(m.id);
                            }}
                            style={{
                              padding: '5px 4px',
                              borderRadius: 9,
                              background: active ? '#e8f0fe' : '#fff',
                              border: active ? `2px solid ${m.accentColor}` : '1px solid #d1d5db',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                            }}
                          >
                            <span style={{ fontSize: 14 }}>{m.icon}</span>
                            <span style={{ fontSize: 10, fontWeight: 800, color: '#111827' }}>{m.shortName}</span>
                            <span style={{ fontSize: 9, color: '#2563eb', fontWeight: 700 }}>
                              {metrics.gameSeconds}秒・{fare === 0 ? '免費' : `$${fare}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        disabled={isTraveling || !canAfford}
                        onClick={() => onNavigateToNode(selectedNode.id, selectedMode)}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          padding: '9px 12px',
                          borderRadius: 999,
                          background: canAfford ? '#1a73e8' : '#94a3b8',
                          color: '#fff',
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        <Navigation size={14} />
                        <span>
                          {canAfford
                            ? `${modeDef.icon} ${modeDef.shortName}前往（${selectedMetrics.totalDistanceKm.toFixed(1)} km）`
                            : '旅費不足（請改選免費步行）'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleTransitStreetView(!showTransitStreetView)}
                        title="切換移動時是否開啟實景街道"
                        style={{
                          padding: '9px 10px',
                          borderRadius: 999,
                          background: showTransitStreetView ? '#0f172a' : '#e2e8f0',
                          color: showTransitStreetView ? '#fde047' : '#475569',
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        {showTransitStreetView ? '👁️ 實景' : '🗺️ 軌跡'}
                      </button>
                    </div>
                  </>
                );
              })()
            ) : (
              <div style={{ display: 'flex', gap: 7 }}>
                <button
                  onClick={() => onEnterStreetView(selectedNode.streetViewSceneId, selectedNode.id)}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '10px 14px',
                    borderRadius: 999,
                    background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  <Eye size={15} />
                  <span>{selectedFort ? '進入 360° 實景軍事導覽' : '開啟此處 360° 街景'}</span>
                </button>
                {selectedNode.type === 'hq' && (
                  <button
                    onClick={() => onOpenSouvenirExchange()}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 999,
                      background: '#db2777',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  >
                    🎁 伴手禮中心
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT: Current Position & Legend */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          left: 14,
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid rgba(148,163,184,0.35)',
            borderRadius: 999,
            padding: '7px 14px',
            fontSize: 12,
            fontWeight: 800,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
          }}
        >
          <span>📍 目前位置：{currentNode.name.split('・')[0]}</span>
          <span style={{ opacity: 0.4 }}>|</span>
          <span style={{ color: '#86efac', fontFamily: 'var(--font-mono)' }}>旅費 NT$ {gameState.money}</span>
          <span style={{ opacity: 0.4 }}>|</span>
          <span style={{ color: '#fbcfe8' }}>🏰 砲台古蹟 / 🎁 十大伴手禮門市</span>
        </div>

        {currentNpcs.map((npc) => (
          <button
            key={npc.id}
            onClick={() => onTalkToNpc(npc.id)}
            style={{
              padding: '7px 13px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
              border: '1.5px solid #fde047',
              color: '#fff',
              fontSize: 12,
              fontWeight: 900,
              boxShadow: '0 6px 18px rgba(37, 99, 235, 0.45)',
            }}
          >
            {npc.avatarEmoji} 聽 {npc.name} 導覽
          </button>
        ))}
      </div>

      {/* BOTTOM-RIGHT: Map Controls (Layer switcher, Recenter, Zoom) */}
      <div
        style={{
          position: 'absolute',
          bottom: 18,
          right: 14,
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          alignItems: 'flex-end',
        }}
      >
        {showLayerMenu && (
          <div
            style={{
              background: '#ffffff',
              color: '#111827',
              borderRadius: 14,
              padding: 6,
              boxShadow: '0 10px 28px rgba(0,0,0,0.3)',
              display: 'flex',
              gap: 6,
            }}
          >
            {(['standard', 'satellite', 'historical'] as MapLayerMode[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  sound.playClick();
                  setLayerMode(m);
                  setShowLayerMenu(false);
                }}
                style={{
                  padding: '6px 11px',
                  borderRadius: 10,
                  fontSize: 12,
                  fontWeight: 800,
                  background: layerMode === m ? '#1a73e8' : '#f3f4f6',
                  color: layerMode === m ? '#fff' : '#374151',
                }}
              >
                {TILE_LAYERS[m].label}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => {
              sound.playClick();
              setShowLayerMenu((v) => !v);
            }}
            title="切換圖層"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: '#ffffff',
              color: '#1f2937',
              boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Layers size={19} />
          </button>

          <button
            onClick={() => {
              sound.playClick();
              leafletMapRef.current?.flyTo(currentNode.coords, 14, { duration: 0.7 });
            }}
            title="回到我的位置"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: '#ffffff',
              color: '#1a73e8',
              boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <LocateFixed size={19} />
          </button>

          <div
            style={{
              display: 'flex',
              borderRadius: 12,
              overflow: 'hidden',
              background: '#ffffff',
              color: '#1f2937',
              boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
            }}
          >
            <button
              onClick={() => leafletMapRef.current?.setZoom(leafletMapRef.current.getZoom() + 1)}
              style={{ width: 38, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid #e5e7eb' }}
            >
              <Plus size={18} />
            </button>
            <button
              onClick={() => leafletMapRef.current?.setZoom(leafletMapRef.current.getZoom() - 1)}
              style={{ width: 38, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Minus size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
