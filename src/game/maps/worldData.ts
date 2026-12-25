import hofmitteTmjRaw from './tiled/hofmitte.tmj?raw';
import gemuesegartenTmjRaw from './tiled/gemuesegarten.tmj?raw';
import { parseTmjMap } from './tmjLoader';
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
  // Pre-baked Tiled tile layers (.tmj) rendered directly using seasonal tilesets
  tiledTileLayers?: Array<{ name: string; depth: number; data: number[] }>;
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

// ===========================================================================
// 1. HOFMITTE & 2. GEMÜSEGARTEN — Loaded from src/game/maps/tiled/*.tmj
// ===========================================================================

export const WORLD_MAPS: Record<string, WorldMapDef> = {
  hofmitte: parseTmjMap(hofmitteTmjRaw),

  gemuesegarten: parseTmjMap(gemuesegartenTmjRaw),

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
