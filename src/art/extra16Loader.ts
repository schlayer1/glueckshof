import type Phaser from 'phaser';

export const EXTRA16_PROPS = [
  'cave_granite',
  'lodge_green',
  'canoe_red',
  'canoe_red_up',
  'paddle',
  'fishing_rod',
  'fish_drying_rack',
  'picnic_blanket_red',
  'chest_oak',
  'dock_long',
  'dock_short',
  'dock_up_long',
  'birdhouse_blue',
  'map_board_green',
  'sign_fish',
  'sign_mushroom',
  'sign_water',
  'granite_boulder_2',
  'granite_boulder_3',
  'sandstone_boulder_2',
  'redrock_boulder_2',
  'slate_boulder_2',
  'crystals_blue',
  'crystals_amber',
  'crystals_green',
  'crystals_violet',
  'blueberry_bush',
  'blueberry_bush_picked',
  'red_berry_bush',
  'red_berry_bush_picked',
  'mushrooms_red',
  'mushrooms_brown',
  'stump_with_mushrooms',
  'lily_pads_2',
  'pickaxe',
  'gold_coins',
  'stone',
  'flint',
  'honey_jar',
  'blueberries',
  'red_berries',
  'mushroom_brown',
  'fish_perch',
  'fish_pike',
  'fish_salmon',
  'fish_trout',
  'cooked_fish',
  'torch',
  // M4B props (Treehouse, winter buildings, snowman, star sign, treasure & digging items)
  'treehouse_summer',
  'treehouse_autumn',
  'lodge_snow',
  'cave_snowy',
  'snowman',
  'sign_star',
  'shovel',
  'acorn',
  'compass',
  'key',
  'binoculars',
  'feather',
  'pine_cone',
  'letter',
  // M5 Tool icons
  'axe',
  'hammer',
] as const;

export interface Extra16AnimSpec {
  frameWidth: number;
  frameHeight: number;
  frames: number;
  frameRate: number;
  repeat?: number; // default -1 (loop)
}

export const EXTRA16_ANIMS: Record<string, Extra16AnimSpec> = {
  canoe_afloat_red: { frameWidth: 72, frameHeight: 28, frames: 16, frameRate: 8 },
  fishing_bobber: { frameWidth: 24, frameHeight: 24, frames: 16, frameRate: 9 },
  fish_swim_goldfish: { frameWidth: 28, frameHeight: 16, frames: 12, frameRate: 8 },
  fish_swim_bluegill: { frameWidth: 28, frameHeight: 16, frames: 12, frameRate: 8 },
  fish_swim_salmon: { frameWidth: 28, frameHeight: 16, frames: 12, frameRate: 8 },
  fish_swim_trout: { frameWidth: 28, frameHeight: 16, frames: 12, frameRate: 8 },
  fish_jump_goldfish: { frameWidth: 56, frameHeight: 40, frames: 16, frameRate: 12 },
  fish_jump_bluegill: { frameWidth: 56, frameHeight: 40, frames: 16, frameRate: 12 },
  fish_jump_salmon: { frameWidth: 56, frameHeight: 40, frames: 16, frameRate: 12 },
  fish_jump_trout: { frameWidth: 56, frameHeight: 40, frames: 16, frameRate: 12 },
  ripples_small: { frameWidth: 24, frameHeight: 13, frames: 12, frameRate: 10 },
  ripples_medium: { frameWidth: 36, frameHeight: 19, frames: 12, frameRate: 9 },
  splash_medium: { frameWidth: 40, frameHeight: 36, frames: 14, frameRate: 14, repeat: 0 },
  water_sparkle: { frameWidth: 48, frameHeight: 32, frames: 16, frameRate: 7 },
  waterfall_wide_granite: { frameWidth: 112, frameHeight: 96, frames: 12, frameRate: 10 },
  crystals_blue_sparkle: { frameWidth: 36, frameHeight: 40, frames: 16, frameRate: 8 },
  crystals_amber_sparkle: { frameWidth: 36, frameHeight: 40, frames: 16, frameRate: 8 },
  crystals_green_sparkle: { frameWidth: 36, frameHeight: 40, frames: 16, frameRate: 8 },
  crystals_violet_sparkle: { frameWidth: 36, frameHeight: 40, frames: 16, frameRate: 8 },
  granite_boulder_break: { frameWidth: 62, frameHeight: 48, frames: 16, frameRate: 18, repeat: 0 },
  sandstone_boulder_break: { frameWidth: 62, frameHeight: 48, frames: 16, frameRate: 18, repeat: 0 },
  redrock_boulder_break: { frameWidth: 62, frameHeight: 48, frames: 16, frameRate: 18, repeat: 0 },
  blue_crystals_break: { frameWidth: 66, frameHeight: 58, frames: 16, frameRate: 18, repeat: 0 },
  amber_crystals_break: { frameWidth: 66, frameHeight: 58, frames: 16, frameRate: 18, repeat: 0 },
  green_crystals_break: { frameWidth: 66, frameHeight: 58, frames: 16, frameRate: 18, repeat: 0 },
  violet_crystals_break: { frameWidth: 66, frameHeight: 58, frames: 16, frameRate: 18, repeat: 0 },
  chest_oak_gold_open: { frameWidth: 30, frameHeight: 36, frames: 14, frameRate: 12, repeat: 0 },
  torch_orange: { frameWidth: 16, frameHeight: 40, frames: 12, frameRate: 10 },
  brazier_orange: { frameWidth: 28, frameHeight: 46, frames: 12, frameRate: 10 },
  lamp_post_wood_lit: { frameWidth: 18, frameHeight: 48, frames: 12, frameRate: 6 },
  dragonfly_blue: { frameWidth: 48, frameHeight: 32, frames: 24, frameRate: 14 },
  dragonfly_green: { frameWidth: 48, frameHeight: 32, frames: 24, frameRate: 14 },
  falling_petals: { frameWidth: 96, frameHeight: 96, frames: 32, frameRate: 10 },
  bluebird_fly: { frameWidth: 32, frameHeight: 32, frames: 8, frameRate: 10 },
  swan_swim: { frameWidth: 48, frameHeight: 64, frames: 12, frameRate: 7 },
  otter_walk: { frameWidth: 48, frameHeight: 48, frames: 24, frameRate: 10 },
  turtle_walk: { frameWidth: 32, frameHeight: 32, frames: 24, frameRate: 6 },
  // M4B weather, treasure digging & wildlife animations (mathematically verified frame widths)
  rain_light: { frameWidth: 96, frameHeight: 96, frames: 12, frameRate: 14 },
  snow_light: { frameWidth: 96, frameHeight: 96, frames: 32, frameRate: 10 },
  falling_orange_leaves: { frameWidth: 96, frameHeight: 96, frames: 32, frameRate: 9 },
  dig_up_treasure: { frameWidth: 40, frameHeight: 34, frames: 18, frameRate: 16, repeat: 0 },
  mountain_goat_walk: { frameWidth: 64, frameHeight: 48, frames: 24, frameRate: 10 },
  hedgehog_walk: { frameWidth: 32, frameHeight: 32, frames: 24, frameRate: 10 },
  fawn_walk: { frameWidth: 48, frameHeight: 48, frames: 24, frameRate: 10 },
  red_fox_idle: { frameWidth: 64, frameHeight: 48, frames: 24, frameRate: 8 },
  duckling_swim: { frameWidth: 32, frameHeight: 32, frames: 12, frameRate: 8 },
  snowy_owl_idle: { frameWidth: 32, frameHeight: 48, frames: 24, frameRate: 8 },
  // M5 tree chopping, log splitting & bush rustling (mathematically verified frame widths)
  oak_chop_and_fall: { frameWidth: 106, frameHeight: 98, frames: 20, frameRate: 16, repeat: 0 },
  oak_shake: { frameWidth: 66, frameHeight: 68, frames: 14, frameRate: 18, repeat: 0 },
  birch_chop_and_fall: { frameWidth: 90, frameHeight: 82, frames: 20, frameRate: 16, repeat: 0 },
  pine_chop_and_fall: { frameWidth: 92, frameHeight: 84, frames: 20, frameRate: 16, repeat: 0 },
  log_split: { frameWidth: 76, frameHeight: 46, frames: 14, frameRate: 16, repeat: 0 },
  green_bush_rustle: { frameWidth: 40, frameHeight: 30, frames: 14, frameRate: 18, repeat: 0 },
  red_berry_bush_rustle: { frameWidth: 40, frameHeight: 31, frames: 14, frameRate: 18, repeat: 0 },
  blueberry_bush_rustle: { frameWidth: 40, frameHeight: 31, frames: 14, frameRate: 18, repeat: 0 },
};

export function preloadExtra16Assets(scene: Phaser.Scene): void {
  for (const prop of EXTRA16_PROPS) {
    scene.load.image(`ex_${prop}`, `/assets/extra16/props/${prop}.png`);
  }
  for (const [name, spec] of Object.entries(EXTRA16_ANIMS)) {
    scene.load.spritesheet(`exanim_${name}`, `/assets/extra16/anim/${name}.png`, {
      frameWidth: spec.frameWidth,
      frameHeight: spec.frameHeight,
    });
  }
}

export function createExtra16Animations(scene: Phaser.Scene): void {
  for (const [name, spec] of Object.entries(EXTRA16_ANIMS)) {
    const animKey = `extra_${name}`;
    const texKey = `exanim_${name}`;
    if (!scene.anims.exists(animKey) && scene.textures.exists(texKey)) {
      scene.anims.create({
        key: animKey,
        frames: scene.anims.generateFrameNumbers(texKey, { start: 0, end: spec.frames - 1 }),
        frameRate: spec.frameRate,
        repeat: spec.repeat ?? -1,
      });
    }
  }
}
