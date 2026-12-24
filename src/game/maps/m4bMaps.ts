import type { WorldMapDef } from './worldData';

// ===========================================================================
// 1. GEWÄCHSHAUS-INNENRAUM (24 x 16) — 12 beheizte Beete das ganze Jahr über!
// ===========================================================================
export const gewaechshausInteriorMap: WorldMapDef = {
  id: 'innen_gewaechshaus',
  name: 'Gewächshaus',
  type: 'interior',
  width: 24,
  height: 16,
  defaultSpawn: { x: 12.0, y: 12.6 },
  colliders: [
    { x: 0, y: 0, w: 24, h: 3.4 },
    { x: 0, y: 14.8, w: 10.6, h: 1.2 },
    { x: 13.4, y: 14.8, w: 10.6, h: 1.2 },
    { x: 0, y: 0, w: 1.1, h: 16 },
    { x: 22.9, y: 0, w: 1.1, h: 16 },
  ],
  exits: [
    {
      id: 'tuer_gemuesegarten_gh',
      targetLocation: 'gemuesegarten',
      spawnX: 38.2,
      spawnY: 14.6,
      x: 10.6,
      y: 13.8,
      w: 2.8,
      h: 1.6,
      label: 'In den Garten',
    },
  ],
  // 12 warm heated beds (2 neat 3x2 blocks, IDs 100..111!)
  gardenPlots: [
    // West block (100..105)
    { id: 100, tx: 5, ty: 7 }, { id: 101, tx: 6, ty: 7 }, { id: 102, tx: 7, ty: 7 },
    { id: 103, tx: 5, ty: 8 }, { id: 104, tx: 6, ty: 8 }, { id: 105, tx: 7, ty: 8 },
    // East block (106..111)
    { id: 106, tx: 16, ty: 7 }, { id: 107, tx: 17, ty: 7 }, { id: 108, tx: 18, ty: 7 },
    { id: 109, tx: 16, ty: 8 }, { id: 110, tx: 17, ty: 8 }, { id: 111, tx: 18, ty: 8 },
  ],
  props: [
    {
      id: 'wasserfass_gh',
      texture: 'prop_barrel_water',
      x: 12.0,
      y: 5.4,
      solid: { w: 1.0, h: 0.7 },
      interactive: 'wasserfass',
      label: 'Wasserfass',
    },
    { id: 'gh_p1', texture: 'int_plant', x: 3.0, y: 4.8, solid: { w: 0.9, h: 0.6 } },
    { id: 'gh_p2', texture: 'int_plant', x: 21.0, y: 4.8, solid: { w: 0.9, h: 0.6 } },
    { id: 'gh_p3', texture: 'prop_flowers_pink', x: 8.8, y: 4.8, layer: 'ground' },
    { id: 'gh_p4', texture: 'prop_flowers_yellow', x: 15.2, y: 4.8, layer: 'ground' },
    { id: 'gh_p5', texture: 'prop_flowers_blue', x: 3.4, y: 12.6, layer: 'ground' },
    { id: 'gh_p6', texture: 'prop_flowers_mixed', x: 20.6, y: 12.6, layer: 'ground' },
    { id: 'gh_wb', texture: 'prop_wheelbarrow', x: 20.2, y: 9.8, solid: { w: 1.2, h: 0.6 } },
    { id: 'gh_crate', texture: 'prop_crate_apples', x: 3.2, y: 9.8, solid: { w: 0.9, h: 0.6 } },
    { id: 'gh_fl1', texture: 'prop_sunflower', x: 10.0, y: 4.6 },
    { id: 'gh_fl2', texture: 'prop_sunflower', x: 14.0, y: 4.6 },
    {
      id: 'gh_exit_mat',
      texture: 'prop_stepping_stone',
      x: 12.0,
      y: 14.2,
      originY: 0.5,
      layer: 'ground',
      interactive: 'tuer_gemuesegarten_gh',
      label: 'In den Garten',
    },
  ],
  animated: [
    { id: 'gh_sprinkler', anim: 'sprinkler', x: 12.0, y: 8.2, depth: 20 },
    { id: 'gh_bf1', anim: 'butterfly_pink', x: 7.0, y: 6.2, depth: 910, patrol: { dx: 40, dy: -12, duration: 2800 } },
    { id: 'gh_bf2', anim: 'butterfly_yellow', x: 17.0, y: 6.2, depth: 910, patrol: { dx: -36, dy: 14, duration: 3100 } },
    { id: 'gh_bee', anim: 'bee', x: 12.0, y: 5.8, depth: 910, patrol: { dx: 24, dy: 10, duration: 2400 } },
  ],
  glows: [
    { key: 'glow_lamp_128', x: 6.5, y: 7.8, alpha: 0.24 },
    { key: 'glow_lamp_128', x: 17.5, y: 7.8, alpha: 0.24 },
    { key: 'glow_lamp_128', x: 12.0, y: 5.2, alpha: 0.2 },
  ],
};

// ===========================================================================
// 2. BAUMHAUS-INNENRAUM (20 x 14) — Gemütliches Versteck mit Fernglas & Stickern!
// ===========================================================================
export const baumhausInteriorMap: WorldMapDef = {
  id: 'innen_baumhaus',
  name: 'Baumhaus',
  type: 'interior',
  width: 20,
  height: 14,
  defaultSpawn: { x: 10.0, y: 10.6 },
  colliders: [
    { x: 0, y: 0, w: 20, h: 3.4 },
    { x: 0, y: 12.8, w: 8.8, h: 1.2 },
    { x: 11.2, y: 12.8, w: 8.8, h: 1.2 },
    { x: 0, y: 0, w: 1.1, h: 14 },
    { x: 18.9, y: 0, w: 1.1, h: 14 },
  ],
  exits: [
    {
      id: 'tuer_hofmitte_th',
      targetLocation: 'hofmitte',
      spawnX: 11.2,
      spawnY: 29.8,
      x: 8.8,
      y: 11.8,
      w: 2.4,
      h: 1.6,
      label: 'Zurück zum Hof',
    },
  ],
  props: [
    { id: 'th_win_1', texture: 'int_window', x: 5.2, y: 2.8 },
    { id: 'th_win_2', texture: 'int_window', x: 14.8, y: 2.8 },
    { id: 'th_lights', texture: 'int_fairy_lights', x: 10.0, y: 3.1, depthOffset: 500 },
    {
      id: 'baumhaus_sticker_tafel',
      texture: 'int_sticker_board',
      x: 10.0,
      y: 4.5,
      solid: { w: 2.6, h: 0.9 },
      interactive: 'baumhaus_sticker_tafel',
      label: 'Sticker-Album',
    },
    {
      id: 'baumhaus_fernglas',
      texture: 'int_telescope',
      x: 15.8,
      y: 5.6,
      solid: { w: 1.2, h: 0.8 },
      interactive: 'baumhaus_fernglas',
      label: 'Schatz-Fernglas',
    },
    { id: 'th_beanbag_1', texture: 'int_beanbag', x: 5.4, y: 7.4, solid: { w: 1.2, h: 0.7 } },
    { id: 'th_rug', texture: 'int_star_rug', x: 10.0, y: 8.2, originY: 0.5, layer: 'ground' },
    { id: 'th_table', texture: 'int_table', x: 14.2, y: 9.2, solid: { w: 2.2, h: 1.0 } },
    { id: 'th_plant_1', texture: 'int_plant', x: 2.8, y: 5.2, solid: { w: 0.9, h: 0.6 } },
    { id: 'th_plant_2', texture: 'int_plant', x: 17.4, y: 11.2, solid: { w: 0.9, h: 0.6 } },
    { id: 'th_cushion', texture: 'int_play_corner', x: 5.2, y: 10.0, originY: 0.5, layer: 'ground' },
    {
      id: 'th_exit_mat',
      texture: 'prop_stepping_stone',
      x: 10.0,
      y: 12.2,
      originY: 0.5,
      layer: 'ground',
      interactive: 'tuer_hofmitte_th',
      label: 'Zurück zum Hof',
    },
  ],
  animated: [
    { id: 'th_lamp', anim: 'lantern', x: 5.4, y: 5.4, glow: 'glow_lamp_128', glowAlpha: 0.34 },
  ],
  glows: [
    { key: 'glow_lamp_128', x: 10.0, y: 3.4, alpha: 0.28 },
    { key: 'glow_lamp_128', x: 15.8, y: 5.0, alpha: 0.2 },
    { key: 'glow_lamp_128', x: 5.4, y: 7.2, alpha: 0.18 },
  ],
};

export const M4B_WORLD_MAPS: Record<string, WorldMapDef> = {
  innen_gewaechshaus: gewaechshausInteriorMap,
  innen_baumhaus: baumhausInteriorMap,
};
