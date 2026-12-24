import { COZY_TILE_IDS } from '../../art/cozyTileMap';

export type BlobTerrain = 'path' | 'pond' | 'farm' | 'farm_wet' | 'cobble' | 'straw' | 'cliff';

/**
 * Picks organic 4x4 clumped grass (64px repeat) matching cozy_farm_tileset_v1 README.
 */
export function getGrassTileId(tx: number, ty: number, dark = false): number {
  const idx = ((tx % 4) + 4) % 4 + 4 * (((ty % 4) + 4) % 4);
  const key = dark ? `grass_dark_${idx}` : `grass_${idx}`;
  return COZY_TILE_IDS[key] ?? COZY_TILE_IDS.grass_0 ?? 0;
}

/**
 * Computes exact 8-bit neighbor key `<prefix>_n e s w ne se sw nw` (corners gated by cardinals)
 * matching cozy_farm_tileset_v1's 47-tile blob tileset layout.
 */
export function getBlobTileId(
  prefix: BlobTerrain,
  has: (tx: number, ty: number) => boolean,
  tx: number,
  ty: number,
): number {
  const n = has(tx, ty - 1);
  const e = has(tx + 1, ty);
  const s = has(tx, ty + 1);
  const w = has(tx - 1, ty);
  const ne = n && e && has(tx + 1, ty - 1);
  const se = s && e && has(tx + 1, ty + 1);
  const sw = s && w && has(tx - 1, ty + 1);
  const nw = n && w && has(tx - 1, ty - 1);

  const mask = `${n ? 1 : 0}${e ? 1 : 0}${s ? 1 : 0}${w ? 1 : 0}${ne ? 1 : 0}${se ? 1 : 0}${sw ? 1 : 0}${nw ? 1 : 0}`;
  const key = `${prefix}_${mask}`;
  return COZY_TILE_IDS[key] ?? COZY_TILE_IDS[`${prefix}_11111111`] ?? 0;
}

/**
 * Auto-joining fence bitmask: 1=N, 2=E, 4=S, 8=W.
 */
export function getFenceMask(has: (tx: number, ty: number) => boolean, tx: number, ty: number): number {
  let mask = 0;
  if (has(tx, ty - 1)) mask |= 1;
  if (has(tx + 1, ty)) mask |= 2;
  if (has(tx, ty + 1)) mask |= 4;
  if (has(tx - 1, ty)) mask |= 8;
  return mask;
}
