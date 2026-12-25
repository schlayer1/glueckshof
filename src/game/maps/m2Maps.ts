import type { WorldMapDef } from './worldData';
import tierwieseTmjRaw from './tiled/tierwiese.tmj?raw';
import holzwerkstattTmjRaw from './tiled/holzwerkstatt.tmj?raw';
import kornfeldTmjRaw from './tiled/kornfeld_apfelwiese.tmj?raw';
import muehleTmjRaw from './tiled/muehle_backkueche.tmj?raw';
import waldteichTmjRaw from './tiled/waldteich.tmj?raw';
import { parseTmjMap } from './tmjLoader';

const inRect = (x: number, y: number, x1: number, y1: number, x2: number, y2: number): boolean =>
  x >= x1 && x <= x2 && y >= y1 && y <= y2;

// ===========================================================================
// 1. TIERWIESE .. 5. WALDTEICH — Loaded from src/game/maps/tiled/*.tmj
// ===========================================================================
export const tierwieseMap: WorldMapDef = parseTmjMap(tierwieseTmjRaw);
export const holzwerkstattMap: WorldMapDef = parseTmjMap(holzwerkstattTmjRaw);
export const kornfeldMap: WorldMapDef = parseTmjMap(kornfeldTmjRaw);
export const muehleMap: WorldMapDef = parseTmjMap(muehleTmjRaw);
export const waldteichMap: WorldMapDef = parseTmjMap(waldteichTmjRaw);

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
