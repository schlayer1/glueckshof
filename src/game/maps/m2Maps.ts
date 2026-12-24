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

function fenceRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  style: 'wood' | 'white',
  gaps: Array<[number, number]> = [],
): FenceCell[] {
  const gapSet = new Set(gaps.map(([x, y]) => `${x},${y}`));
  const cells: FenceCell[] = [];
  for (let x = x1; x <= x2; x++) {
    for (let y = y1; y <= y2; y++) {
      if (x !== x1 && x !== x2 && y !== y1 && y !== y2) continue;
      if (gapSet.has(`${x},${y}`)) continue;
      cells.push({ tx: x, ty: y, style, solid: true });
    }
  }
  return cells;
}

// ===========================================================================
// 1. TIERWIESE (48 x 36) — Mila, Lotta, Stall, Zaunlücken, Futterkrippe, Wiesenblumen
// ===========================================================================
export const tierwieseMap: WorldMapDef = {
  id: 'tierwiese',
  name: 'Tierwiese',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 23, y: 26.5 },
  hasCliff: (_tx, ty) => ty <= 2,
  hasPond: (tx, ty) => inEllipse(tx, ty, 38.5, 26.5, 4.8, 3.0),
  hasStraw: (tx, ty) => inRect(tx, ty, 12, 13, 28, 19),
  hasPath: (tx, ty) =>
    // Main E-W road (Gemüsegarten <-> Werkstatt)
    inRect(tx, ty, 0, 21, 47, 23) ||
    // South connector -> Hofmitte
    inRect(tx, ty, 22, 23, 24, 35) ||
    // Path north to Tierstall door
    inRect(tx, ty, 18, 11, 21, 21),
  colliders: [
    { x: 0, y: 0, w: 48, h: 4 },
    { x: 0, y: 34.8, w: 21, h: 1.2 },
    { x: 26, y: 34.8, w: 22, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 20 },
    { x: 0, y: 24, w: 1, h: 12 },
    { x: 47, y: 0, w: 1, h: 20 },
    { x: 47, y: 24, w: 1, h: 12 },
    // Pond water
    { x: 34.5, y: 24.5, w: 8, h: 4 },
  ],
  exits: [
    { id: 'tw_to_hofmitte', targetLocation: 'hofmitte', spawnX: 18.5, spawnY: 6.2, x: 21, y: 34, w: 5, h: 2, label: 'Hofmitte' },
    { id: 'tw_to_garden', targetLocation: 'gemuesegarten', spawnX: 23, spawnY: 6.0, x: 0, y: 20.5, w: 1.8, h: 3.5, label: 'Gemüsegarten' },
    { id: 'tw_to_workshop', targetLocation: 'holzwerkstatt', spawnX: 3.0, spawnY: 20.5, x: 46.2, y: 20.5, w: 1.8, h: 3.5, label: 'Werkstatt' },
    { id: 'door_tierstall', targetLocation: 'innen_tierstall', spawnX: 10, spawnY: 11.4, x: 18.2, y: 10.6, w: 2.8, h: 1.4, label: 'In den Stall' },
  ],
  fences: [
    ...fenceRect(10, 12, 30, 20, 'wood', [
      [18, 12], [19, 12], [20, 12],
      [15, 20], [16, 20], // broken_fence_1 gap!
      [25, 20], [26, 20], // broken_fence_2 gap!
      [20, 20], [21, 20], [22, 20], // walkway gate!
    ]),
  ],
  props: [
    // Cliff forest backdrop
    { id: 'tw_p1', texture: 'prop_tree_pine', x: 4, y: 3.4 },
    { id: 'tw_p2', texture: 'prop_tree_birch', x: 11, y: 3.3 },
    { id: 'tw_p3', texture: 'prop_tree_oak', x: 19, y: 3.4 },
    { id: 'tw_p4', texture: 'prop_tree_blossom', x: 27, y: 3.2 },
    { id: 'tw_p5', texture: 'prop_tree_pine', x: 35, y: 3.4 },
    { id: 'tw_p6', texture: 'prop_tree_oak_b', x: 43, y: 3.5 },
    // Tierstall (barn + coop side by side)
    {
      id: 'huehnerstall',
      texture: 'prop_barn',
      x: 19.6,
      y: 11.4,
      solid: { w: 5.2, h: 2.6, offsetY: -0.7 },
      interactive: 'door_tierstall',
      label: 'In den Tierstall',
    },
    { id: 'tw_coop', texture: 'prop_coop', x: 12.6, y: 11.4, solid: { w: 2.6, h: 1.4, offsetY: -0.3 } },
    { id: 'tw_silo', texture: 'prop_silo', x: 25.0, y: 11.2, solid: { w: 1.5, h: 1.2, offsetY: -0.3 } },
    { id: 'tw_hay1', texture: 'prop_hay_roll', x: 28.0, y: 14.0, solid: { w: 1.1, h: 0.7 } },
    { id: 'tw_hay2', texture: 'prop_hay_bale', x: 27.6, y: 16.0, solid: { w: 1.2, h: 0.6 } },
    { id: 'tw_trough_fix', texture: 'prop_trough', x: 14.2, y: 14.6, solid: { w: 1.5, h: 0.6 } },
    { id: 'tw_egg_b', texture: 'prop_basket_eggs', x: 13.0, y: 12.8, layer: 'ground' },
    // Repairable fence gaps (c2_q5!)
    {
      id: 'broken_fence_1',
      texture: 'bldg_broken_fence',
      x: 15.8,
      y: 20.6,
      originY: 0.7,
      interactive: 'broken_fence_1',
      label: 'Kaputter Zaun',
    },
    {
      id: 'broken_fence_2',
      texture: 'bldg_broken_fence',
      x: 25.8,
      y: 20.6,
      originY: 0.7,
      interactive: 'broken_fence_2',
      label: 'Kaputter Zaun',
    },
    // Futterkrippe spot (c2_q6!)
    {
      id: 'futterkrippe_spot',
      texture: 'prop_feed_trough',
      x: 23.0,
      y: 17.8,
      originY: 0.6,
      interactive: 'futterkrippe_spot',
      label: 'Futterkrippe',
    },
    // NPCs: Mila (chicken) & Lotta (sheep) — interactive!
    {
      id: 'mila',
      texture: 'anim_chicken_idle',
      x: 16.5,
      y: 16.2,
      interactive: 'mila',
      label: 'Mila',
    },
    {
      id: 'lotta',
      texture: 'anim_sheep_idle',
      x: 24.8,
      y: 16.0,
      interactive: 'lotta',
      label: 'Lotta',
    },
    // Meadow flowers, trees, pond decor & standing lamp posts
    { id: 'tw_t1', texture: 'prop_tree_apple', x: 6.2, y: 14.2, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'tw_t2', texture: 'prop_tree_pear', x: 35.8, y: 14.6, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'tw_t3', texture: 'prop_tree_blossom', x: 42.5, y: 15.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'tw_t4', texture: 'prop_tree_oak', x: 8.5, y: 28.5, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'tw_t5', texture: 'prop_tree_birch', x: 15.5, y: 29.8, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'tw_t6', texture: 'prop_tree_pine', x: 31.2, y: 31.2, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'tw_reeds1', texture: 'prop_reeds', x: 34.4, y: 27.6 },
    { id: 'tw_reeds2', texture: 'prop_reeds', x: 43.2, y: 27.0 },
    { id: 'tw_lily1', texture: 'prop_lily_pad', x: 37.2, y: 26.2, layer: 'ground' },
    { id: 'tw_lily2', texture: 'prop_lily_flower', x: 40.5, y: 27.4, layer: 'ground' },
    { id: 'tw_bench', texture: 'prop_bench', x: 26.5, y: 26.0, solid: { w: 1.6, h: 0.6 } },
    { id: 'tw_lamp1', texture: 'prop_lamp_post', x: 19.6, y: 24.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'tw_lamp2', texture: 'prop_lamp_post', x: 26.2, y: 24.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'tw_lamp3', texture: 'prop_lamp_post', x: 5.5, y: 24.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'tw_lamp4', texture: 'prop_lamp_post', x: 43.0, y: 20.6, solid: { w: 0.5, h: 0.5 } },
    { id: 'tw_fl1', texture: 'prop_flowers_pink', x: 7.2, y: 19.2, layer: 'ground' },
    { id: 'tw_fl2', texture: 'prop_flowers_yellow', x: 12.2, y: 26.4, layer: 'ground' },
    { id: 'tw_fl3', texture: 'prop_flowers_white', x: 31.8, y: 18.8, layer: 'ground' },
    { id: 'tw_mush', texture: 'prop_mushrooms', x: 39.2, y: 17.5, layer: 'ground' },
    { id: 'tw_sign', texture: 'prop_sign_arrow', x: 20.2, y: 31.8, label: 'Hofmitte' },
  ],
  animated: [
    { id: 'tw_ch_bg1', anim: 'chicken_peck', x: 13.8, y: 16.8 },
    { id: 'tw_ch_bg2', anim: 'chick_walk', x: 14.8, y: 18.2, patrol: { dx: 18, dy: 0, duration: 2400 } },
    { id: 'tw_sh_bg', anim: 'sheep_graze', x: 26.8, y: 14.8, flipX: true },
    { id: 'tw_cow_bg', anim: 'cow_graze', x: 18.6, y: 14.4 },
    { id: 'tw_cow_brown', anim: 'cow_brown_walk', x: 24.4, y: 15.2, patrol: { dx: 26, dy: 0, duration: 5200 } },
    { id: 'tw_pig', anim: 'pig_walk', x: 19.6, y: 18.2, patrol: { dx: 20, dy: 4, duration: 4200 } },
    { id: 'tw_ch_brown_w', anim: 'chicken_brown_walk', x: 16.0, y: 17.2, patrol: { dx: 18, dy: 0, duration: 3000 } },
    { id: 'tw_goat', anim: 'extra:mountain_goat_walk', x: 28.0, y: 17.8, patrol: { dx: -24, dy: 0, duration: 4800 } },
    { id: 'tw_duck', anim: 'duck_swim', x: 38.2, y: 26.4, patrol: { dx: 24, dy: 0, duration: 3800 } },
    { id: 'tw_bf1', anim: 'butterfly_yellow', x: 11.5, y: 25.0, depth: 910, patrol: { dx: 30, dy: -16, duration: 3200 } },
    { id: 'tw_bf2', anim: 'butterfly_pink', x: 33.0, y: 17.0, depth: 910, patrol: { dx: -26, dy: 14, duration: 3500 } },
  ],
  pickups: [
    // Respawning meadow flowers right on Tierwiese so sq2 can NEVER softlock before Blumenhügel!
    { id: 'tw_fl_pick1', item: 'meadow_flower', x: 9.5, y: 25.5 },
    { id: 'tw_fl_pick2', item: 'meadow_flower', x: 13.5, y: 27.8 },
    { id: 'tw_fl_pick3', item: 'meadow_flower', x: 33.5, y: 19.6 },
    { id: 'tw_wood_1', item: 'wood', x: 6.5, y: 27.0 },
    { id: 'tw_wood_2', item: 'wood', x: 38.0, y: 18.2 },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 19.6, y: 23.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 26.2, y: 23.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 5.5, y: 23.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 43.0, y: 19.5, alpha: 0.34 },
  ],
};

// ===========================================================================
// 2. HOLZWERKSTATT (48 x 36) — Brumm, Werkstatthütte, Fluss & kaputte Brücke!
// ===========================================================================
export const holzwerkstattMap: WorldMapDef = {
  id: 'holzwerkstatt',
  name: 'Brumms Werkstatt',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 4.5, y: 19.5 },
  hasCliff: (_tx, ty) => ty <= 2,
  // Sparkling forest stream along eastern edge crossed by broken_bridge -> Waldteich!
  hasPond: (tx, ty) => tx >= 38 && tx <= 42 && ty >= 3 && ty <= 34,
  hasCobble: (tx, ty) => inRect(tx, ty, 17, 13, 27, 17),
  hasPath: (tx, ty) =>
    inRect(tx, ty, 0, 18, 38, 20) ||
    inRect(tx, ty, 42, 18, 47, 20) ||
    inRect(tx, ty, 20, 12, 23, 18) ||
    inRect(tx, ty, 3, 4, 6, 18) ||
    inRect(tx, ty, 31, 6, 34, 18),
  colliders: [
    { x: 0, y: 0, w: 48, h: 4 },
    { x: 0, y: 34.8, w: 48, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 18 },
    { x: 0, y: 21, w: 1, h: 15 },
    { x: 47, y: 0, w: 1, h: 18 },
    { x: 47, y: 21, w: 1, h: 15 },
    // River colliders (split north & south of bridge deck at y=18..20.5)
    { x: 38.2, y: 3, w: 4.5, h: 15.0 },
    { x: 38.2, y: 21.0, w: 4.5, h: 14.0 },
  ],
  exits: [
    { id: 'hw_to_hofmitte', targetLocation: 'hofmitte', spawnX: 43.2, spawnY: 19.5, x: 0, y: 18, w: 1.8, h: 3, label: 'Hofmitte' },
    { id: 'hw_to_tierwiese', targetLocation: 'tierwiese', spawnX: 44.0, spawnY: 22.0, x: 2.5, y: 3.5, w: 4.5, h: 1.6, label: 'Tierwiese' },
    { id: 'door_werkstatt', targetLocation: 'innen_werkstatt', spawnX: 10, spawnY: 10.2, x: 20.8, y: 10.6, w: 2.4, h: 1.0, label: 'In die Werkstatt' },
    { id: 'hw_to_waldteich', targetLocation: 'waldteich', spawnX: 3.2, spawnY: 19.5, x: 46.2, y: 18, w: 1.8, h: 3, label: 'Waldteich' },
    { id: 'hw_to_glitzerhoehle', targetLocation: 'glitzerhoehle', spawnX: 16.0, spawnY: 20.4, x: 30.8, y: 4.8, w: 3.4, h: 1.8, label: 'Glitzerhöhle' },
  ],
  fences: [
    ...fenceLine(1, 16, 15, 16, 'wood'),
    ...fenceLine(1, 22, 14, 22, 'wood'),
    ...fenceLine(28, 16, 36, 16, 'wood'),
  ],
  props: [
    { id: 'hw_p1', texture: 'prop_tree_pine', x: 10, y: 3.4 },
    { id: 'hw_p2', texture: 'prop_tree_oak', x: 16, y: 3.4 },
    { id: 'hw_p3', texture: 'prop_tree_pine', x: 24, y: 3.3 },
    { id: 'hw_p4', texture: 'prop_tree_birch', x: 31, y: 3.3 },
    { id: 'hw_p5', texture: 'prop_tree_pine', x: 44.5, y: 3.4 },
    // Brumms Werkstatthütte
    {
      id: 'werkstatthuette',
      texture: 'prop_cottage',
      x: 22.0,
      y: 12.2,
      solid: { w: 3.4, h: 2.0, offsetY: -0.5 },
      interactive: 'door_werkstatt',
      label: 'In die Werkstatt',
    },
    { id: 'hw_shed', texture: 'prop_shed', x: 15.0, y: 11.6, solid: { w: 2.6, h: 1.6, offsetY: -0.4 } },
    { id: 'hw_firewood', texture: 'prop_firewood', x: 18.2, y: 14.0, solid: { w: 1.4, h: 0.7 } },
    { id: 'hw_chop', texture: 'prop_chopping_block', x: 25.4, y: 14.4, solid: { w: 1.0, h: 0.6 } },
    { id: 'hw_rack', texture: 'prop_tool_rack', x: 26.2, y: 12.2, solid: { w: 1.4, h: 0.7 } },
    { id: 'hw_cart', texture: 'prop_cart', x: 29.5, y: 14.6, solid: { w: 2.2, h: 1.1, offsetY: -0.2 } },
    { id: 'hw_log1', texture: 'prop_log', x: 10.2, y: 13.0, solid: { w: 1.4, h: 0.6 }, interactive: 'chop_log', label: 'Holz spalten' },
    { id: 'hw_stump1', texture: 'prop_stump', x: 12.5, y: 26.2, solid: { w: 0.9, h: 0.5 } },
    // NPC Brumm + Hausausbau-Laden-Tafel
    {
      id: 'brumm',
      texture: 'brumm_0',
      x: 20.4,
      y: 16.4,
      interactive: 'brumm',
      label: 'Brumm',
    },
    {
      id: 'ausbau_laden',
      texture: 'ex_map_board_green',
      x: 24.4,
      y: 16.4,
      solid: { w: 1.4, h: 0.8 },
      interactive: 'ausbau_laden',
      label: 'Hausausbau & Deko',
    },
    // Glitter cave entrance in northern rock wall!
    {
      id: 'cave_entrance',
      texture: 'ex_cave_granite',
      x: 32.5,
      y: 6.4,
      solid: { w: 3.2, h: 1.2, offsetY: -0.9 },
      interactive: 'door_glitzerhoehle',
      label: 'Glitzerhöhle',
    },
    // Repairable bridge across the river to Waldteich (c3_q7!)
    {
      id: 'broken_bridge',
      texture: 'bldg_broken_bridge',
      x: 40.5,
      y: 19.6,
      originY: 0.5,
      layer: 'ground',
      interactive: 'broken_bridge',
      label: 'Brücke zum Waldteich',
    },
    // Trees, river decor & standing lamp posts
    { id: 'hw_t1', texture: 'prop_tree_pine', x: 7.5, y: 27.5, solid: { w: 1.1, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
    { id: 'hw_t2', texture: 'prop_tree_oak_b', x: 19.5, y: 28.4, solid: { w: 1.3, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
    { id: 'hw_t3', texture: 'prop_tree_birch', x: 28.5, y: 29.0, solid: { w: 1.1, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
    { id: 'hw_t4', texture: 'prop_tree_oak', x: 34.0, y: 25.4, solid: { w: 1.3, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
    { id: 'hw_rock_mine', texture: 'prop_boulder', x: 24.4, y: 25.6, solid: { w: 1.6, h: 0.8 }, interactive: 'mine_rock', label: 'Stein abbauen' },
    { id: 'hw_r1', texture: 'prop_reeds', x: 38.4, y: 12.5 },
    { id: 'hw_r2', texture: 'prop_reeds', x: 42.0, y: 26.8 },
    { id: 'hw_rock1', texture: 'prop_rock_mossy', x: 36.4, y: 27.6, solid: { w: 1.2, h: 0.6 } },
    { id: 'hw_lamp1', texture: 'prop_lamp_post', x: 16.5, y: 17.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'hw_lamp2', texture: 'prop_lamp_post', x: 27.4, y: 17.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'hw_lamp3', texture: 'prop_lamp_post', x: 36.6, y: 21.8, solid: { w: 0.5, h: 0.5 } },
    { id: 'hw_fl1', texture: 'prop_flowers_yellow', x: 14.5, y: 25.0, layer: 'ground' },
    { id: 'hw_mush', texture: 'prop_mushrooms', x: 24.5, y: 26.8, layer: 'ground' },
    { id: 'hw_sign_w', texture: 'prop_sign_arrow', x: 4.0, y: 17.4 },
  ],
  animated: [
    { id: 'hw_smoke', anim: 'chimney_smoke', x: 22.8, y: 8.6, depth: 900 },
    { id: 'hw_fish', anim: 'fish_jump', x: 40.4, y: 14.0 },
    { id: 'hw_bf1', anim: 'butterfly_yellow', x: 14.0, y: 24.0, depth: 910, patrol: { dx: 28, dy: -16, duration: 3400 } },
    { id: 'hw_bf2', anim: 'butterfly_blue', x: 32.0, y: 13.0, depth: 910, patrol: { dx: -22, dy: 16, duration: 3100 } },
  ],
  pickups: [
    // Abundant wood & pebbles for c2_q4 & c3_q6!
    { id: 'hw_wood_1', item: 'wood', x: 11.2, y: 14.2 },
    { id: 'hw_wood_2', item: 'wood', x: 28.8, y: 22.2 },
    { id: 'hw_wood_3', item: 'wood', x: 16.5, y: 24.8 },
    { id: 'hw_wood_4', item: 'wood', x: 31.8, y: 13.2 },
    { id: 'hw_wood_5', item: 'wood', x: 23.2, y: 24.4 },
    { id: 'hw_pebble_1', item: 'pebble', x: 35.8, y: 14.8 },
    { id: 'hw_pebble_2', item: 'pebble', x: 35.4, y: 23.6 },
    { id: 'hw_pebble_3', item: 'pebble', x: 32.0, y: 27.6 },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 16.5, y: 16.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 27.4, y: 16.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 36.6, y: 20.7, alpha: 0.34 },
  ],
};

// ===========================================================================
// 3. KORNFELD & APFELWIESE (48 x 36) — Goldenes Weizenfeld, Apfelbäume, Vogelscheuche
// ===========================================================================
export const kornfeldMap: WorldMapDef = {
  id: 'kornfeld_apfelwiese',
  name: 'Kornfeld & Apfelwiese',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 23.5, y: 26.5 },
  hasCliff: (_tx, ty) => ty <= 2,
  hasDecoFarm: (tx, ty) => inRect(tx, ty, 8, 12, 23, 21),
  hasPath: (tx, ty) =>
    inRect(tx, ty, 22, 22, 24, 35) ||
    inRect(tx, ty, 22, 18, 47, 20) ||
    inRect(tx, ty, 24, 12, 26, 22),
  colliders: [
    { x: 0, y: 0, w: 48, h: 4 },
    { x: 0, y: 34.8, w: 21, h: 1.2 },
    { x: 26, y: 34.8, w: 22, h: 1.2 },
    { x: 0, y: 0, w: 1.2, h: 36 },
    { x: 47, y: 0, w: 1, h: 18 },
    { x: 47, y: 21, w: 1, h: 15 },
  ],
  exits: [
    { id: 'ka_to_hofmitte', targetLocation: 'hofmitte', spawnX: 28.5, spawnY: 6.2, x: 21, y: 34, w: 5, h: 2, label: 'Hofmitte' },
    { id: 'ka_to_muehle', targetLocation: 'muehle_backkueche', spawnX: 3.5, spawnY: 19.5, x: 46.2, y: 18, w: 1.8, h: 3, label: 'Fridas Mühle' },
  ],
  fences: [
    ...fenceLine(7, 11, 23, 11, 'wood'),
    ...fenceLine(7, 11, 7, 22, 'wood'),
    ...fenceLine(7, 22, 20, 22, 'wood'),
  ],
  props: [
    { id: 'ka_p1', texture: 'prop_tree_oak', x: 5, y: 3.4 },
    { id: 'ka_p2', texture: 'prop_tree_birch', x: 14, y: 3.3 },
    { id: 'ka_p3', texture: 'prop_tree_pine', x: 23, y: 3.4 },
    { id: 'ka_p4', texture: 'prop_tree_blossom', x: 33, y: 3.3 },
    { id: 'ka_p5', texture: 'prop_tree_pine', x: 42, y: 3.4 },
    // 3 shakeable apple trees (apfelbaeume, c3_q2!)
    { id: 'apfelbaum_1', texture: 'prop_tree_apple', x: 32.5, y: 11.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 }, interactive: 'apfelbaeume', label: 'Apfelbaum schütteln' },
    { id: 'apfelbaum_2', texture: 'prop_tree_apple', x: 38.2, y: 12.6, solid: { w: 1.3, h: 0.8, offsetY: -0.2 }, interactive: 'apfelbaeume', label: 'Apfelbaum schütteln' },
    { id: 'apfelbaum_3', texture: 'prop_tree_apple', x: 35.6, y: 27.6, solid: { w: 1.3, h: 0.8, offsetY: -0.2 }, interactive: 'apfelbaeume', label: 'Apfelbaum schütteln' },
    // Vogelscheuche spot (sq4!) — centered cleanly inside the golden wheat field
    {
      id: 'vogelscheuche_spot',
      texture: 'prop_scarecrow',
      x: 14.5,
      y: 16.8,
      interactive: 'vogelscheuche_spot',
      label: 'Vogelscheuche-Platz',
    },
    // Harvestable golden wheat field spots (8 spots, c3_q2!)
    { id: 'wf_1', texture: 'anim_wheat_sway', x: 10, y: 14.8, interactive: 'weizenfeld', label: 'Weizen ernten' },
    { id: 'wf_2', texture: 'anim_wheat_sway', x: 13, y: 14.8, interactive: 'weizenfeld', label: 'Weizen ernten' },
    { id: 'wf_3', texture: 'anim_wheat_sway', x: 16, y: 14.8, interactive: 'weizenfeld', label: 'Weizen ernten' },
    { id: 'wf_4', texture: 'anim_wheat_sway', x: 19, y: 14.8, interactive: 'weizenfeld', label: 'Weizen ernten' },
    { id: 'wf_5', texture: 'anim_wheat_sway', x: 10, y: 18.8, interactive: 'weizenfeld', label: 'Weizen ernten' },
    { id: 'wf_6', texture: 'anim_wheat_sway', x: 13, y: 18.8, interactive: 'weizenfeld', label: 'Weizen ernten' },
    { id: 'wf_7', texture: 'anim_wheat_sway', x: 16, y: 18.8, interactive: 'weizenfeld', label: 'Weizen ernten' },
    { id: 'wf_8', texture: 'anim_wheat_sway', x: 19, y: 18.8, interactive: 'weizenfeld', label: 'Weizen ernten' },
    // Cozy farm clutter & lamps
    { id: 'ka_hay1', texture: 'prop_hay_roll', x: 27.6, y: 13.8, solid: { w: 1.1, h: 0.7 } },
    { id: 'ka_hay2', texture: 'prop_hay_bale', x: 29.0, y: 14.8, solid: { w: 1.2, h: 0.6 } },
    { id: 'ka_cart', texture: 'prop_cart', x: 28.6, y: 24.4, solid: { w: 2.2, h: 1.1, offsetY: -0.2 } },
    { id: 'ka_crates', texture: 'prop_crate_apples', x: 34.4, y: 14.2, solid: { w: 0.9, h: 0.6 } },
    { id: 'ka_pump', texture: 'prop_pumpkin_pile', x: 11.2, y: 26.8, solid: { w: 1.3, h: 0.6 } },
    { id: 'ka_tree_s1', texture: 'prop_tree_pear', x: 13.5, y: 30.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'ka_lamp1', texture: 'prop_lamp_post', x: 21.4, y: 23.0, solid: { w: 0.5, h: 0.5 } },
    { id: 'ka_lamp2', texture: 'prop_lamp_post', x: 42.6, y: 17.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'ka_sign', texture: 'prop_sign_arrow', x: 44.2, y: 17.4 },
    { id: 'ka_fl1', texture: 'prop_flowers_yellow', x: 29.5, y: 28.4, layer: 'ground' },
    { id: 'ka_fl2', texture: 'prop_flowers_pink', x: 41.2, y: 25.0, layer: 'ground' },
  ],
  animated: [
    // Lush golden wheat field rows surrounding the 8 harvestable spots & scarecrow
    ...[13.3, 14.8, 16.6, 18.8, 20.4].flatMap((ry, ri) =>
      [9.0, 10.6, 12.2, 13.8, 15.4, 17.0, 18.6, 20.2, 21.8]
        .filter((rx) => {
          // Leave breathing space around the centered scarecrow spot
          if (Math.abs(ry - 16.6) < 0.8 && Math.abs(rx - 14.5) < 1.6) return false;
          // Avoid stacking directly on top of the 8 harvestable wheat spots
          const isHarvestSpot = (ry === 14.8 || ry === 18.8) && [10, 13, 16, 19].some((hx) => Math.abs(rx - hx) < 0.9);
          return !isHarvestSpot;
        })
        .map((rx, ci) => ({
          id: `ka_wheat_bg_${ri}_${ci}`,
          anim: 'wheat_sway',
          x: rx,
          y: ry,
        })),
    ),
    { id: 'ka_sf1', anim: 'sunflower_sway', x: 8.5, y: 13.2 },
    { id: 'ka_sf2', anim: 'sunflower_sway', x: 21.5, y: 13.2 },
    { id: 'ka_bf1', anim: 'butterfly_yellow', x: 14.0, y: 16.0, depth: 910, patrol: { dx: 40, dy: -16, duration: 3300 } },
    { id: 'ka_bf2', anim: 'butterfly_pink', x: 34.0, y: 16.5, depth: 910, patrol: { dx: -28, dy: 20, duration: 3600 } },
    { id: 'ka_bee', anim: 'bee', x: 36.2, y: 11.4, depth: 910, patrol: { dx: 20, dy: 10, duration: 1900 } },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 21.4, y: 21.9, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 42.6, y: 16.3, alpha: 0.34 },
  ],
};

// ===========================================================================
// 4. FRIDAS MÜHLE & BACKKÜCHE (48 x 36) — Drehende Windmühle, Frida, Backhaus
// ===========================================================================
export const muehleMap: WorldMapDef = {
  id: 'muehle_backkueche',
  name: 'Fridas Mühle & Backküche',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 15.8, y: 21.8 },
  hasCliff: (_tx, ty) => ty <= 2,
  hasCobble: (tx, ty) => inRect(tx, ty, 14, 13, 33, 21),
  hasPath: (tx, ty) => inRect(tx, ty, 0, 18, 15, 20) || inRect(tx, ty, 33, 18, 47, 20),
  colliders: [
    { x: 0, y: 0, w: 48, h: 4 },
    { x: 0, y: 34.8, w: 48, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 18 },
    { x: 0, y: 21, w: 1, h: 15 },
    { x: 47, y: 0, w: 1, h: 18 },
    { x: 47, y: 21, w: 1, h: 15 },
  ],
  exits: [
    { id: 'mb_to_kornfeld', targetLocation: 'kornfeld_apfelwiese', spawnX: 44.0, spawnY: 19.5, x: 0, y: 18, w: 1.8, h: 3, label: 'Kornfeld' },
    { id: 'door_backstube', targetLocation: 'innen_backstube', spawnX: 10, spawnY: 11.4, x: 26.8, y: 11.8, w: 2.8, h: 1.4, label: 'In die Backstube' },
    { id: 'mb_to_blumenhuegel', targetLocation: 'blumenhuegel', spawnX: 3.2, spawnY: 19.5, x: 45.8, y: 18, w: 2.2, h: 3, label: 'Blumenhügel' },
  ],
  fences: [
    ...fenceLine(44, 16, 44, 17, 'wood'),
    ...fenceLine(44, 21, 44, 22, 'wood'),
    ...fenceLine(4, 16, 10, 16, 'white'),
    ...fenceLine(4, 22, 10, 22, 'white'),
  ],
  props: [
    { id: 'mb_p1', texture: 'prop_tree_blossom', x: 6, y: 3.4 },
    { id: 'mb_p2', texture: 'prop_tree_oak', x: 14, y: 3.4 },
    { id: 'mb_p3', texture: 'prop_tree_birch', x: 23, y: 3.3 },
    { id: 'mb_p4', texture: 'prop_tree_pine', x: 34, y: 3.4 },
    { id: 'mb_p5', texture: 'prop_tree_blossom', x: 42, y: 3.3 },
    // Animated turning windmill = Fridas Mühle! (interactive -> crafts mehl!)
    {
      id: 'fridas_muehle',
      texture: 'anim_windmill',
      x: 18.2,
      y: 14.2,
      solid: { w: 3.6, h: 2.0, offsetY: -0.4 },
      interactive: 'fridas_muehle',
      label: 'Fridas Mühle (Mehl)',
    },
    // Backstube house (enterable!)
    {
      id: 'backstube_haus',
      texture: 'prop_house_green',
      x: 28.2,
      y: 12.6,
      solid: { w: 4.5, h: 2.3, offsetY: -0.7 },
      interactive: 'door_backstube',
      label: 'In die Backstube',
    },
    // Frida greeting Levi warmly outside
    {
      id: 'frida',
      texture: 'frida_0',
      x: 25.0,
      y: 16.8,
      interactive: 'frida',
      label: 'Frida',
    },
    { id: 'mb_sacks1', texture: 'prop_sacks', x: 15.6, y: 15.2, solid: { w: 1.2, h: 0.6 } },
    { id: 'mb_sacks2', texture: 'prop_sack_grain', x: 21.0, y: 15.2, solid: { w: 0.8, h: 0.5 } },
    { id: 'mb_barrel', texture: 'prop_barrel', x: 31.8, y: 14.8, solid: { w: 0.8, h: 0.6 } },
    { id: 'mb_crates', texture: 'prop_crate_apples', x: 31.4, y: 16.6, solid: { w: 0.9, h: 0.6 } },
    { id: 'mb_bench1', texture: 'prop_bench', x: 18.6, y: 19.6, solid: { w: 1.6, h: 0.6 } },
    { id: 'mb_bench2', texture: 'prop_bench', x: 29.0, y: 19.6, solid: { w: 1.6, h: 0.6 } },
    { id: 'mb_well', texture: 'prop_well', x: 23.8, y: 20.4, solid: { w: 1.5, h: 0.9, offsetY: -0.2 } },
    { id: 'mb_lamp1', texture: 'prop_lamp_post', x: 14.5, y: 17.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'mb_lamp2', texture: 'prop_lamp_post', x: 32.8, y: 17.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'mb_lamp3', texture: 'prop_lamp_post', x: 14.5, y: 21.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'mb_lamp4', texture: 'prop_lamp_post', x: 32.8, y: 21.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'mb_gate_locked', texture: 'prop_gate_wood', x: 44.2, y: 19.6, solid: { w: 1.2, h: 2.8, offsetY: 0.2 }, interactive: 'locked_exit', label: 'Blumenhügel (ab Kap. 4)' },
    { id: 'mb_t1', texture: 'prop_tree_apple', x: 8.5, y: 27.2, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'mb_t2', texture: 'prop_tree_pear', x: 39.2, y: 26.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'mb_t3', texture: 'prop_tree_blossom', x: 24.0, y: 28.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'mb_fl1', texture: 'prop_flowers_pink', x: 16.5, y: 24.0, layer: 'ground' },
    { id: 'mb_fl2', texture: 'prop_flowers_mixed', x: 30.2, y: 24.2, layer: 'ground' },
  ],
  animated: [
    { id: 'mb_smoke', anim: 'chimney_smoke', x: 29.5, y: 7.4, depth: 900 },
    { id: 'mb_ch', anim: 'chicken_peck', x: 21.8, y: 23.8 },
    { id: 'mb_bf1', anim: 'butterfly_pink', x: 11.0, y: 13.5, depth: 910, patrol: { dx: 26, dy: 14, duration: 3400 } },
    { id: 'mb_bf2', anim: 'butterfly_yellow', x: 36.5, y: 13.5, depth: 910, patrol: { dx: -26, dy: 16, duration: 3100 } },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 14.5, y: 16.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 32.8, y: 16.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 14.5, y: 20.3, alpha: 0.34 },
    { key: 'glow_lamp_64', x: 32.8, y: 20.3, alpha: 0.34 },
  ],
};

// ===========================================================================
// 5. WALDTEICH (48 x 36) — Quaki, Seerosenteich, Wassersteg, Glitzerkiesel, Boot
// ===========================================================================
export const waldteichMap: WorldMapDef = {
  id: 'waldteich',
  name: 'Waldteich',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 4.5, y: 19.5 },
  hasCliff: (_tx, ty) => ty <= 2,
  hasPond: (tx, ty) => inEllipse(tx, ty, 26.5, 19.5, 10.5, 7.2) || inEllipse(tx, ty, 19.0, 22.0, 4.0, 3.0),
  hasPath: (tx, ty) =>
    inRect(tx, ty, 0, 18, 16, 20) ||
    inRect(tx, ty, 37, 18, 47, 20) ||
    inRect(tx, ty, 22, 26, 25, 35),
  colliders: [
    { x: 0, y: 0, w: 48, h: 4 },
    { x: 0, y: 34.8, w: 21, h: 1.2 },
    { x: 26, y: 34.8, w: 22, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 18 },
    { x: 0, y: 21, w: 1, h: 15 },
    { x: 47, y: 0, w: 1, h: 18 },
    { x: 47, y: 21, w: 1, h: 15 },
    // Pond water collider
    { x: 18.0, y: 13.8, w: 17.0, h: 11.4 },
  ],
  exits: [
    { id: 'wt_to_werkstatt', targetLocation: 'holzwerkstatt', spawnX: 43.2, spawnY: 19.5, x: 0, y: 18, w: 1.8, h: 3, label: 'Werkstatt' },
    { id: 'wt_to_beerenpfad', targetLocation: 'beerenpfad', spawnX: 3.2, spawnY: 19.5, x: 45.8, y: 18, w: 2.2, h: 3, label: 'Beerenpfad' },
    { id: 'wt_to_glitzersee', targetLocation: 'glitzersee', spawnX: 24.0, spawnY: 6.2, x: 21, y: 34, w: 5, h: 2, label: 'Glitzersee' },
  ],
  props: [
    { id: 'wt_p1', texture: 'prop_tree_pine', x: 5, y: 3.4 },
    { id: 'wt_p2', texture: 'prop_tree_birch', x: 13, y: 3.4 },
    { id: 'wt_p3', texture: 'prop_tree_pine', x: 22, y: 3.3 },
    { id: 'wt_p4', texture: 'prop_tree_oak', x: 31, y: 3.4 },
    { id: 'wt_p5', texture: 'prop_tree_pine', x: 41, y: 3.4 },
    // Wooden pier (wassersteg) on west edge -> collect pond_water!
    {
      id: 'wassersteg',
      texture: 'bldg_fixed_bridge',
      x: 16.5,
      y: 19.6,
      originY: 0.5,
      layer: 'ground',
      interactive: 'wassersteg',
      label: 'Teichwasser schöpfen',
    },
    // Quaki the pond frog!
    {
      id: 'quaki',
      texture: 'anim_frog_idle',
      x: 20.5,
      y: 15.2,
      interactive: 'quaki',
      label: 'Quaki',
    },
    // Sailboat spot (sq3!)
    {
      id: 'boot_spot',
      texture: 'kleines_holzboot',
      x: 26.8,
      y: 20.4,
      originY: 0.5,
      interactive: 'boot_spot',
      label: 'Boot-Stellplatz',
    },
    // Lily pads, flowers, reeds, mossy rocks & lush forest
    { id: 'wt_l1', texture: 'prop_lily_pad', x: 23.0, y: 17.5, layer: 'ground' },
    { id: 'wt_l2', texture: 'prop_lily_flower', x: 30.2, y: 16.8, layer: 'ground' },
    { id: 'wt_l3', texture: 'prop_lily_pad', x: 29.0, y: 22.8, layer: 'ground' },
    { id: 'wt_l4', texture: 'prop_lily_flower', x: 22.4, y: 22.4, layer: 'ground' },
    { id: 'wt_r1', texture: 'prop_reeds', x: 18.2, y: 24.4 },
    { id: 'wt_r2', texture: 'prop_reeds', x: 34.4, y: 24.2 },
    { id: 'wt_r3', texture: 'prop_reeds', x: 34.0, y: 14.0 },
    { id: 'wt_rk1', texture: 'prop_boulder', x: 13.0, y: 12.2, solid: { w: 1.8, h: 0.9 }, interactive: 'mine_rock', label: 'Stein abbauen' },
    { id: 'wt_rk2', texture: 'prop_rock_mossy', x: 35.5, y: 26.8, solid: { w: 1.2, h: 0.6 }, interactive: 'mine_rock', label: 'Stein abbauen' },
    { id: 'wt_fish_sign', texture: 'ex_sign_fish', x: 15.8, y: 21.8, interactive: 'fishing_spot', label: 'Angeln' },
    { id: 'wt_bench', texture: 'prop_bench', x: 26.5, y: 27.6, solid: { w: 1.6, h: 0.6 } },
    { id: 'wt_lamp1', texture: 'prop_lamp_post', x: 14.0, y: 17.4, solid: { w: 0.5, h: 0.5 } },
    { id: 'wt_lamp2', texture: 'prop_lamp_post', x: 29.2, y: 27.2, solid: { w: 0.5, h: 0.5 } },
    { id: 'wt_gate_locked', texture: 'prop_gate_wood', x: 44.5, y: 19.6, solid: { w: 1.2, h: 2.8, offsetY: 0.2 }, interactive: 'locked_exit', label: 'Beerenpfad (ab Kap. 4)' },
    { id: 'wt_t1', texture: 'prop_tree_pine', x: 8.5, y: 12.5, solid: { w: 1.1, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
    { id: 'wt_t2', texture: 'prop_tree_birch', x: 8.0, y: 28.0, solid: { w: 1.1, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
    { id: 'wt_t3', texture: 'prop_tree_oak', x: 39.2, y: 12.4, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'wt_t4', texture: 'prop_tree_blossom', x: 38.5, y: 29.2, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'wt_mush1', texture: 'prop_mushrooms', x: 12.2, y: 25.0, layer: 'ground' },
    { id: 'wt_fl1', texture: 'prop_flowers_blue', x: 22.0, y: 27.2, layer: 'ground' },
  ],
  animated: [
    { id: 'wt_duck1', anim: 'duck_swim', x: 25.5, y: 17.5, patrol: { dx: 30, dy: 4, duration: 4000 } },
    { id: 'wt_duckling', anim: 'extra:duckling_swim', x: 27.2, y: 18.2, patrol: { dx: 28, dy: 4, duration: 3900 } },
    { id: 'wt_fish1', anim: 'fish_jump', x: 31.0, y: 20.8 },
    { id: 'wt_ff1', anim: 'fireflies', x: 20.5, y: 12.2, depth: 920 },
    { id: 'wt_ff2', anim: 'fireflies', x: 33.5, y: 24.5, depth: 920 },
    { id: 'wt_bf1', anim: 'butterfly_blue', x: 15.0, y: 24.5, depth: 910, patrol: { dx: 34, dy: -16, duration: 3500 } },
  ],
  pickups: [
    // Sparkling shore pebbles (c3_q9!)
    { id: 'wt_sp_1', item: 'sparkle_pebble', x: 19.6, y: 25.8 },
    { id: 'wt_sp_2', item: 'sparkle_pebble', x: 24.2, y: 26.8 },
    { id: 'wt_sp_3', item: 'sparkle_pebble', x: 31.8, y: 26.2 },
    { id: 'wt_pebble_1', item: 'pebble', x: 17.2, y: 23.2 },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 14.0, y: 16.3, alpha: 0.36 },
    { key: 'glow_lamp_64', x: 29.2, y: 26.1, alpha: 0.36 },
  ],
};

// ===========================================================================
// 6. INNEN: GEMÜTLICHER TIERSTALL (20 x 14)
// ===========================================================================
export const tierstallInteriorMap: WorldMapDef = {
  id: 'innen_tierstall',
  name: 'Gemütlicher Tierstall',
  type: 'interior',
  width: 20,
  height: 14,
  defaultSpawn: { x: 10, y: 10.2 },
  hasStraw: (tx, ty) => inRect(tx, ty, 3, 5, 7, 9) || inRect(tx, ty, 12, 5, 16, 9),
  colliders: [
    { x: 0, y: 0, w: 20, h: 3.4 },
    { x: 0, y: 12.8, w: 20, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 14 },
    { x: 19, y: 0, w: 1, h: 14 },
  ],
  exits: [
    { id: 'tuer_tierwiese', targetLocation: 'tierwiese', spawnX: 19.6, spawnY: 13.0, x: 8.8, y: 11.8, w: 2.4, h: 1.6, label: 'Auf die Wiese' },
  ],
  props: [
    { id: 'ts_win1', texture: 'int_window', x: 5.5, y: 2.8 },
    { id: 'ts_win2', texture: 'int_window', x: 14.5, y: 2.8 },
    { id: 'heunest_mila', texture: 'int_hay_nest_egg', x: 5.2, y: 7.4, interactive: 'heunest_mila', label: 'Milas Heunest (Ei)' },
    { id: 'strohecke_lotta', texture: 'int_straw_corner_wool', x: 14.5, y: 7.4, interactive: 'strohecke_lotta', label: 'Lottas Strohecke (Wolle)' },
    { id: 'ts_trough', texture: 'prop_trough', x: 10.0, y: 5.2, solid: { w: 1.8, h: 0.8 } },
    { id: 'ts_hay1', texture: 'prop_hay_bale', x: 2.4, y: 4.8, solid: { w: 1.2, h: 0.6 } },
    { id: 'ts_hay2', texture: 'prop_hay_roll', x: 17.2, y: 4.8, solid: { w: 1.2, h: 0.7 } },
    { id: 'ts_bucket', texture: 'prop_bucket', x: 10.0, y: 6.4 },
    { id: 'ts_sacks', texture: 'prop_sacks', x: 3.0, y: 10.8, solid: { w: 1.2, h: 0.6 } },
    { id: 'ts_crate', texture: 'prop_crate', x: 17.0, y: 10.8, solid: { w: 1.0, h: 0.7 } },
    { id: 'ts_mat', texture: 'prop_stepping_stone', x: 10.0, y: 12.2, originY: 0.5, layer: 'ground', interactive: 'tuer_tierwiese', label: 'Auf die Wiese' },
  ],
  animated: [
    { id: 'ts_mila', anim: 'chicken_peck', x: 4.4, y: 8.8 },
    { id: 'ts_lotta', anim: 'sheep_idle', x: 15.8, y: 8.8, flipX: true },
  ],
  glows: [
    { key: 'glow_lamp_128', x: 5.5, y: 3.8, alpha: 0.25 },
    { key: 'glow_lamp_128', x: 14.5, y: 3.8, alpha: 0.25 },
  ],
};

// ===========================================================================
// 7. INNEN: BRUMMS WERKSTATTHÜTTE (20 x 14)
// ===========================================================================
export const werkstattInteriorMap: WorldMapDef = {
  id: 'innen_werkstatt',
  name: 'Brumms Werkstatthütte',
  type: 'interior',
  width: 20,
  height: 14,
  defaultSpawn: { x: 10, y: 10.2 },
  colliders: [
    { x: 0, y: 0, w: 20, h: 3.4 },
    { x: 0, y: 12.8, w: 20, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 14 },
    { x: 19, y: 0, w: 1, h: 14 },
  ],
  exits: [
    { id: 'tuer_holzwerkstatt', targetLocation: 'holzwerkstatt', spawnX: 22.0, spawnY: 13.8, x: 8.8, y: 11.8, w: 2.4, h: 1.6, label: 'Nach draußen' },
  ],
  props: [
    { id: 'ws_win1', texture: 'int_window', x: 4.8, y: 2.8 },
    { id: 'ws_board', texture: 'int_blueprint_board', x: 13.4, y: 2.9 },
    { id: 'ws_rack', texture: 'prop_tool_rack', x: 16.6, y: 3.0 },
    {
      id: 'brumms_werkbank',
      texture: 'int_workbench',
      x: 10.0,
      y: 6.4,
      solid: { w: 3.4, h: 1.6, offsetY: -0.2 },
      interactive: 'brumms_werkbank',
      label: 'Brumms Werkbank',
    },
    { id: 'ws_brumm', texture: 'brumm_0', x: 6.0, y: 6.8, interactive: 'brumm', label: 'Brumm' },
    { id: 'ws_shop', texture: 'ex_map_board_green', x: 14.2, y: 6.8, solid: { w: 1.4, h: 0.8 }, interactive: 'ausbau_laden', label: 'Hausausbau & Deko' },
    { id: 'ws_rug', texture: 'int_rug', x: 10.0, y: 9.0, originY: 0.5, layer: 'ground' },
    { id: 'ws_plant1', texture: 'int_plant', x: 2.6, y: 4.6, solid: { w: 0.9, h: 0.6 } },
    { id: 'ws_crates', texture: 'prop_crate', x: 3.2, y: 8.6, solid: { w: 1.0, h: 0.7 } },
    { id: 'ws_log', texture: 'prop_log', x: 4.2, y: 9.8, solid: { w: 1.4, h: 0.6 } },
    { id: 'ws_plant3', texture: 'int_plant', x: 2.6, y: 11.2, solid: { w: 0.9, h: 0.6 } },
    { id: 'ws_wood', texture: 'prop_firewood', x: 16.8, y: 5.8, solid: { w: 1.4, h: 0.7 } },
    { id: 'ws_bucket', texture: 'prop_bucket', x: 13.4, y: 7.0 },
    { id: 'ws_barrel', texture: 'prop_barrel', x: 16.8, y: 8.8, solid: { w: 0.9, h: 0.6 } },
    { id: 'ws_sacks', texture: 'prop_sacks', x: 14.8, y: 10.2, solid: { w: 1.2, h: 0.6 } },
    { id: 'ws_plant2', texture: 'int_plant', x: 17.6, y: 11.2, solid: { w: 0.9, h: 0.6 } },
    { id: 'ws_mat', texture: 'prop_stepping_stone', x: 10.0, y: 12.2, originY: 0.5, layer: 'ground', interactive: 'tuer_holzwerkstatt', label: 'Nach draußen' },
  ],
  glows: [
    { key: 'glow_lamp_128', x: 10.0, y: 4.4, alpha: 0.25 },
    { key: 'glow_lamp_128', x: 4.8, y: 3.8, alpha: 0.18 },
  ],
};

// ===========================================================================
// 8. INNEN: FRIDAS BACKSTUBE (20 x 14)
// ===========================================================================
export const backstubeInteriorMap: WorldMapDef = {
  id: 'innen_backstube',
  name: 'Fridas Backstube',
  type: 'interior',
  width: 20,
  height: 14,
  defaultSpawn: { x: 10, y: 10.2 },
  colliders: [
    { x: 0, y: 0, w: 20, h: 3.4 },
    { x: 0, y: 12.8, w: 20, h: 1.2 },
    { x: 0, y: 0, w: 1, h: 14 },
    { x: 19, y: 0, w: 1, h: 14 },
  ],
  exits: [
    { id: 'tuer_muehle', targetLocation: 'muehle_backkueche', spawnX: 28.2, spawnY: 14.2, x: 8.8, y: 11.8, w: 2.4, h: 1.6, label: 'Zur Mühle' },
  ],
  props: [
    { id: 'bs_win1', texture: 'int_window', x: 4.6, y: 2.8 },
    { id: 'bs_pantry', texture: 'int_pantry_shelf', x: 16.5, y: 4.6, solid: { w: 2.0, h: 1.2 } },
    {
      id: 'steinofen',
      texture: 'int_stone_oven',
      x: 10.0,
      y: 4.6,
      solid: { w: 2.8, h: 1.6, offsetY: -0.2 },
      interactive: 'fridas_backkueche',
      label: 'Steinofen (Backen)',
    },
    {
      id: 'kessel',
      texture: 'int_cauldron',
      x: 5.5,
      y: 6.4,
      solid: { w: 1.6, h: 1.0 },
      interactive: 'fridas_backkueche',
      label: 'Kessel (Kochen)',
    },
    { id: 'bs_frida', texture: 'frida_0', x: 13.6, y: 6.8, interactive: 'frida', label: 'Frida' },
    { id: 'bs_table', texture: 'int_table', x: 14.2, y: 9.4, solid: { w: 2.5, h: 1.2, offsetY: -0.3 } },
    { id: 'bs_sacks', texture: 'prop_sacks', x: 3.0, y: 9.8, solid: { w: 1.2, h: 0.6 } },
    { id: 'bs_plant1', texture: 'int_plant', x: 17.4, y: 11.2, solid: { w: 0.9, h: 0.6 } },
    { id: 'bs_plant2', texture: 'int_plant', x: 2.6, y: 5.2, solid: { w: 0.9, h: 0.6 } },
    { id: 'bs_rug', texture: 'int_rug', x: 10.0, y: 8.2, originY: 0.5, layer: 'ground' },
    { id: 'bs_mat', texture: 'prop_stepping_stone', x: 10.0, y: 12.2, originY: 0.5, layer: 'ground', interactive: 'tuer_muehle', label: 'Zur Mühle' },
  ],
  animated: [
    { id: 'bs_fire', anim: 'campfire', x: 10.0, y: 4.3, depth: 600, scale: 0.9, glow: 'glow_fire_128', glowAlpha: 0.35 },
  ],
  glows: [
    { key: 'glow_fire_128', x: 10.0, y: 4.4, alpha: 0.28 },
    { key: 'glow_fire_64', x: 5.5, y: 6.6, alpha: 0.3 },
  ],
};

export const M2_WORLD_MAPS: Record<string, WorldMapDef> = {
  tierwiese: tierwieseMap,
  holzwerkstatt: holzwerkstattMap,
  kornfeld_apfelwiese: kornfeldMap,
  muehle_backkueche: muehleMap,
  waldteich: waldteichMap,
  innen_tierstall: tierstallInteriorMap,
  innen_werkstatt: werkstattInteriorMap,
  innen_backstube: backstubeInteriorMap,
};
