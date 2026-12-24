import type Phaser from 'phaser';
import type { SeasonId } from '../core/seasons';
import { COZY_ANIM_SPECS, COZY_CHAR_STRIPS, COZY_GLOW_NAMES, COZY_PROP_NAMES } from './cozyTileMap';
import { getCustomIconUrl } from './customStorySprites';

export const SEASONAL_PROPS: Record<'spring' | 'autumn' | 'winter', readonly string[]> = {
  spring: [
    'tree_oak', 'tree_oak_b', 'tree_pine', 'tree_apple',
    'bush', 'bush_round', 'bush_berry', 'bush_flower_pink', 'bush_flower_white',
    'house_red', 'house_blue', 'barn', 'coop', 'greenhouse', 'cottage',
  ],
  autumn: [
    'tree_oak', 'tree_oak_b', 'tree_pine', 'tree_apple',
    'bush', 'bush_round', 'bush_berry', 'bush_flower_pink', 'bush_flower_white',
    'house_red', 'house_blue', 'barn', 'coop', 'greenhouse', 'cottage',
  ],
  winter: [
    'tree_oak', 'tree_oak_b', 'tree_pine', 'tree_apple',
    'bush', 'bush_round', 'bush_berry', 'bush_flower_pink', 'bush_flower_white',
    'house_red', 'house_blue', 'barn', 'coop', 'greenhouse', 'cottage', 'well',
  ],
};

export function getSeasonalTileKey(season: SeasonId): string {
  if (season === 'spring') return 'cozy_tiles_spring';
  if (season === 'autumn') return 'cozy_tiles_autumn';
  if (season === 'winter') return 'cozy_tiles_winter';
  return 'cozy_tiles';
}

export function resolveSeasonalTexture(
  scene: Phaser.Scene,
  baseKey: string,
  season: SeasonId,
): string {
  if (season === 'winter') {
    if (baseKey === 'ex_lodge_green' && scene.textures.exists('ex_lodge_snow')) return 'ex_lodge_snow';
    if (baseKey === 'ex_cave_granite' && scene.textures.exists('ex_cave_snowy')) return 'ex_cave_snowy';
  }
  if (season === 'autumn') {
    if (baseKey === 'ex_treehouse_summer' && scene.textures.exists('ex_treehouse_autumn')) {
      return 'ex_treehouse_autumn';
    }
  }
  if (season !== 'summer' && baseKey.startsWith('prop_')) {
    const rawName = baseKey.slice('prop_'.length);
    const sk = `prop_${season}_${rawName}`;
    if (scene.textures.exists(sk)) return sk;
  }
  return baseKey;
}

/**
 * Loads the handcrafted cozy_farm_tileset_v1 sprites, props, glows, character strips, and animations.
 */
export function preloadCozyAssets(scene: Phaser.Scene): void {
  scene.load.spritesheet('cozy_tiles', '/assets/cozy/tiles/cozy_farm_tiles_16.png', {
    frameWidth: 16,
    frameHeight: 16,
  });
  for (const season of ['spring', 'autumn', 'winter'] as const) {
    scene.load.spritesheet(`cozy_tiles_${season}`, `/assets/cozy/tiles/cozy_farm_tiles_16_${season}.png`, {
      frameWidth: 16,
      frameHeight: 16,
    });
    for (const prop of SEASONAL_PROPS[season]) {
      scene.load.image(`prop_${season}_${prop}`, `/assets/cozy/seasons/${season}/${prop}.png`);
    }
  }

  for (const prop of COZY_PROP_NAMES) {
    scene.load.image(`prop_${prop}`, `/assets/cozy/props/${prop}.png`);
  }

  for (const glow of COZY_GLOW_NAMES) {
    scene.load.image(glow, `/assets/cozy/glow/${glow}.png`);
  }

  for (const strip of COZY_CHAR_STRIPS) {
    scene.load.spritesheet(`char_${strip}`, `/assets/cozy/characters/${strip}_strip.png`, {
      frameWidth: 32,
      frameHeight: 32,
    });
  }

  for (const [name, spec] of Object.entries(COZY_ANIM_SPECS)) {
    scene.load.spritesheet(`anim_${name}`, `/assets/cozy/animated/${name}_strip.png`, {
      frameWidth: spec.frameWidth,
      frameHeight: spec.frameHeight,
    });
  }
}

export function createCozyAnimations(scene: Phaser.Scene): void {
  // Levi animations (farmer boy strips, 6 frames each, _side flips horizontally for left)
  for (const action of ['idle', 'walk', 'water', 'hoe', 'axe', 'pickaxe'] as const) {
    for (const dir of ['down', 'up', 'side'] as const) {
      const animKey = `levi_${action}_${dir}`;
      const texKey = `char_farmer_${action}_${dir}`;
      if (!scene.anims.exists(animKey) && scene.textures.exists(texKey)) {
        scene.anims.create({
          key: animKey,
          frames: scene.anims.generateFrameNumbers(texKey, { start: 0, end: 5 }),
          frameRate: action === 'idle' ? 5 : action === 'walk' ? 9 : 11,
          repeat: action === 'idle' || action === 'walk' ? -1 : 0,
        });
      }
    }
  }

  // Bibo, Brumm, Frida & Pip (default + scarf) idle/wave animations
  for (const npc of ['bibo', 'brumm', 'frida', 'pip', 'pip_scarf'] as const) {
    const animKey = `${npc}_idle`;
    if (!scene.anims.exists(animKey) && scene.textures.exists(`${npc}_0`)) {
      scene.anims.create({
        key: animKey,
        frames: [
          { key: `${npc}_0` }, { key: `${npc}_1` }, { key: `${npc}_0` },
          { key: `${npc}_wave` }, { key: `${npc}_blink` }, { key: `${npc}_0` },
        ],
        frameRate: 2.2,
        repeat: -1,
      });
    }
  }
  if (!scene.anims.exists('blue_bird_fly') && scene.textures.exists('bldg_blue_bird_0')) {
    scene.anims.create({
      key: 'blue_bird_fly',
      frames: [{ key: 'bldg_blue_bird_0' }, { key: 'bldg_blue_bird_1' }],
      frameRate: 8,
      repeat: -1,
    });
  }

  // Living world strips from cozy_farm_tileset_v1
  for (const [name, spec] of Object.entries(COZY_ANIM_SPECS)) {
    const animKey = `cozy_${name}`;
    const texKey = `anim_${name}`;
    if (!scene.anims.exists(animKey) && scene.textures.exists(texKey)) {
      scene.anims.create({
        key: animKey,
        frames: scene.anims.generateFrameNumbers(texKey, { start: 0, end: spec.frames - 1 }),
        frameRate: spec.frameRate,
        repeat: -1,
      });
    }
  }
}

const REAL_PROP_ICONS: Record<string, string> = {
  carrot: '/assets/cozy/props/icon_carrot.png',
  wheat: '/assets/cozy/props/icon_wheat.png',
  strawberry: '/assets/cozy/props/icon_strawberry.png',
  sunflower: '/assets/cozy/props/sunflower.png',
  pumpkin: '/assets/cozy/props/icon_pumpkin.png',
  apple: '/assets/cozy/props/icon_apple.png',
  egg: '/assets/cozy/props/icon_egg.png',
  wool: '/assets/cozy/props/icon_wool.png',
  honey: '/assets/extra16/props/honey_jar.png',
  mushroom: '/assets/extra16/props/mushroom_brown.png',
  wood: '/assets/cozy/props/log.png',
  pebble: '/assets/cozy/props/pebbles.png',
  gartenweg: '/assets/cozy/props/stepping_stone.png',
  weed: '/assets/cozy/props/grass_tall.png',
  watering_can: '/assets/cozy/props/watering_can.png',
  watering_can_full: '/assets/cozy/props/watering_can.png',
  seed_sunflower: '/assets/cozy/props/icon_sunflower_seeds.png',
  meadow_flower: '/assets/cozy/props/flowers_mixed.png',
  wild_berry: '/assets/extra16/props/red_berries.png',
  futterkrippe: '/assets/cozy/props/feed_trough.png',
  gartenbank: '/assets/cozy/props/bench.png',
  vogelscheuche: '/assets/cozy/props/scarecrow.png',
  mehl: '/assets/cozy/props/sack_grain.png',
  mill: '/assets/cozy/props/watermill.png',
  // M4A crisp 16x16 icons
  gold: '/assets/extra16/props/gold_coins.png',
  pickaxe: '/assets/extra16/props/pickaxe.png',
  axe: '/assets/extra16/props/axe.png',
  stone: '/assets/extra16/props/stone.png',
  copper_ore: '/assets/extra16/props/sandstone_boulder_2.png',
  gold_ore: '/assets/extra16/props/redrock_boulder_2.png',
  crystal_blue: '/assets/extra16/props/crystals_blue.png',
  crystal_amber: '/assets/extra16/props/crystals_amber.png',
  crystal_green: '/assets/extra16/props/crystals_green.png',
  crystal_violet: '/assets/extra16/props/crystals_violet.png',
  fishing_rod: '/assets/extra16/props/fishing_rod.png',
  fish_goldfish: '/assets/cozy/props/icon_fish.png',
  fish_bluegill: '/assets/extra16/props/fish_perch.png',
  fish_perch: '/assets/extra16/props/fish_perch.png',
  fish_trout: '/assets/extra16/props/fish_trout.png',
  fish_salmon: '/assets/extra16/props/fish_salmon.png',
  fish_pike: '/assets/extra16/props/fish_pike.png',
  vogelhaus: '/assets/extra16/props/birdhouse_blue.png',
  kuscheldecke: '/assets/extra16/props/picnic_blanket_red.png',
  house_l2: '/assets/cozy/props/house_blue.png',
  house_l3: '/assets/extra16/props/lodge_green.png',
  shipping_bin: '/assets/cozy/props/shipping_bin.png',
  // M4B icons
  shovel: '/assets/extra16/props/shovel.png',
  treasure_acorn: '/assets/extra16/props/acorn.png',
  treasure_compass: '/assets/extra16/props/compass.png',
  treasure_key: '/assets/extra16/props/key.png',
  treasure_feather: '/assets/extra16/props/feather.png',
  treasure_letter: '/assets/extra16/props/letter.png',
  treasure_pinecone: '/assets/extra16/props/pine_cone.png',
  greenhouse: '/assets/cozy/props/greenhouse.png',
  treehouse: '/assets/extra16/props/treehouse_summer.png',
  snowman: '/assets/extra16/props/snowman.png',
  sign_star: '/assets/extra16/props/sign_star.png',
  binoculars: '/assets/extra16/props/binoculars.png',
};

const ICON_ALIASES: Record<string, string> = {
  chicken: 'portrait_mila',
  sheep: 'portrait_lotta',
  frog: 'portrait_quaki',
  squirrel: 'portrait_pip',
  tree: 'portrait_zauberbaum',
  berry: 'wild_berry',
  blossom: 'blumenkranz',
  garland: 'wimpelkette',
};

export function getIconUrl(id: string): string {
  if (REAL_PROP_ICONS[id]) return REAL_PROP_ICONS[id];
  const mapped = ICON_ALIASES[id] ?? id;
  return getCustomIconUrl(mapped) ?? '/assets/cozy/props/icon_carrot.png';
}
