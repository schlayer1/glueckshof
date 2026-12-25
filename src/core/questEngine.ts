import { addItem, getItemCount, removeItem, type GameState } from './gameState';
import { getItemName, getNextQuestInfo, getQuestInfo, getRecipeInfo, getSideQuest, story } from './storyLoader';
import type { ObjectiveTask, QuestDef, QuestReward, SideQuestDef } from './storyTypes';

export type GameAction =
  | { type: 'talk'; target: string }
  | { type: 'clear_weed'; target?: string }
  | { type: 'collect'; item: string; count?: number }
  | { type: 'craft'; recipe: string; count?: number }
  | { type: 'place'; target: string; item: string }
  | { type: 'plant'; item: string }
  | { type: 'fill_can'; location: string }
  | { type: 'water'; item: string }
  | { type: 'harvest'; item: string }
  | { type: 'feed'; target: string; item: string }
  | { type: 'repair'; target: string; item: string }
  | { type: 'give'; target: string; item: string }
  | { type: 'visit'; location: string }
  | { type: 'ring_bell'; target: string }
  | { type: 'place_in_basket'; target: string; item?: string };

export interface QuestEvent {
  kind: 'progress' | 'quest_completed' | 'quest_started' | 'reward_granted' | 'chapter_completed' | 'side_quest_completed';
  questId?: string;
  quest?: QuestDef;
  sideQuest?: SideQuestDef;
  reward?: QuestReward;
  chapterId?: number;
}

export function getActiveTasks(quest: QuestDef | undefined): ObjectiveTask[] {
  if (!quest?.objective) return [];
  if (quest.objective.type === 'multi') return quest.objective.tasks ?? [];
  return [quest.objective as ObjectiveTask];
}

export function getSideQuestTasks(sq: SideQuestDef | undefined): ObjectiveTask[] {
  if (!sq?.objective) return [];
  if (sq.objective.type === 'multi') return sq.objective.tasks ?? [];
  return [sq.objective as ObjectiveTask];
}

export function getTaskProgress(state: GameState, questId: string, taskIndex: number): number {
  return state.questProgress[questId]?.[taskIndex] ?? 0;
}

export function getTaskTargetCount(task: ObjectiveTask): number {
  return task.count ?? 1;
}

function taskMatches(task: ObjectiveTask, action: GameAction): boolean {
  if (task.type !== action.type) return false;
  switch (task.type) {
    case 'talk':
      return action.type === 'talk' && task.target === action.target;
    case 'clear_weed':
      return action.type === 'clear_weed';
    case 'collect':
      return action.type === 'collect' && task.item === action.item;
    case 'craft':
      return action.type === 'craft' && task.recipe === action.recipe;
    case 'place':
      return action.type === 'place' && task.target === action.target && (!task.item || task.item === action.item);
    case 'plant':
      return action.type === 'plant' && (!task.item || task.item === action.item);
    case 'fill_can':
      return action.type === 'fill_can' && (!task.location || task.location === action.location);
    case 'water':
      return action.type === 'water' && (!task.item || task.item === action.item);
    case 'harvest':
      return action.type === 'harvest' && (!task.item || task.item === action.item);
    case 'feed':
      return action.type === 'feed' && task.target === action.target && task.item === action.item;
    case 'repair':
      return action.type === 'repair' && task.target === action.target && (!task.item || task.item === action.item);
    case 'give':
      return action.type === 'give' && task.target === action.target && task.item === action.item;
    case 'visit':
      return action.type === 'visit' && task.location === action.location;
    case 'ring_bell':
      return action.type === 'ring_bell' && task.target === action.target;
    case 'place_in_basket':
      return action.type === 'place_in_basket' && task.target === action.target;
    default:
      return false;
  }
}

export function applyQuestReward(state: GameState, reward: QuestReward | undefined): void {
  if (!reward) return;
  if (reward.item) addItem(state, reward.item, reward.count ?? 1);
  if (reward.unlock_locations) {
    for (const loc of reward.unlock_locations) {
      if (!state.unlockedLocations.includes(loc)) state.unlockedLocations.push(loc);
    }
  }
  if (reward.unlock_side_quests) {
    for (const sq of reward.unlock_side_quests) {
      if (!state.unlockedSideQuests.includes(sq)) state.unlockedSideQuests.push(sq);
    }
  }
  if (reward.spawn === 'butterflies') state.worldFlags.butterfliesSpawned = true;
  if (reward.spawn === 'blaue_singvoegel') state.worldFlags.sideQuestFlags.songbirdsSpawned = true;
  if (reward.animation === 'quaki_sails') state.worldFlags.sideQuestFlags.quakiSails = true;
  if (reward.transform === 'zauberbaum_blooms') state.worldFlags.zauberbaumState = 'blooming';
  if (reward.upgrade && !state.tools.upgrades.includes(reward.upgrade)) {
    state.tools.upgrades.push(reward.upgrade);
  }
  if (reward.unlock === 'endless_mode') state.worldFlags.endlessMode = true;
  if (reward.effect === 'confetti_and_party_music') state.worldFlags.festivalCelebrated = true;
  if (reward.character_variant) {
    state.worldFlags.characterVariants[reward.character_variant.character] = reward.character_variant.variant;
  }
  if (reward.deco) addItem(state, reward.deco, 1);
  const raw = reward as unknown as { unlock_character?: string };
  if (raw.unlock_character && !state.worldFlags.unlockedCharacters.includes(raw.unlock_character)) {
    state.worldFlags.unlockedCharacters.push(raw.unlock_character);
  }
}

export function autoPrepareForQuest(state: GameState, quest: QuestDef): void {
  if (quest.id === 'c1_q4') {
    if (!state.unlockedSeeds.includes('carrot')) state.unlockedSeeds.push('carrot');
    state.selectedHotbarItem = 'seed_carrot';
  } else if (quest.id === 'c1_q5') {
    state.selectedHotbarItem = 'watering_can';
  } else if (quest.id === 'c1_q7') {
    if (!state.unlockedSeeds.includes('wheat')) state.unlockedSeeds.push('wheat');
    state.selectedHotbarItem = 'seed_wheat';
  } else if (quest.id === 'c2_q8') {
    if (!state.unlockedSeeds.includes('strawberry')) state.unlockedSeeds.push('strawberry');
    state.selectedHotbarItem = 'seed_strawberry';
  } else if (quest.id === 'c4_q7') {
    if (!state.unlockedSeeds.includes('sunflower')) state.unlockedSeeds.push('sunflower');
    state.selectedHotbarItem = 'seed_sunflower';
  } else if (quest.id === 'c5_q5') {
    if (!state.unlockedSeeds.includes('pumpkin')) state.unlockedSeeds.push('pumpkin');
    state.selectedHotbarItem = 'seed_pumpkin';
  }
}

export function initializeQuestProgress(state: GameState, quest: QuestDef): void {
  const tasks = getActiveTasks(quest);
  if (!state.questProgress[quest.id] || state.questProgress[quest.id].length !== tasks.length) {
    state.questProgress[quest.id] = tasks.map(() => 0);
  }
  autoPrepareForQuest(state, quest);
}

function syncPreOwnedCollects(state: GameState, quest: QuestDef): void {
  const tasks = getActiveTasks(quest);
  const progress = state.questProgress[quest.id];
  if (!progress) return;
  tasks.forEach((task, idx) => {
    if (task.type === 'collect' && task.item) {
      const owned = getItemCount(state, task.item);
      if (owned > progress[idx]) {
        progress[idx] = Math.min(getTaskTargetCount(task), owned);
      }
    }
  });
}

export function completeActiveQuest(state: GameState): QuestEvent[] {
  const events: QuestEvent[] = [];
  const info = getQuestInfo(state.activeQuestId);
  if (!info) return events;

  const { quest, chapterId } = info;
  if (!state.completedQuests.includes(quest.id)) {
    state.completedQuests.push(quest.id);
  }

  if (quest.reward) {
    applyQuestReward(state, quest.reward);
    events.push({ kind: 'reward_granted', questId: quest.id, reward: quest.reward });
  }

  events.push({ kind: 'quest_completed', questId: quest.id, quest, chapterId });

  const nextInfo = getNextQuestInfo(quest.id);
  if (!nextInfo) {
    if (chapterId === 5) state.worldFlags.chapter5Complete = true;
    state.activeQuestId = null;
    events.push({ kind: 'chapter_completed', chapterId });
    return events;
  }

  if (nextInfo.chapterId !== chapterId) {
    if (chapterId === 1) state.worldFlags.chapter1Complete = true;
    if (chapterId === 2) state.worldFlags.chapter2Complete = true;
    if (chapterId === 3) state.worldFlags.chapter3Complete = true;
    if (chapterId === 4) state.worldFlags.chapter4Complete = true;
    state.currentChapter = nextInfo.chapterId;
    events.push({ kind: 'chapter_completed', chapterId });
  }

  state.activeQuestId = nextInfo.quest.id;
  initializeQuestProgress(state, nextInfo.quest);
  syncPreOwnedCollects(state, nextInfo.quest);
  events.push({
    kind: 'quest_started',
    questId: nextInfo.quest.id,
    quest: nextInfo.quest,
    chapterId: nextInfo.chapterId,
  });
  return events;
}

export function isActiveQuestComplete(state: GameState): boolean {
  const info = getQuestInfo(state.activeQuestId);
  if (!info) return false;
  const tasks = getActiveTasks(info.quest);
  if (tasks.length === 0) return false;
  const progress = state.questProgress[info.quest.id] ?? [];
  return tasks.every((task, idx) => (progress[idx] ?? 0) >= getTaskTargetCount(task));
}

export function isDialogueOnlyQuest(quest: QuestDef | undefined): boolean {
  return Boolean(quest && !quest.objective);
}

/**
 * Shortest-path next hop between any two unlocked locations using story.json connections!
 */
export function getNextHopLocation(state: GameState, from: string, to: string): string | null {
  if (from === to) return null;
  const allowed = new Set(state.unlockedLocations);
  allowed.add(from);
  allowed.add(to); // allow pointing to border even for bridge-repair transition
  const queue: Array<{ loc: string; firstHop: string | null }> = [{ loc: from, firstHop: null }];
  const visited = new Set<string>([from]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const def = story.locations[cur.loc];
    if (!def) continue;
    for (const next of def.connections) {
      if (!allowed.has(next) || visited.has(next)) continue;
      const hop = cur.firstHop ?? next;
      if (next === to) return hop;
      visited.add(next);
      queue.push({ loc: next, firstHop: hop });
    }
  }
  return null;
}

export interface ResolvedQuestTarget {
  location: string;
  targetKind:
    | 'prop'
    | 'weed'
    | 'pickup'
    | 'plot_empty'
    | 'plot_dry'
    | 'plot_ripe'
    | 'wheat_field'
    | 'apple_tree';
  targetId?: string;
  item?: string;
  hintToast?: string;
  suggestedHotbar?: string;
}

function resolveGardenCropTarget(state: GameState, crop: string): ResolvedQuestTarget {
  const ripe = state.gardenPlots.find((p) => p.cropId === crop && p.stage >= 3);
  if (ripe) return { location: 'gemuesegarten', targetKind: 'plot_ripe', item: crop };
  const dry = state.gardenPlots.find((p) => p.cropId === crop && !p.watered);
  if (dry) {
    if (state.wateringCanCharges <= 0) {
      return {
        location: 'gemuesegarten',
        targetKind: 'prop',
        targetId: 'wasserfass',
        suggestedHotbar: 'watering_can',
      };
    }
    return {
      location: 'gemuesegarten',
      targetKind: 'plot_dry',
      item: crop,
      suggestedHotbar: 'watering_can',
    };
  }
  const growing = state.gardenPlots.find((p) => p.cropId === crop && p.watered && p.stage < 3);
  if (growing) return { location: 'gemuesegarten', targetKind: 'plot_ripe', item: crop };
  const emptyPlot = state.gardenPlots.find((p) => !p.cropId);
  return {
    location: 'gemuesegarten',
    targetKind: 'plot_empty',
    item: crop,
    suggestedHotbar: emptyPlot && !emptyPlot.tilled ? 'hoe' : `seed_${crop}`,
  };
}

function pickPickupLocation(state: GameState, item: string | undefined): string {
  if (item === 'sparkle_pebble') return 'waldteich';
  if (item === 'pond_water') return 'waldteich';
  if (item === 'apple') {
    return state.unlockedLocations.includes('kornfeld_apfelwiese') ? 'kornfeld_apfelwiese' : 'gemuesegarten';
  }
  if (item === 'meadow_flower') {
    return state.unlockedLocations.includes('blumenhuegel') ? 'blumenhuegel' : 'tierwiese';
  }
  if (item === 'wild_berry' || item === 'mushroom') return 'beerenpfad';
  if (item === 'honey') return 'blumenhuegel';
  if (
    state.currentLocation === 'holzwerkstatt' ||
    state.currentLocation === 'hofmitte' ||
    state.currentLocation === 'gemuesegarten'
  ) {
    return state.currentLocation;
  }
  return state.unlockedLocations.includes('holzwerkstatt') ? 'holzwerkstatt' : 'gemuesegarten';
}

function craftingLocationForRecipe(state: GameState, recipeId: string | undefined): { loc: string; station: string } {
  if (!recipeId) return { loc: 'hofmitte', station: 'hof_werkzeugkiste' };
  const info = getRecipeInfo(recipeId);
  if (!info) return { loc: 'hofmitte', station: 'hof_werkzeugkiste' };
  // Early-access wood board & path can be crafted right at hof_werkzeugkiste OR brumms_werkbank!
  if ((recipeId === 'holzbrett' || recipeId === 'gartenweg') && state.currentChapter === 1) {
    return { loc: 'hofmitte', station: 'hof_werkzeugkiste' };
  }
  if (info.stationId === 'brumms_werkbank') {
    return state.unlockedLocations.includes('innen_werkstatt')
      ? { loc: 'innen_werkstatt', station: 'brumms_werkbank' }
      : { loc: 'hofmitte', station: 'hof_werkzeugkiste' };
  }
  if (info.stationId === 'fridas_muehle') {
    return { loc: 'muehle_backkueche', station: 'fridas_muehle' };
  }
  if (info.stationId === 'fridas_backkueche') {
    return { loc: 'innen_backstube', station: 'fridas_backkueche' };
  }
  if (info.stationId === 'lottas_basteltisch') {
    return { loc: 'blumenhuegel', station: 'lottas_basteltisch' };
  }
  return { loc: 'hofmitte', station: 'hof_werkzeugkiste' };
}

/**
 * Resolves the exact next incomplete subtask target (including its true location),
 * across ALL Chapters 1–5!
 */
export function resolveActiveQuestTarget(state: GameState): ResolvedQuestTarget | null {
  const info = getQuestInfo(state.activeQuestId);
  if (!info) return null;
  const quest = info.quest;
  const tasks = getActiveTasks(quest);

  if (tasks.length === 0) {
    return {
      location: quest.location,
      targetKind: 'prop',
      targetId: quest.highlight_target || quest.speaker,
    };
  }

  const progress = state.questProgress[quest.id] ?? [];
  const nextIdx = tasks.findIndex((t, idx) => (progress[idx] ?? 0) < getTaskTargetCount(t));
  if (nextIdx === -1) return null;
  const task = tasks[nextIdx];

  switch (task.type) {
    case 'talk':
      return { location: quest.location, targetKind: 'prop', targetId: task.target };
    case 'clear_weed':
      return { location: 'gemuesegarten', targetKind: 'weed' };
    case 'collect': {
      if (task.item === 'apple') {
        const loc = pickPickupLocation(state, 'apple');
        return { location: loc, targetKind: 'apple_tree', targetId: loc === 'kornfeld_apfelwiese' ? 'apfelbaum_1' : 'rand_apfelbaum' };
      }
      if (task.item === 'pond_water') {
        return { location: 'waldteich', targetKind: 'prop', targetId: 'wassersteg' };
      }
      if (task.item === 'wild_berry') {
        return { location: 'beerenpfad', targetKind: 'prop', targetId: 'berry_bush_1', item: 'wild_berry' };
      }
      if (task.item === 'honey') {
        return { location: 'blumenhuegel', targetKind: 'prop', targetId: 'bienenstock', item: 'honey' };
      }
      if (task.item === 'mushroom') {
        return { location: 'beerenpfad', targetKind: 'pickup', item: 'mushroom' };
      }
      return { location: pickPickupLocation(state, task.item), targetKind: 'pickup', item: task.item };
    }
    case 'craft': {
      // Helpful prerequisite checks so 5-year-old Levi never feels stuck!
      if (task.recipe === 'karotten_muffin') {
        if (getItemCount(state, 'egg') < 1) {
          return { location: 'innen_tierstall', targetKind: 'prop', targetId: 'heunest_mila' };
        }
        if (getItemCount(state, 'carrot') < 1) {
          return resolveGardenCropTarget(state, 'carrot');
        }
        if (getItemCount(state, 'mehl') < 1) {
          return { location: 'muehle_backkueche', targetKind: 'prop', targetId: 'fridas_muehle' };
        }
      }
      if (task.recipe === 'futterkrippe' && getItemCount(state, 'wheat') < 2) {
        return state.unlockedLocations.includes('kornfeld_apfelwiese')
          ? { location: 'kornfeld_apfelwiese', targetKind: 'wheat_field' }
          : resolveGardenCropTarget(state, 'wheat');
      }
      if (task.recipe === 'blumenkranz' && getItemCount(state, 'meadow_flower') < 3) {
        return { location: pickPickupLocation(state, 'meadow_flower'), targetKind: 'pickup', item: 'meadow_flower' };
      }
      if (task.recipe === 'beerenmarmelade') {
        if (getItemCount(state, 'wild_berry') < 2) {
          return { location: 'beerenpfad', targetKind: 'prop', targetId: 'berry_bush_1', item: 'wild_berry' };
        }
        if (getItemCount(state, 'honey') < 1) {
          return { location: 'blumenhuegel', targetKind: 'prop', targetId: 'bienenstock', item: 'honey' };
        }
      }
      if (task.recipe === 'gluecks_blueten_trank') {
        if (getItemCount(state, 'sunflower') < 1) return resolveGardenCropTarget(state, 'sunflower');
        if (getItemCount(state, 'pond_water') < 1) {
          return { location: 'waldteich', targetKind: 'prop', targetId: 'wassersteg' };
        }
        if (getItemCount(state, 'honey') < 1) {
          return { location: 'blumenhuegel', targetKind: 'prop', targetId: 'bienenstock', item: 'honey' };
        }
      }
      if (task.recipe === 'wimpelkette') {
        if (getItemCount(state, 'wool') < 2) {
          return { location: 'innen_tierstall', targetKind: 'prop', targetId: 'strohecke_lotta' };
        }
        if (getItemCount(state, 'meadow_flower') < 2) {
          return { location: pickPickupLocation(state, 'meadow_flower'), targetKind: 'pickup', item: 'meadow_flower' };
        }
      }
      if (task.recipe === 'holzlaterne') {
        if (getItemCount(state, 'holzbrett') < 2) {
          return { location: 'innen_werkstatt', targetKind: 'prop', targetId: 'brumms_werkbank' };
        }
        if (getItemCount(state, 'sunflower') < 1) return resolveGardenCropTarget(state, 'sunflower');
      }
      if (task.recipe === 'gartenbank') {
        if (getItemCount(state, 'holzbrett') < 3) {
          return { location: 'innen_werkstatt', targetKind: 'prop', targetId: 'brumms_werkbank' };
        }
        if (getItemCount(state, 'wool') < 1) {
          return { location: 'innen_tierstall', targetKind: 'prop', targetId: 'strohecke_lotta' };
        }
      }
      if (task.recipe === 'fest_kuerbissuppe') {
        if (getItemCount(state, 'pumpkin') < 1) return resolveGardenCropTarget(state, 'pumpkin');
        if (getItemCount(state, 'carrot') < 1) return resolveGardenCropTarget(state, 'carrot');
        if (getItemCount(state, 'pond_water') < 1) {
          return { location: 'waldteich', targetKind: 'prop', targetId: 'wassersteg' };
        }
      }
      if (task.recipe === 'honig_apfel_kuchen') {
        if (getItemCount(state, 'apple') < 1) {
          return { location: 'kornfeld_apfelwiese', targetKind: 'apple_tree', targetId: 'apfelbaum_1' };
        }
        if (getItemCount(state, 'mehl') < 1) {
          return { location: 'muehle_backkueche', targetKind: 'prop', targetId: 'fridas_muehle' };
        }
        if (getItemCount(state, 'honey') < 1) {
          return { location: 'blumenhuegel', targetKind: 'prop', targetId: 'bienenstock', item: 'honey' };
        }
        if (getItemCount(state, 'egg') < 1) {
          return { location: 'innen_tierstall', targetKind: 'prop', targetId: 'heunest_mila' };
        }
      }
      const { loc, station } = craftingLocationForRecipe(state, task.recipe);
      return { location: loc, targetKind: 'prop', targetId: station };
    }
    case 'place': {
      if (task.target === 'gartenstufe') {
        return {
          location: 'gemuesegarten',
          targetKind: 'prop',
          targetId: 'gartenstufe',
          item: task.item,
          hintToast: 'Super! Jetzt ab zur Gartenstufe im Gemüsegarten!',
        };
      }
      if (task.target === 'garden_path_spot') {
        return {
          location: 'gemuesegarten',
          targetKind: 'prop',
          targetId: 'garden_path_spot',
          item: task.item,
          hintToast: 'Super! Leg den Gartenweg im Gemüsegarten!',
        };
      }
      if (task.target === 'futterkrippe_spot') {
        return {
          location: 'tierwiese',
          targetKind: 'prop',
          targetId: 'futterkrippe_spot',
          item: task.item,
          hintToast: 'Super! Stell die Futterkrippe auf die Tierwiese!',
        };
      }
      if (task.target === 'wimpel_spot') {
        return {
          location: 'picknickwiese',
          targetKind: 'prop',
          targetId: 'wimpel_spot',
          item: task.item,
          hintToast: 'Toll! Häng die Wimpelkette auf der Picknickwiese auf!',
        };
      }
      if (task.target === 'laterne_spot') {
        return {
          location: 'picknickwiese',
          targetKind: 'prop',
          targetId: 'laterne_spot',
          item: task.item,
          hintToast: 'Super! Stell die Holzlaterne auf die Picknickwiese!',
        };
      }
      if (task.target === 'bank_spot') {
        return {
          location: 'picknickwiese',
          targetKind: 'prop',
          targetId: 'bank_spot',
          item: task.item,
          hintToast: 'Prima! Stell die Gartenbank auf die Picknickwiese!',
        };
      }
      if (task.target === 'festtafel') {
        return {
          location: 'picknickwiese',
          targetKind: 'prop',
          targetId: 'festtafel',
          item: task.item,
          hintToast: 'Lecker! Stell das Festessen auf die lange Festtafel!',
        };
      }
      return { location: quest.location, targetKind: 'prop', targetId: task.target, item: task.item };
    }
    case 'repair': {
      if (task.target === 'broken_fence') {
        const nextGap = state.worldFlags.repairedTargets.includes('broken_fence_1')
          ? 'broken_fence_2'
          : 'broken_fence_1';
        return {
          location: 'tierwiese',
          targetKind: 'prop',
          targetId: nextGap,
          item: task.item,
          hintToast: 'Super! Jetzt die Zaunlücken auf der Tierwiese reparieren!',
        };
      }
      if (task.target === 'broken_bridge') {
        return {
          location: 'holzwerkstatt',
          targetKind: 'prop',
          targetId: 'broken_bridge',
          item: task.item,
          hintToast: 'Super! Jetzt die Brücke zum Waldteich reparieren!',
        };
      }
      return { location: quest.location, targetKind: 'prop', targetId: task.target, item: task.item };
    }
    case 'feed':
    case 'give': {
      if (task.item && getItemCount(state, task.item) < (task.count ?? 1)) {
        if (task.item === 'carrot' || task.item === 'strawberry') {
          return resolveGardenCropTarget(state, task.item);
        }
      }
      return { location: quest.location, targetKind: 'prop', targetId: task.target, item: task.item };
    }
    case 'plant': {
      const crop = task.item ?? 'carrot';
      const emptyPlot = state.gardenPlots.find((p) => !p.cropId);
      return {
        location: 'gemuesegarten',
        targetKind: 'plot_empty',
        item: crop,
        suggestedHotbar: emptyPlot && !emptyPlot.tilled ? 'hoe' : `seed_${crop}`,
      };
    }
    case 'fill_can':
      return {
        location: 'gemuesegarten',
        targetKind: 'prop',
        targetId: 'wasserfass',
        suggestedHotbar: 'watering_can',
      };
    case 'water':
      if (state.wateringCanCharges <= 0) {
        return {
          location: 'gemuesegarten',
          targetKind: 'prop',
          targetId: 'wasserfass',
          suggestedHotbar: 'watering_can',
        };
      }
      return {
        location: 'gemuesegarten',
        targetKind: 'plot_dry',
        item: task.item,
        suggestedHotbar: 'watering_can',
      };
    case 'harvest':
      if (task.item === 'wheat' && quest.location === 'kornfeld_apfelwiese') {
        return { location: 'kornfeld_apfelwiese', targetKind: 'wheat_field', item: 'wheat' };
      }
      return resolveGardenCropTarget(state, task.item ?? 'carrot');
    case 'visit':
      return {
        location: task.location ?? quest.location,
        targetKind: 'prop',
        targetId: quest.highlight_target || 'festtafel',
      };
    case 'ring_bell':
      return {
        location: 'picknickwiese',
        targetKind: 'prop',
        targetId: 'party_bell',
      };
    default:
      return { location: quest.location, targetKind: 'prop', targetId: quest.highlight_target };
  }
}

export interface ActiveQuestStepSummary {
  label: string;
  icon: string;
  targetLocation: string;
  targetLocationName: string;
  isOtherLocation: boolean;
  suggestedHotbar?: string;
}

const SPEAKER_NAMES: Record<string, string> = {
  bibo: 'Bibo',
  mila: 'Mila',
  lotta: 'Lotta',
  brumm: 'Brumm',
  frida: 'Frida',
  quaki: 'Quaki',
  pip: 'Pip',
  zauberbaum: 'Zauberbaum',
};

const STATION_LABELS: Record<string, string> = {
  hof_werkzeugkiste: 'Werkzeugkiste',
  brumms_werkbank: 'Brumms Werkbank',
  fridas_muehle: 'Fridas Mühle',
  fridas_backkueche: 'Backofen',
  lottas_basteltisch: 'Basteltisch',
};

/**
 * Produces a concise, kid-friendly one-line step summary & icon for the HUD.
 */
export function describeActiveQuestStep(state: GameState): ActiveQuestStepSummary | null {
  const info = getQuestInfo(state.activeQuestId);
  const resolved = resolveActiveQuestTarget(state);
  if (!info || !resolved) return null;

  const locName = story.locations[resolved.location]?.name ?? resolved.location;
  const isOtherLocation = resolved.location !== state.currentLocation;

  let label = info.chapterTitle;
  let icon = info.quest.icon || 'star';

  if (resolved.targetKind === 'weed') {
    label = 'Unkraut zupfen';
    icon = 'weed';
  } else if (resolved.targetKind === 'pickup') {
    label = `${getItemName(resolved.item ?? 'wood')} sammeln`;
    icon = resolved.item ?? 'wood';
  } else if (resolved.targetKind === 'plot_empty') {
    if (resolved.suggestedHotbar === 'hoe') {
      label = 'Beet lockern (Hacke)';
      icon = 'hoe';
    } else {
      const crop = resolved.item ?? 'carrot';
      label = `${getItemName(`seed_${crop}`)} säen`;
      icon = `seed_${crop}`;
    }
  } else if (resolved.targetKind === 'plot_dry') {
    label = 'Beete gießen';
    icon = 'watering_can';
  } else if (resolved.targetKind === 'plot_ripe') {
    const crop = resolved.item ?? 'carrot';
    const hasRipe = state.gardenPlots.some((p) => p.cropId === crop && p.stage >= 3);
    label = hasRipe ? `${getItemName(crop)} ernten` : `${getItemName(crop)} wächst…`;
    icon = crop;
  } else if (resolved.targetKind === 'wheat_field') {
    label = 'Weizen ernten';
    icon = 'wheat';
  } else if (resolved.targetKind === 'apple_tree') {
    label = 'Apfelbaum schütteln';
    icon = 'apple';
  } else if (resolved.targetId === 'wasserfass') {
    label = 'Gießkanne füllen';
    icon = 'watering_can_full';
  } else if (resolved.targetId === 'wassersteg') {
    label = 'Teichwasser holen';
    icon = 'pond_water';
  } else if (resolved.targetId === 'bienenstock') {
    label = 'Honig sammeln';
    icon = 'honey';
  } else if (resolved.targetId === 'berry_bush_1') {
    label = 'Waldbeeren pflücken';
    icon = 'wild_berry';
  } else if (resolved.targetId === 'heunest_mila') {
    label = 'Ei aus Heunest holen';
    icon = 'egg';
  } else if (resolved.targetId === 'strohecke_lotta') {
    label = 'Wolle holen';
    icon = 'wool';
  } else if (resolved.targetId === 'party_bell') {
    label = 'Festglocke läuten';
    icon = 'bell';
  } else if (resolved.targetId === 'broken_bridge') {
    label = 'Brücke reparieren';
    icon = 'hammer';
  } else if (resolved.targetId?.startsWith('broken_fence')) {
    label = 'Zaunlücke reparieren';
    icon = 'hammer';
  } else if (resolved.targetId && STATION_LABELS[resolved.targetId]) {
    label = `An ${STATION_LABELS[resolved.targetId]} basteln`;
    icon = 'hammer';
  } else if (resolved.targetId && SPEAKER_NAMES[resolved.targetId]) {
    label = `Mit ${SPEAKER_NAMES[resolved.targetId]} sprechen`;
    icon = `portrait_${resolved.targetId}`;
  } else if (resolved.item) {
    label = `${getItemName(resolved.item)} anbringen`;
    icon = resolved.item;
  }

  return {
    label,
    icon,
    targetLocation: resolved.location,
    targetLocationName: locName,
    isOtherLocation,
    suggestedHotbar: resolved.suggestedHotbar,
  };
}

/**
 * Advances active main quest AND checks unlocked side quests (sq1..sq4).
 */
export function emitAction(state: GameState, action: GameAction): QuestEvent[] {
  const events: QuestEvent[] = [];

  // 1. Main quest
  const info = getQuestInfo(state.activeQuestId);
  if (info) {
    const { quest } = info;
    const tasks = getActiveTasks(quest);
    if (tasks.length > 0) {
      initializeQuestProgress(state, quest);
      const progress = state.questProgress[quest.id];
      let updated = false;
      const delta = action.type === 'collect' || action.type === 'craft' ? action.count ?? 1 : 1;

      tasks.forEach((task, idx) => {
        const target = getTaskTargetCount(task);
        if (progress[idx] >= target) return;
        if (taskMatches(task, action)) {
          progress[idx] = Math.min(target, progress[idx] + delta);
          updated = true;
        }
      });

      if (updated) {
        events.push({ kind: 'progress', questId: quest.id, quest });
        if (isActiveQuestComplete(state)) {
          events.push(...completeActiveQuest(state));
        }
      }
    }
  }

  // 2. Side quests (all unlocked incomplete side quests)
  events.push(...emitSideQuestAction(state, action));
  return events;
}

export function emitSideQuestAction(state: GameState, action: GameAction): QuestEvent[] {
  const events: QuestEvent[] = [];
  for (const sid of state.unlockedSideQuests) {
    if (state.completedSideQuests.includes(sid)) continue;
    const sq = getSideQuest(sid);
    if (!sq) continue;
    const tasks = getSideQuestTasks(sq);
    if (!state.sideQuestProgress[sid] || state.sideQuestProgress[sid].length !== tasks.length) {
      state.sideQuestProgress[sid] = tasks.map(() => 0);
    }
    const progress = state.sideQuestProgress[sid];
    let updated = false;
    const delta = action.type === 'collect' || action.type === 'craft' ? action.count ?? 1 : 1;

    tasks.forEach((task, idx) => {
      if (progress[idx] >= getTaskTargetCount(task)) return;
      if (taskMatches(task, action)) {
        progress[idx] = Math.min(getTaskTargetCount(task), progress[idx] + delta);
        updated = true;
      }
    });

    if (updated && tasks.every((t, idx) => progress[idx] >= getTaskTargetCount(t))) {
      state.completedSideQuests.push(sid);
      applyQuestReward(state, sq.reward);
      if (sid === 'sq2') state.worldFlags.sideQuestFlags.birdhousePlaced = true;
      if (sid === 'sq4') state.worldFlags.sideQuestFlags.scarecrowPlaced = true;
      events.push({ kind: 'side_quest_completed', sideQuest: sq });
    }
  }
  return events;
}

export function canCompleteBasketSideQuest(state: GameState, sqId: string): boolean {
  const sq = getSideQuest(sqId);
  if (!sq || sq.objective.type !== 'place_in_basket' || !sq.objective.items) return false;
  return sq.objective.items.every((req) => getItemCount(state, req.item) >= req.count);
}

export function consumeRepairItem(state: GameState, itemId: string, usesPerItem = 1): boolean {
  const remaining = state.worldFlags.itemUsesRemaining[itemId] ?? 0;
  if (remaining > 0) {
    state.worldFlags.itemUsesRemaining[itemId] = remaining - 1;
    return true;
  }
  if (getItemCount(state, itemId) <= 0) return false;
  removeItem(state, itemId, 1);
  if (usesPerItem > 1) {
    state.worldFlags.itemUsesRemaining[itemId] = usesPerItem - 1;
  }
  return true;
}

export function canCraftRecipe(state: GameState, recipeId: string): boolean {
  const info = getRecipeInfo(recipeId);
  if (!info) return false;
  return info.recipe.inputs.every((inp) => getItemCount(state, inp.item) >= inp.count);
}

export function craftRecipe(state: GameState, recipeId: string): { ok: boolean; events: QuestEvent[] } {
  const info = getRecipeInfo(recipeId);
  if (!info || !canCraftRecipe(state, recipeId)) {
    return { ok: false, events: [] };
  }
  for (const inp of info.recipe.inputs) {
    removeItem(state, inp.item, inp.count);
  }
  addItem(state, info.recipe.output.item, info.recipe.output.count);
  const events = emitAction(state, {
    type: 'craft',
    recipe: recipeId,
    count: info.recipe.output.count,
  });
  return { ok: true, events };
}
