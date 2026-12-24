import type { GameState } from './gameState';

export type StickerCategory =
  | 'crops'
  | 'fish'
  | 'minerals'
  | 'treasures'
  | 'animals'
  | 'seasons';

export interface StickerDef {
  id: string;
  name: string;
  icon: string;
  category: StickerCategory;
}

export const STICKER_CATEGORIES: Array<{ id: 'all' | StickerCategory; label: string }> = [
  { id: 'all', label: 'Alle' },
  { id: 'crops', label: 'Ernte' },
  { id: 'fish', label: 'Fische' },
  { id: 'minerals', label: 'Höhle' },
  { id: 'treasures', label: 'Schätze' },
  { id: 'animals', label: 'Tiere' },
  { id: 'seasons', label: 'Orte & Zeit' },
];

export const STICKER_CATALOG: StickerDef[] = [
  // Crops (6)
  { id: 'crop_carrot', name: 'Möhre', icon: 'carrot', category: 'crops' },
  { id: 'crop_wheat', name: 'Weizen', icon: 'wheat', category: 'crops' },
  { id: 'crop_strawberry', name: 'Erdbeere', icon: 'strawberry', category: 'crops' },
  { id: 'crop_sunflower', name: 'Sonnenblume', icon: 'sunflower', category: 'crops' },
  { id: 'crop_pumpkin', name: 'Kürbis', icon: 'pumpkin', category: 'crops' },
  { id: 'crop_apple', name: 'Apfel', icon: 'apple', category: 'crops' },
  // Fish (6)
  { id: 'fish_bluegill', name: 'Flussfisch', icon: 'fish_bluegill', category: 'fish' },
  { id: 'fish_goldfish', name: 'Goldkarpfen', icon: 'fish_goldfish', category: 'fish' },
  { id: 'fish_perch', name: 'Sonnenbarsch', icon: 'fish_perch', category: 'fish' },
  { id: 'fish_trout', name: 'Forelle', icon: 'fish_trout', category: 'fish' },
  { id: 'fish_salmon', name: 'Silberlachs', icon: 'fish_salmon', category: 'fish' },
  { id: 'fish_pike', name: 'Glitzer-Hecht', icon: 'fish_pike', category: 'fish' },
  // Cave Minerals (6)
  { id: 'min_copper_ore', name: 'Kupfererz', icon: 'copper_ore', category: 'minerals' },
  { id: 'min_gold_ore', name: 'Golderz', icon: 'gold_ore', category: 'minerals' },
  { id: 'min_crystal_blue', name: 'Blauer Kristall', icon: 'crystal_blue', category: 'minerals' },
  { id: 'min_crystal_amber', name: 'Bernstein', icon: 'crystal_amber', category: 'minerals' },
  { id: 'min_crystal_green', name: 'Smaragd', icon: 'crystal_green', category: 'minerals' },
  { id: 'min_crystal_violet', name: 'Amethyst', icon: 'crystal_violet', category: 'minerals' },
  // Treasures (6)
  { id: 'treasure_acorn', name: 'Gold-Eichel', icon: 'treasure_acorn', category: 'treasures' },
  { id: 'treasure_compass', name: 'Alter Kompass', icon: 'treasure_compass', category: 'treasures' },
  { id: 'treasure_key', name: 'Glücks-Schlüssel', icon: 'treasure_key', category: 'treasures' },
  { id: 'treasure_feather', name: 'Blaufeder', icon: 'treasure_feather', category: 'treasures' },
  { id: 'treasure_letter', name: 'Geheimbrief', icon: 'treasure_letter', category: 'treasures' },
  { id: 'treasure_pinecone', name: 'Waldzapfen', icon: 'treasure_pinecone', category: 'treasures' },
  // Animals (6)
  { id: 'animal_pony', name: 'Pony Sternchen', icon: 'pony', category: 'animals' },
  { id: 'animal_pig', name: 'Schweinchen', icon: 'animal_pig', category: 'animals' },
  { id: 'animal_goat', name: 'Bergziege', icon: 'animal_goat', category: 'animals' },
  { id: 'animal_hedgehog', name: 'Igel', icon: 'animal_hedgehog', category: 'animals' },
  { id: 'animal_fawn', name: 'Rehkitz', icon: 'animal_fawn', category: 'animals' },
  { id: 'animal_owl', name: 'Schneeeule', icon: 'animal_owl', category: 'animals' },
  // Seasons & Secret Places (6)
  { id: 'season_spring', name: 'Frühling', icon: 'season_spring', category: 'seasons' },
  { id: 'season_summer', name: 'Sommer', icon: 'season_summer', category: 'seasons' },
  { id: 'season_autumn', name: 'Herbst', icon: 'season_autumn', category: 'seasons' },
  { id: 'season_winter', name: 'Winter', icon: 'season_winter', category: 'seasons' },
  { id: 'place_greenhouse', name: 'Gewächshaus', icon: 'greenhouse', category: 'seasons' },
  { id: 'place_treehouse', name: 'Baumhaus', icon: 'treehouse', category: 'seasons' },
];

export function unlockSticker(state: GameState, stickerId: string): boolean {
  if (!STICKER_CATALOG.some((s) => s.id === stickerId)) return false;
  if (!Array.isArray(state.unlockedStickers)) state.unlockedStickers = [];
  if (state.unlockedStickers.includes(stickerId)) return false;
  state.unlockedStickers.push(stickerId);
  return true;
}

export function getStickerProgress(state: GameState): { unlocked: number; total: number } {
  const valid = new Set(STICKER_CATALOG.map((s) => s.id));
  const unlocked = (state.unlockedStickers ?? []).filter((id) => valid.has(id)).length;
  return { unlocked, total: STICKER_CATALOG.length };
}

export function getStickerDef(stickerId: string): StickerDef | undefined {
  return STICKER_CATALOG.find((s) => s.id === stickerId);
}
