import type { WorldMapDef } from './worldData';

const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): boolean => {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1.0;
};

const inRect = (x: number, y: number, x1: number, y1: number, x2: number, y2: number): boolean =>
  x >= x1 && x <= x2 && y >= y1 && y <= y2;

// ===========================================================================
// 1. GLITZERSEE (48 x 36) — Wasserfall, Bootfahren, Angeln & geheime Blumen-Insel!
// ===========================================================================
export const glitzerseeMap: WorldMapDef = {
  id: 'glitzersee',
  name: 'Glitzersee',
  type: 'outdoor',
  width: 48,
  height: 36,
  defaultSpawn: { x: 24.0, y: 9.0 },
  hasCliff: (_tx, ty) => ty <= 2,
  // Vast navigable lake with a secret central flower island!
  hasPond: (tx, ty) =>
    inEllipse(tx, ty, 24, 21.5, 16.5, 10.5) &&
    !inEllipse(tx, ty, 24, 21.5, 4.6, 3.2),
  hasPath: (tx, ty) =>
    inRect(tx, ty, 22, 3, 25, 12) ||
    inRect(tx, ty, 17, 8, 31, 10),
  colliders: [
    { x: 0, y: 0, w: 21, h: 4 },
    { x: 27, y: 0, w: 21, h: 4 },
    { x: 0, y: 34.8, w: 48, h: 1.2 },
    { x: 0, y: 0, w: 1.2, h: 36 },
    { x: 46.8, y: 0, w: 1.2, h: 36 },
  ],
  exits: [
    {
      id: 'gs_to_waldteich',
      targetLocation: 'waldteich',
      spawnX: 23.5,
      spawnY: 31.2,
      x: 21,
      y: 3.0,
      w: 5,
      h: 1.8,
      label: 'Waldteich',
    },
  ],
  props: [
    // Northern pine/birch cliff forest
    { id: 'gs_p1', texture: 'prop_tree_pine', x: 4, y: 3.4 },
    { id: 'gs_p2', texture: 'prop_tree_birch', x: 11, y: 3.3 },
    { id: 'gs_p3', texture: 'prop_tree_oak', x: 17, y: 3.4 },
    { id: 'gs_p4', texture: 'prop_tree_oak_b', x: 31, y: 3.4 },
    { id: 'gs_p5', texture: 'prop_tree_pine', x: 38, y: 3.4 },
    { id: 'gs_p6', texture: 'prop_tree_birch', x: 44, y: 3.3 },
    // North pier & moored red canoe (enter/exit boating!)
    {
      id: 'gs_dock_north',
      texture: 'ex_dock_up_long',
      x: 24.0,
      y: 12.6,
      originY: 0.5,
      layer: 'ground',
      interactive: 'fishing_spot',
      label: 'Angeln',
    },
    {
      id: 'boot_steg',
      texture: 'ex_canoe_red',
      x: 26.8,
      y: 13.0,
      originY: 0.5,
      layer: 'ground',
      interactive: 'canoe_dock',
      label: 'Boot fahren',
    },
    // Fishing gear & sign on shore
    { id: 'gs_fish_sign', texture: 'ex_sign_fish', x: 20.6, y: 10.6, interactive: 'fishing_spot', label: 'Angeln' },
    { id: 'gs_rod', texture: 'ex_fishing_rod', x: 21.8, y: 11.4, interactive: 'fishing_spot', label: 'Angeln' },
    { id: 'gs_rack', texture: 'ex_fish_drying_rack', x: 18.6, y: 10.0, solid: { w: 1.8, h: 0.8 } },
    { id: 'gs_water_sign', texture: 'ex_sign_water', x: 27.6, y: 10.2 },
    // Secret central flower island: return dock + golden treasure chest!
    {
      id: 'insel_steg',
      texture: 'ex_dock_up_long',
      x: 24.0,
      y: 18.2,
      originY: 0.5,
      layer: 'ground',
      interactive: 'canoe_dock',
      label: 'Anlegen / Ablegen',
    },
    {
      id: 'insel_truhe',
      texture: 'ex_chest_oak',
      x: 24.0,
      y: 22.0,
      solid: { w: 1.2, h: 0.8 },
      interactive: 'island_chest',
      label: 'Schatztruhe',
    },
    { id: 'gs_is_fl1', texture: 'prop_flowers_pink', x: 21.8, y: 20.6, layer: 'ground' },
    { id: 'gs_is_fl2', texture: 'prop_flowers_yellow', x: 26.2, y: 21.4, layer: 'ground' },
    { id: 'gs_is_fl3', texture: 'prop_flowers_blue', x: 23.2, y: 23.2, layer: 'ground' },
    { id: 'gs_is_tree', texture: 'prop_tree_blossom', x: 25.8, y: 20.4, solid: { w: 1.1, h: 0.7 } },
    // Lily pads & shoreline reeds
    { id: 'gs_l1', texture: 'ex_lily_pads_2', x: 14.5, y: 18.5, layer: 'ground' },
    { id: 'gs_l2', texture: 'prop_lily_flower', x: 32.8, y: 18.0, layer: 'ground' },
    { id: 'gs_l3', texture: 'ex_lily_pads_2', x: 16.5, y: 26.5, layer: 'ground' },
    { id: 'gs_l4', texture: 'prop_lily_flower', x: 31.8, y: 26.8, layer: 'ground' },
    { id: 'gs_r1', texture: 'prop_reeds', x: 9.2, y: 20.2 },
    { id: 'gs_r2', texture: 'prop_reeds', x: 38.6, y: 19.6 },
    { id: 'gs_r3', texture: 'prop_reeds', x: 11.4, y: 26.8 },
    { id: 'gs_r4', texture: 'prop_reeds', x: 36.8, y: 27.6 },
    // Shore boulders, trees, bench & cozy lit wood lamp posts
    { id: 'gs_rk1', texture: 'prop_rock_mossy', x: 10.5, y: 13.5, solid: { w: 1.2, h: 0.6 } },
    { id: 'gs_rk2', texture: 'prop_boulder', x: 37.5, y: 13.0, solid: { w: 1.8, h: 0.9 } },
    { id: 'gs_bench', texture: 'prop_bench', x: 29.8, y: 10.6, solid: { w: 1.6, h: 0.6 } },
    { id: 'gs_t1', texture: 'prop_tree_pine', x: 5.5, y: 15.0, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'gs_t2', texture: 'prop_tree_birch', x: 5.2, y: 26.0, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'gs_t3', texture: 'prop_tree_oak', x: 43.0, y: 16.2, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'gs_t4', texture: 'prop_tree_blossom', x: 42.5, y: 27.2, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
    { id: 'gs_t5', texture: 'prop_tree_pine', x: 15.0, y: 33.2, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'gs_t6', texture: 'prop_tree_birch', x: 34.0, y: 33.2, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
    { id: 'gs_lamp1', texture: 'prop_lamp_post', x: 20.8, y: 8.6, solid: { w: 0.5, h: 0.5 } },
    { id: 'gs_lamp2', texture: 'prop_lamp_post', x: 27.2, y: 8.6, solid: { w: 0.5, h: 0.5 } },
    // Quaki visits the big lake for evening fish tips!
    { id: 'quaki_gs', texture: 'anim_frog_idle', x: 28.4, y: 11.4, interactive: 'quaki', label: 'Quaki' },
  ],
  animated: [
    // Roaring waterfall cascading from north-west cliff into the lake
    { id: 'gs_waterfall', anim: 'extra:waterfall_wide_granite', x: 13.0, y: 12.2, depth: 12 },
    { id: 'gs_ws1', anim: 'extra:water_sparkle', x: 18.0, y: 18.5, depth: 9 },
    { id: 'gs_ws2', anim: 'extra:water_sparkle', x: 30.0, y: 20.0, depth: 9 },
    { id: 'gs_ws3', anim: 'extra:water_sparkle', x: 24.0, y: 28.2, depth: 9 },
    { id: 'gs_fj1', anim: 'extra:fish_jump_goldfish', x: 16.0, y: 22.0, depth: 220 },
    { id: 'gs_fj2', anim: 'extra:fish_jump_salmon', x: 33.0, y: 22.5, depth: 225 },
    { id: 'gs_swan', anim: 'extra:swan_swim', x: 31.2, y: 16.0, patrol: { dx: 36, dy: 8, duration: 4800 } },
    { id: 'gs_duckling', anim: 'extra:duckling_swim', x: 28.4, y: 16.8, patrol: { dx: 26, dy: 6, duration: 4100 } },
    { id: 'gs_otter', anim: 'extra:otter_walk', x: 13.5, y: 16.8, patrol: { dx: 26, dy: 0, duration: 4200 } },
    { id: 'gs_turtle', anim: 'extra:turtle_walk', x: 33.5, y: 11.0, patrol: { dx: -24, dy: 0, duration: 6000 } },
    { id: 'gs_df1', anim: 'extra:dragonfly_blue', x: 19.0, y: 17.5, depth: 910, patrol: { dx: 38, dy: -16, duration: 2800 } },
    { id: 'gs_df2', anim: 'extra:dragonfly_green', x: 30.5, y: 25.0, depth: 910, patrol: { dx: -32, dy: 18, duration: 3100 } },
    { id: 'gs_ff1', anim: 'fireflies', x: 24.0, y: 20.0, depth: 920 },
  ],
  glows: [
    { key: 'glow_lamp_64', x: 20.8, y: 7.5, alpha: 0.36 },
    { key: 'glow_lamp_64', x: 27.2, y: 7.5, alpha: 0.36 },
    { key: 'glow_lamp_128', x: 24.0, y: 21.0, alpha: 0.2 },
  ],
};

// ===========================================================================
// 2. GLITZERHÖHLE (32 x 24) — Fackeln, Granit, Kupfer, Gold & funkelnde Kristalle
// ===========================================================================
export const glitzerhoehleMap: WorldMapDef = {
  id: 'glitzerhoehle',
  name: 'Glitzerhöhle',
  type: 'interior',
  width: 32,
  height: 24,
  defaultSpawn: { x: 16.0, y: 20.4 },
  hasPond: (tx, ty) => inEllipse(tx, ty, 24.5, 11.0, 3.8, 3.0),
  colliders: [
    { x: 0, y: 0, w: 32, h: 3.6 },
    { x: 0, y: 22.8, w: 14, h: 1.2 },
    { x: 18, y: 22.8, w: 14, h: 1.2 },
    { x: 0, y: 0, w: 1.2, h: 24 },
    { x: 30.8, y: 0, w: 1.2, h: 24 },
    // Subterranean crystal pool
    { x: 21.5, y: 9.0, w: 6.0, h: 4.0 },
  ],
  exits: [
    {
      id: 'gh_to_werkstatt',
      targetLocation: 'holzwerkstatt',
      spawnX: 32.5,
      spawnY: 7.4,
      x: 14.2,
      y: 22.0,
      w: 3.6,
      h: 1.8,
      label: 'Nach draußen',
    },
  ],
  props: [
    // Exit stepping mat
    {
      id: 'gh_exit_mat',
      texture: 'prop_stepping_stone',
      x: 16.0,
      y: 21.8,
      originY: 0.5,
      layer: 'ground',
      interactive: 'tuer_glitzerhoehle_exit',
      label: 'Nach draußen',
    },
    // Mineable Granite boulders -> stone
    { id: 'rock_g1', texture: 'ex_granite_boulder_2', x: 8.5, y: 15.6, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Stein abbauen' },
    { id: 'rock_g2', texture: 'ex_granite_boulder_3', x: 11.5, y: 17.8, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Stein abbauen' },
    { id: 'rock_g3', texture: 'ex_granite_boulder_2', x: 21.0, y: 17.6, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Stein abbauen' },
    { id: 'rock_g4', texture: 'ex_granite_boulder_3', x: 16.0, y: 14.5, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Stein abbauen' },
    // Mineable Copper (sandstone) boulders -> copper_ore
    { id: 'rock_c1', texture: 'ex_sandstone_boulder_2', x: 6.2, y: 10.6, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Kupfererz abbauen' },
    { id: 'rock_c2', texture: 'ex_sandstone_boulder_2', x: 12.2, y: 11.2, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Kupfererz abbauen' },
    { id: 'rock_c3', texture: 'ex_sandstone_boulder_2', x: 26.2, y: 16.4, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Kupfererz abbauen' },
    // Mineable Gold (redrock) boulders -> gold_ore
    { id: 'rock_au1', texture: 'ex_redrock_boulder_2', x: 9.0, y: 7.4, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Golderz abbauen' },
    { id: 'rock_au2', texture: 'ex_redrock_boulder_2', x: 19.2, y: 6.8, solid: { w: 1.2, h: 0.8 }, interactive: 'mine_rock', label: 'Golderz abbauen' },
    // Mineable sparkling Crystals!
    { id: 'rock_cr_blue', texture: 'ex_crystals_blue', x: 14.8, y: 6.6, solid: { w: 1.5, h: 1.0 }, interactive: 'mine_rock', label: 'Blauer Kristall' },
    { id: 'rock_cr_amber', texture: 'ex_crystals_amber', x: 5.4, y: 6.6, solid: { w: 1.5, h: 1.0 }, interactive: 'mine_rock', label: 'Bernstein-Kristall' },
    { id: 'rock_cr_violet', texture: 'ex_crystals_violet', x: 27.6, y: 6.8, solid: { w: 1.5, h: 1.0 }, interactive: 'mine_rock', label: 'Amethyst-Kristall' },
    { id: 'rock_cr_green', texture: 'ex_crystals_green', x: 22.8, y: 6.2, solid: { w: 1.5, h: 1.0 }, interactive: 'mine_rock', label: 'Smaragd-Kristall' },
    // Cozy decorative slate pebbles
    { id: 'gh_sl1', texture: 'ex_slate_boulder_2', x: 4.5, y: 19.5, solid: { w: 1.2, h: 0.7 } },
    { id: 'gh_sl2', texture: 'ex_slate_boulder_2', x: 27.5, y: 20.0, solid: { w: 1.2, h: 0.7 } },
  ],
  animated: [
    // Warm cozy torches & glowing braziers (no scary monsters!)
    { id: 'gh_t1', anim: 'extra:torch_orange', x: 12.2, y: 20.8, glow: 'glow_fire_128', glowAlpha: 0.42 },
    { id: 'gh_t2', anim: 'extra:torch_orange', x: 19.8, y: 20.8, glow: 'glow_fire_128', glowAlpha: 0.42 },
    { id: 'gh_t3', anim: 'extra:torch_orange', x: 8.0, y: 12.6, glow: 'glow_fire_128', glowAlpha: 0.42 },
    { id: 'gh_t4', anim: 'extra:torch_orange', x: 20.2, y: 12.6, glow: 'glow_fire_128', glowAlpha: 0.42 },
    { id: 'gh_br1', anim: 'extra:brazier_orange', x: 16.0, y: 10.6, glow: 'glow_fire_128', glowAlpha: 0.48 },
    { id: 'gh_ff1', anim: 'fireflies', x: 14.0, y: 7.5, depth: 920 },
    { id: 'gh_ff2', anim: 'fireflies', x: 25.0, y: 9.8, depth: 920 },
    { id: 'gh_ws1', anim: 'extra:water_sparkle', x: 24.5, y: 10.8, depth: 9 },
  ],
  glows: [
    { key: 'glow_fire_128', x: 16.0, y: 10.6, alpha: 0.34 },
    { key: 'glow_lamp_128', x: 14.8, y: 6.4, alpha: 0.28 },
    { key: 'glow_lamp_128', x: 27.6, y: 6.6, alpha: 0.28 },
    { key: 'glow_lamp_128', x: 5.4, y: 6.4, alpha: 0.28 },
  ],
};

// ===========================================================================
// 3. DYNAMIC WOHNHAUS INTERIORS (Level 1: 20x14, Level 2: 24x16, Level 3: 28x18)
// ===========================================================================
export function getWohnhausMap(level: 1 | 2 | 3): WorldMapDef {
  if (level === 2) {
    return {
      id: 'innen_wohnhaus',
      name: 'Großes Bauernhaus',
      type: 'interior',
      width: 24,
      height: 16,
      defaultSpawn: { x: 12, y: 12.2 },
      colliders: [
        { x: 0, y: 0, w: 24, h: 3.4 },
        { x: 0, y: 14.8, w: 24, h: 1.2 },
        { x: 0, y: 0, w: 1, h: 16 },
        { x: 23, y: 0, w: 1, h: 16 },
      ],
      exits: [
        { id: 'tuer_hofmitte', targetLocation: 'hofmitte', spawnX: 11.0, spawnY: 12.8, x: 10.6, y: 13.8, w: 2.8, h: 1.6, label: 'Nach draußen' },
      ],
      props: [
        { id: 'int_win_1', texture: 'int_window', x: 5.5, y: 2.8 },
        { id: 'int_win_2', texture: 'int_window', x: 12.0, y: 2.8 },
        { id: 'int_win_3', texture: 'int_window', x: 18.5, y: 2.8 },
        { id: 'int_fireplace', texture: 'int_fireplace', x: 9.0, y: 4.1, solid: { w: 2.8, h: 1.3, offsetY: -0.2 } },
        { id: 'int_kitchen', texture: 'int_kitchen_counter', x: 16.5, y: 4.6, solid: { w: 3.8, h: 1.3, offsetY: -0.2 } },
        { id: 'int_bookcase', texture: 'int_bookcase', x: 21.2, y: 4.6, solid: { w: 1.9, h: 1.2 } },
        { id: 'bett_speichern', texture: 'int_bed', x: 3.4, y: 6.4, solid: { w: 2.1, h: 2.2, offsetY: -0.8 }, interactive: 'bett_speichern', label: 'Schlafen & Speichern' },
        { id: 'int_table', texture: 'int_table', x: 16.8, y: 9.6, solid: { w: 2.5, h: 1.2, offsetY: -0.3 } },
        { id: 'int_plant_1', texture: 'int_plant', x: 6.2, y: 4.6, solid: { w: 0.9, h: 0.6 } },
        { id: 'int_plant_2', texture: 'int_plant', x: 21.6, y: 13.0, solid: { w: 0.9, h: 0.6 } },
        { id: 'int_plant_3', texture: 'int_plant', x: 2.4, y: 13.0, solid: { w: 0.9, h: 0.6 } },
        { id: 'int_rug_center', texture: 'int_rug', x: 11.2, y: 9.4, originY: 0.5, layer: 'ground' },
        { id: 'tuer_hofmitte_mat', texture: 'prop_stepping_stone', x: 12.0, y: 14.2, originY: 0.5, layer: 'ground', interactive: 'tuer_hofmitte', label: 'Nach draußen' },
      ],
      animated: [
        { id: 'int_fire', anim: 'campfire', x: 9.0, y: 3.7, depth: 600, glow: 'glow_fire_128', glowAlpha: 0.55 },
      ],
      glows: [
        { key: 'glow_fire_128', x: 9.0, y: 4.1, alpha: 0.28 },
        { key: 'glow_lamp_128', x: 16.5, y: 4.8, alpha: 0.22 },
      ],
    };
  }

  if (level === 3) {
    return {
      id: 'innen_wohnhaus',
      name: 'Glückshof-Villa',
      type: 'interior',
      width: 28,
      height: 18,
      defaultSpawn: { x: 14, y: 13.8 },
      colliders: [
        { x: 0, y: 0, w: 28, h: 3.4 },
        { x: 0, y: 16.8, w: 28, h: 1.2 },
        { x: 0, y: 0, w: 1, h: 18 },
        { x: 27, y: 0, w: 1, h: 18 },
      ],
      exits: [
        { id: 'tuer_hofmitte', targetLocation: 'hofmitte', spawnX: 11.0, spawnY: 12.8, x: 12.6, y: 15.8, w: 2.8, h: 1.6, label: 'Nach draußen' },
      ],
      props: [
        { id: 'int_win_1', texture: 'int_window', x: 5.5, y: 2.8 },
        { id: 'int_win_2', texture: 'int_window', x: 11.5, y: 2.8 },
        { id: 'int_win_3', texture: 'int_window', x: 17.5, y: 2.8 },
        { id: 'int_win_4', texture: 'int_window', x: 23.0, y: 2.8 },
        { id: 'int_fireplace', texture: 'int_fireplace', x: 14.0, y: 4.1, solid: { w: 2.8, h: 1.3, offsetY: -0.2 } },
        { id: 'int_kitchen', texture: 'int_kitchen_counter', x: 20.5, y: 4.6, solid: { w: 3.8, h: 1.3, offsetY: -0.2 } },
        { id: 'int_loft_stairs', texture: 'int_loft_stairs', x: 25.4, y: 5.6, solid: { w: 2.0, h: 2.2 } },
        { id: 'int_bookcase', texture: 'int_bookcase', x: 8.6, y: 4.6, solid: { w: 1.9, h: 1.2 } },
        { id: 'bett_speichern', texture: 'int_bed', x: 3.4, y: 6.6, solid: { w: 2.1, h: 2.2, offsetY: -0.8 }, interactive: 'bett_speichern', label: 'Schlafen & Speichern' },
        { id: 'int_play_corner', texture: 'int_play_corner', x: 5.6, y: 11.6, originY: 0.5, layer: 'ground' },
        { id: 'int_table', texture: 'int_table', x: 20.8, y: 10.6, solid: { w: 2.5, h: 1.2, offsetY: -0.3 } },
        { id: 'int_plant_1', texture: 'int_plant', x: 2.4, y: 15.0, solid: { w: 0.9, h: 0.6 } },
        { id: 'int_plant_2', texture: 'int_plant', x: 25.4, y: 15.0, solid: { w: 0.9, h: 0.6 } },
        { id: 'int_plant_3', texture: 'int_plant', x: 11.4, y: 4.5, solid: { w: 0.9, h: 0.6 } },
        { id: 'int_rug_center', texture: 'int_rug', x: 14.0, y: 10.8, originY: 0.5, layer: 'ground' },
        { id: 'tuer_hofmitte_mat', texture: 'prop_stepping_stone', x: 14.0, y: 16.2, originY: 0.5, layer: 'ground', interactive: 'tuer_hofmitte', label: 'Nach draußen' },
      ],
      animated: [
        { id: 'int_fire', anim: 'campfire', x: 14.0, y: 3.7, depth: 600, glow: 'glow_fire_128', glowAlpha: 0.55 },
      ],
      glows: [
        { key: 'glow_fire_128', x: 14.0, y: 4.1, alpha: 0.3 },
        { key: 'glow_lamp_128', x: 20.5, y: 4.8, alpha: 0.22 },
        { key: 'glow_lamp_128', x: 5.6, y: 11.8, alpha: 0.2 },
      ],
    };
  }

  return {
    id: 'innen_wohnhaus',
    name: 'Mein Wohnhaus',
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
      { id: 'tuer_hofmitte', targetLocation: 'hofmitte', spawnX: 11.0, spawnY: 12.8, x: 8.8, y: 11.8, w: 2.4, h: 1.6, label: 'Nach draußen' },
    ],
    props: [
      { id: 'int_win_1', texture: 'int_window', x: 5.5, y: 2.8 },
      { id: 'int_win_2', texture: 'int_window', x: 14.5, y: 2.8 },
      { id: 'int_fireplace', texture: 'int_fireplace', x: 10.0, y: 4.1, solid: { w: 2.8, h: 1.3, offsetY: -0.2 } },
      { id: 'int_bookcase', texture: 'int_bookcase', x: 17.0, y: 4.6, solid: { w: 1.9, h: 1.2 } },
      { id: 'bett_speichern', texture: 'int_bed', x: 3.2, y: 6.4, solid: { w: 2.1, h: 2.2, offsetY: -0.8 }, interactive: 'bett_speichern', label: 'Schlafen & Speichern' },
      { id: 'int_table', texture: 'int_table', x: 14.2, y: 8.0, solid: { w: 2.5, h: 1.2, offsetY: -0.3 } },
      { id: 'int_plant_1', texture: 'int_plant', x: 6.4, y: 4.5, solid: { w: 0.9, h: 0.6 } },
      { id: 'int_plant_2', texture: 'int_plant', x: 17.8, y: 11.4, solid: { w: 0.9, h: 0.6 } },
      { id: 'int_plant_3', texture: 'int_plant', x: 2.4, y: 11.4, solid: { w: 0.9, h: 0.6 } },
      { id: 'int_rug_center', texture: 'int_rug', x: 10.0, y: 8.2, originY: 0.5, layer: 'ground' },
      { id: 'tuer_hofmitte_mat', texture: 'prop_stepping_stone', x: 10.0, y: 12.2, originY: 0.5, layer: 'ground', interactive: 'tuer_hofmitte', label: 'Nach draußen' },
    ],
    animated: [
      { id: 'int_fire', anim: 'campfire', x: 10.0, y: 3.7, depth: 600, glow: 'glow_fire_128', glowAlpha: 0.55 },
    ],
    glows: [
      { key: 'glow_fire_128', x: 10.0, y: 4.1, alpha: 0.28 },
      { key: 'glow_lamp_128', x: 5.5, y: 3.8, alpha: 0.16 },
      { key: 'glow_lamp_128', x: 14.5, y: 3.8, alpha: 0.16 },
    ],
  };
}

export const M4_WORLD_MAPS: Record<string, WorldMapDef> = {
  glitzersee: glitzerseeMap,
  glitzerhoehle: glitzerhoehleMap,
};
