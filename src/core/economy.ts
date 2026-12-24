import {
  EVENING_START_MS,
  addItem,
  finishAllWateredCrops,
  getItemCount,
  removeItem,
  type GameState,
} from './gameState';
import { getSeasonFromDay, rollDailyWeather, type SeasonId, type WeatherId } from './seasons';
import { unlockSticker } from './stickers';

export const EXTRA_ITEM_NAMES: Record<string, string> = {
  stone: 'Stein',
  copper_ore: 'Kupfererz',
  gold_ore: 'Golderz',
  crystal_blue: 'Blauer Kristall',
  crystal_amber: 'Bernstein-Kristall',
  crystal_green: 'Smaragd-Kristall',
  crystal_violet: 'Amethyst-Kristall',
  fish_goldfish: 'Goldkarpfen',
  fish_bluegill: 'Blauer Flussfisch',
  fish_perch: 'Sonnenbarsch',
  fish_trout: 'Regenbogenforelle',
  fish_salmon: 'Silberlachs',
  fish_pike: 'Glitzer-Hecht',
  fishing_rod: 'Angel',
  pickaxe: 'Spitzhacke',
  axe: 'Axt',
  hoe: 'Hacke',
  // M4B Treasures
  treasure_acorn: 'Gold-Eichel',
  treasure_compass: 'Alter Kompass',
  treasure_key: 'Glücks-Schlüssel',
  treasure_feather: 'Blaue Glücksfeder',
  treasure_letter: 'Geheimer Brief',
  treasure_pinecone: 'Funkel-Zapfen',
};

export const ITEM_SELL_PRICES: Record<string, number> = {
  // Crops
  carrot: 12,
  wheat: 10,
  strawberry: 22,
  sunflower: 28,
  pumpkin: 40,
  // Forage & animal products
  apple: 14,
  wild_berry: 12,
  meadow_flower: 10,
  mushroom: 16,
  honey: 30,
  egg: 18,
  wool: 24,
  sparkle_pebble: 25,
  wood: 5,
  pebble: 5,
  // Crafted goods & food
  holzbrett: 15,
  mehl: 18,
  karotten_muffin: 42,
  beerenmarmelade: 55,
  fest_kuerbissuppe: 65,
  honig_apfel_kuchen: 75,
  pilzpfanne: 58,
  erdbeertoertchen: 60,
  blumenkranz: 36,
  // Fish (evening fish worth extra!)
  fish_bluegill: 22,
  fish_goldfish: 25,
  fish_perch: 28,
  fish_trout: 38,
  fish_salmon: 52,
  fish_pike: 75,
  // Cave stones, ores & crystals
  stone: 8,
  copper_ore: 24,
  gold_ore: 52,
  crystal_blue: 70,
  crystal_amber: 75,
  crystal_green: 80,
  crystal_violet: 95,
  // M4B Treasures
  treasure_acorn: 45,
  treasure_pinecone: 50,
  treasure_feather: 55,
  treasure_letter: 65,
  treasure_compass: 75,
  treasure_key: 80,
};

export interface FishDef {
  id: string;
  name: string;
  animKey: string;
  jumpAnimKey: string;
  price: number;
  eveningBonus?: boolean;
}

export const FISH_CATALOG: FishDef[] = [
  { id: 'fish_bluegill', name: 'Blauer Flussfisch', animKey: 'extra_fish_swim_bluegill', jumpAnimKey: 'extra_fish_jump_bluegill', price: 22 },
  { id: 'fish_goldfish', name: 'Goldkarpfen', animKey: 'extra_fish_swim_goldfish', jumpAnimKey: 'extra_fish_jump_goldfish', price: 25 },
  { id: 'fish_perch', name: 'Sonnenbarsch', animKey: 'extra_fish_swim_bluegill', jumpAnimKey: 'extra_fish_jump_bluegill', price: 28 },
  { id: 'fish_trout', name: 'Regenbogenforelle', animKey: 'extra_fish_swim_trout', jumpAnimKey: 'extra_fish_jump_trout', price: 38 },
  { id: 'fish_salmon', name: 'Silberlachs', animKey: 'extra_fish_swim_salmon', jumpAnimKey: 'extra_fish_jump_salmon', price: 52, eveningBonus: true },
  { id: 'fish_pike', name: 'Glitzer-Hecht', animKey: 'extra_fish_swim_trout', jumpAnimKey: 'extra_fish_jump_trout', price: 75, eveningBonus: true },
];

export interface HouseUpgradeDef {
  level: 2 | 3;
  name: string;
  icon: string;
  gold: number;
  items: Array<{ item: string; count: number }>;
  desc: string;
}

export const HOUSE_UPGRADES: HouseUpgradeDef[] = [
  {
    level: 2,
    name: 'Großes Bauernhaus',
    icon: 'house_l2',
    gold: 150,
    items: [
      { item: 'wood', count: 6 },
      { item: 'stone', count: 4 },
    ],
    desc: 'Blaues Bauernhaus mit gemütlicher Küche & Leseecke!',
  },
  {
    level: 3,
    name: 'Glückshof-Villa',
    icon: 'house_l3',
    gold: 350,
    items: [
      { item: 'wood', count: 10 },
      { item: 'stone', count: 8 },
      { item: 'copper_ore', count: 2 },
    ],
    desc: 'Großes grünes Landhaus mit Spielecke & Dach-Treppe!',
  },
];

export interface FurnitureDef {
  id: string;
  name: string;
  icon: string;
  gold: number;
  desc: string;
}

export const FURNITURE_CATALOG: FurnitureDef[] = [
  { id: 'aquarium', name: 'Fisch-Aquarium', icon: 'aquarium', gold: 80, desc: 'Hier schwimmen alle gefangenen Fische!' },
  { id: 'crystal_shelf', name: 'Kristall-Regal', icon: 'crystal_shelf', gold: 70, desc: 'Zeigt deine funkelnden Höhlen-Kristalle!' },
  { id: 'star_rug', name: 'Sternen-Teppich', icon: 'star_rug', gold: 45, desc: 'Weicher blauer Teppich mit Goldsternen.' },
  { id: 'fairy_lights', name: 'Lichterkette', icon: 'fairy_lights', gold: 50, desc: 'Bunte Lichter für gemütliche Abende.' },
  { id: 'armchair', name: 'Kuschel-Sessel', icon: 'armchair', gold: 60, desc: 'Ein roter Sessel zum Ausruhen.' },
  { id: 'pet_bed', name: 'Haustier-Körbchen', icon: 'pet_bed', gold: 55, desc: 'Hier schläft dein kleiner Hof-Freund.' },
];

export function getSellPrice(itemId: string): number {
  return ITEM_SELL_PRICES[itemId] ?? 0;
}

export function isSellable(itemId: string): boolean {
  return getSellPrice(itemId) > 0;
}

export function isEvening(state: GameState): boolean {
  return state.dayTimeMs >= EVENING_START_MS;
}

export function addToShippingBin(state: GameState, itemId: string, count = 1): boolean {
  if (!isSellable(itemId) || count <= 0) return false;
  if (getItemCount(state, itemId) < count) return false;
  removeItem(state, itemId, count);
  state.shippingBin[itemId] = (state.shippingBin[itemId] ?? 0) + count;
  return true;
}

export function getShippingBinValue(state: GameState): number {
  let sum = 0;
  for (const [id, count] of Object.entries(state.shippingBin)) {
    sum += getSellPrice(id) * count;
  }
  return sum;
}

export interface DaySummaryLine {
  itemId: string;
  count: number;
  unitPrice: number;
  subtotal: number;
}

export interface DaySummary {
  dayEnded: number;
  nextDay: number;
  lines: DaySummaryLine[];
  totalGoldEarned: number;
  newGoldBalance: number;
  prevSeason: SeasonId;
  nextSeason: SeasonId;
  seasonChanged: boolean;
  nextWeather: WeatherId;
  autoWateredByRain: boolean;
}

export function settleEndOfDay(state: GameState): DaySummary {
  const lines: DaySummaryLine[] = [];
  let total = 0;
  for (const [itemId, count] of Object.entries(state.shippingBin)) {
    if (count <= 0) continue;
    const unitPrice = getSellPrice(itemId);
    const subtotal = unitPrice * count;
    lines.push({ itemId, count, unitPrice, subtotal });
    total += subtotal;
  }
  state.gold += total;
  state.shippingBin = {};
  const dayEnded = state.dayNumber;
  const prevSeason = getSeasonFromDay(dayEnded);
  state.dayNumber += 1;
  state.dayTimeMs = 0;
  const nextSeason = getSeasonFromDay(state.dayNumber);
  const seasonChanged = nextSeason !== prevSeason;
  const nextWeather = rollDailyWeather(state.dayNumber, nextSeason);
  state.weather = nextWeather;
  unlockSticker(state, `season_${nextSeason}`);

  // Overnight farm magic: watered crops finish growing, cave rocks & forageables refill!
  finishAllWateredCrops(state);
  let autoWateredByRain = false;
  if (nextWeather === 'rain') {
    const now = Date.now();
    for (const plot of state.gardenPlots) {
      if (plot.cropId && plot.stage < 3) {
        plot.watered = true;
        plot.wateredAt = now;
        autoWateredByRain = true;
      }
    }
  }
  state.caveRocksMined = {};
  state.worldFlags.berriesCollected = {};
  state.worldFlags.honeyCollected = {};
  state.worldFlags.animalProductsCollected = {};
  state.worldFlags.treesShaken = {};
  state.worldFlags.fieldWheatHarvested = {};
  state.friendTalkedToday = [];
  state.completedDailyWishes = [];
  state.dugTreasureSpots = {};
  state.pettedAnimalsToday = [];
  state.choppedTrees = {};
  state.outdoorRocksMined = {};

  return {
    dayEnded,
    nextDay: state.dayNumber,
    lines,
    totalGoldEarned: total,
    newGoldBalance: state.gold,
    prevSeason,
    nextSeason,
    seasonChanged,
    nextWeather,
    autoWateredByRain,
  };
}

export function canPurchaseHouseUpgrade(state: GameState, targetLevel: 2 | 3): boolean {
  if (state.houseLevel !== targetLevel - 1) return false;
  const def = HOUSE_UPGRADES.find((u) => u.level === targetLevel);
  if (!def) return false;
  if (state.gold < def.gold) return false;
  return def.items.every((req) => getItemCount(state, req.item) >= req.count);
}

export function purchaseHouseUpgrade(state: GameState, targetLevel: 2 | 3): boolean {
  if (!canPurchaseHouseUpgrade(state, targetLevel)) return false;
  const def = HOUSE_UPGRADES.find((u) => u.level === targetLevel)!;
  state.gold -= def.gold;
  for (const req of def.items) {
    removeItem(state, req.item, req.count);
  }
  state.houseLevel = targetLevel;
  return true;
}

export function canPurchaseFurniture(state: GameState, furnitureId: string): boolean {
  if (state.ownedFurniture.includes(furnitureId)) return false;
  const def = FURNITURE_CATALOG.find((f) => f.id === furnitureId);
  if (!def) return false;
  return state.gold >= def.gold;
}

export function purchaseFurniture(state: GameState, furnitureId: string): boolean {
  if (!canPurchaseFurniture(state, furnitureId)) return false;
  const def = FURNITURE_CATALOG.find((f) => f.id === furnitureId)!;
  state.gold -= def.gold;
  state.ownedFurniture.push(furnitureId);
  return true;
}

export function rollFishCatch(evening: boolean, rng: () => number = Math.random): FishDef {
  const pool = evening
    ? [
        FISH_CATALOG[0], FISH_CATALOG[1], FISH_CATALOG[2],
        FISH_CATALOG[3], FISH_CATALOG[3],
        FISH_CATALOG[4], FISH_CATALOG[4], FISH_CATALOG[4],
        FISH_CATALOG[5], FISH_CATALOG[5],
      ]
    : [
        FISH_CATALOG[0], FISH_CATALOG[0],
        FISH_CATALOG[1], FISH_CATALOG[1],
        FISH_CATALOG[2], FISH_CATALOG[2],
        FISH_CATALOG[3], FISH_CATALOG[3],
        FISH_CATALOG[4],
      ];
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx];
}

export function recordFishCatch(state: GameState, fishId: string): void {
  addItem(state, fishId, 1);
  if (!state.caughtFish.includes(fishId)) {
    state.caughtFish.push(fishId);
  }
}

export function recordMineralFind(state: GameState, itemId: string): void {
  addItem(state, itemId, 1);
  if (itemId.startsWith('crystal_') || itemId === 'copper_ore' || itemId === 'gold_ore') {
    if (!state.foundMinerals.includes(itemId)) {
      state.foundMinerals.push(itemId);
    }
  }
}
