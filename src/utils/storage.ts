import { DEFAULT_STARTING_MONEY } from '../data/economy';
import { DEFAULT_EQUIPPED_TOOLS } from '../data/tools';
import { GameSaveState } from '../types/game';

const STORAGE_KEY = 'keelung_military_fortress_war_v1';

export function createInitialGameState(customStartingMoney = DEFAULT_STARTING_MONEY): GameSaveState {
  return {
    explorerName: '要塞見習砲手',
    currentNodeId: 'node_hq',
    money: customStartingMoney,
    startingMoney: customStartingMoney,
    scorePoints: 0,
    lifetimePoints: 0,
    fortBestScores: {},
    totalShotsFired: 0,
    totalTargetsHit: 0,
    bestCombo: 0,
    gamesPlayed: 0,
    unlockedAmmo: ['standard_iron'],
    equippedAmmo: 'standard_iron',
    vouchers: [],
    preferredTransport: 'bus',
    equippedTools: [...DEFAULT_EQUIPPED_TOOLS],
    maxToolSlots: 3,
    activeTool: DEFAULT_EQUIPPED_TOOLS[0],
    visitedNodeIds: ['node_hq'],
    talkedNpcIds: [],
    unlockedClueIds: [],
    completedStepIds: [],
    completedFortIds: [],
    collectedRelicFortIds: [],
    soundEnabled: true,
    googleMapsApiKey: '',
    useRealGoogleMaps: false,
  };
}

export function loadGameState(): GameSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameSaveState>;
    const base = createInitialGameState();
    return {
      ...base,
      ...parsed,
      fortBestScores: {
        ...base.fortBestScores,
        ...(parsed.fortBestScores || {}),
      },
      unlockedAmmo: Array.isArray(parsed.unlockedAmmo) && parsed.unlockedAmmo.length > 0
        ? parsed.unlockedAmmo
        : base.unlockedAmmo,
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : [],
    };
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: GameSaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function clearGameState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
