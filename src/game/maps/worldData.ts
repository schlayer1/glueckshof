import { M2_WORLD_MAPS } from './m2Maps';
import { M3_WORLD_MAPS } from './m3Maps';
import { M4_WORLD_MAPS, getWohnhausMap } from './m4Maps';
import { M4B_WORLD_MAPS } from './m4bMaps';

export const TILE_SIZE = 16;

export interface ColliderRect {
  x: number; // tile units
  y: number;
  w: number;
  h: number;
}

export interface ExitZone {
  id: string;
  targetLocation: string;
  spawnX: number;
  spawnY: number;
  x: number;
  y: number;
  w: number;
  h: number;
  locked?: boolean;
  label: string;
}

export type InteractiveKind =
  | 'bibo'
  | 'mila'
  | 'lotta'
  | 'brumm'
  | 'frida'
  | 'quaki'
  | 'hoppel'
  | 'pip'
  | 'door_wohnhaus'
  | 'tuer_hofmitte'
  | 'door_tierstall'
  | 'tuer_tierwiese'
  | 'door_werkstatt'
  | 'tuer_holzwerkstatt'
  | 'door_backstube'
  | 'tuer_muehle'
  | 'hof_werkzeugkiste'
  | 'brumms_werkbank'
  | 'fridas_muehle'
  | 'fridas_backkueche'
  | 'lottas_basteltisch'
  | 'bienenstock'
  | 'berry_bushes'
  | 'festtafel'
  | 'party_bell'
  | 'wimpel_spot'
  | 'laterne_spot'
  | 'bank_spot'
  | 'schirm_spot'
  | 'bluetentor'
  | 'dorf_pinnwand'
  | 'verkaufsbox'
  | 'ausbau_laden'
  | 'door_glitzerhoehle'
  | 'tuer_glitzerhoehle_exit'
  | 'mine_rock'
  | 'canoe_dock'
  | 'fishing_spot'
  | 'island_chest'
  | 'door_gewaechshaus'
  | 'tuer_gemuesegarten_gh'
  | 'door_baumhaus'
  | 'tuer_hofmitte_th'
  | 'baumhaus_fernglas'
  | 'baumhaus_sticker_tafel'
  | 'ride_pony'
  | 'pet_animal'
  | 'dig_spot'
  | 'chop_tree'
  | 'chop_log'
  | 'zauberbaum'
  | 'wasserfass'
  | 'wassersteg'
  | 'gartenstufe'
  | 'garden_path_spot'
  | 'broken_fence_1'
  | 'broken_fence_2'
  | 'futterkrippe_spot'
  | 'broken_bridge'
  | 'heunest_mila'
  | 'strohecke_lotta'
  | 'weizenfeld'
  | 'apfelbaeume'
  | 'vogelscheuche_spot'
  | 'boot_spot'
  | 'bett_speichern'
  | 'locked_exit'
  | 'hoppel_busch'
  | 'rand_apfelbaum';

export interface MapProp {
  id: string;
  texture: string; // Phaser texture key (prop_*, bldg_*, int_*)
  x: number; // tile x (center)
  y: number; // tile y (bottom anchor)
  originY?: number;
  depthOffset?: number;
  layer?: 'ground' | 'sorted';
  solid?: { w: number; h: number; offsetY?: number };
  interactive?: InteractiveKind;
  label?: string;
}

export interface AnimatedProp {
  id: string;
  anim: string; // key without cozy_ prefix (matches COZY_ANIM_SPECS)
  x: number; // tile x
  y: number; // tile y
  depth?: number;
  scale?: number;
  flipX?: boolean;
  patrol?: { dx: number; dy: number; duration: number };
  glow?: string; // glow_lamp_64 / glow_fire_128 etc.
  glowAlpha?: number;
}

export interface FenceCell {
  tx: number;
  ty: number;
  style: 'wood' | 'white';
  solid?: boolean;
}

export interface PickupSpot {
  id: string;
  item: 'wood' | 'pebble' | 'meadow_flower' | 'sparkle_pebble' | 'mushroom';
  x: number;
  y: number;
}

export interface WeedSpot {
  id: string;
  x: number;
  y: number;
}

export interface GardenPlotCoord {
  id: number;
  tx: number;
  ty: number;
}

export interface WorldMapDef {
  id: string;
  name: string;
  type: 'outdoor' | 'interior';
  width: number;
  height: number;
  defaultSpawn: { x: number; y: number };
  // Auto-tiled terrain sets (tile coordinates)
  hasPath?: (tx: number, ty: number) => boolean;
  hasCobble?: (tx: number, ty: number) => boolean;
  hasPond?: (tx: number, ty: number) => boolean;
  hasStraw?: (tx: number, ty: number) => boolean;
  hasCliff?: (tx: number, ty: number) => boolean;
  hasDecoFarm?: (tx: number, ty: number) => boolean;
  isDarkGrass?: (tx: number, ty: number) => boolean;
  colliders: ColliderRect[];
  exits: ExitZone[];
  props: MapProp[];
  animated?: AnimatedProp[];
  fences?: FenceCell[];
  weeds?: WeedSpot[];
  pickups?: PickupSpot[];
  gardenPlots?: GardenPlotCoord[];
  glows?: Array<{ key: string; x: number; y: number; alpha: number }>;
  edgeTrees?: Array<{ texture: string; tx: number; ty: number }>;
}

// Helper for crisp rectangle checks
const inRect = (x: number, y: number, x1: number, y1: number, x2: number, y2: number): boolean =>
  x >= x1 && x <= x2 && y >= y1 && y <= y2;

const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): boolean => {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1.0;
};

// Build auto-joining fence line segments cleanly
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

function fenceLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  style: 'wood' | 'white',
): FenceCell[] {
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
// 1. HOFMITTE — Expansive 48 x 36 Stardew Valley / Harvest Moon Farm & Village
// ===========================================================================
const hofmitteCliff = (_tx: number, ty: number) => ty <= 2;

const hofmittePond = (tx: number, ty: number) =>
  inEllipse(tx, ty, 33.5, 27.5, 5.2, 3.6) || inEllipse(tx, ty, 37.5, 26.2, 3.4, 2.4);

const hofmitteCobble = (tx: number, ty: number) =>
  inRect(tx, ty, 19, 15, 27, 21) || inRect(tx, ty, 8, 12, 13, 14);

const hofmitteStraw = (tx: number, ty: number) =>
  inRect(tx, ty, 34, 12, 43, 17);

const hofmittePath = (tx: number, ty: number) =>
  // Main horizontal road West (Gemüsegarten) <-> East (Werkstatt)
  inRect(tx, ty, 0, 18, 47, 20) ||
  // Connector from NW Homestead down to main road
  inRect(tx, ty, 10, 14, 12, 18) ||
  // Spur into NE barn paddock
  inRect(tx, ty, 28, 13, 33, 14) ||
  // Scenic southern walkway past duck pond
  inRect(tx, ty, 21, 21, 23, 30) ||
  inRect(tx, ty, 21, 29, 27, 30) ||
  // Little side branch to SW orchard
  inRect(tx, ty, 11, 21, 12, 27);

const hofmitteFences: FenceCell[] = [
  // White picket fence framing NW homestead front yard
  ...fenceLine(4, 14, 9, 14, 'white'),
  ...fenceLine(13, 14, 16, 14, 'white'),
  ...fenceLine(4, 9, 4, 14, 'white'),
  // Wood fence paddock for NE Barn animals (clean gate gap at 36-37, 17)
  ...fenceRect(33, 11, 44, 17, 'wood', [
    [33, 13], [33, 14], [36, 17], [37, 17],
  ]),
  // Wood border framing West exit road into Gemüsegarten
  ...fenceLine(1, 16, 5, 16, 'wood'),
  ...fenceLine(1, 22, 5, 22, 'wood'),
  // Clean East gate barrier flanking the locked Werkstatt road (leaving center for gate)
  ...fenceLine(45, 16, 45, 17, 'wood'),
  ...fenceLine(45, 21, 45, 22, 'wood'),
];

// Pond water collider approximated cleanly
const hofmitteProps: MapProp[] = [
  // --- Northern Forest Backdrop ---
  { id: 'hm_cl_p1', texture: 'prop_tree_pine', x: 3, y: 3.5 },
  { id: 'hm_cl_p2', texture: 'prop_tree_pine_small', x: 7, y: 3.0 },
  { id: 'hm_cl_p3', texture: 'prop_tree_oak', x: 11, y: 3.2 },
  { id: 'hm_cl_p4', texture: 'prop_tree_pine', x: 15, y: 3.4 },
  { id: 'hm_cl_p5', texture: 'prop_tree_birch', x: 20, y: 3.2 },
  { id: 'hm_cl_p6', texture: 'prop_tree_blossom', x: 26, y: 3.1 },
  { id: 'hm_cl_p7', texture: 'prop_tree_pine', x: 32, y: 3.4 },
  { id: 'hm_cl_p8', texture: 'prop_tree_oak_b', x: 37, y: 3.3 },
  { id: 'hm_cl_p9', texture: 'prop_tree_pine', x: 42, y: 3.5 },
  { id: 'hm_cl_p10', texture: 'prop_tree_pine_small', x: 45.5, y: 4.0 },
  { id: 'hm_cl_rk1', texture: 'prop_boulder', x: 13.5, y: 4.4, solid: { w: 1.8, h: 0.9, offsetY: -0.2 } },
  { id: 'hm_cl_rk2', texture: 'prop_rock_mossy', x: 28.5, y: 4.4, solid: { w: 1.2, h: 0.6, offsetY: -0.1 } },
  { id: 'hm_cl_f1', texture: 'prop_flowers_pink', x: 21.5, y: 6.2, layer: 'ground' },
  { id: 'hm_cl_f2', texture: 'prop_flowers_yellow', x: 25.2, y: 6.5, layer: 'ground' },
  { id: 'hm_cl_b1', texture: 'prop_bush_flower_pink', x: 18.8, y: 5.5, solid: { w: 1.2, h: 0.6, offsetY: -0.1 } },
  { id: 'hm_cl_b2', texture: 'prop_bush_flower_white', x: 27.6, y: 5.7, solid: { w: 1.2, h: 0.6, offsetY: -0.1 } },

  // --- NW HOMESTEAD (Levi's Farmhouse) ---
  {
    id: 'wohnhaus',
    texture: 'prop_house_red',
    x: 11,
    y: 11.4,
    solid: { w: 4.5, h: 2.3, offsetY: -0.7 },
    interactive: 'door_wohnhaus',
    label: 'Ins Wohnhaus',
  },
  { id: 'hm_mailbox', texture: 'prop_mailbox', x: 14.3, y: 12.6, solid: { w: 0.6, h: 0.5 } },
  {
    id: 'verkaufsbox',
    texture: 'prop_shipping_bin',
    x: 16.0,
    y: 12.8,
    solid: { w: 1.5, h: 0.9, offsetY: -0.2 },
    interactive: 'verkaufsbox',
    label: 'Verkaufsbox',
  },
  { id: 'hm_barrel_w', texture: 'prop_barrel_water', x: 8.2, y: 11.4, solid: { w: 0.8, h: 0.6 } },
  { id: 'hm_firewood', texture: 'prop_firewood', x: 6.3, y: 10.6, solid: { w: 1.4, h: 0.7 } },
  { id: 'hm_chop', texture: 'prop_chopping_block', x: 6.5, y: 12.4, solid: { w: 1.0, h: 0.6 } },
  { id: 'hm_doghouse', texture: 'prop_doghouse', x: 16.2, y: 12.6, solid: { w: 1.4, h: 0.9, offsetY: -0.2 } },
  { id: 'hm_wheelbarrow', texture: 'prop_wheelbarrow', x: 17.5, y: 14.0, solid: { w: 1.3, h: 0.6 } },
  { id: 'hm_home_tree', texture: 'prop_tree_apple', x: 5.8, y: 8.8, solid: { w: 1.4, h: 0.8, offsetY: -0.2 } },
  { id: 'hm_home_fl1', texture: 'prop_flowers_red', x: 8.5, y: 13.6, layer: 'ground' },
  { id: 'hm_home_fl2', texture: 'prop_flowers_white', x: 13.8, y: 13.6, layer: 'ground' },
  { id: 'hm_home_fl3', texture: 'prop_flowers_pink', x: 6.2, y: 13.5, layer: 'ground' },
  { id: 'hm_home_bush', texture: 'prop_bush_flower_white', x: 15.6, y: 9.2, solid: { w: 1.1, h: 0.6 } },
  { id: 'hm_lamp_1', texture: 'prop_lamp_post', x: 18.4, y: 15.6, solid: { w: 0.5, h: 0.5 } },
  { id: 'hm_lamp_2', texture: 'prop_lamp_post', x: 27.2, y: 14.6, solid: { w: 0.5, h: 0.5 } },
  { id: 'hm_lamp_3', texture: 'prop_lamp_post', x: 18.4, y: 21.4, solid: { w: 0.5, h: 0.5 } },
  { id: 'hm_lamp_4', texture: 'prop_lamp_post', x: 27.6, y: 21.4, solid: { w: 0.5, h: 0.5 } },
  { id: 'hm_lamp_west', texture: 'prop_lamp_post', x: 6.2, y: 17.4, solid: { w: 0.5, h: 0.5 } },
  { id: 'hm_lamp_east', texture: 'prop_lamp_post', x: 41.8, y: 21.8, solid: { w: 0.5, h: 0.5 } },

  // --- CENTRAL PLAZA (Zauberbaum, Bibo, Brunnen, Pinnwand, Werkzeugkiste) ---
  {
    id: 'zauberbaum',
    texture: 'bldg_zauberbaum_sleeping',
    x: 23,
    y: 13.8,
    solid: { w: 2.6, h: 1.2, offsetY: -0.3 },
    interactive: 'zauberbaum',
    label: 'Alter Zauberbaum',
  },
  { id: 'hm_zb_fl1', texture: 'prop_flowers_mixed', x: 20.6, y: 14.2, layer: 'ground' },
  { id: 'hm_zb_fl2', texture: 'prop_flowers_mixed', x: 25.4, y: 14.2, layer: 'ground' },
  { id: 'hm_zb_mush', texture: 'prop_mushrooms', x: 20.2, y: 12.6, layer: 'ground' },
  {
    id: 'bluetentor_hof',
    texture: 'bldg_bluetentor',
    x: 27.6,
    y: 12.8,
    interactive: 'bluetentor',
    label: 'Zur Picknickwiese',
  },
  {
    id: 'bibo',
    texture: 'bibo_0',
    x: 21.2,
    y: 17.8,
    interactive: 'bibo',
    label: 'Bibo',
  },
  {
    id: 'brunnen',
    texture: 'prop_well',
    x: 25.8,
    y: 16.5,
    solid: { w: 1.5, h: 0.9, offsetY: -0.2 },
  },
  {
    id: 'dorf_pinnwand',
    texture: 'prop_market_stall',
    x: 30.2,
    y: 16.8,
    solid: { w: 2.6, h: 1.2, offsetY: -0.3 },
    interactive: 'dorf_pinnwand',
    label: 'Dorf-Pinnwand',
  },
  {
    id: 'hof_werkzeugkiste',
    texture: 'prop_shipping_bin',
    x: 25.5,
    y: 20.6,
    solid: { w: 1.6, h: 0.9, offsetY: -0.2 },
    interactive: 'hof_werkzeugkiste',
    label: 'Werkzeugkiste',
  },
  { id: 'hm_tool_rack', texture: 'prop_tool_rack', x: 23.6, y: 21.6, solid: { w: 1.4, h: 0.7 } },
  { id: 'hm_crate_pl', texture: 'prop_crate_apples', x: 27.0, y: 20.6, solid: { w: 0.9, h: 0.6 } },
  { id: 'hm_barrel_pl', texture: 'prop_barrel', x: 28.4, y: 17.2, solid: { w: 0.8, h: 0.6 } },
  { id: 'hm_bench_pl1', texture: 'prop_bench', x: 20.2, y: 16.4, solid: { w: 1.6, h: 0.6 } },
  { id: 'hm_bench_pl2', texture: 'prop_bench', x: 20.2, y: 22.8, solid: { w: 1.6, h: 0.6 } },
  { id: 'hm_cart', texture: 'prop_cart', x: 16.6, y: 17.2, solid: { w: 2.2, h: 1.1, offsetY: -0.2 } },
  { id: 'hm_sacks', texture: 'prop_sacks', x: 31.8, y: 17.4, solid: { w: 1.2, h: 0.6 } },

  // --- NE BARN & ANIMAL YARD ---
  {
    id: 'hm_barn',
    texture: 'prop_barn',
    x: 37.5,
    y: 10.6,
    solid: { w: 5.5, h: 2.8, offsetY: -0.8 },
  },
  { id: 'hm_silo', texture: 'prop_silo', x: 42.5, y: 10.4, solid: { w: 1.5, h: 1.2, offsetY: -0.3 } },
  { id: 'hm_coop', texture: 'prop_coop', x: 32.0, y: 10.2, solid: { w: 2.5, h: 1.5, offsetY: -0.3 } },
  { id: 'hm_gate_barn', texture: 'prop_gate_wood_open', x: 37.0, y: 17.3 },
  { id: 'hm_hay_bale', texture: 'prop_hay_bale', x: 41.5, y: 12.2, solid: { w: 1.2, h: 0.6 } },
  { id: 'hm_hay_roll', texture: 'prop_hay_roll', x: 42.8, y: 14.0, solid: { w: 1.1, h: 0.7 } },
  { id: 'hm_trough', texture: 'prop_trough', x: 36.2, y: 15.6, solid: { w: 1.5, h: 0.6 } },
  { id: 'hm_milk_can', texture: 'prop_milk_can', x: 34.4, y: 11.4, solid: { w: 0.6, h: 0.5 } },
  { id: 'hm_egg_basket', texture: 'prop_basket_eggs', x: 31.2, y: 11.2, layer: 'ground' },
  { id: 'hm_barn_tree1', texture: 'prop_tree_pear', x: 45.2, y: 13.0, solid: { w: 1.2, h: 0.8, offsetY: -0.2 } },
  { id: 'hm_barn_tree2', texture: 'prop_tree_birch', x: 29.8, y: 9.8, solid: { w: 1.1, h: 0.7, offsetY: -0.2 } },
  { id: 'hm_barn_crate', texture: 'prop_crate', x: 33.6, y: 10.6, solid: { w: 0.8, h: 0.6 } },

  // --- SE DUCK POND & MEADOW ---
  { id: 'hm_lily_1', texture: 'prop_lily_pad', x: 31.6, y: 26.8, layer: 'ground' },
  { id: 'hm_lily_2', texture: 'prop_lily_flower', x: 35.8, y: 25.8, layer: 'ground' },
  { id: 'hm_lily_3', texture: 'prop_lily_pad', x: 34.0, y: 28.8, layer: 'ground' },
  { id: 'hm_reeds_1', texture: 'prop_reeds', x: 28.6, y: 28.2 },
  { id: 'hm_reeds_2', texture: 'prop_reeds', x: 39.2, y: 28.6 },
  { id: 'hm_reeds_3', texture: 'prop_reeds', x: 30.2, y: 31.2 },
  { id: 'hm_pond_rock', texture: 'prop_rock_mossy', x: 28.2, y: 25.4, solid: { w: 1.2, h: 0.6 } },
  { id: 'hm_pond_bench', texture: 'prop_bench', x: 25.4, y: 28.5, solid: { w: 1.6, h: 0.6 } },
  { id: 'hm_se_tree1', texture: 'prop_tree_oak', x: 43.2, y: 27.6, solid: { w: 1.4, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
  { id: 'hm_se_tree2', texture: 'prop_tree_orange', x: 41.5, y: 32.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  { id: 'hm_se_tree3', texture: 'prop_tree_blossom', x: 33.4, y: 34.2, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  { id: 'hm_se_log', texture: 'prop_log', x: 27.6, y: 33.2, solid: { w: 1.5, h: 0.6 }, interactive: 'chop_log', label: 'Holz spalten' },
  { id: 'hm_se_fl1', texture: 'prop_flowers_blue', x: 29.8, y: 23.6, layer: 'ground' },
  { id: 'hm_se_fl2', texture: 'prop_flowers_yellow', x: 41.0, y: 24.0, layer: 'ground' },
  { id: 'hm_se_bush1', texture: 'prop_bush_berry', x: 44.8, y: 24.8, solid: { w: 1.1, h: 0.6 } },
  { id: 'hm_se_mush', texture: 'prop_mushrooms', x: 39.8, y: 30.8, layer: 'ground' },
  { id: 'hm_se_lamp', texture: 'prop_lamp_post', x: 27.2, y: 29.5, solid: { w: 0.5, h: 0.5 } },

  // --- SW ORCHARD, TREEHOUSE & WEST EXIT (to Gemüsegarten) ---
  { id: 'hm_sign_garden', texture: 'prop_sign_arrow', x: 4.5, y: 17.5, label: 'Gemüsegarten' },
  {
    id: 'hm_treehouse',
    texture: 'ex_treehouse_summer',
    x: 11.2,
    y: 27.8,
    solid: { w: 3.4, h: 1.8, offsetY: -0.4 },
    interactive: 'door_baumhaus',
    label: 'Ins Baumhaus',
  },
  { id: 'hm_pony_sign', texture: 'ex_sign_star', x: 32.8, y: 15.4, label: 'Pony Sternchen' },
  {
    id: 'pony_sternchen',
    texture: 'anim_horse_idle',
    x: 34.4,
    y: 15.0,
    interactive: 'ride_pony',
    label: 'Pony reiten',
  },
  { id: 'hm_sw_tree1', texture: 'prop_tree_apple', x: 6.5, y: 25.5, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  { id: 'hm_sw_tree2', texture: 'prop_tree_pear', x: 16.8, y: 28.0, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  { id: 'hm_sw_tree3', texture: 'prop_tree_oak_b', x: 5.2, y: 32.2, solid: { w: 1.4, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
  { id: 'hm_sw_tree4', texture: 'prop_tree_blossom', x: 17.5, y: 32.5, solid: { w: 1.4, h: 0.8, offsetY: -0.2 } },
  { id: 'hm_sw_tree5', texture: 'prop_tree_pine', x: 10.2, y: 32.8, solid: { w: 1.1, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },
  { id: 'hm_sw_stump', texture: 'prop_stump', x: 15.5, y: 22.8, solid: { w: 0.9, h: 0.5 } },
  { id: 'hm_sw_log', texture: 'prop_log', x: 6.8, y: 29.8, solid: { w: 1.4, h: 0.6 }, interactive: 'chop_log', label: 'Holz spalten' },
  { id: 'hm_sw_pump', texture: 'prop_pumpkin_pile', x: 16.5, y: 24.4, solid: { w: 1.3, h: 0.6 } },
  { id: 'hm_sw_bush1', texture: 'prop_bush_flower_pink', x: 8.2, y: 23.2, solid: { w: 1.1, h: 0.6 } },
  { id: 'hm_sw_bush2', texture: 'prop_bush_raspberry', x: 19.2, y: 28.5, solid: { w: 1.1, h: 0.6 } },
  { id: 'hm_sw_fl1', texture: 'prop_flowers_white', x: 13.0, y: 29.6, layer: 'ground' },
  { id: 'hm_sw_fl2', texture: 'prop_flowers_mixed', x: 7.4, y: 21.8, layer: 'ground' },
  { id: 'hm_sw_fl3', texture: 'prop_flowers_blue', x: 15.6, y: 30.8, layer: 'ground' },
  { id: 'hm_sw_mush', texture: 'prop_mushrooms', x: 4.0, y: 28.4, layer: 'ground' },
  { id: 'hm_sw_rock', texture: 'prop_rock', x: 12.2, y: 33.4, solid: { w: 1.0, h: 0.6 }, interactive: 'mine_rock', label: 'Stein abbauen' },

  // --- EAST GATE (Locked in M1 -> Ch.2) ---
  {
    id: 'sign_workshop_locked',
    texture: 'prop_gate_wood',
    x: 45.2,
    y: 19.6,
    solid: { w: 1.2, h: 2.8, offsetY: 0.2 },
    interactive: 'locked_exit',
    label: 'Kommt in Kapitel 2!',
  },
  { id: 'hm_e_sign', texture: 'prop_sign', x: 43.2, y: 21.8 },
  { id: 'hm_e_bush', texture: 'prop_bush_flower_white', x: 46.2, y: 23.0, solid: { w: 1.1, h: 0.6 } },
];

const hofmitteAnimated: AnimatedProp[] = [
  // Chimney smoke rising from farmhouse
  { id: 'hm_smoke', anim: 'chimney_smoke', x: 12.1, y: 6.4, depth: 900 },
  // Laundry line fluttering by farmhouse
  { id: 'hm_laundry', anim: 'laundry', x: 7.2, y: 14.0 },
  // Family cat & dog
  { id: 'hm_cat', anim: 'cat_idle', x: 13.8, y: 13.4 },
  { id: 'hm_dog', anim: 'dog_idle', x: 15.8, y: 14.0 },
  // Barn yard living animals
  { id: 'hm_cow', anim: 'cow_graze', x: 35.8, y: 14.2 },
  { id: 'hm_cow_brown', anim: 'cow_brown_idle', x: 38.2, y: 14.0 },
  { id: 'hm_pig', anim: 'pig_idle', x: 41.8, y: 15.6, flipX: true },
  { id: 'hm_hedgehog', anim: 'extra:hedgehog_walk', x: 18.0, y: 29.8, patrol: { dx: 24, dy: 0, duration: 4800 } },
  { id: 'hm_sheep1', anim: 'sheep_graze', x: 40.2, y: 14.8 },
  { id: 'hm_sheep2', anim: 'sheep_idle', x: 38.6, y: 16.0, flipX: true },
  { id: 'hm_ch1', anim: 'chicken_peck', x: 33.2, y: 12.0 },
  { id: 'hm_ch2', anim: 'chicken_brown_peck', x: 31.0, y: 12.8, flipX: true },
  { id: 'hm_chick', anim: 'chick_walk', x: 32.5, y: 13.6, patrol: { dx: 18, dy: 0, duration: 2800 } },
  // Pond ducks & jumping fish
  { id: 'hm_duck1', anim: 'duck_swim', x: 32.6, y: 27.6, patrol: { dx: 26, dy: 4, duration: 3600 } },
  { id: 'hm_duck2', anim: 'duck_swim', x: 36.2, y: 26.8, flipX: true, patrol: { dx: -22, dy: 6, duration: 4200 } },
  { id: 'hm_fish', anim: 'fish_jump', x: 35.0, y: 28.4 },
  // Fireflies around the sleeping Zauberbaum
  { id: 'hm_ff_1', anim: 'fireflies', x: 21.0, y: 13.2, depth: 920 },
  { id: 'hm_ff_2', anim: 'fireflies', x: 25.0, y: 12.8, depth: 920 },
  // Fluttering butterflies across the farm
  { id: 'hm_bf_1', anim: 'butterfly_yellow', x: 9.0, y: 21.5, depth: 910, patrol: { dx: 38, dy: -16, duration: 3400 } },
  { id: 'hm_bf_2', anim: 'butterfly_pink', x: 18.5, y: 25.5, depth: 910, patrol: { dx: -30, dy: 20, duration: 3900 } },
  { id: 'hm_bf_3', anim: 'butterfly_blue', x: 30.5, y: 22.8, depth: 910, patrol: { dx: 36, dy: 14, duration: 3100 } },
  { id: 'hm_bf_4', anim: 'butterfly_yellow', x: 40.5, y: 25.2, depth: 910, patrol: { dx: -28, dy: -18, duration: 3700 } },
  // Swaying sunflowers along southern yard
  { id: 'hm_sf_1', anim: 'sunflower_sway', x: 18.0, y: 22.4 },
  { id: 'hm_sf_2', anim: 'sunflower_sway', x: 19.0, y: 22.4 },
  { id: 'hm_sf_3', anim: 'sunflower_sway', x: 24.4, y: 28.2 },
];

// ===========================================================================
// 2. GEMÜSEGARTEN — Expansive 48 x 36 Farm Fields, Greenhouse, Orchard & Cove
// ===========================================================================
const gardenCliff = (_tx: number, ty: number) => ty <= 2;

const gardenPond = (tx: number, ty: number) =>
  inEllipse(tx, ty, 24, 30.5, 9.2, 3.3) || inEllipse(tx, ty, 19, 29.8, 3.5, 2.2);

const gardenCobble = (tx: number, ty: number) =>
  inRect(tx, ty, 35, 13, 41, 17);

const gardenPath = (tx: number, ty: number) =>
  // Main East entry lane from Hofmitte
  inRect(tx, ty, 34, 18, 47, 20) ||
  // Cross lanes around the 3 connected 4x2 farm plots
  inRect(tx, ty, 14, 12, 34, 13) ||
  inRect(tx, ty, 14, 17, 34, 18) ||
  inRect(tx, ty, 14, 22, 34, 23) ||
  inRect(tx, ty, 14, 12, 15, 23) ||
  inRect(tx, ty, 21, 12, 22, 23) ||
  inRect(tx, ty, 28, 12, 29, 23) ||
  inRect(tx, ty, 33, 12, 34, 23) ||
  // Scenic path south to pond overlook
  inRect(tx, ty, 22, 23, 24, 27);

const gardenDecoFarm = (tx: number, ty: number) =>
  inRect(tx, ty, 23, 19, 27, 20);

// 24 plantable soil tiles arranged in 3 connected 4x2 auto-tiled beds!
const gardenPlotCoords: GardenPlotCoord[] = [];
const bedOrigins = [
  { ox: 16, oy: 14 }, // Plot 0..7 (top-left 4x2)
  { ox: 23, oy: 14 }, // Plot 8..15 (top-right 4x2)
  { ox: 16, oy: 19 }, // Plot 16..23 (bottom-left 4x2)
];
let pid = 0;
for (const { ox, oy } of bedOrigins) {
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      gardenPlotCoords.push({ id: pid++, tx: ox + c, ty: oy + r });
    }
  }
}

const gardenFences: FenceCell[] = [
  ...fenceLine(13, 10, 34, 10, 'wood'),
  ...fenceLine(13, 10, 13, 24, 'wood'),
  ...fenceLine(42, 17, 46, 17, 'wood'),
  ...fenceLine(42, 22, 46, 22, 'wood'),
  // Cozy corner paddock around beehives
  ...fenceLine(4, 23, 9, 23, 'white'),
];

const gardenProps: MapProp[] = [
  // Northern cliff pine woods
  { id: 'gg_cl_p1', texture: 'prop_tree_pine', x: 4, y: 3.4 },
  { id: 'gg_cl_p2', texture: 'prop_tree_pine_small', x: 9, y: 3.2 },
  { id: 'gg_cl_p3', texture: 'prop_tree_oak', x: 16, y: 3.5 },
  { id: 'gg_cl_p4', texture: 'prop_tree_birch', x: 22, y: 3.2 },
  { id: 'gg_cl_p5', texture: 'prop_tree_blossom', x: 29, y: 3.4 },
  { id: 'gg_cl_p6', texture: 'prop_tree_pine', x: 36, y: 3.5 },
  { id: 'gg_cl_p7', texture: 'prop_tree_oak_b', x: 42, y: 3.6 },
  { id: 'gg_cl_rk', texture: 'prop_boulder', x: 25.5, y: 4.8, solid: { w: 1.8, h: 0.9 }, interactive: 'mine_rock', label: 'Stein abbauen' },
  { id: 'gg_cl_b1', texture: 'prop_bush_flower_pink', x: 19, y: 6.2, solid: { w: 1.1, h: 0.6 } },
  { id: 'gg_cl_b2', texture: 'prop_bush_flower_white', x: 32, y: 6.4, solid: { w: 1.1, h: 0.6 } },

  // East Entry Terrace (Shed, Greenhouse, Wasserfass, Gartenstufe, Garden Path)
  {
    id: 'gg_greenhouse',
    texture: 'prop_greenhouse',
    x: 38.2,
    y: 12.2,
    solid: { w: 4.2, h: 2.0, offsetY: -0.6 },
    interactive: 'door_gewaechshaus',
    label: 'Ins Gewächshaus',
  },
  { id: 'geraeteschuppen', texture: 'prop_shed', x: 43.2, y: 12.8, solid: { w: 2.6, h: 1.6, offsetY: -0.4 } },
  {
    id: 'wasserfass',
    texture: 'prop_barrel_water',
    x: 34.8,
    y: 15.8,
    solid: { w: 0.9, h: 0.7 },
    interactive: 'wasserfass',
    label: 'Wasserfass',
  },
  { id: 'gg_compost', texture: 'prop_compost', x: 36.8, y: 16.0, solid: { w: 1.3, h: 0.6 } },
  { id: 'gg_wb', texture: 'prop_wheelbarrow', x: 39.2, y: 15.8, solid: { w: 1.3, h: 0.6 } },
  { id: 'gg_crate_ap', texture: 'prop_crate_apples', x: 40.6, y: 14.0, solid: { w: 0.9, h: 0.6 } },
  { id: 'gg_sacks', texture: 'prop_sacks', x: 42.2, y: 14.2, solid: { w: 1.2, h: 0.6 } },
  { id: 'gg_sign_hof', texture: 'prop_sign_arrow', x: 44.5, y: 16.4, label: 'Hofmitte' },
  {
    id: 'gartenstufe',
    texture: 'bldg_stufe_broken',
    x: 35.6,
    y: 19.6,
    originY: 0.5,
    layer: 'ground',
    interactive: 'gartenstufe',
    label: 'Gartenstufe',
  },
  {
    id: 'garden_path_spot',
    texture: 'prop_stepping_stone',
    x: 33.4,
    y: 19.6,
    layer: 'ground',
    interactive: 'garden_path_spot',
    label: 'Gartenweg',
  },
  { id: 'gg_pump_e', texture: 'prop_pumpkin_pile', x: 36.8, y: 23.0, solid: { w: 1.3, h: 0.6 } },
  { id: 'gg_e_tree', texture: 'prop_tree_pear', x: 43.0, y: 25.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  { id: 'gg_e_tree2', texture: 'prop_tree_oak', x: 41.2, y: 31.4, solid: { w: 1.3, h: 0.8, offsetY: -0.2 }, interactive: 'chop_tree', label: 'Holz hacken' },

  // Central Field Decor (Scarecrow, decorative ripe corner bed with corn/pumpkin)
  { id: 'gg_scarecrow', texture: 'prop_scarecrow', x: 22.0, y: 19.4, solid: { w: 0.8, h: 0.5 } },
  { id: 'gg_pump_1', texture: 'prop_pumpkin', x: 30.8, y: 20.0, layer: 'ground' },
  { id: 'gg_pump_2', texture: 'prop_pumpkin', x: 31.9, y: 20.5, layer: 'ground' },
  { id: 'gg_fl_c1', texture: 'prop_flowers_yellow', x: 14.5, y: 11.2, layer: 'ground' },
  { id: 'gg_fl_c2', texture: 'prop_flowers_pink', x: 25.5, y: 11.2, layer: 'ground' },
  { id: 'gg_fl_c3', texture: 'prop_flowers_mixed', x: 30.5, y: 11.4, layer: 'ground' },

  // West Fruit Orchard & Hoppel's Glade
  {
    id: 'rand_apfelbaum',
    texture: 'prop_tree_apple',
    x: 7.5,
    y: 12.2,
    solid: { w: 1.4, h: 0.8, offsetY: -0.2 },
    interactive: 'rand_apfelbaum',
    label: 'Apfelbaum',
  },
  { id: 'gg_orch_1', texture: 'prop_tree_pear', x: 4.5, y: 16.4, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  { id: 'gg_orch_2', texture: 'prop_tree_orange', x: 9.8, y: 16.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  { id: 'gg_orch_3', texture: 'prop_tree_blossom', x: 6.2, y: 20.8, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  { id: 'gg_orch_4', texture: 'prop_tree_apple', x: 10.6, y: 22.0, solid: { w: 1.3, h: 0.8, offsetY: -0.2 } },
  {
    id: 'hoppel_busch',
    texture: 'prop_bush_berry',
    x: 8.6,
    y: 26.2,
    solid: { w: 1.2, h: 0.6 },
    interactive: 'hoppel_busch',
    label: 'Kaninchenbusch',
  },
  { id: 'gg_hive_1', texture: 'prop_beehive', x: 5.5, y: 25.0, solid: { w: 0.9, h: 0.6 } },
  { id: 'gg_hive_2', texture: 'prop_beehive', x: 7.0, y: 25.0, solid: { w: 0.9, h: 0.6 } },
  { id: 'gg_rasp', texture: 'prop_bush_raspberry', x: 11.2, y: 26.0, solid: { w: 1.1, h: 0.6 } },
  { id: 'gg_w_log', texture: 'prop_log', x: 5.4, y: 29.5, solid: { w: 1.4, h: 0.6 } },
  { id: 'gg_w_stump', texture: 'prop_stump', x: 8.5, y: 19.2, solid: { w: 0.9, h: 0.5 } },
  { id: 'gg_w_fl1', texture: 'prop_flowers_pink', x: 6.0, y: 14.0, layer: 'ground' },
  { id: 'gg_w_fl2', texture: 'prop_flowers_white', x: 8.2, y: 21.8, layer: 'ground' },
  { id: 'gg_w_fl3', texture: 'prop_flowers_blue', x: 4.5, y: 26.8, layer: 'ground' },
  { id: 'gg_w_mush', texture: 'prop_mushrooms', x: 11.5, y: 14.0, layer: 'ground' },

  // South Brook / Pond Cove
  { id: 'gg_lily_1', texture: 'prop_lily_pad', x: 19.5, y: 30.2, layer: 'ground' },
  { id: 'gg_lily_2', texture: 'prop_lily_flower', x: 25.2, y: 29.6, layer: 'ground' },
  { id: 'gg_lily_3', texture: 'prop_lily_pad', x: 29.0, y: 31.2, layer: 'ground' },
  { id: 'gg_reeds_1', texture: 'prop_reeds', x: 16.0, y: 31.2 },
  { id: 'gg_reeds_2', texture: 'prop_reeds', x: 31.8, y: 30.4 },
  { id: 'gg_bench_p', texture: 'prop_bench', x: 22.8, y: 26.5, solid: { w: 1.6, h: 0.6 } },
  { id: 'gg_rock_p', texture: 'prop_rock_mossy', x: 15.2, y: 28.4, solid: { w: 1.2, h: 0.6 } },
  { id: 'gg_s_tree1', texture: 'prop_tree_pine', x: 7.5, y: 33.4, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
  { id: 'gg_s_tree2', texture: 'prop_tree_birch', x: 36.2, y: 32.0, solid: { w: 1.1, h: 0.8, offsetY: -0.2 } },
  // Standing garden lamp posts with solid bases
  { id: 'gg_lamp_1', texture: 'prop_lamp_post', x: 33.4, y: 17.0, solid: { w: 0.5, h: 0.5 } },
  { id: 'gg_lamp_2', texture: 'prop_lamp_post', x: 15.0, y: 11.8, solid: { w: 0.5, h: 0.5 } },
  {
    id: 'verkaufsbox_gg',
    texture: 'prop_shipping_bin',
    x: 38.6,
    y: 17.6,
    solid: { w: 1.5, h: 0.9, offsetY: -0.2 },
    interactive: 'verkaufsbox',
    label: 'Verkaufsbox',
  },
];

const gardenAnimated: AnimatedProp[] = [
    // Swaying wheat & sunflower border bed resting cleanly on auto-tiled soil!
  { id: 'gg_sw_w1', anim: 'wheat_sway', x: 23.5, y: 20.8 },
  { id: 'gg_sw_w2', anim: 'wheat_sway', x: 24.5, y: 20.8 },
  { id: 'gg_sw_w3', anim: 'wheat_sway', x: 25.5, y: 20.8 },
  { id: 'gg_sw_w4', anim: 'wheat_sway', x: 26.5, y: 20.8 },
  { id: 'gg_sw_w5', anim: 'wheat_sway', x: 27.5, y: 20.8 },
  { id: 'gg_sw_s1', anim: 'sunflower_sway', x: 23.5, y: 19.6 },
  { id: 'gg_sw_s2', anim: 'sunflower_sway', x: 24.5, y: 19.6 },
  { id: 'gg_sw_s3', anim: 'sunflower_sway', x: 26.5, y: 19.6 },
  { id: 'gg_sw_s4', anim: 'sunflower_sway', x: 27.5, y: 19.6 },
  // Animated water sprinkler centered between sunflowers
  { id: 'gg_sprinkler', anim: 'sprinkler', x: 25.5, y: 19.9 },
  // Bees buzzing near hives
  { id: 'gg_bee1', anim: 'bee', x: 5.5, y: 23.6, depth: 910, patrol: { dx: 18, dy: -10, duration: 1900 } },
  { id: 'gg_bee2', anim: 'bee', x: 7.2, y: 23.8, depth: 910, patrol: { dx: -16, dy: 12, duration: 2200 } },
  // Cute hopping white bunny near Hoppel-Busch!
  { id: 'gg_bunny', anim: 'bunny_hop', x: 10.2, y: 26.6, patrol: { dx: 24, dy: 0, duration: 3000 } },
  // Pond critters
  { id: 'gg_duck', anim: 'duck_swim', x: 22.8, y: 30.8, patrol: { dx: 42, dy: 0, duration: 4800 } },
  { id: 'gg_frog', anim: 'frog_idle', x: 17.8, y: 28.4 },
  { id: 'gg_fish', anim: 'fish_jump', x: 27.4, y: 30.4 },
  // Butterflies
  { id: 'gg_bf1', anim: 'butterfly_pink', x: 18.0, y: 13.0, depth: 910, patrol: { dx: 34, dy: 16, duration: 3300 } },
  { id: 'gg_bf2', anim: 'butterfly_blue', x: 28.5, y: 16.0, depth: 910, patrol: { dx: -32, dy: 18, duration: 3700 } },
  { id: 'gg_bf3', anim: 'butterfly_yellow', x: 9.0, y: 18.5, depth: 910, patrol: { dx: 28, dy: -16, duration: 3100 } },
];

export const WORLD_MAPS: Record<string, WorldMapDef> = {
  hofmitte: {
    id: 'hofmitte',
    name: 'Hofmitte',
    type: 'outdoor',
    width: 48,
    height: 36,
    defaultSpawn: { x: 23.0, y: 18.2 },
    hasPath: hofmittePath,
    hasCobble: hofmitteCobble,
    hasPond: hofmittePond,
    hasStraw: hofmitteStraw,
    hasCliff: hofmitteCliff,
    colliders: [
      { x: 0, y: 0, w: 48, h: 4 },
      { x: 0, y: 34.5, w: 48, h: 1.5 },
      { x: 0, y: 0, w: 1, h: 18 },
      { x: 0, y: 21, w: 1, h: 15 },
      { x: 47, y: 0, w: 1, h: 18 },
      { x: 47, y: 21, w: 1, h: 15 },
      // Duck pond water collider
      { x: 29.5, y: 25.0, w: 9.0, h: 5.0 },
    ],
    exits: [
      {
        id: 'to_gemuesegarten',
        targetLocation: 'gemuesegarten',
        spawnX: 44.5,
        spawnY: 19.5,
        x: 0,
        y: 18,
        w: 1.6,
        h: 3,
        label: 'Gemüsegarten',
      },
      {
        id: 'to_holzwerkstatt',
        targetLocation: 'holzwerkstatt',
        spawnX: 3.2,
        spawnY: 19.5,
        x: 45.8,
        y: 18,
        w: 2.2,
        h: 3,
        label: 'Werkstatt',
      },
      {
        id: 'to_tierwiese',
        targetLocation: 'tierwiese',
        spawnX: 23.0,
        spawnY: 31.8,
        x: 16.5,
        y: 3.5,
        w: 4.5,
        h: 1.8,
        label: 'Tierwiese',
      },
      {
        id: 'to_kornfeld',
        targetLocation: 'kornfeld_apfelwiese',
        spawnX: 23.5,
        spawnY: 31.8,
        x: 26.5,
        y: 3.5,
        w: 4.5,
        h: 1.8,
        label: 'Kornfeld',
      },
      {
        id: 'door_wohnhaus',
        targetLocation: 'innen_wohnhaus',
        spawnX: 10,
        spawnY: 11.4,
        x: 9.8,
        y: 10.6,
        w: 2.4,
        h: 1.4,
        label: 'Mein Wohnhaus',
      },
      {
        id: 'hm_to_picknickwiese',
        targetLocation: 'picknickwiese',
        spawnX: 23.5,
        spawnY: 31.2,
        x: 26.2,
        y: 11.4,
        w: 2.8,
        h: 1.8,
        label: 'Picknickwiese',
      },
      {
        id: 'door_baumhaus',
        targetLocation: 'innen_baumhaus',
        spawnX: 10.0,
        spawnY: 11.0,
        x: 10.0,
        y: 27.2,
        w: 2.4,
        h: 1.4,
        label: 'Ins Baumhaus',
      },
    ],
    props: hofmitteProps,
    animated: hofmitteAnimated,
    fences: hofmitteFences,
    pickups: [
      { id: 'hm_wood_1', item: 'wood', x: 14.5, y: 22.0 },
      { id: 'hm_wood_2', item: 'wood', x: 9.5, y: 26.8 },
      { id: 'hm_pebble_1', item: 'pebble', x: 27.6, y: 24.4 },
      { id: 'hm_pebble_2', item: 'pebble', x: 31.4, y: 22.8 },
    ],
    glows: [
      { key: 'glow_lamp_64', x: 18.4, y: 14.5, alpha: 0.32 },
      { key: 'glow_lamp_64', x: 27.2, y: 13.5, alpha: 0.32 },
      { key: 'glow_lamp_64', x: 18.4, y: 20.3, alpha: 0.32 },
      { key: 'glow_lamp_64', x: 27.6, y: 20.3, alpha: 0.32 },
      { key: 'glow_lamp_64', x: 27.2, y: 28.4, alpha: 0.32 },
      { key: 'glow_lamp_64', x: 6.2, y: 16.3, alpha: 0.36 },
      { key: 'glow_lamp_64', x: 41.8, y: 20.7, alpha: 0.36 },
    ],
  },

  gemuesegarten: {
    id: 'gemuesegarten',
    name: 'Gemüsegarten',
    type: 'outdoor',
    width: 48,
    height: 36,
    defaultSpawn: { x: 42.0, y: 19.5 },
    hasPath: gardenPath,
    hasCobble: gardenCobble,
    hasPond: gardenPond,
    hasCliff: gardenCliff,
    hasDecoFarm: gardenDecoFarm,
    colliders: [
      { x: 0, y: 0, w: 48, h: 4 },
      { x: 0, y: 34.5, w: 48, h: 1.5 },
      { x: 0, y: 0, w: 1.5, h: 36 },
      { x: 47, y: 0, w: 1, h: 18 },
      { x: 47, y: 21, w: 1, h: 15 },
      // South pond cove collider
      { x: 16.5, y: 28.4, w: 15.0, h: 4.5 },
    ],
    exits: [
      {
        id: 'to_hofmitte',
        targetLocation: 'hofmitte',
        spawnX: 2.8,
        spawnY: 19.5,
        x: 46.2,
        y: 18,
        w: 1.8,
        h: 3,
        label: 'Zur Hofmitte',
      },
      {
        id: 'gg_to_tierwiese',
        targetLocation: 'tierwiese',
        spawnX: 3.2,
        spawnY: 22.0,
        x: 21.0,
        y: 3.5,
        w: 4.5,
        h: 1.8,
        label: 'Tierwiese',
      },
      {
        id: 'door_gewaechshaus',
        targetLocation: 'innen_gewaechshaus',
        spawnX: 12.0,
        spawnY: 13.0,
        x: 37.0,
        y: 11.4,
        w: 2.4,
        h: 1.4,
        label: 'Ins Gewächshaus',
      },
    ],
    props: gardenProps,
    animated: gardenAnimated,
    fences: gardenFences,
    gardenPlots: gardenPlotCoords,
    weeds: [
      { id: 'weed_1', x: 18.2, y: 12.6 },
      { id: 'weed_2', x: 24.4, y: 12.6 },
      { id: 'weed_3', x: 17.8, y: 22.4 },
      { id: 'weed_4', x: 29.8, y: 22.2 },
    ],
    pickups: [
      { id: 'gg_wood_1', item: 'wood', x: 15.0, y: 16.5 },
      { id: 'gg_wood_2', item: 'wood', x: 30.8, y: 17.4 },
      { id: 'gg_wood_3', item: 'wood', x: 11.4, y: 19.2 },
      { id: 'gg_pebble_1', item: 'pebble', x: 19.5, y: 27.2 },
      { id: 'gg_pebble_2', item: 'pebble', x: 26.8, y: 27.2 },
      { id: 'gg_pebble_3', item: 'pebble', x: 33.4, y: 24.4 },
    ],
    glows: [
      { key: 'glow_lamp_64', x: 33.4, y: 15.9, alpha: 0.36 },
      { key: 'glow_lamp_64', x: 15.0, y: 10.7, alpha: 0.36 },
    ],
  },

  innen_wohnhaus: {
    id: 'innen_wohnhaus',
    name: 'Mein Wohnhaus',
    type: 'interior',
    width: 20,
    height: 14,
    defaultSpawn: { x: 10, y: 11.4 },
    colliders: [
      { x: 0, y: 0, w: 20, h: 3.4 },
      { x: 0, y: 12.8, w: 20, h: 1.2 },
      { x: 0, y: 0, w: 1, h: 14 },
      { x: 19, y: 0, w: 1, h: 14 },
    ],
    exits: [
      {
        id: 'tuer_hofmitte',
        targetLocation: 'hofmitte',
        spawnX: 11.0,
        spawnY: 12.8,
        x: 8.8,
        y: 11.8,
        w: 2.4,
        h: 1.6,
        label: 'Nach draußen',
      },
    ],
    props: [
      { id: 'int_win_1', texture: 'int_window', x: 5.5, y: 2.8 },
      { id: 'int_win_2', texture: 'int_window', x: 14.5, y: 2.8 },
      {
        id: 'int_fireplace',
        texture: 'int_fireplace',
        x: 10.0,
        y: 4.1,
        solid: { w: 2.8, h: 1.3, offsetY: -0.2 },
      },
      { id: 'int_bookcase', texture: 'int_bookcase', x: 17.0, y: 4.6, solid: { w: 1.9, h: 1.2 } },
      {
        id: 'bett_speichern',
        texture: 'int_bed',
        x: 3.2,
        y: 6.4,
        solid: { w: 2.1, h: 2.2, offsetY: -0.8 },
        interactive: 'bett_speichern',
        label: 'Schlafen & Speichern',
      },
      { id: 'int_table', texture: 'int_table', x: 14.2, y: 8.0, solid: { w: 2.5, h: 1.2, offsetY: -0.3 } },
      { id: 'int_plant_1', texture: 'int_plant', x: 6.4, y: 4.5, solid: { w: 0.9, h: 0.6 } },
      { id: 'int_plant_2', texture: 'int_plant', x: 17.8, y: 11.4, solid: { w: 0.9, h: 0.6 } },
      { id: 'int_plant_3', texture: 'int_plant', x: 2.4, y: 11.4, solid: { w: 0.9, h: 0.6 } },
      { id: 'int_rug_center', texture: 'int_rug', x: 10.0, y: 8.2, originY: 0.5, layer: 'ground' },
      {
        id: 'tuer_hofmitte_mat',
        texture: 'prop_stepping_stone',
        x: 10.0,
        y: 12.2,
        originY: 0.5,
        layer: 'ground',
        interactive: 'tuer_hofmitte',
        label: 'Nach draußen',
      },
    ],
    animated: [
      { id: 'int_fire', anim: 'campfire', x: 10.0, y: 3.7, depth: 600, glow: 'glow_fire_128', glowAlpha: 0.55 },
    ],
    glows: [
      { key: 'glow_fire_128', x: 10.0, y: 4.1, alpha: 0.28 },
      { key: 'glow_lamp_128', x: 5.5, y: 3.8, alpha: 0.16 },
      { key: 'glow_lamp_128', x: 14.5, y: 3.8, alpha: 0.16 },
    ],
  },
  ...M2_WORLD_MAPS,
  ...M3_WORLD_MAPS,
  ...M4_WORLD_MAPS,
  ...M4B_WORLD_MAPS,
};

export function getWorldMap(locId: string, houseLevel: 1 | 2 | 3 = 1): WorldMapDef | undefined {
  if (locId === 'innen_wohnhaus') return getWohnhausMap(houseLevel);
  return WORLD_MAPS[locId];
}
