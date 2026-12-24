import { addItem, type GameState } from './gameState';
import { unlockSticker } from './stickers';

export interface TreasureDef {
  id: string;
  name: string;
  sellPrice: number;
  stickerId: string;
}

export const TREASURE_CATALOG: TreasureDef[] = [
  { id: 'treasure_acorn', name: 'Gold-Eichel', sellPrice: 45, stickerId: 'treasure_acorn' },
  { id: 'treasure_compass', name: 'Alter Kompass', sellPrice: 75, stickerId: 'treasure_compass' },
  { id: 'treasure_key', name: 'Glücks-Schlüssel', sellPrice: 80, stickerId: 'treasure_key' },
  { id: 'treasure_feather', name: 'Blaue Glücksfeder', sellPrice: 55, stickerId: 'treasure_feather' },
  { id: 'treasure_letter', name: 'Geheimer Brief', sellPrice: 65, stickerId: 'treasure_letter' },
  { id: 'treasure_pinecone', name: 'Funkel-Zapfen', sellPrice: 50, stickerId: 'treasure_pinecone' },
];

export interface DigSpotDef {
  id: string;
  location: string;
  x: number;
  y: number;
}

export const DIG_SPOT_POOL: DigSpotDef[] = [
  { id: 'dig_hm_1', location: 'hofmitte', x: 18.4, y: 24.4 },
  { id: 'dig_hm_2', location: 'hofmitte', x: 40.4, y: 21.8 },
  { id: 'dig_gg_1', location: 'gemuesegarten', x: 10.6, y: 23.6 },
  { id: 'dig_gg_2', location: 'gemuesegarten', x: 27.6, y: 27.2 },
  { id: 'dig_tw_1', location: 'tierwiese', x: 29.5, y: 25.4 },
  { id: 'dig_hw_1', location: 'holzwerkstatt', x: 16.5, y: 24.0 },
  { id: 'dig_wt_1', location: 'waldteich', x: 35.2, y: 15.6 },
  { id: 'dig_gs_1', location: 'glitzersee', x: 34.4, y: 12.6 },
  { id: 'dig_bh_1', location: 'blumenhuegel', x: 14.8, y: 22.4 },
  { id: 'dig_bp_1', location: 'beerenpfad', x: 24.2, y: 22.0 },
  { id: 'dig_pw_1', location: 'picknickwiese', x: 16.4, y: 23.8 },
];

/**
 * Returns 2 deterministic active treasure dig spots per day.
 * Spot #1 is always in `hofmitte` or `gemuesegarten` so every player finds one easily!
 */
export function getDailyDigSpots(dayNumber: number, unlockedLocations: string[]): DigSpotDef[] {
  const starterPool = DIG_SPOT_POOL.filter(
    (s) => s.location === 'hofmitte' || s.location === 'gemuesegarten',
  );
  const first = starterPool[Math.abs(dayNumber * 3) % starterPool.length];

  const unlockedSet = new Set(unlockedLocations);
  const otherPool = DIG_SPOT_POOL.filter(
    (s) => s.id !== first.id && unlockedSet.has(s.location),
  );
  const second = otherPool.length
    ? otherPool[Math.abs(dayNumber * 7 + 2) % otherPool.length]
    : starterPool[(Math.abs(dayNumber * 3) + 1) % starterPool.length];

  return [first, second];
}

export interface DigResult {
  ok: boolean;
  treasure: TreasureDef | null;
  bonusGold: number;
  newSticker: boolean;
}

export function digTreasureSpot(state: GameState, spotId: string): DigResult {
  if (!state.dugTreasureSpots) state.dugTreasureSpots = {};
  if (state.dugTreasureSpots[spotId] === state.dayNumber) {
    return { ok: false, treasure: null, bonusGold: 0, newSticker: false };
  }
  const hash = spotId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), state.dayNumber * 11);
  const treasure = TREASURE_CATALOG[Math.abs(hash) % TREASURE_CATALOG.length];
  addItem(state, treasure.id, 1);
  const bonusGold = 15;
  state.gold += bonusGold;
  state.dugTreasureSpots[spotId] = state.dayNumber;
  const newSticker = unlockSticker(state, treasure.stickerId);
  return { ok: true, treasure, bonusGold, newSticker };
}
