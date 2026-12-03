export type ToolId =
  | 'flashlight'
  | 'rangefinder'
  | 'masonry_kit'
  | 'compass'
  | 'uv_camera'
  | 'field_radio';

export type DistrictName =
  | '中正區'
  | '中山區'
  | '安樂區'
  | '仁愛區'
  | '信義區'
  | '暖暖區'
  | '七堵區'
  | '瑞芳交界';

export type HeritageStatus =
  | '國定古蹟'
  | '市定古蹟'
  | '軍事文化園區'
  | '未具文資遺構'
  | '跨區要塞古蹟';

export type DefenseLine = '西岸海防線' | '東岸要塞核心' | '內陸山防線';

export type EraTag = '清代海防' | '清法戰爭' | '日治基隆要塞' | '跨時代防禦';

export type SkyTheme = 'harbor_day' | 'sunset' | 'dawn' | 'storm' | 'dusk';

export type AmmoUpgradeId = 'standard_iron' | 'he_shell' | 'rapid_breech' | 'armstrong_heavy';

export interface AmmoDefinition {
  id: AmmoUpgradeId;
  name: string;
  icon: string;
  costPoints: number;
  reloadMs: number;
  blastRadius: number;
  scoreMultiplier: number;
  color: string;
  description: string;
}

export interface ToolDefinition {
  id: ToolId;
  name: string;
  shortName: string;
  englishName: string;
  icon: string;
  color: string;
  summary: string;
  usageTip: string;
  historicalNote: string;
}

export interface Clue {
  id: string;
  fortId: string;
  sourceNpcName: string;
  title: string;
  content: string;
  recommendedTool?: ToolId;
  bearingHint?: number; // 0-359 degrees
}

export interface NpcCharacter {
  id: string;
  name: string;
  role: string;
  avatarEmoji: string;
  accentColor: string;
  locationNodeId: string;
  relatedFortId: string;
  greeting: string;
  dialogues: {
    id: string;
    prompt: string;
    reply: string;
    unlockClueId?: string;
  }[];
  afterFortCompleteLine: string;
}

export interface MissionStep {
  id: string;
  title: string;
  description: string;
  requiredTool: ToolId;
  sceneId: string;
  hotspotId: string;
  targetBearing?: number;
  quiz?: {
    question: string;
    options: string[];
    correctIndex: number;
    hintText: string;
    successText: string;
  };
}

export interface SceneHotspot {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  kind: 'mission' | 'inspect' | 'npc' | 'nav';
  requiredTool?: ToolId;
  requiresLight?: boolean;
  requiresUv?: boolean;
  targetBearing?: number;
  missionStepId?: string;
  npcId?: string;
  targetSceneId?: string;
  inspectText?: string;
  inspectClueId?: string;
}

export interface StreetViewScene {
  id: string;
  title: string;
  addressLabel: string;
  coords: [number, number];
  imageUrl: string;
  atmosphere: 'misty' | 'rainy' | 'dark_tunnel' | 'sunset_ruin' | 'coastal';
  isDark?: boolean;
  initialYaw: number;
  description: string;
  hotspots: SceneHotspot[];
  navArrows: {
    label: string;
    direction: 'forward' | 'left' | 'right' | 'back';
    targetSceneId: string;
  }[];
}

export interface FortSite {
  id: string;
  code: string;
  name: string;
  shortName: string;
  subtitle: string;
  district: DistrictName;
  heritageStatus: HeritageStatus;
  defenseLine: DefenseLine;
  era: EraTag;
  activeYears: string;
  coords: [number, number];
  difficulty: 1 | 2 | 3;
  recommendedTools: ToolId[];
  questTitle: string;
  questBrief: string;
  historicalArchive: string;
  relicName: string;
  relicDescription: string;
  entrySceneId: string;
  steps: MissionStep[];
  connectedNodeIds: string[];
  /** Cannon shooting competition settings for this fort */
  cannonName: string;
  cannonEraDesc: string;
  seaViewLabel: string;
  windStrength: number; // -2.5 to +2.5
  skyTheme: SkyTheme;
  scoreBonusMultiplier: number;
}

export interface SouvenirStore {
  id: string;
  rank: number;
  name: string;
  shortName: string;
  brandTag: string;
  district: DistrictName;
  address: string;
  coords: [number, number];
  hours: string;
  phone: string;
  signatureItems: string[];
  story: string;
  emoji: string;
  accentColor: string;
  nodeId: string;
}

export interface VoucherTier {
  id: string;
  name: string;
  badge: string;
  pointsCost: number;
  discountLabel: string;
  discountAmount: number;
  minSpendText: string;
  color: string;
  description: string;
}

export interface RedeemedVoucher {
  id: string;
  code: string;
  storeId: string;
  storeName: string;
  storeAddress: string;
  storeEmoji: string;
  tierId: string;
  tierName: string;
  discountLabel: string;
  minSpendText: string;
  pointsSpent: number;
  issuedAt: number;
  expiresAt: number;
  redeemedInStore: boolean;
  redeemedAt?: number;
}

export interface MapRoadNode {
  id: string;
  name: string;
  district: DistrictName;
  type: 'hq' | 'road' | 'fort' | 'souvenir';
  coords: [number, number];
  fortId?: string;
  souvenirStoreId?: string;
  npcIds: string[];
  streetViewSceneId: string;
  connectedTo: string[];
  description: string;
}

export type MapLayerMode = 'standard' | 'satellite' | 'historical';

export type TransportMode = 'walk' | 'bus' | 'taxi';

export interface TransportModeDefinition {
  id: TransportMode;
  name: string;
  shortName: string;
  icon: string;
  msPerSegment: number;
  baseFare: number;
  farePerSegment: number;
  maxFare?: number;
  speedLabel: string;
  description: string;
  accentColor: string;
}

export interface GameSaveState {
  explorerName: string;
  currentNodeId: string;
  money: number;
  startingMoney: number;
  scorePoints: number;
  lifetimePoints: number;
  fortBestScores: Record<string, number>;
  totalShotsFired: number;
  totalTargetsHit: number;
  bestCombo: number;
  gamesPlayed: number;
  unlockedAmmo: AmmoUpgradeId[];
  equippedAmmo: AmmoUpgradeId;
  vouchers: RedeemedVoucher[];
  preferredTransport: TransportMode;
  equippedTools: ToolId[];
  maxToolSlots: number;
  activeTool: ToolId | null;
  visitedNodeIds: string[];
  talkedNpcIds: string[];
  unlockedClueIds: string[];
  completedStepIds: string[];
  completedFortIds: string[];
  collectedRelicFortIds: string[];
  soundEnabled: boolean;
  googleMapsApiKey: string;
  useRealGoogleMaps: boolean;
}
