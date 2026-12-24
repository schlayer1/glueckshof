import type { WeatherId } from './seasons';

export const SAVE_STORAGE_KEY = 'glueckshof_save_v2';
export const SAVE_VERSION = 2;
export const PLOT_COUNT = 24;
export const GREENHOUSE_PLOT_COUNT = 12;
export const GREENHOUSE_PLOT_ID_BASE = 100;
export const WATERING_CAN_MAX = 8;
export const MAGIC_WATERING_CAN_MAX = 16;
export const CROP_STAGE_2_MS = 3000;
export const CROP_STAGE_3_MS = 6000;
export const DAY_LENGTH_MS = 330_000; // 5.5 minutes per cozy day
export const EVENING_START_MS = 230_000; // gentle golden evening starts at ~70%

export interface GardenPlotState {
  id: number;
  tilled: boolean;
  cropId: string | null;
  stage: 0 | 1 | 2 | 3;
  watered: boolean;
  plantedAt: number;
  wateredAt: number;
}

export interface SideQuestFlags {
  songbirdsSpawned: boolean;
  quakiSails: boolean;
  scarecrowPlaced: boolean;
  birdhousePlaced: boolean;
}

export interface WorldFlags {
  weedsCleared: string[];
  pickupsCollected: Record<string, number>;
  animalProductsCollected: Record<string, number>;
  treesShaken: Record<string, number>;
  fieldWheatHarvested: Record<string, number>;
  honeyCollected: Record<string, number>;
  berriesCollected: Record<string, number>;
  repairedTargets: string[];
  itemUsesRemaining: Record<string, number>;
  unlockedCharacters: string[];
  characterVariants: Record<string, string>;
  zauberbaumGifts: string[];
  festtafelItems: string[];
  festivalCelebrated: boolean;
  butterfliesSpawned: boolean;
  zauberbaumState: 'sleeping' | 'blooming';
  interiorDeco: Record<string, string>;
  chapter1Complete: boolean;
  chapter2Complete: boolean;
  chapter3Complete: boolean;
  chapter4Complete: boolean;
  chapter5Complete: boolean;
  endlessMode: boolean;
  sideQuestFlags: SideQuestFlags;
}

export interface GameSettings {
  musicEnabled: boolean;
  voiceEnabled: boolean;
  showJoystick: boolean;
}

export interface GameState {
  version: number;
  savedAt: number;
  currentLocation: string;
  playerPos: { x: number; y: number };
  unlockedLocations: string[];
  visitedLocations: string[];
  currentChapter: number;
  activeQuestId: string | null;
  completedQuests: string[];
  questProgress: Record<string, number[]>;
  unlockedSideQuests: string[];
  completedSideQuests: string[];
  sideQuestProgress: Record<string, number[]>;
  inventory: Record<string, number>;
  unlockedSeeds: string[];
  selectedHotbarItem: string | null;
  wateringCanCharges: number;
  tools: {
    watering_can: boolean;
    basket: boolean;
    rake: boolean;
    upgrades: string[];
  };
  worldFlags: WorldFlags;
  gardenPlots: GardenPlotState[];
  settings: GameSettings;
  // M4A Harvest Moon Expansion (backwards-compatible defaults on load)
  gold: number;
  dayNumber: number;
  dayTimeMs: number;
  shippingBin: Record<string, number>;
  caughtFish: string[];
  foundMinerals: string[];
  houseLevel: 1 | 2 | 3;
  ownedFurniture: string[];
  caveRocksMined: Record<string, number>;
  islandChestOpenedDay: number;
  // M4B Seasons, Weather, Greenhouse, Stickers, Wishes, Friendship & Treasure Digging
  greenhousePlots: GardenPlotState[];
  weather: WeatherId;
  unlockedStickers: string[];
  friendships: Record<string, number>;
  friendTalkedToday: string[];
  completedDailyWishes: string[];
  dugTreasureSpots: Record<string, number>;
  pettedAnimalsToday: string[];
  // M5 Classic Tools & Woodcutting / Outdoor Mining
  choppedTrees: Record<string, number>;
  outdoorRocksMined: Record<string, number>;
}

export function getWateringCanMax(state: GameState): number {
  return state.tools.upgrades.includes('magic_watering_can')
    ? MAGIC_WATERING_CAN_MAX
    : WATERING_CAN_MAX;
}

export function createInitialPlots(): GardenPlotState[] {
  return Array.from({ length: PLOT_COUNT }, (_, idx) => ({
    id: idx,
    tilled: false,
    cropId: null,
    stage: 0,
    watered: false,
    plantedAt: 0,
    wateredAt: 0,
  }));
}

export function createInitialGreenhousePlots(): GardenPlotState[] {
  return Array.from({ length: GREENHOUSE_PLOT_COUNT }, (_, idx) => ({
    id: GREENHOUSE_PLOT_ID_BASE + idx,
    tilled: false,
    cropId: null,
    stage: 0,
    watered: false,
    plantedAt: 0,
    wateredAt: 0,
  }));
}

export function tillPlot(plot: GardenPlotState): boolean {
  if (plot.tilled) return false;
  plot.tilled = true;
  return true;
}

export interface SnackDef {
  label: string;
  kind: 'eat' | 'drink';
  boostMs: number;
}

export const SNACK_ITEMS: Record<string, SnackDef> = {
  apple: { label: 'Knackiger Apfel', kind: 'eat', boostMs: 18_000 },
  strawberry: { label: 'Süße Erdbeere', kind: 'eat', boostMs: 18_000 },
  carrot: { label: 'Frische Möhre', kind: 'eat', boostMs: 15_000 },
  wild_berry: { label: 'Waldbeeren', kind: 'eat', boostMs: 16_000 },
  honey: { label: 'Blütenhonig', kind: 'drink', boostMs: 22_000 },
  karotten_muffin: { label: 'Karotten-Muffin', kind: 'eat', boostMs: 25_000 },
  erdbeertoertchen: { label: 'Erdbeertörtchen', kind: 'eat', boostMs: 28_000 },
  honig_apfel_kuchen: { label: 'Honig-Apfel-Kuchen', kind: 'eat', boostMs: 30_000 },
  fest_kuerbissuppe: { label: 'Kürbissuppe', kind: 'drink', boostMs: 28_000 },
  pilzpfanne: { label: 'Pilzpfanne', kind: 'eat', boostMs: 26_000 },
  beerenmarmelade: { label: 'Beerenmarmelade', kind: 'eat', boostMs: 24_000 },
  gluecks_blueten_trank: { label: 'Glücks-Blüten-Trank', kind: 'drink', boostMs: 32_000 },
};

export function consumeSnack(
  state: GameState,
  itemId: string,
): { ok: true; kind: 'eat' | 'drink'; boostMs: number; label: string } | null {
  const def = SNACK_ITEMS[itemId];
  if (!def) return null;
  if (!removeItem(state, itemId, 1)) return null;
  return { ok: true, ...def };
}

export function createInitialState(): GameState {
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    currentLocation: 'hofmitte',
    playerPos: { x: 23.0, y: 18.2 },
    unlockedLocations: ['hofmitte', 'innen_wohnhaus', 'gemuesegarten', 'innen_gewaechshaus', 'innen_baumhaus'],
    visitedLocations: ['hofmitte'],
    currentChapter: 1,
    activeQuestId: 'c1_q1',
    completedQuests: [],
    questProgress: {},
    unlockedSideQuests: [],
    completedSideQuests: [],
    sideQuestProgress: {},
    inventory: {},
    unlockedSeeds: ['carrot'],
    selectedHotbarItem: 'watering_can',
    wateringCanCharges: 0,
    tools: {
      watering_can: true,
      basket: true,
      rake: true,
      upgrades: [],
    },
    worldFlags: {
      weedsCleared: [],
      pickupsCollected: {},
      animalProductsCollected: {},
      treesShaken: {},
      fieldWheatHarvested: {},
      honeyCollected: {},
      berriesCollected: {},
      repairedTargets: [],
      itemUsesRemaining: {},
      unlockedCharacters: [],
      characterVariants: {},
      zauberbaumGifts: [],
      festtafelItems: [],
      festivalCelebrated: false,
      butterfliesSpawned: false,
      zauberbaumState: 'sleeping',
      interiorDeco: {},
      chapter1Complete: false,
      chapter2Complete: false,
      chapter3Complete: false,
      chapter4Complete: false,
      chapter5Complete: false,
      endlessMode: false,
      sideQuestFlags: {
        songbirdsSpawned: false,
        quakiSails: false,
        scarecrowPlaced: false,
        birdhousePlaced: false,
      },
    },
    gardenPlots: createInitialPlots(),
    settings: {
      musicEnabled: true,
      voiceEnabled: true,
      showJoystick: true,
    },
    gold: 0,
    dayNumber: 1,
    dayTimeMs: 0,
    shippingBin: {},
    caughtFish: [],
    foundMinerals: [],
    houseLevel: 1,
    ownedFurniture: [],
    caveRocksMined: {},
    islandChestOpenedDay: 0,
    greenhousePlots: createInitialGreenhousePlots(),
    weather: 'sunny',
    unlockedStickers: ['season_spring'],
    friendships: {},
    friendTalkedToday: [],
    completedDailyWishes: [],
    dugTreasureSpots: {},
    pettedAnimalsToday: [],
    choppedTrees: {},
    outdoorRocksMined: {},
  };
}

export function getItemCount(state: GameState, itemId: string): number {
  return state.inventory[itemId] ?? 0;
}

export function addItem(state: GameState, itemId: string, count = 1): void {
  state.inventory[itemId] = Math.max(0, (state.inventory[itemId] ?? 0) + count);
}

export function removeItem(state: GameState, itemId: string, count = 1): boolean {
  const current = getItemCount(state, itemId);
  if (current < count) return false;
  const next = current - count;
  if (next === 0) delete state.inventory[itemId];
  else state.inventory[itemId] = next;
  return true;
}

export function advanceGardenGrowth(state: GameState, now = Date.now()): boolean {
  let changed = false;
  const allPlots = [...state.gardenPlots, ...(state.greenhousePlots ?? [])];
  for (const plot of allPlots) {
    if (!plot.cropId || !plot.watered || plot.stage >= 3) continue;
    const elapsed = now - plot.wateredAt;
    if (elapsed >= CROP_STAGE_3_MS && plot.stage < 3) {
      plot.stage = 3;
      changed = true;
    } else if (elapsed >= CROP_STAGE_2_MS && plot.stage < 2) {
      plot.stage = 2;
      changed = true;
    }
  }
  return changed;
}

export function finishAllWateredCrops(state: GameState): void {
  const allPlots = [...state.gardenPlots, ...(state.greenhousePlots ?? [])];
  for (const plot of allPlots) {
    if (plot.cropId && plot.watered && plot.stage < 3) {
      plot.stage = 3;
    }
  }
}

export function serializeState(state: GameState): string {
  state.savedAt = Date.now();
  return JSON.stringify(state);
}

export function deserializeState(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || (parsed.version !== SAVE_VERSION && parsed.version !== 1)) {
      return null;
    }
    const base = createInitialState();
    const plots = createInitialPlots();
    if (Array.isArray(parsed.gardenPlots)) {
      parsed.gardenPlots.forEach((p, idx) => {
        if (idx < PLOT_COUNT && p) {
          plots[idx] = {
            ...plots[idx],
            ...p,
            id: idx,
            tilled: typeof p.tilled === 'boolean' ? p.tilled : Boolean(p.cropId),
          };
        }
      });
    }
    const migratedPos =
      parsed.version === 1 ? base.playerPos : parsed.playerPos ?? base.playerPos;

    const ghPlots = createInitialGreenhousePlots();
    if (Array.isArray(parsed.greenhousePlots)) {
      parsed.greenhousePlots.forEach((p, idx) => {
        if (idx < GREENHOUSE_PLOT_COUNT && p) {
          ghPlots[idx] = {
            ...ghPlots[idx],
            ...p,
            id: GREENHOUSE_PLOT_ID_BASE + idx,
            tilled: typeof p.tilled === 'boolean' ? p.tilled : Boolean(p.cropId),
          };
        }
      });
    }
    const unlockedLocs = Array.isArray(parsed.unlockedLocations)
      ? [...parsed.unlockedLocations]
      : [...base.unlockedLocations];
    if (!unlockedLocs.includes('innen_gewaechshaus')) unlockedLocs.push('innen_gewaechshaus');
    if (!unlockedLocs.includes('innen_baumhaus')) unlockedLocs.push('innen_baumhaus');

    return {
      ...base,
      ...parsed,
      version: SAVE_VERSION,
      playerPos: migratedPos,
      unlockedLocations: unlockedLocs,
      tools: { ...base.tools, ...(parsed.tools ?? {}) },
      worldFlags: {
        ...base.worldFlags,
        ...(parsed.worldFlags ?? {}),
        honeyCollected: { ...(parsed.worldFlags?.honeyCollected ?? {}) },
        berriesCollected: { ...(parsed.worldFlags?.berriesCollected ?? {}) },
        characterVariants: { ...(parsed.worldFlags?.characterVariants ?? {}) },
        zauberbaumGifts: Array.isArray(parsed.worldFlags?.zauberbaumGifts) ? [...parsed.worldFlags.zauberbaumGifts] : [],
        festtafelItems: Array.isArray(parsed.worldFlags?.festtafelItems) ? [...parsed.worldFlags.festtafelItems] : [],
        sideQuestFlags: {
          ...base.worldFlags.sideQuestFlags,
          ...(parsed.worldFlags?.sideQuestFlags ?? {}),
        },
      },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      inventory: { ...(parsed.inventory ?? {}) },
      questProgress: { ...(parsed.questProgress ?? {}) },
      sideQuestProgress: { ...(parsed.sideQuestProgress ?? {}) },
      gardenPlots: plots,
      gold: typeof parsed.gold === 'number' && Number.isFinite(parsed.gold) ? Math.max(0, Math.floor(parsed.gold)) : 0,
      dayNumber: typeof parsed.dayNumber === 'number' && parsed.dayNumber >= 1 ? Math.floor(parsed.dayNumber) : 1,
      dayTimeMs: typeof parsed.dayTimeMs === 'number' && parsed.dayTimeMs >= 0 ? parsed.dayTimeMs : 0,
      shippingBin: { ...(parsed.shippingBin ?? {}) },
      caughtFish: Array.isArray(parsed.caughtFish) ? [...parsed.caughtFish] : [],
      foundMinerals: Array.isArray(parsed.foundMinerals) ? [...parsed.foundMinerals] : [],
      houseLevel: parsed.houseLevel === 2 || parsed.houseLevel === 3 ? parsed.houseLevel : 1,
      ownedFurniture: Array.isArray(parsed.ownedFurniture) ? [...parsed.ownedFurniture] : [],
      caveRocksMined: { ...(parsed.caveRocksMined ?? {}) },
      islandChestOpenedDay: typeof parsed.islandChestOpenedDay === 'number' ? parsed.islandChestOpenedDay : 0,
      greenhousePlots: ghPlots,
      weather: parsed.weather === 'rain' || parsed.weather === 'snow' ? parsed.weather : 'sunny',
      unlockedStickers: Array.isArray(parsed.unlockedStickers) ? [...parsed.unlockedStickers] : ['season_spring'],
      friendships: { ...(parsed.friendships ?? {}) },
      friendTalkedToday: Array.isArray(parsed.friendTalkedToday) ? [...parsed.friendTalkedToday] : [],
      completedDailyWishes: Array.isArray(parsed.completedDailyWishes) ? [...parsed.completedDailyWishes] : [],
      dugTreasureSpots: { ...(parsed.dugTreasureSpots ?? {}) },
      pettedAnimalsToday: Array.isArray(parsed.pettedAnimalsToday) ? [...parsed.pettedAnimalsToday] : [],
      choppedTrees: { ...(parsed.choppedTrees ?? {}) },
      outdoorRocksMined: { ...(parsed.outdoorRocksMined ?? {}) },
    };
  } catch {
    return null;
  }
}

type NativeSaveHook = (slot: 1 | 2 | 3, serialized: string) => void;
let nativeSaveHook: NativeSaveHook | null = null;

export function setNativeSaveHook(hook: NativeSaveHook | null): void {
  nativeSaveHook = hook;
}

function getActiveSlotFromLs(): 1 | 2 | 3 {
  try {
    const active = window.localStorage.getItem('glueckshof_active_slot');
    if (active === '2') return 2;
    if (active === '3') return 3;
  } catch {
    // ignore
  }
  return 1;
}

export function hasSavedGame(): boolean {
  try {
    if (deserializeState(window.localStorage.getItem(SAVE_STORAGE_KEY)) !== null) return true;
    return (
      deserializeState(window.localStorage.getItem('glueckshof_save_slot_1')) !== null ||
      deserializeState(window.localStorage.getItem('glueckshof_save_slot_2')) !== null ||
      deserializeState(window.localStorage.getItem('glueckshof_save_slot_3')) !== null
    );
  } catch {
    return false;
  }
}

export function loadSavedGame(): GameState {
  try {
    const slotNum = getActiveSlotFromLs();
    const slotLoaded = deserializeState(window.localStorage.getItem(`glueckshof_save_slot_${slotNum}`));
    if (slotLoaded) return slotLoaded;
    const loaded = deserializeState(window.localStorage.getItem(SAVE_STORAGE_KEY));
    if (loaded) return loaded;
  } catch {
    // ignore storage errors
  }
  return createInitialState();
}

export function saveGame(state: GameState): void {
  try {
    const serialized = serializeState(state);
    const slotNum = getActiveSlotFromLs();
    window.localStorage.setItem(SAVE_STORAGE_KEY, serialized);
    window.localStorage.setItem(`glueckshof_save_slot_${slotNum}`, serialized);
    nativeSaveHook?.(slotNum, serialized);
  } catch {
    // ignore storage quota errors
  }
}

export function clearSavedGame(): void {
  try {
    const slotNum = getActiveSlotFromLs();
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
    window.localStorage.removeItem(`glueckshof_save_slot_${slotNum}`);
  } catch {
    // ignore storage errors
  }
}
