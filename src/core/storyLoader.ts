import rawStory from '../../story.json';
import { EXTRA_ITEM_NAMES } from './economy';
import type {
  AmbientLineDef,
  CraftingStationDef,
  FlatQuestInfo,
  LocationIntroDef,
  RecipeDef,
  SideQuestDef,
  StoryData,
} from './storyTypes';

export const story: StoryData = rawStory as unknown as StoryData;

const questIndex = new Map<string, FlatQuestInfo>();
const flatQuests: FlatQuestInfo[] = [];

story.chapters.forEach((chapter) => {
  chapter.quests.forEach((quest, idx) => {
    const info: FlatQuestInfo = {
      quest,
      chapterId: chapter.chapter_id,
      chapterTitle: chapter.title,
      indexInChapter: idx,
      globalIndex: flatQuests.length,
    };
    questIndex.set(quest.id, info);
    flatQuests.push(info);
  });
});

const recipeIndex = new Map<string, { stationId: string; recipe: RecipeDef }>();
Object.entries(story.crafting_stations).forEach(([stationId, station]) => {
  station.recipes.forEach((recipe) => {
    recipeIndex.set(recipe.id, { stationId, recipe });
  });
});

const itemNames = new Map<string, string>();
for (const c of story.items.crops) itemNames.set(c.id, c.name);
for (const g of story.items.gatherables) itemNames.set(g.id, g.name);
for (const a of story.items.animal_products) itemNames.set(a.id, a.name);
for (const cr of story.items.crafted) itemNames.set(cr.id, cr.name);
for (const b of story.items.bonus_items ?? []) itemNames.set(b.id, b.name);
for (const t of story.items.tools_and_upgrades) {
  itemNames.set(t.id, t.name);
  if (t.upgrade_id && t.upgrade_name) {
    itemNames.set(t.upgrade_id, t.upgrade_name);
  }
}
itemNames.set('seed_carrot', 'Karotten-Samen');
itemNames.set('seed_wheat', 'Weizen-Samen');
itemNames.set('seed_strawberry', 'Erdbeer-Samen');
itemNames.set('seed_sunflower', 'Sonnenblumen-Samen');
itemNames.set('seed_pumpkin', 'Kürbis-Samen');

const locationIntroByLoc = new Map<string, LocationIntroDef>();
story.location_intros.forEach((intro) => {
  locationIntroByLoc.set(intro.location, intro);
});

const sideQuestById = new Map<string, SideQuestDef>();
story.side_quests.forEach((sq) => sideQuestById.set(sq.id, sq));

export function getQuestInfo(id: string | null | undefined): FlatQuestInfo | undefined {
  if (!id) return undefined;
  return questIndex.get(id);
}

export function getNextQuestInfo(currentId: string): FlatQuestInfo | undefined {
  const info = questIndex.get(currentId);
  if (!info) return undefined;
  return flatQuests[info.globalIndex + 1];
}

export function getAllQuests(): FlatQuestInfo[] {
  return flatQuests;
}

export function getRecipeInfo(recipeId: string): { stationId: string; recipe: RecipeDef } | undefined {
  return recipeIndex.get(recipeId);
}

export function getEarlyAccessRecipes(): RecipeDef[] {
  const wb: CraftingStationDef | undefined = story.crafting_stations.brumms_werkbank;
  if (!wb || !wb.early_access_recipes) return [];
  return wb.early_access_recipes
    .map((id) => wb.recipes.find((r) => r.id === id))
    .filter((r): r is RecipeDef => Boolean(r));
}

export function getItemName(id: string): string {
  return itemNames.get(id) ?? EXTRA_ITEM_NAMES[id] ?? id;
}

export function getLocationIntro(locId: string): LocationIntroDef | undefined {
  return locationIntroByLoc.get(locId);
}

export function getSideQuest(id: string): SideQuestDef | undefined {
  return sideQuestById.get(id);
}

export function getAmbientLines(trigger: string): AmbientLineDef[] {
  return story.ambient_lines.filter((line) => line.trigger === trigger);
}

export function getAllItemIds(data: StoryData = story): Set<string> {
  const ids = new Set<string>();
  for (const cat of ['crops', 'gatherables', 'animal_products', 'crafted'] as const) {
    for (const item of data.items[cat]) ids.add(item.id);
  }
  for (const bonus of data.items.bonus_items ?? []) ids.add(bonus.id);
  for (const tool of data.items.tools_and_upgrades) {
    ids.add(tool.id);
    if (tool.upgrade_id) ids.add(tool.upgrade_id);
  }
  for (const deco of data.items.deco_rewards) ids.add(deco);
  return ids;
}

export function collectAllAudioPaths(data: StoryData = story): string[] {
  const paths: string[] = [];
  for (const ch of data.chapters) {
    for (const q of ch.quests) {
      if (q.text && q.audio) paths.push(q.audio);
      if (q.hint_text) paths.push(q.hint_audio || q.audio.replace('.mp3', '_hint.mp3'));
    }
  }
  for (const sq of data.side_quests) {
    if (sq.start_text && sq.audio) paths.push(sq.audio);
    if (sq.hint_text) paths.push(sq.hint_audio || sq.audio.replace('_start.mp3', '_hint.mp3'));
    if (sq.complete_text && sq.complete_audio) paths.push(sq.complete_audio);
  }
  for (const st of Object.values(data.crafting_stations)) {
    for (const r of st.recipes) {
      if (r.voice_text && r.audio) paths.push(r.audio);
    }
  }
  for (const loc of data.location_intros) {
    if (loc.text && loc.audio) paths.push(loc.audio);
  }
  for (const amb of data.ambient_lines) {
    if (amb.text && amb.audio) paths.push(amb.audio);
  }
  return paths;
}

export function validateStoryData(data: StoryData = story): string[] {
  const errors: string[] = [];
  const locs = data.locations;
  const locIds = new Set(Object.keys(locs));
  const charIds = new Set(Object.keys(data.characters));
  const itemIds = getAllItemIds(data);

  const landmarks = new Set<string>();
  const doorIds = new Set<string>();
  for (const [lid, loc] of Object.entries(locs)) {
    loc.landmarks.forEach((lm) => landmarks.add(lm));
    loc.interior_deco_slots?.forEach((s) => landmarks.add(s.id));
    loc.doors.forEach((d) => doorIds.add(d.id));

    for (const conn of loc.connections) {
      if (!locIds.has(conn)) {
        errors.push(`Unknown connection ${lid} -> ${conn}`);
      } else if (!locs[conn].connections.includes(lid)) {
        errors.push(`Asymmetric connection ${lid} -> ${conn}`);
      }
    }
    if (!data.location_intros.some((i) => i.id === loc.intro_audio_id)) {
      errors.push(`Missing location intro ${loc.intro_audio_id} for ${lid}`);
    }
    for (const d of loc.doors) {
      if (!locIds.has(d.target_location)) {
        errors.push(`Door ${d.id} targets unknown location ${d.target_location}`);
      }
    }
  }

  const recipeIds = new Set<string>();
  for (const [sid, st] of Object.entries(data.crafting_stations)) {
    if (!locIds.has(st.location)) errors.push(`Station ${sid} unknown location ${st.location}`);
    if (!charIds.has(st.speaker)) errors.push(`Station ${sid} unknown speaker ${st.speaker}`);
    for (const r of st.recipes) {
      recipeIds.add(r.id);
      if (!itemIds.has(r.output.item)) errors.push(`Recipe ${r.id} unknown output ${r.output.item}`);
      for (const inp of r.inputs) {
        if (!itemIds.has(inp.item)) errors.push(`Recipe ${r.id} unknown input ${inp.item}`);
      }
    }
  }

  const unlocked = new Set(
    Object.entries(locs)
      .filter(([, l]) => l.unlocked_at_start)
      .map(([id]) => id),
  );

  for (const ch of data.chapters) {
    for (const q of ch.quests) {
      if (!charIds.has(q.speaker)) errors.push(`Quest ${q.id} unknown speaker ${q.speaker}`);
      if (!unlocked.has(q.location)) errors.push(`Quest ${q.id} in locked location ${q.location}`);
      if (q.highlight_target && !charIds.has(q.highlight_target) && !landmarks.has(q.highlight_target) && !data.crafting_stations[q.highlight_target]) {
        errors.push(`Quest ${q.id} unknown highlight_target ${q.highlight_target}`);
      }
      if (q.objective) {
        const tasks = q.objective.type === 'multi' ? q.objective.tasks ?? [] : [q.objective];
        for (const t of tasks) {
          if (t.item && !itemIds.has(t.item)) errors.push(`Quest ${q.id} unknown item ${t.item}`);
          if (t.recipe && !recipeIds.has(t.recipe)) errors.push(`Quest ${q.id} unknown recipe ${t.recipe}`);
          if (t.target && !charIds.has(t.target) && !landmarks.has(t.target)) {
            errors.push(`Quest ${q.id} unknown target ${t.target}`);
          }
        }
      }
      for (const ul of q.reward?.unlock_locations ?? []) unlocked.add(ul);
    }
  }

  for (const sq of data.side_quests) {
    if (!charIds.has(sq.giver)) errors.push(`SideQuest ${sq.id} unknown giver ${sq.giver}`);
    if (sq.reward?.item && !itemIds.has(sq.reward.item)) {
      errors.push(`SideQuest ${sq.id} unknown reward item ${sq.reward.item}`);
    }
    if (sq.reward?.deco && !itemIds.has(sq.reward.deco)) {
      errors.push(`SideQuest ${sq.id} unknown reward deco ${sq.reward.deco}`);
    }
  }

  const audioPaths = collectAllAudioPaths(data);
  if (new Set(audioPaths).size !== audioPaths.length) {
    errors.push('Duplicate audio paths detected');
  }

  return errors;
}
