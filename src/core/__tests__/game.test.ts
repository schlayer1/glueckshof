import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addItem,
  createInitialState,
  deserializeState,
  getItemCount,
  serializeState,
} from '../gameState';
import {
  completeActiveQuest,
  consumeRepairItem,
  craftRecipe,
  describeActiveQuestStep,
  emitAction,
  getNextHopLocation,
  resolveActiveQuestTarget,
} from '../questEngine';
import { collectAllAudioPaths, validateStoryData } from '../storyLoader';

describe('Der kleine Glückshof – Story, Audio & Quest Engine', () => {
  it('validates story.json with zero consistency errors', () => {
    const errors = validateStoryData();
    expect(errors).toEqual([]);
  });

  it('has all 195 generated German MP3 files present and non-empty under public/', () => {
    const audioPaths = collectAllAudioPaths();
    expect(audioPaths.length).toBeGreaterThanOrEqual(195);
    const missing: string[] = [];
    const root = path.resolve(process.cwd(), 'public');
    for (const rel of audioPaths) {
      const full = path.join(root, rel);
      if (!fs.existsSync(full) || fs.statSync(full).size <= 1000) {
        missing.push(rel);
      }
    }
    expect(missing).toEqual([]);
  });

  it('completes all of Chapter 1 (c1_q1 -> c1_q9) without softlocks', () => {
    const state = createInitialState();
    expect(state.activeQuestId).toBe('c1_q1');

    // c1_q1: talk to Bibo
    emitAction(state, { type: 'talk', target: 'bibo' });
    expect(state.activeQuestId).toBe('c1_q2');

    // c1_q2: clear 4 weeds + collect 2 wood
    for (let i = 0; i < 4; i++) emitAction(state, { type: 'clear_weed' });
    addItem(state, 'wood', 2);
    emitAction(state, { type: 'collect', item: 'wood', count: 2 });
    expect(state.activeQuestId).toBe('c1_q3');

    // c1_q3: craft 1 holzbrett + place at gartenstufe
    const craftBoard = craftRecipe(state, 'holzbrett');
    expect(craftBoard.ok).toBe(true);
    expect(getItemCount(state, 'holzbrett')).toBe(1);
    emitAction(state, { type: 'place', target: 'gartenstufe', item: 'holzbrett' });
    expect(state.activeQuestId).toBe('c1_q4');

    // c1_q4: plant 3 carrots
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'plant', item: 'carrot' });
    expect(state.activeQuestId).toBe('c1_q5');

    // c1_q5: fill can + water 3 carrots
    emitAction(state, { type: 'fill_can', location: 'gemuesegarten' });
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'water', item: 'carrot' });
    expect(state.activeQuestId).toBe('c1_q6');

    // c1_q6: harvest 3 carrots
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'harvest', item: 'carrot' });
    expect(state.activeQuestId).toBe('c1_q7');
    expect(state.unlockedSeeds).toContain('wheat');

    // c1_q7: plant & water 2 wheat
    for (let i = 0; i < 2; i++) emitAction(state, { type: 'plant', item: 'wheat' });
    for (let i = 0; i < 2; i++) emitAction(state, { type: 'water', item: 'wheat' });
    expect(state.activeQuestId).toBe('c1_q8');

    // c1_q8: collect 2 pebbles + craft gartenweg + place
    addItem(state, 'pebble', 2);
    emitAction(state, { type: 'collect', item: 'pebble', count: 2 });
    const craftPath = craftRecipe(state, 'gartenweg');
    expect(craftPath.ok).toBe(true);
    emitAction(state, { type: 'place', target: 'garden_path_spot', item: 'gartenweg' });
    expect(state.activeQuestId).toBe('c1_q9');

    // c1_q9: celebration quest completes on dialogue close -> unlocks Ch.2 locations, butterflies & sq1!
    completeActiveQuest(state);
    expect(state.worldFlags.butterfliesSpawned).toBe(true);
    expect(state.worldFlags.chapter1Complete).toBe(true);
    expect(state.unlockedLocations).toEqual(
      expect.arrayContaining(['tierwiese', 'innen_tierstall', 'holzwerkstatt', 'innen_werkstatt']),
    );
    expect(state.unlockedSideQuests).toContain('sq1');
    expect(state.activeQuestId).toBe('c2_q1');
  });

  it('allows 1 zaun_set to repair both fence gaps in c2_q5', () => {
    const state = createInitialState();
    addItem(state, 'zaun_set', 1);
    expect(consumeRepairItem(state, 'zaun_set', 2)).toBe(true);
    expect(getItemCount(state, 'zaun_set')).toBe(0);
    // Second use draws from remaining charge!
    expect(consumeRepairItem(state, 'zaun_set', 2)).toBe(true);
    // Third use fails cleanly
    expect(consumeRepairItem(state, 'zaun_set', 2)).toBe(false);
  });

  it('round-trips GameState serialization cleanly and migrates v1 8-plot saves to 24 plots', () => {
    const state = createInitialState();
    expect(state.gardenPlots.length).toBe(24);
    addItem(state, 'carrot', 4);
    state.worldFlags.weedsCleared.push('weed_1');
    const restored = deserializeState(serializeState(state));
    expect(restored).not.toBeNull();
    expect(restored?.inventory.carrot).toBe(4);
    expect(restored?.worldFlags.weedsCleared).toContain('weed_1');
    expect(restored?.gardenPlots.length).toBe(24);

    // v1 migration test
    const v1 = JSON.stringify({
      version: 1,
      gardenPlots: state.gardenPlots.slice(0, 8),
      inventory: { wood: 3 },
    });
    const migrated = deserializeState(v1);
    expect(migrated?.version).toBe(2);
    expect(migrated?.gardenPlots.length).toBe(24);
    expect(migrated?.inventory.wood).toBe(3);
  });

  it('has curated cozy_farm_tileset_v1 assets copied under public/assets/cozy/', () => {
    const cozyRoot = path.resolve(process.cwd(), 'public/assets/cozy');
    const required = [
      'tiles/cozy_farm_tiles_16.png',
      'props/house_red.png',
      'props/barn.png',
      'props/greenhouse.png',
      'props/crop_carrot_4.png',
      'props/icon_carrot.png',
      'characters/farmer_idle_down_strip.png',
      'characters/farmer_walk_down_strip.png',
      'characters/farmer_water_down_strip.png',
      'animated/chicken_peck_strip.png',
      'animated/sheep_graze_strip.png',
      'animated/duck_swim_strip.png',
      'animated/butterfly_yellow_strip.png',
      'animated/chimney_smoke_strip.png',
      'glow/glow_fire_128.png',
    ];
    for (const rel of required) {
      expect(fs.existsSync(path.join(cozyRoot, rel))).toBe(true);
    }
  });

  it('resolves exact cross-location subtask targets for multi-step quests', () => {
    const state = createInitialState();

    // c1_q2: weeds first, then wood
    emitAction(state, { type: 'talk', target: 'bibo' });
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      location: 'gemuesegarten',
      targetKind: 'weed',
    });
    for (let i = 0; i < 4; i++) emitAction(state, { type: 'clear_weed' });
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      targetKind: 'pickup',
      item: 'wood',
    });

    // c1_q3: craft holzbrett in hofmitte -> IMMEDIATELY route to gartenstufe in gemuesegarten!
    addItem(state, 'wood', 2);
    emitAction(state, { type: 'collect', item: 'wood', count: 2 });
    state.currentLocation = 'hofmitte';
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      location: 'hofmitte',
      targetKind: 'prop',
      targetId: 'hof_werkzeugkiste',
    });
    craftRecipe(state, 'holzbrett');
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      location: 'gemuesegarten',
      targetKind: 'prop',
      targetId: 'gartenstufe',
    });
    emitAction(state, { type: 'place', target: 'gartenstufe', item: 'holzbrett' });

    // c1_q5: barrel when can empty -> dry carrot plot once filled
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'plant', item: 'carrot' });
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      location: 'gemuesegarten',
      targetKind: 'prop',
      targetId: 'wasserfass',
    });
    state.wateringCanCharges = 4;
    emitAction(state, { type: 'fill_can', location: 'gemuesegarten' });
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      location: 'gemuesegarten',
      targetKind: 'plot_dry',
      item: 'carrot',
    });

    // c1_q8: pebbles -> craft at hof_werkzeugkiste in hofmitte -> place path in gemuesegarten
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'water', item: 'carrot' });
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'harvest', item: 'carrot' });
    for (let i = 0; i < 2; i++) emitAction(state, { type: 'plant', item: 'wheat' });
    for (let i = 0; i < 2; i++) emitAction(state, { type: 'water', item: 'wheat' });
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      targetKind: 'pickup',
      item: 'pebble',
    });
    addItem(state, 'pebble', 2);
    emitAction(state, { type: 'collect', item: 'pebble', count: 2 });
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      location: 'hofmitte',
      targetKind: 'prop',
      targetId: 'hof_werkzeugkiste',
    });
    craftRecipe(state, 'gartenweg');
    expect(resolveActiveQuestTarget(state)).toMatchObject({
      location: 'gemuesegarten',
      targetKind: 'prop',
      targetId: 'garden_path_spot',
    });
  });

  it('completes ALL of Chapters 2 & 3 (c2_q1 -> c3_q10) plus side quests sq1..sq4 without softlocks', () => {
    const state = createInitialState();
    // Unlock through end of Ch. 1
    emitAction(state, { type: 'talk', target: 'bibo' });
    for (let i = 0; i < 4; i++) emitAction(state, { type: 'clear_weed' });
    addItem(state, 'wood', 2);
    emitAction(state, { type: 'collect', item: 'wood', count: 2 });
    craftRecipe(state, 'holzbrett');
    emitAction(state, { type: 'place', target: 'gartenstufe', item: 'holzbrett' });
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'plant', item: 'carrot' });
    emitAction(state, { type: 'fill_can', location: 'gemuesegarten' });
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'water', item: 'carrot' });
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'harvest', item: 'carrot' });
    for (let i = 0; i < 2; i++) emitAction(state, { type: 'plant', item: 'wheat' });
    for (let i = 0; i < 2; i++) emitAction(state, { type: 'water', item: 'wheat' });
    addItem(state, 'pebble', 2);
    emitAction(state, { type: 'collect', item: 'pebble', count: 2 });
    craftRecipe(state, 'gartenweg');
    emitAction(state, { type: 'place', target: 'garden_path_spot', item: 'gartenweg' });
    completeActiveQuest(state); // c1_q9

    // Chapter 2
    expect(state.activeQuestId).toBe('c2_q1');
    emitAction(state, { type: 'talk', target: 'mila' });
    addItem(state, 'carrot', 1);
    emitAction(state, { type: 'feed', target: 'mila', item: 'carrot' }); // c2_q2 -> +1 egg!
    expect(getItemCount(state, 'egg')).toBeGreaterThanOrEqual(1);
    emitAction(state, { type: 'talk', target: 'brumm' }); // c2_q3
    addItem(state, 'wood', 4);
    emitAction(state, { type: 'collect', item: 'wood', count: 4 });
    craftRecipe(state, 'holzbrett');
    craftRecipe(state, 'holzbrett');
    craftRecipe(state, 'zaun_set'); // c2_q4 -> c2_q5
    expect(state.activeQuestId).toBe('c2_q5');
    expect(consumeRepairItem(state, 'zaun_set', 2)).toBe(true);
    emitAction(state, { type: 'repair', target: 'broken_fence', item: 'zaun_set' });
    state.worldFlags.repairedTargets.push('broken_fence_1');
    expect(consumeRepairItem(state, 'zaun_set', 2)).toBe(true);
    emitAction(state, { type: 'repair', target: 'broken_fence', item: 'zaun_set' }); // c2_q5 -> c2_q6
    addItem(state, 'wood', 4);
    addItem(state, 'wheat', 2);
    craftRecipe(state, 'holzbrett');
    craftRecipe(state, 'holzbrett');
    craftRecipe(state, 'futterkrippe');
    emitAction(state, { type: 'place', target: 'futterkrippe_spot', item: 'futterkrippe' }); // c2_q6 -> c2_q7
    emitAction(state, { type: 'talk', target: 'lotta' }); // c2_q7 -> c2_q8
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'harvest', item: 'strawberry' });
    for (let i = 0; i < 3; i++) emitAction(state, { type: 'feed', target: 'lotta', item: 'strawberry' }); // c2_q8 -> c2_q9
    expect(state.activeQuestId).toBe('c2_q9');
    completeActiveQuest(state); // c2_q9 unlocks Ch.3 locations + sq2!
    expect(state.unlockedLocations).toEqual(
      expect.arrayContaining(['kornfeld_apfelwiese', 'muehle_backkueche', 'innen_backstube']),
    );
    expect(state.unlockedSideQuests).toContain('sq2');

    // Multi-hop BFS check: innen_werkstatt -> holzwerkstatt -> hofmitte -> tierwiese
    expect(getNextHopLocation(state, 'innen_werkstatt', 'innen_backstube')).toBe('holzwerkstatt');
    expect(getNextHopLocation(state, 'holzwerkstatt', 'muehle_backkueche')).toBe('hofmitte');

    // Chapter 3
    expect(state.activeQuestId).toBe('c3_q1');
    emitAction(state, { type: 'talk', target: 'frida' });
    for (let i = 0; i < 4; i++) emitAction(state, { type: 'harvest', item: 'wheat' });
    addItem(state, 'wheat', 4);
    for (let i = 0; i < 2; i++) emitAction(state, { type: 'collect', item: 'apple', count: 1 });
    craftRecipe(state, 'mehl');
    craftRecipe(state, 'mehl'); // c3_q3 -> c3_q4
    addItem(state, 'carrot', 1);
    expect(craftRecipe(state, 'karotten_muffin').ok).toBe(true); // c3_q4 -> c3_q5
    emitAction(state, { type: 'give', target: 'brumm', item: 'karotten_muffin' }); // c3_q5 -> c3_q6
    addItem(state, 'wood', 6);
    emitAction(state, { type: 'collect', item: 'wood', count: 6 });
    craftRecipe(state, 'holzbrett');
    craftRecipe(state, 'holzbrett');
    craftRecipe(state, 'holzbrett');
    addItem(state, 'pebble', 2);
    emitAction(state, { type: 'collect', item: 'pebble', count: 2 });
    craftRecipe(state, 'brueckenbalken_pack'); // c3_q6 -> c3_q7
    emitAction(state, { type: 'repair', target: 'broken_bridge', item: 'brueckenbalken_pack' }); // c3_q7 -> unlocks waldteich!
    expect(state.unlockedLocations).toContain('waldteich');
    emitAction(state, { type: 'talk', target: 'quaki' }); // c3_q8 -> c3_q9
    emitAction(state, { type: 'collect', item: 'pond_water', count: 1 });
    emitAction(state, { type: 'collect', item: 'sparkle_pebble', count: 2 }); // c3_q9 -> magic_watering_can!
    expect(state.tools.upgrades).toContain('magic_watering_can');
    completeActiveQuest(state); // c3_q10 -> unlocks Ch.4 + sq3 + sq4!
    expect(state.unlockedLocations).toEqual(expect.arrayContaining(['blumenhuegel', 'beerenpfad']));
    expect(state.unlockedSideQuests).toEqual(expect.arrayContaining(['sq1', 'sq2', 'sq3', 'sq4']));

    // Side quests sq1..sq4
    emitAction(state, { type: 'place_in_basket', target: 'hoppel_busch' });
    expect(state.completedSideQuests).toContain('sq1');
    expect(state.worldFlags.unlockedCharacters).toContain('hoppel');

    addItem(state, 'wood', 10);
    addItem(state, 'meadow_flower', 5);
    addItem(state, 'wheat', 5);
    addItem(state, 'wool', 5);
    for (let i = 0; i < 5; i++) craftRecipe(state, 'holzbrett');
    craftRecipe(state, 'vogelhaus');
    emitAction(state, { type: 'place', target: 'rand_apfelbaum', item: 'vogelhaus' });
    expect(state.worldFlags.sideQuestFlags.songbirdsSpawned).toBe(true);

    craftRecipe(state, 'kleines_holzboot');
    emitAction(state, { type: 'place', target: 'boot_spot', item: 'kleines_holzboot' });
    expect(state.worldFlags.sideQuestFlags.quakiSails).toBe(true);

    craftRecipe(state, 'vogelscheuche');
    emitAction(state, { type: 'place', target: 'vogelscheuche_spot', item: 'vogelscheuche' });
    expect(state.worldFlags.sideQuestFlags.scarecrowPlaced).toBe(true);
    expect(state.completedSideQuests).toEqual(expect.arrayContaining(['sq1', 'sq2', 'sq3', 'sq4']));
  });

  it('completes ALL of Chapters 4 & 5 (c4_q1 -> c5_q10) plus side quests sq5..sq8 without softlocks', async () => {
    const { getNextHopLocation } = await import('../questEngine');
    const state = createInitialState();
    state.currentChapter = 4;
    state.activeQuestId = 'c4_q1';
    state.unlockedLocations = [
      'hofmitte', 'innen_wohnhaus', 'gemuesegarten', 'tierwiese', 'innen_tierstall',
      'holzwerkstatt', 'innen_werkstatt', 'kornfeld_apfelwiese', 'muehle_backkueche',
      'innen_backstube', 'waldteich', 'blumenhuegel', 'beerenpfad',
    ];
    state.unlockedSeeds = ['carrot', 'wheat', 'strawberry', 'sunflower', 'pumpkin'];

    // Reachability check across unlocked Ch.4 locations
    expect(getNextHopLocation(state, 'hofmitte', 'blumenhuegel')).toBeTruthy();
    expect(getNextHopLocation(state, 'hofmitte', 'beerenpfad')).toBeTruthy();

    // Chapter 4: Der schlafende Zauberbaum
    emitAction(state, { type: 'talk', target: 'pip' }); // c4_q1 -> c4_q2
    expect(state.activeQuestId).toBe('c4_q2');
    emitAction(state, { type: 'talk', target: 'zauberbaum' }); // c4_q2 -> c4_q3
    expect(state.activeQuestId).toBe('c4_q3');

    addItem(state, 'meadow_flower', 3);
    emitAction(state, { type: 'collect', item: 'meadow_flower', count: 3 });
    expect(craftRecipe(state, 'blumenkranz').ok).toBe(true); // c4_q3 -> c4_q4
    expect(state.activeQuestId).toBe('c4_q4');
    emitAction(state, { type: 'give', target: 'zauberbaum', item: 'blumenkranz' }); // c4_q4 -> c4_q5

    addItem(state, 'wild_berry', 2);
    emitAction(state, { type: 'collect', item: 'wild_berry', count: 2 });
    addItem(state, 'honey', 2);
    emitAction(state, { type: 'collect', item: 'honey', count: 1 }); // c4_q5 -> c4_q6
    expect(state.activeQuestId).toBe('c4_q6');

    expect(craftRecipe(state, 'beerenmarmelade').ok).toBe(true); // c4_q6 -> c4_q7
    expect(state.activeQuestId).toBe('c4_q7');

    addItem(state, 'sunflower', 1);
    emitAction(state, { type: 'harvest', item: 'sunflower' }); // c4_q7 -> c4_q8
    expect(state.activeQuestId).toBe('c4_q8');

    addItem(state, 'pond_water', 1);
    expect(craftRecipe(state, 'gluecks_blueten_trank').ok).toBe(true); // c4_q8 -> c4_q9
    expect(state.activeQuestId).toBe('c4_q9');

    emitAction(state, { type: 'give', target: 'zauberbaum', item: 'beerenmarmelade' });
    emitAction(state, { type: 'give', target: 'zauberbaum', item: 'gluecks_blueten_trank' }); // c4_q9 -> c4_q10
    expect(state.activeQuestId).toBe('c4_q10');

    completeActiveQuest(state); // c4_q10 -> blooming Zauberbaum + picknickwiese + sq5..sq8!
    expect(state.worldFlags.zauberbaumState).toBe('blooming');
    expect(state.worldFlags.chapter4Complete).toBe(true);
    expect(state.unlockedLocations).toContain('picknickwiese');
    expect(state.unlockedSideQuests).toEqual(expect.arrayContaining(['sq5', 'sq6', 'sq7', 'sq8']));
    expect(state.activeQuestId).toBe('c5_q1');

    // Chapter 5: Das große Glückshof-Fest
    expect(getNextHopLocation(state, 'hofmitte', 'picknickwiese')).toBe('picknickwiese');
    emitAction(state, { type: 'visit', location: 'picknickwiese' }); // c5_q1 -> c5_q2
    expect(state.activeQuestId).toBe('c5_q2');

    addItem(state, 'wool', 6);
    addItem(state, 'meadow_flower', 4);
    expect(craftRecipe(state, 'wimpelkette').ok).toBe(true);
    emitAction(state, { type: 'place', target: 'wimpel_spot', item: 'wimpelkette' }); // c5_q2 -> c5_q3

    addItem(state, 'wood', 10);
    for (let i = 0; i < 5; i++) craftRecipe(state, 'holzbrett');
    addItem(state, 'sunflower', 1);
    expect(craftRecipe(state, 'holzlaterne').ok).toBe(true);
    emitAction(state, { type: 'place', target: 'laterne_spot', item: 'holzlaterne' }); // c5_q3 -> c5_q4

    expect(craftRecipe(state, 'gartenbank').ok).toBe(true);
    emitAction(state, { type: 'place', target: 'bank_spot', item: 'gartenbank' }); // c5_q4 -> c5_q5

    addItem(state, 'pumpkin', 1);
    addItem(state, 'carrot', 1);
    addItem(state, 'pond_water', 1);
    emitAction(state, { type: 'harvest', item: 'pumpkin' });
    emitAction(state, { type: 'harvest', item: 'carrot' }); // c5_q5 -> c5_q6

    expect(craftRecipe(state, 'fest_kuerbissuppe').ok).toBe(true); // c5_q6 -> c5_q7
    addItem(state, 'apple', 2);
    addItem(state, 'mehl', 1);
    addItem(state, 'honey', 1);
    addItem(state, 'egg', 1);
    expect(craftRecipe(state, 'honig_apfel_kuchen').ok).toBe(true); // c5_q7 -> c5_q8

    emitAction(state, { type: 'place', target: 'festtafel', item: 'fest_kuerbissuppe' });
    emitAction(state, { type: 'place', target: 'festtafel', item: 'honig_apfel_kuchen' });
    emitAction(state, { type: 'ring_bell', target: 'party_bell' }); // c5_q8 -> c5_q9
    expect(state.activeQuestId).toBe('c5_q9');

    completeActiveQuest(state); // c5_q9 -> endless mode + festivalCelebrated -> c5_q10
    expect(state.worldFlags.endlessMode).toBe(true);
    expect(state.worldFlags.festivalCelebrated).toBe(true);
    expect(state.activeQuestId).toBe('c5_q10');

    completeActiveQuest(state); // c5_q10 -> complete!
    expect(state.activeQuestId).toBeNull();
    expect(state.worldFlags.chapter5Complete).toBe(true);

    // Side quests sq5..sq8
    addItem(state, 'mushroom', 2);
    emitAction(state, { type: 'collect', item: 'mushroom', count: 2 });
    addItem(state, 'carrot', 1);
    addItem(state, 'wheat', 2);
    addItem(state, 'egg', 2);
    addItem(state, 'mehl', 2);
    addItem(state, 'strawberry', 4);
    addItem(state, 'wild_berry', 2);
    addItem(state, 'wool', 6);
    addItem(state, 'meadow_flower', 2);
    expect(craftRecipe(state, 'pilzpfanne').ok).toBe(true);
    emitAction(state, { type: 'give', target: 'brumm', item: 'pilzpfanne' });
    expect(state.completedSideQuests).toContain('sq5');
    expect(state.tools.upgrades).toContain('big_picnic_basket');

    expect(craftRecipe(state, 'bunter_schal').ok).toBe(true);
    emitAction(state, { type: 'give', target: 'pip', item: 'bunter_schal' });
    expect(state.completedSideQuests).toContain('sq6');
    expect(state.worldFlags.characterVariants.pip).toBe('with_scarf');

    expect(craftRecipe(state, 'kuscheldecke').ok).toBe(true);
    emitAction(state, { type: 'give', target: 'lotta', item: 'kuscheldecke' });
    expect(state.completedSideQuests).toContain('sq7');
    expect(state.tools.upgrades).toContain('golden_rake');

    expect(craftRecipe(state, 'erdbeertoertchen').ok).toBe(true);
    expect(craftRecipe(state, 'erdbeertoertchen').ok).toBe(true);
    emitAction(state, { type: 'give', target: 'mila', item: 'erdbeertoertchen' });
    emitAction(state, { type: 'give', target: 'lotta', item: 'erdbeertoertchen' });
    expect(state.completedSideQuests).toContain('sq8');
    expect(state.inventory.meisterbaecker_abzeichen).toBeGreaterThanOrEqual(1);
  });

  it('handles shipping bin, end-of-day settlement, fishing, mining, house upgrades & furniture cleanly', async () => {
    const {
      addToShippingBin,
      getShippingBinValue,
      purchaseFurniture,
      purchaseHouseUpgrade,
      recordFishCatch,
      recordMineralFind,
      rollFishCatch,
      settleEndOfDay,
    } = await import('../economy');
    const { getWorldMap } = await import('../../game/maps/worldData');

    const state = createInitialState();
    addItem(state, 'carrot', 3);
    addItem(state, 'crystal_blue', 1);
    expect(addToShippingBin(state, 'carrot', 2)).toBe(true);
    expect(addToShippingBin(state, 'crystal_blue', 1)).toBe(true);
    expect(getShippingBinValue(state)).toBe(12 * 2 + 70);

    // Simulate watered crop & mined rock overnight
    state.gardenPlots[0].cropId = 'carrot';
    state.gardenPlots[0].watered = true;
    state.gardenPlots[0].stage = 1;
    state.caveRocksMined['rock_g1'] = state.dayNumber;

    const summary = settleEndOfDay(state);
    expect(summary.totalGoldEarned).toBe(94);
    expect(state.gold).toBe(94);
    expect(state.dayNumber).toBe(2);
    expect(state.shippingBin).toEqual({});
    expect(state.gardenPlots[0].stage).toBe(3);
    expect(state.caveRocksMined).toEqual({});

    // Fishing & evening bonus pool
    const fish = rollFishCatch(true, () => 0.99);
    expect(fish.id).toBe('fish_pike');
    recordFishCatch(state, fish.id);
    expect(state.caughtFish).toContain('fish_pike');

    // Mineral find for crystal shelf
    recordMineralFind(state, 'crystal_violet');
    expect(state.foundMinerals).toContain('crystal_violet');

    // House upgrades Level 1 -> 2 -> 3 & Aquarium / Crystal Shelf
    state.gold = 700;
    addItem(state, 'wood', 20);
    addItem(state, 'stone', 20);
    addItem(state, 'copper_ore', 5);
    expect(purchaseHouseUpgrade(state, 3)).toBe(false); // must buy Level 2 first
    expect(purchaseHouseUpgrade(state, 2)).toBe(true);
    expect(state.houseLevel).toBe(2);
    expect(getWorldMap('innen_wohnhaus', 2)?.width).toBe(24);
    expect(purchaseHouseUpgrade(state, 3)).toBe(true);
    expect(state.houseLevel).toBe(3);
    expect(getWorldMap('innen_wohnhaus', 3)?.width).toBe(28);
    expect(purchaseFurniture(state, 'aquarium')).toBe(true);
    expect(purchaseFurniture(state, 'crystal_shelf')).toBe(true);
    expect(state.ownedFurniture).toEqual(expect.arrayContaining(['aquarium', 'crystal_shelf']));

    // Round-trip save retains M4A fields cleanly
    const restored = deserializeState(serializeState(state));
    expect(restored?.houseLevel).toBe(3);
    expect(restored?.caughtFish).toContain('fish_pike');
    expect(restored?.foundMinerals).toContain('crystal_violet');
    expect(restored?.ownedFurniture).toContain('aquarium');
  });

  it('handles seasons, rain auto-watering, greenhouse plots, stickers, wishes, friendship & treasures cleanly', async () => {
    const {
      DAYS_PER_SEASON,
      getDayOfSeason,
      getSeasonFromDay,
      getYearNumber,
      rollDailyWeather,
    } = await import('../seasons');
    const { getStickerProgress, unlockSticker } = await import('../stickers');
    const { addFriendship, fulfillDailyWish, generateDailyWishes, getFriendHearts } = await import('../wishesAndFriends');
    const { digTreasureSpot, getDailyDigSpots } = await import('../treasures');
    const { settleEndOfDay } = await import('../economy');

    expect(DAYS_PER_SEASON).toBe(7);
    expect(getSeasonFromDay(1)).toBe('spring');
    expect(getSeasonFromDay(8)).toBe('summer');
    expect(getSeasonFromDay(15)).toBe('autumn');
    expect(getSeasonFromDay(22)).toBe('winter');
    expect(getSeasonFromDay(29)).toBe('spring');
    expect(getDayOfSeason(8)).toBe(1);
    expect(getYearNumber(29)).toBe(2);
    expect(rollDailyWeather(1, 'spring')).toBe('sunny');

    const state = createInitialState();
    expect(state.greenhousePlots.length).toBe(12);
    expect(state.unlockedLocations).toEqual(
      expect.arrayContaining(['innen_gewaechshaus', 'innen_baumhaus']),
    );

    // Plant dry crop outdoors & in greenhouse, simulate advancing to a rainy day
    state.gardenPlots[0].cropId = 'carrot';
    state.gardenPlots[0].stage = 1;
    state.gardenPlots[0].watered = false;
    state.greenhousePlots[0].cropId = 'strawberry';
    state.greenhousePlots[0].stage = 1;
    state.greenhousePlots[0].watered = true;

    let rainDaySeen = false;
    for (let i = 0; i < 10; i++) {
      const sum = settleEndOfDay(state);
      if (sum.nextWeather === 'rain') {
        expect(sum.autoWateredByRain).toBe(true);
        expect(state.gardenPlots[0].watered).toBe(true);
        rainDaySeen = true;
        break;
      }
    }
    expect(rainDaySeen).toBe(true);
    expect(state.greenhousePlots[0].stage).toBe(3);

    // Force season change Day 7 -> Day 8 (Spring -> Summer)
    state.dayNumber = 7;
    const changeSum = settleEndOfDay(state);
    expect(changeSum.seasonChanged).toBe(true);
    expect(changeSum.nextSeason).toBe('summer');
    expect(state.unlockedStickers).toContain('season_summer');

    // Daily wishes & friendship hearts
    state.unlockedLocations = ['hofmitte', 'gemuesegarten', 'tierwiese'];
    const wishes = generateDailyWishes(state.dayNumber, state);
    expect(wishes.length).toBe(3);
    addItem(state, wishes[0].item, wishes[0].count);
    const goldBefore = state.gold;
    const wRes = fulfillDailyWish(state, wishes[0]);
    expect(wRes.ok).toBe(true);
    expect(state.gold).toBeGreaterThanOrEqual(goldBefore + wishes[0].goldReward);
    expect(getFriendHearts(state, wishes[0].friendId)).toBeGreaterThanOrEqual(1);
    expect(fulfillDailyWish(state, wishes[0]).ok).toBe(false);

    // Daily talk friendship lock
    const talk1 = addFriendship(state, 'bibo', 1, true);
    const talk2 = addFriendship(state, 'bibo', 1, true);
    expect(talk1.added).toBe(true);
    expect(talk2.added).toBe(false);

    // Treasure digging & stickers
    const spots = getDailyDigSpots(state.dayNumber, state.unlockedLocations);
    expect(spots.length).toBe(2);
    const digRes = digTreasureSpot(state, spots[0].id);
    expect(digRes.ok).toBe(true);
    expect(digRes.treasure).not.toBeNull();
    expect(digTreasureSpot(state, spots[0].id).ok).toBe(false);
    expect(unlockSticker(state, 'animal_pony')).toBe(true);
    expect(unlockSticker(state, 'animal_pony')).toBe(false);
    expect(getStickerProgress(state).unlocked).toBeGreaterThanOrEqual(3);

    // Save round-trip preserves M4B fields
    const restored = deserializeState(serializeState(state));
    expect(restored?.greenhousePlots.length).toBe(12);
    expect(restored?.unlockedStickers).toContain('animal_pony');
    expect(restored?.unlockedLocations).toEqual(
      expect.arrayContaining(['innen_gewaechshaus', 'innen_baumhaus']),
    );
  });

  it('uses only valid registered texture keys across all 18 world maps + upgraded house levels + seasonal packs', async () => {
    const { WORLD_MAPS, getWorldMap } = await import('../../game/maps/worldData');
    const propDir = path.join(process.cwd(), 'public/assets/cozy/props');
    const propKeys = new Set(
      fs.readdirSync(propDir).filter((f) => f.endsWith('.png')).map((f) => `prop_${f.replace(/\.png$/, '')}`),
    );
    const exDir = path.join(process.cwd(), 'public/assets/extra16/props');
    for (const f of fs.readdirSync(exDir)) {
      if (f.endsWith('.png')) propKeys.add(`ex_${f.replace(/\.png$/, '')}`);
    }
    const customSrc = fs.readFileSync(path.join(process.cwd(), 'src/art/customStorySprites.ts'), 'utf8');
    const customKeys = new Set<string>();
    for (const m of customSrc.matchAll(/registerTexture\([^,]+,\s*'([^']+)'/g)) {
      customKeys.add(m[1]);
    }
    for (const m of customSrc.matchAll(/storeCustomIcon\(\s*'([^']+)'/g)) {
      customKeys.add(m[1]);
    }
    const uiArrayMatch = customSrc.match(/const uiKeys = \[([\s\S]*?)\];/);
    if (uiArrayMatch) {
      for (const m of uiArrayMatch[1].matchAll(/'([^']+)'/g)) customKeys.add(m[1]);
    }

    const allMaps = [
      ...Object.values(WORLD_MAPS),
      getWorldMap('innen_wohnhaus', 2)!,
      getWorldMap('innen_wohnhaus', 3)!,
    ];

    const missing: string[] = [];
    for (const map of allMaps) {
      for (const prop of map.props) {
        const tex = prop.texture;
        if (tex.startsWith('anim_')) continue;
        if (!propKeys.has(tex) && !customKeys.has(tex)) {
          missing.push(`${map.id}:${prop.id}:${tex}`);
        }
      }
    }
    expect(missing).toEqual([]);

    // Verify seasonal tilesheets & prop folders exist
    for (const s of ['spring', 'autumn', 'winter']) {
      expect(fs.existsSync(path.join(process.cwd(), `public/assets/cozy/tiles/cozy_farm_tiles_16_${s}.png`))).toBe(true);
      expect(fs.existsSync(path.join(process.cwd(), `public/assets/cozy/seasons/${s}/barn.png`))).toBe(true);
    }
    expect(Object.keys(WORLD_MAPS).length).toBe(18);
  });

  it('has all 55 converted Cozy Farm SFX/ambience M4As, pickaxe/chop sprites, Option-B tilling & snack logic', async () => {
    const { consumeSnack, tillPlot } = await import('../gameState');
    const { settleEndOfDay } = await import('../economy');

    const sfxDir = path.join(process.cwd(), 'public/assets/sfx');
    const ambDir = path.join(process.cwd(), 'public/assets/ambience');
    const sfxFiles = fs.readdirSync(sfxDir).filter((f) => f.endsWith('.m4a'));
    const ambFiles = fs.readdirSync(ambDir).filter((f) => f.endsWith('.m4a'));
    expect(sfxFiles.length).toBe(50);
    expect(ambFiles.length).toBe(5);
    for (const f of sfxFiles) {
      expect(fs.statSync(path.join(sfxDir, f)).size).toBeGreaterThan(500);
    }
    for (const f of ambFiles) {
      expect(fs.statSync(path.join(ambDir, f)).size).toBeGreaterThan(10000);
    }

    // Farmer pickaxe strips & Wilderness chop/rustle strips exist
    for (const d of ['down', 'side', 'up']) {
      expect(
        fs.existsSync(path.join(process.cwd(), `public/assets/cozy/characters/farmer_pickaxe_${d}_strip.png`)),
      ).toBe(true);
    }
    for (const a of ['oak_chop_and_fall', 'birch_chop_and_fall', 'pine_chop_and_fall', 'log_split', 'red_berry_bush_rustle']) {
      expect(fs.existsSync(path.join(process.cwd(), `public/assets/extra16/anim/${a}.png`))).toBe(true);
    }

    // Option B: all 24 garden plots + 12 greenhouse plots start untilled
    const state = createInitialState();
    expect(state.gardenPlots.every((p) => p.tilled === false)).toBe(true);
    expect(state.greenhousePlots.every((p) => p.tilled === false)).toBe(true);
    expect(tillPlot(state.gardenPlots[0])).toBe(true);
    expect(state.gardenPlots[0].tilled).toBe(true);
    expect(tillPlot(state.gardenPlots[0])).toBe(false);

    // Chopped trees & mined outdoor rocks reset overnight
    state.choppedTrees['hw_t1'] = state.dayNumber;
    state.outdoorRocksMined['hw_rock_mine'] = state.dayNumber;
    settleEndOfDay(state);
    expect(state.choppedTrees).toEqual({});
    expect(state.outdoorRocksMined).toEqual({});

    // Snack eating deducts item & returns speed boost
    addItem(state, 'karotten_muffin', 1);
    const snack = consumeSnack(state, 'karotten_muffin');
    expect(snack).toMatchObject({ ok: true, kind: 'eat' });
    expect(snack!.boostMs).toBeGreaterThanOrEqual(20_000);
    expect(getItemCount(state, 'karotten_muffin')).toBe(0);
    expect(consumeSnack(state, 'karotten_muffin')).toBeNull();

    // Legacy save with planted crop auto-migrates tilled=true cleanly
    const legacy = JSON.stringify({
      version: 2,
      gardenPlots: [{ id: 0, cropId: 'carrot', stage: 2, watered: true, plantedAt: 1, wateredAt: 1 }],
    });
    const restored = deserializeState(legacy);
    expect(restored?.gardenPlots[0].tilled).toBe(true);
    expect(restored?.gardenPlots[1].tilled).toBe(false);
  });

  it('supports 3 save slots, explicit saveGameNow, export/import & slot deletion', async () => {
    const {
      deleteSaveSlot,
      exportSlotJson,
      importSlotJson,
      listSaveSlots,
      loadSlotSync,
      saveGameNow,
    } = await import('../saveStorage');

    const s1 = createInitialState();
    s1.gold = 123;
    s1.dayNumber = 4;
    await saveGameNow(s1, 1);

    const s2 = createInitialState();
    s2.gold = 456;
    s2.dayNumber = 9;
    await saveGameNow(s2, 2);

    const slots = listSaveSlots();
    expect(slots).toHaveLength(3);
    expect(slots[0].empty).toBe(false);
    expect(slots[0].gold).toBe(123);
    expect(slots[1].empty).toBe(false);
    expect(slots[1].gold).toBe(456);
    expect(slots[2].empty).toBe(true);

    expect(loadSlotSync(1).gold).toBe(123);
    const exported = exportSlotJson(2);
    const imported = await importSlotJson(exported, 3);
    expect(imported?.gold).toBe(456);
    expect(listSaveSlots()[2].empty).toBe(false);

    await deleteSaveSlot(3);
    expect(listSaveSlots()[2].empty).toBe(true);
  });

  it('compares OTA semver versions and validates OTA updater exports cleanly', async () => {
    const { compareSemver, getBuiltinAppVersion, OTA_MANIFEST_URL } = await import('../otaUpdater');
    expect(OTA_MANIFEST_URL).toContain('raw.githubusercontent.com/schlayer1/glueckshof/ota/version.json');
    expect(getBuiltinAppVersion()).toMatch(/^\d+\.\d+\.\d+/);
    expect(compareSemver('0.2.0', '0.1.0')).toBe(1);
    expect(compareSemver('v1.0.0', '0.9.9')).toBe(1);
    expect(compareSemver('0.1.0', '0.1.0')).toBe(0);
    expect(compareSemver('0.1.0', '0.1.1')).toBe(-1);
  });

  it('produces kid-friendly HUD step summaries, hotbar suggestions, and open north garden path', async () => {
    const { WORLD_MAPS } = await import('../../game/maps/worldData');
    const state = createInitialState();

    // c1_q1 starts at hofmitte talking to bibo
    const step1 = describeActiveQuestStep(state);
    expect(step1?.label).toBe('Mit Bibo sprechen');
    expect(step1?.isOtherLocation).toBe(false);

    // c1_q4 (untilled plots -> suggests hoe, tilled -> suggests seed_carrot)
    state.activeQuestId = 'c1_q4';
    state.currentLocation = 'hofmitte';
    const step4a = describeActiveQuestStep(state);
    expect(step4a?.isOtherLocation).toBe(true);
    expect(step4a?.targetLocation).toBe('gemuesegarten');
    expect(step4a?.suggestedHotbar).toBe('hoe');

    state.gardenPlots[0].tilled = true;
    const step4b = describeActiveQuestStep(state);
    expect(step4b?.suggestedHotbar).toBe('seed_carrot');

    // c1_q5 (dry carrots with empty watering can -> wasserfass + watering_can)
    state.activeQuestId = 'c1_q5';
    state.wateringCanCharges = 0;
    const step5 = describeActiveQuestStep(state);
    expect(step5?.label).toBe('Gießkanne füllen');
    expect(step5?.suggestedHotbar).toBe('watering_can');

    // Gemüsegarten north fence has an open gate at x=22..24 leading to Tierwiese
    const gg = WORLD_MAPS.gemuesegarten;
    const northFenceBlocking = (gg.fences ?? []).some((f) => f.ty === 10 && f.tx >= 22 && f.tx <= 24);
    expect(northFenceBlocking).toBe(false);
    expect(gg.hasPath?.(23, 8)).toBe(true);
  });
});
