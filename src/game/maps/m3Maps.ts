import type { WorldMapDef } from './worldData';
import blumenhuegelTmjRaw from './tiled/blumenhuegel.tmj?raw';
import beerenpfadTmjRaw from './tiled/beerenpfad.tmj?raw';
import picknickwieseTmjRaw from './tiled/picknickwiese.tmj?raw';
import { parseTmjMap } from './tmjLoader';

// ===========================================================================
// 1. BLUMENHÜGEL, 2. BEERENPFAD, 3. PICKNICKWIESE — Loaded from tiled/*.tmj
// ===========================================================================
export const blumenhuegelMap: WorldMapDef = parseTmjMap(blumenhuegelTmjRaw);
export const beerenpfadMap: WorldMapDef = parseTmjMap(beerenpfadTmjRaw);
export const picknickwieseMap: WorldMapDef = parseTmjMap(picknickwieseTmjRaw);

export const M3_WORLD_MAPS: Record<string, WorldMapDef> = {
  blumenhuegel: blumenhuegelMap,
  beerenpfad: beerenpfadMap,
  picknickwiese: picknickwieseMap,
};
