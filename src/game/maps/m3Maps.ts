import type { FenceCell, WorldMapDef } from './worldData';

const inRect = (x: number, y: number, x1: number, y1: number, x2: number, y2: number): boolean =>
  x >= x1 && x <= x2 && y >= y1 && y <= y2;

const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): boolean => {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1.0;
};

function fenceLine(x1: number, y1: number, x2: number, y2: number, style: 'wood' | 'white'): FenceCell[] {
  const cells: FenceCell[] = [];
  const dx = Math.sign(x2 - x1);
  const dy = Math.sign(y2 - y1);
  let x = x1;
  let y = y1;
  while (true) {
    cells.push({ tx: x, ty: y, style, solid: true });
    if (x === x2 && y === y2) break;
    x += dx;
    y += dy;
  }
  return cells;
}

// ===========================================================================
// 1. BLUMENHÜGEL (48 x 36) — Pip, Lottas Basteltisch, Bienenstöcke, Blumenmeer
// ===========================================================================
export const blumenhuegelMap: WorldMapDef = {
  id: 'blumenhuegel',
  name: 'Blumenhügel',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 22.0, y: 20.5 },
  hasCliff: (_tx, ty) => ty <= 2,
  hasCobble: (tx, ty) => inRect(tx, ty, 17, 12, 29, 18),
  hasPath: (tx, ty) =>
    // West road <-> Fridas Mühle
    inRect(tx, ty, 0, 18, 17, 20) ||
    // South path <-> Beerenpfad
    inRect(tx, ty, 22, 18, 24, 35) ||
    // Side spur east to beehives
    inRect(tx, ty, 29, 15, 36, 17),
  colliders: [
    { x: 0, y: 0, w: 48, h: 4 },
    { x: 0, y: 34.8, w: 21, h: 1.2 },
    { x: 26, y: 34.8, w: 22, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 18 },
    { x: 0, y: 21, w: 1, h: 15 },
    { x: 46.8, y: 0, w: 1.2, h: 36 },
  ],
  exits: [
    {
      id: 'bh_to_muehle',
      targetLocation: 'muehle_backkueche',
      spawnX: 43.2,
      spawnY: 19.5,
      x: 0,
      y: 18,
      w: 1.8,
      h: 3,
      label: 'Fridas Mühle',
    },
    {
      id: 'bh_to_beerenpfad',
      targetLocation: 'beerenpfad',
      spawnX: 23.5,
      spawnY: 6.2,
      x: 21,
      y: 34,
      w: 5,
      h: 2,
      label: 'Beerenpfad',
    },
  ],
  fences: [
    ...fenceLine(3, 16, 12, 16, 'white'),
    ...fenceLine(3, 22, 12, 22, 'white'),
    ...fenceLine(31, 12, 38, 12, 'white'),
    ...fenceLine(38, 12, 38, 17, 'white'),
  ],
  props: [
    // Northern blossom cliff forest
    { id: 'bh_p1', texture: 'prop_tree_blossom', x: 5, y: 3.4 },
    { id: 'bh_p2', texture: 'prop_tree_birch', x: 13, y: 3.3 },
    { id: 'bh_p3', texture: 'prop_tree_blossom', x: 21, y: 3.3 },
    { id: 'bh_p4', texture: 'prop_tree_oak', x: 30, y: 3.4 },
    { id: 'bh_p5', texture: 'prop_tree_blossom', x: 39, y: 3.3 },
    { id: 'bh_p6', texture: 'prop_tree_birch', x: 45, y: 3.4 },
    // Lottas Bastel- & Webtisch (crafting station!)
    {
      id: 'lottas_basteltisch',
      texture: 'bldg_basteltisch',
      x: 23.0,
      y: 15.2,
      solid: { w: 2.8, h: 1.2, offsetY: -0.2 },
      interactive: 'lottas_basteltisch',
      label: 'Lottas Basteltisch',
    },
    // Pip (squirrel messenger) & Lotta (sheep crafter)
    {
      id: 'pip',
      texture: 'pip_0',
      x: 19.8,
      y: 16.4,
      interactive: 'pip',
      label: 'Pip',
    },
    {
      id: 'lotta_bh',
      texture: 'anim_sheep_idle',
      x: 26.4,
      y: 16.0,
      interactive: 'lotta',
      label: 'Lotta',
    },
    // Beehives (honey source!)
    {
      id: 'bienenstock',
      texture: 'prop_beehive',
      x: 33.2,
      y: 14.8,
      solid: { w: 1.1, h: 0.9 },
      interactive: 'bienenstock',
      label: 'Honig sammeln',
    },
    {
      id: 'bienenstock_2',
      texture: 'prop_beehive',
      x: 35.8,
      y: 15.0,
      solid: { w: 1.1, h: 0.9 },
      interactive: 'bienenstock',
      label: 'Honig sammeln',
    },
    // Grounded wooden benches & craft clutter
    { id: 'bh_bench1', texture: 'prop_bench', x: 20.0, y: 12.8, solid: { w: 1.6, h: 0.6 } },
    { id: 'bh_basket', texture: 'prop_crate_apples', x: 26.8, y: 13.0, solid: { w: 0.9, h: 0.6 } },
    { id: 'bh_sign_s', texture: 'prop_sign_arrow', x: 20.5, y: 31.8, label: 'Beerenpfad' },
    { id: 'bh_sign_w', texture: 'prop_sign_arrow', x: 4.0, y: 17.4, label: 'Fridas Mühle' },
    // Grounded standing lamp posts (no floating hanging lanterns!)
    { id: 'bh_lamp1', texture: 'prop_lamp_post', x: 17.6, y: 18.0, solid: { w: 0.5, h: 0.5 } },
    { id: 'bh_lamp2', texture: 'prop_lamp_post', x: 28.4, y: 18.0, solid: { w: 0.5, h: 0.5 } },
    { id: 'bh_lamp3', texture: 'prop_lamp_post', x: 20.5, y: 24.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'bh_lamp4', texture: 'prop_lamp_post', x: 26.2, y: 24.4, solid: { w: 0.5, h: 0.5 } },
    // Lush flower trees & flowering bushes
    { id: 'bh_t1', texture: 'prop_tree_blossom', x: 7.2, y: 11.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'bh_t2', texture: 'prop_tree_pear', x: 41.5, y: 13.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'bh_t3', texture: 'prop_tree_blossom', x: 9.5, y: 27.6, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'bh_t4', texture: 'prop_tree_birch', x: 37.5, y: 26.4, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'bh_t5', texture: 'prop_tree_apple', x: 42.0, y: 28.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'bh_b1', texture: 'prop_bush_flower_pink', x: 14.2, y: 12.6, solid: { w: 1.1, h: 0.6 } },
    { id: 'bh_b2', texture: 'prop_bush_flower_white', x: 31.4, y: 21.8, solid: { w: 1.1, h: 0.6 } },
    { id: 'bh_b3', texture: 'prop_bush_flower_pink', x: 15.2, y: 26.4, solid: { w: 1.1, h: 0.6 } },
    // Abundant colorful wildflower carpets (wiesenblumen_zone)
    { id: 'bh_fl1', texture: 'prop_flowers_pink', x: 8.5, y: 14.2, layer: 'ground' },
    { id: 'bh_fl2', texture: 'prop_flowers_yellow', x: 12.5, y: 14.4, layer: 'ground' },
    { id: 'bh_fl3', texture: 'prop_flowers_blue', x: 15.0, y: 23.8, layer: 'ground' },
    { id: 'bh_fl4', texture: 'prop_flowers_red', x: 18.0, y: 27.2, layer: 'ground' },
    { id: 'bh_fl5', texture: 'prop_flowers_white', x: 28.8, y: 23.6, layer: 'ground' },
    { id: 'bh_fl6', texture: 'prop_flowers_pink', x: 32.5, y: 25.0, layer: 'ground' },
    { id: 'bh_fl7', texture: 'prop_flowers_yellow', x: 34.8, y: 19.8, layer: 'ground' },
    { id: 'bh_fl8', texture: 'prop_flowers_mixed', x: 39.2, y: 21.6, layer: 'ground' },
    { id: 'bh_fl9', texture: 'prop_flowers_blue', x: 11.4, y: 29.8, layer: 'ground' },
    { id: 'bh_fl10', texture: 'prop_flowers_red', x: 30.2, y: 29.6, layer: 'ground' },
    { id: 'bh_fl11', texture: 'prop_flowers_yellow', x: 33.8, y: 28.8, layer: 'ground' },
    { id: 'bh_fl12', texture: 'prop_flowers_white', x: 6.8, y: 25.2, layer: 'ground' },
  ],
  animated: [
    { id: 'bh_bee1', anim: 'bee', x: 33.4, y: 13.4, depth: 910, patrol: { dx: 18, dy: -10, duration: 1800 } },
    { id: 'bh_bee2', anim: 'bee', x: 35.8, y: 13.8, depth: 910, patrol: { dx: -16, dy: 12, duration: 2100 } },
    { id: 'bh_sf1', anim: 'sunflower_sway', x: 15.8, y: 16.0 },
    { id: 'bh_sf2', anim: 'sunflower_sway', x: 30.2, y: 18.8 },
    { id: 'bh_sf3', anim: 'sunflower_sway', x: 14.0, y: 28.4 },
    { id: 'bh_sf4', anim: 'sunflower_sway', x: 34.0, y: 24.4 },
    { id: 'bh_fawn', anim: 'extra:fawn_walk', x: 14.5, y: 14.8, patrol: { dx: 28, dy: 8, duration: 4600 } },
    { id: 'bh_bf1', anim: 'butterfly_pink', x: 13.0, y: 22.8, depth: 910, patrol: { dx: 34, dy: -18, duration: 3200 } },
    { id: 'bh_bf2', anim: 'butterfly_yellow', x: 31.0, y: 21.0, depth: 910, patrol: { dx: -28, dy: 16, duration: 3400 } },
    { id: 'bh_bf3', anim: 'butterfly_blue', x: 24.5, y: 26.8, depth: 910, patrol: { dx: 26, dy: -14, duration: 3000 } },
  ],
  pickups: [
    { id: 'bh_mf_1', item: 'meadow_flower', x: 16.4, y: 22.4 },
    { id: 'bh_mf_2', item: 'meadow_flower', x: 19.2, y: 25.6 },
    { id: 'bh_mf_3', item: 'meadow_flower', x: 27.6, y: 22.2 },
    { id: 'bh_mf_4', item: 'meadow_flower', x: 31.2, y: 19.6 },
    { id: 'bh_mf_5', item: 'meadow_flower', x: 11.2, y: 25.6 },
    { id: 'bh_mf_6', item: 'meadow_flower', x: 35.6, y: 23.0 },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 17.6, y: 16.9, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 28.4, y: 16.9, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 20.5, y: 23.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 26.2, y: 23.3, alpha: 0.34 },
  ],
};

// ===========================================================================
// 2. BEERENPFAD (48 x 36) — Waldbeeren, braune Waldpilze, Fliegenpilze, Baumstamm
// ===========================================================================
export const beerenpfadMap: WorldMapDef = {
  id: 'beerenpfad',
  name: 'Beerenpfad',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 21.0, y: 20.0 },
  hasCliff: (_tx, ty) => ty <= 2,
  hasPond: (tx, ty) => inEllipse(tx, ty, 38.5, 27.5, 4.5, 3.0),
  hasPath: (tx, ty) =>
    // West trail <-> Waldteich
    inRect(tx, ty, 0, 18, 24, 20) ||
    // North trail <-> Blumenhügel
    inRect(tx, ty, 22, 3, 24, 20) ||
    // Winding woodland clearing spur
    inRect(tx, ty, 24, 18, 34, 20) ||
    inRect(tx, ty, 30, 14, 33, 24),
  colliders: [
    { x: 0, y: 0, w: 48, h: 4 },
    { x: 0, y: 34.8, w: 48, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 18 },
    { x: 0, y: 21, w: 1, h: 15 },
    { x: 46.8, y: 0, w: 1.2, h: 36 },
    // Small woodland pond collider
    { x: 35.0, y: 25.5, w: 7.0, h: 4.0 },
  ],
  exits: [
    {
      id: 'bp_to_waldteich',
      targetLocation: 'waldteich',
      spawnX: 43.2,
      spawnY: 19.5,
      x: 0,
      y: 18,
      w: 1.8,
      h: 3,
      label: 'Waldteich',
    },
    {
      id: 'bp_to_blumenhuegel',
      targetLocation: 'blumenhuegel',
      spawnX: 23.5,
      spawnY: 31.8,
      x: 21,
      y: 3.5,
      w: 5,
      h: 1.6,
      label: 'Blumenhügel',
    },
  ],
  props: [
    // Northern woodland ridge
    { id: 'bp_p1', texture: 'prop_tree_pine', x: 5, y: 3.4 },
    { id: 'bp_p2', texture: 'prop_tree_oak', x: 12, y: 3.4 },
    { id: 'bp_p3', texture: 'prop_tree_birch', x: 18, y: 3.3 },
    { id: 'bp_p4', texture: 'prop_tree_oak_b', x: 29, y: 3.4 },
    { id: 'bp_p5', texture: 'prop_tree_pine', x: 36, y: 3.4 },
    { id: 'bp_p6', texture: 'prop_tree_pine', x: 43, y: 3.4 },
    // Harvestable berry bushes (wild_berry!) — upgraded extra16 sprites w/ picked state
    {
      id: 'berry_bush_1',
      texture: 'ex_red_berry_bush',
      x: 16.5,
      y: 15.8,
      solid: { w: 1.2, h: 0.7 },
      interactive: 'berry_bushes',
      label: 'Waldbeeren pflücken',
    },
    {
      id: 'berry_bush_2',
      texture: 'ex_blueberry_bush',
      x: 19.6,
      y: 15.4,
      solid: { w: 1.2, h: 0.7 },
      interactive: 'berry_bushes',
      label: 'Waldbeeren pflücken',
    },
    {
      id: 'berry_bush_3',
      texture: 'ex_red_berry_bush',
      x: 14.5,
      y: 23.2,
      solid: { w: 1.2, h: 0.7 },
      interactive: 'berry_bushes',
      label: 'Waldbeeren pflücken',
    },
    {
      id: 'berry_bush_4',
      texture: 'ex_blueberry_bush',
      x: 26.8,
      y: 23.4,
      solid: { w: 1.2, h: 0.7 },
      interactive: 'berry_bushes',
      label: 'Waldbeeren pflücken',
    },
    // Fallen forest log (baumstamm) landmark & woodland decor
    { id: 'baumstamm', texture: 'prop_log', x: 27.6, y: 15.6, solid: { w: 1.6, h: 0.7 } },
    { id: 'bp_stump1', texture: 'ex_stump_with_mushrooms', x: 11.2, y: 14.8, solid: { w: 0.9, h: 0.5 } },
    { id: 'bp_stump2', texture: 'ex_sign_mushroom', x: 35.8, y: 16.4 },
    { id: 'bp_rk1', texture: 'prop_rock_mossy', x: 10.5, y: 24.4, solid: { w: 1.2, h: 0.6 } },
    { id: 'bp_rk2', texture: 'prop_boulder', x: 37.0, y: 13.8, solid: { w: 1.8, h: 0.9 } },
    // Decorative red spotted toadstools (extra16 mushrooms_red)
    { id: 'bp_ts1', texture: 'ex_mushrooms_red', x: 13.0, y: 16.8, layer: 'ground' },
    { id: 'bp_ts2', texture: 'ex_mushrooms_red', x: 29.4, y: 21.8, layer: 'ground' },
    { id: 'bp_ts3', texture: 'ex_mushrooms_red', x: 21.5, y: 25.4, layer: 'ground' },
    { id: 'bp_ts4', texture: 'ex_mushrooms_red', x: 35.8, y: 21.4, layer: 'ground' },
    { id: 'bp_ts5', texture: 'ex_mushrooms_red', x: 18.2, y: 12.2, layer: 'ground' },
    // Cozy woodland trees framing the path
    { id: 'bp_t1', texture: 'prop_tree_pine', x: 6.8, y: 13.0, solid: { w: 1.1, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
    { id: 'bp_t2', texture: 'prop_tree_oak', x: 13.8, y: 10.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
    { id: 'bp_t3', texture: 'prop_tree_birch', x: 31.8, y: 10.6, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'bp_t4', texture: 'prop_tree_pine', x: 42.2, y: 15.2, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'bp_t5', texture: 'prop_tree_oak_b', x: 7.5, y: 28.0, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'bp_t6', texture: 'prop_tree_pine', x: 18.5, y: 30.2, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'bp_t7', texture: 'prop_tree_birch', x: 28.5, y: 29.8, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    // Pond reeds & lilies
    { id: 'bp_r1', texture: 'prop_reeds', x: 34.4, y: 28.2 },
    { id: 'bp_r2', texture: 'prop_reeds', x: 42.6, y: 27.6 },
    { id: 'bp_l1', texture: 'prop_lily_pad', x: 37.6, y: 27.2, layer: 'ground' },
    { id: 'bp_l2', texture: 'prop_lily_flower', x: 40.4, y: 28.0, layer: 'ground' },
    // Grounded lamp posts & path signs
    { id: 'bp_lamp1', texture: 'prop_lamp_post', x: 11.6, y: 17.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'bp_lamp2', texture: 'prop_lamp_post', x: 25.4, y: 17.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'bp_lamp3', texture: 'prop_lamp_post', x: 34.2, y: 21.8, solid: { w: 0.5, h: 0.5 } },
    { id: 'bp_sign_n', texture: 'prop_sign_arrow', x: 20.6, y: 6.8, label: 'Blumenhügel' },
    { id: 'bp_sign_w', texture: 'prop_sign_arrow', x: 4.0, y: 17.4, label: 'Waldteich' },
    // Forest flowers & moss
    { id: 'bp_fl1', texture: 'prop_flowers_white', x: 16.0, y: 26.2, layer: 'ground' },
    { id: 'bp_fl2', texture: 'prop_flowers_blue', x: 31.6, y: 26.8, layer: 'ground' },
    { id: 'bp_fl3', texture: 'prop_flowers_yellow', x: 27.0, y: 11.8, layer: 'ground' },
  ],
  animated: [
    { id: 'bp_duck', anim: 'duck_swim', x: 38.4, y: 27.2, patrol: { dx: 22, dy: 0, duration: 3800 } },
    { id: 'bp_fox', anim: 'extra:red_fox_idle', x: 13.2, y: 14.6 },
    { id: 'bp_hedgehog', anim: 'extra:hedgehog_walk', x: 22.5, y: 25.4, patrol: { dx: 22, dy: 0, duration: 4600 } },
    { id: 'bp_ff1', anim: 'fireflies', x: 28.8, y: 14.5, depth: 920 },
    { id: 'bp_ff2', anim: 'fireflies', x: 15.5, y: 22.8, depth: 920 },
    { id: 'bp_bf1', anim: 'butterfly_blue', x: 18.0, y: 18.0, depth: 910, patrol: { dx: 30, dy: -16, duration: 3300 } },
    { id: 'bp_bf2', anim: 'butterfly_yellow', x: 32.0, y: 17.0, depth: 910, patrol: { dx: -26, dy: 14, duration: 3500 } },
  ],
  pickups: [
    // Harvestable brown woodland mushrooms (sq5!)
    { id: 'bp_mush_1', item: 'mushroom', x: 29.2, y: 16.8 },
    { id: 'bp_mush_2', item: 'mushroom', x: 32.4, y: 15.2 },
    { id: 'bp_mush_3', item: 'mushroom', x: 31.0, y: 23.2 },
    { id: 'bp_mush_4', item: 'mushroom', x: 17.6, y: 24.4 },
    // Extra wood along the trail
    { id: 'bp_wood_1', item: 'wood', x: 12.8, y: 21.8 },
    { id: 'bp_wood_2', item: 'wood', x: 24.8, y: 26.2 },
    { id: 'bp_wood_3', item: 'wood', x: 35.0, y: 18.4 },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 11.6, y: 16.3, alpha: 0.36 },
    { key: 'glow_lamp_64', x: 25.4, y: 16.3, alpha: 0.36 },
    { key: 'glow_lamp_64', x: 34.2, y: 20.7, alpha: 0.36 },
  ],
};

// ===========================================================================
// 3. PICKNICKWIESE (48 x 36) — Blütentor, Festtafel, goldene Glocke & Hoffest!
// ===========================================================================
export const picknickwieseMap: WorldMapDef = {
  id: 'picknickwiese',
  name: 'Picknickwiese',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 23.5, y: 23.2 },
  hasCliff: (_tx, ty) => ty <= 2,
  hasCobble: (tx, ty) => inRect(tx, ty, 15, 12, 32, 21),
  hasPond: (tx, ty) => inEllipse(tx, ty, 40.0, 12.5, 4.2, 2.8),
  hasPath: (tx, ty) => inRect(tx, ty, 22, 21, 25, 35),
  colliders: [
    { x: 0, y: 0, w: 48, h: 4 },
    { x: 0, y: 34.8, w: 21, h: 1.2 },
    { x: 26, y: 34.8, w: 22, h: 1.2 },
    { x: 0, y: 0, w: 1.2, h: 36 },
    { x: 46.8, y: 0, w: 1.2, h: 36 },
    // NE pond water collider
    { x: 36.6, y: 10.6, w: 6.8, h: 3.8 },
  ],
  exits: [
    {
      id: 'pw_to_hofmitte',
      targetLocation: 'hofmitte',
      spawnX: 27.6,
      spawnY: 13.8,
      x: 21,
      y: 34,
      w: 5,
      h: 2,
      label: 'Hofmitte',
    },
  ],
  fences: [
    ...fenceLine(12, 27, 20, 27, 'white'),
    ...fenceLine(27, 27, 35, 27, 'white'),
  ],
  props: [
    // Northern blossom cliff ridge
    { id: 'pw_p1', texture: 'prop_tree_blossom', x: 5, y: 3.4 },
    { id: 'pw_p2', texture: 'prop_tree_birch', x: 13, y: 3.3 },
    { id: 'pw_p3', texture: 'prop_tree_blossom', x: 23.5, y: 3.3 },
    { id: 'pw_p4', texture: 'prop_tree_oak', x: 33, y: 3.4 },
    { id: 'pw_p5', texture: 'prop_tree_blossom', x: 43, y: 3.3 },
    // Grand floral festival entrance arch
    {
      id: 'bluetentor',
      texture: 'bldg_bluetentor',
      x: 23.5,
      y: 27.6,
      interactive: 'bluetentor',
      label: 'Blütentor (Hofmitte)',
    },
    // Long festival table (updates empty -> soup -> full!)
    {
      id: 'festtafel',
      texture: 'bldg_festtafel_empty',
      x: 23.5,
      y: 17.5,
      solid: { w: 4.8, h: 1.4, offsetY: -0.2 },
      interactive: 'festtafel',
      label: 'Festtafel',
    },
    // Golden festival bell!
    {
      id: 'party_bell',
      texture: 'bldg_party_bell',
      x: 29.8,
      y: 15.8,
      solid: { w: 1.6, h: 0.9 },
      interactive: 'party_bell',
      label: 'Goldene Festglocke',
    },
    // Decoratable festival spots (c5_q2, c5_q3, c5_q4, sq7!)
    {
      id: 'wimpel_spot',
      texture: 'bldg_wimpelkette',
      x: 23.5,
      y: 13.4,
      interactive: 'wimpel_spot',
      label: 'Wimpelkette-Platz',
    },
    {
      id: 'laterne_spot',
      texture: 'bldg_holzlaterne',
      x: 17.2,
      y: 16.8,
      solid: { w: 0.8, h: 0.6 },
      interactive: 'laterne_spot',
      label: 'Holzlaterne-Platz',
    },
    {
      id: 'bank_spot',
      texture: 'prop_bench',
      x: 23.5,
      y: 21.0,
      solid: { w: 1.6, h: 0.6 },
      interactive: 'bank_spot',
      label: 'Gartenbank-Platz',
    },
    {
      id: 'schirm_spot',
      texture: 'bldg_sonnenschirm',
      x: 17.2,
      y: 20.6,
      interactive: 'schirm_spot',
      label: 'Sonnenschirm-Platz',
    },
    // Festival friends gathered on the sunny meadow!
    { id: 'bibo_fest', texture: 'bibo_0', x: 20.2, y: 15.4, interactive: 'bibo', label: 'Bibo' },
    { id: 'pip_fest', texture: 'pip_0', x: 26.8, y: 15.4, interactive: 'pip', label: 'Pip' },
    { id: 'brumm_fest', texture: 'brumm_0', x: 18.8, y: 18.6, interactive: 'brumm', label: 'Brumm' },
    { id: 'frida_fest', texture: 'frida_0', x: 28.4, y: 18.6, interactive: 'frida', label: 'Frida' },
    { id: 'mila_fest', texture: 'anim_chicken_idle', x: 21.2, y: 19.6, interactive: 'mila', label: 'Mila' },
    { id: 'lotta_fest', texture: 'anim_sheep_idle', x: 26.0, y: 19.8, interactive: 'lotta', label: 'Lotta' },
    { id: 'quaki_fest', texture: 'anim_frog_idle', x: 35.6, y: 14.2, interactive: 'quaki', label: 'Quaki' },
    // Trees, pond decor, flowers & grounded lamps
    { id: 'pw_t1', texture: 'prop_tree_blossom', x: 8.5, y: 12.6, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'pw_t2', texture: 'prop_tree_apple', x: 10.2, y: 22.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'pw_t3', texture: 'prop_tree_blossom', x: 37.8, y: 23.2, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'pw_t4', texture: 'prop_tree_pear', x: 42.2, y: 29.0, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'pw_t5', texture: 'prop_tree_birch', x: 7.5, y: 29.6, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'pw_l1', texture: 'prop_lily_pad', x: 39.2, y: 12.2, layer: 'ground' },
    { id: 'pw_l2', texture: 'prop_lily_flower', x: 41.6, y: 13.0, layer: 'ground' },
    { id: 'pw_r1', texture: 'prop_reeds', x: 36.2, y: 13.6 },
    { id: 'pw_lamp1', texture: 'prop_lamp_post', x: 15.6, y: 12.6, solid: { w: 0.5, h: 0.5 } },
    { id: 'pw_lamp2', texture: 'prop_lamp_post', x: 31.4, y: 12.6, solid: { w: 0.5, h: 0.5 } },
    { id: 'pw_lamp3', texture: 'prop_lamp_post', x: 20.6, y: 29.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'pw_lamp4', texture: 'prop_lamp_post', x: 26.4, y: 29.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'pw_fl1', texture: 'prop_flowers_pink', x: 12.8, y: 16.4, layer: 'ground' },
    { id: 'pw_fl2', texture: 'prop_flowers_yellow', x: 34.0, y: 18.8, layer: 'ground' },
    { id: 'pw_fl3', texture: 'prop_flowers_mixed', x: 14.5, y: 24.4, layer: 'ground' },
    { id: 'pw_fl4', texture: 'prop_flowers_blue', x: 32.8, y: 24.2, layer: 'ground' },
    { id: 'pw_fl5', texture: 'prop_flowers_red', x: 18.0, y: 30.8, layer: 'ground' },
    { id: 'pw_fl6', texture: 'prop_flowers_yellow', x: 29.2, y: 30.8, layer: 'ground' },
    { id: 'pw_sign', texture: 'prop_sign_arrow', x: 20.8, y: 32.2, label: 'Hofmitte' },
  ],
  animated: [
    { id: 'pw_duck', anim: 'duck_swim', x: 40.0, y: 12.6, patrol: { dx: 20, dy: 0, duration: 3600 } },
    { id: 'pw_sf1', anim: 'sunflower_sway', x: 13.6, y: 12.8 },
    { id: 'pw_sf2', anim: 'sunflower_sway', x: 33.4, y: 12.8 },
    { id: 'pw_bf1', anim: 'butterfly_pink', x: 15.0, y: 18.0, depth: 910, patrol: { dx: 34, dy: -16, duration: 3100 } },
    { id: 'pw_bf2', anim: 'butterfly_yellow', x: 32.0, y: 16.0, depth: 910, patrol: { dx: -26, dy: 14, duration: 3300 } },
    { id: 'pw_ff1', anim: 'fireflies', x: 18.0, y: 11.4, depth: 920 },
    { id: 'pw_ff2', anim: 'fireflies', x: 30.0, y: 11.4, depth: 920 },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 15.6, y: 11.5, alpha: 0.36 },
    { key: 'glow_lamp_64', x: 31.4, y: 11.5, alpha: 0.36 },
    { key: 'glow_lamp_64', x: 20.6, y: 28.3, alpha: 0.36 },
    { key: 'glow_lamp_64', x: 26.4, y: 28.3, alpha: 0.36 },
  ],
};

export const M3_WORLD_MAPS: Record<string, WorldMapDef> = {
  blumenhuegel: blumenhuegelMap,
  beerenpfad: beerenpfadMap,
  picknickwiese: picknickwieseMap,
};
