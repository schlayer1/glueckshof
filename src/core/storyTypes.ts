export interface StoryMeta {
  title: string;
  version: string;
  target_age: number;
  language: string;
  audio_base_dir: string;
  audio_manifest: string;
  default_voice: string;
  design_rules: Record<string, boolean>;
}

export interface CharacterDef {
  name: string;
  species: string;
  role: string;
  visual: string;
  variants?: string[];
  has_voice: boolean;
  voice: string | null;
  rate: string;
  pitch: string;
}

export interface ItemDef {
  id: string;
  name: string;
  growth_stages?: number;
  respawn?: boolean;
  source?: string;
  interior_spot?: string;
  category?: string;
}

export interface ToolDef {
  id: string;
  name: string;
  upgrade_id?: string;
  upgrade_name?: string;
}

export interface ItemsCatalog {
  crops: ItemDef[];
  gatherables: ItemDef[];
  animal_products: ItemDef[];
  crafted: ItemDef[];
  tools_and_upgrades: ToolDef[];
  deco_rewards: string[];
  bonus_items?: ItemDef[];
}

export interface DoorDef {
  id: string;
  landmark: string;
  target_location: string;
  spawn_point: string;
  label: string;
}

export interface DecoSlotDef {
  id: string;
  accepted_items: string[];
}

export interface LocationDef {
  name: string;
  type: 'outdoor' | 'interior';
  parent_location: string | null;
  unlocked_at_start: boolean;
  unlock_chapter: number;
  description: string;
  landmarks: string[];
  furniture?: string[];
  interior_deco_slots?: DecoSlotDef[];
  doors: DoorDef[];
  connections: string[];
  intro_audio_id: string;
}

export interface RecipeInput {
  item: string;
  count: number;
}

export interface RecipeDef {
  id: string;
  name: string;
  output: { item: string; count: number };
  inputs: RecipeInput[];
  category: string;
  side_quest_id?: string;
  voice_text: string;
  audio: string;
}

export interface CraftingStationDef {
  name: string;
  location: string;
  outdoor_hub?: string;
  early_access_spot?: string;
  early_access_recipes?: string[];
  speaker: string;
  recipes: RecipeDef[];
}

export type ObjectiveTaskType =
  | 'talk'
  | 'clear_weed'
  | 'collect'
  | 'craft'
  | 'place'
  | 'plant'
  | 'fill_can'
  | 'water'
  | 'harvest'
  | 'feed'
  | 'repair'
  | 'give'
  | 'visit'
  | 'ring_bell'
  | 'place_in_basket';

export interface ObjectiveTask {
  type: ObjectiveTaskType;
  target?: string;
  item?: string;
  recipe?: string;
  location?: string;
  items?: Array<{ item: string; count: number }>;
  count?: number;
  uses_per_item?: number;
}

export interface ObjectiveDef extends Omit<ObjectiveTask, 'type'> {
  type: ObjectiveTaskType | 'multi';
  tasks?: ObjectiveTask[];
}

export interface QuestReward {
  item?: string;
  count?: number;
  unlock_locations?: string[];
  unlock_side_quests?: string[];
  spawn?: string;
  upgrade?: string;
  transform?: string;
  effect?: string;
  unlock?: string;
  deco?: string;
  ambient_sound?: string;
  animation?: string;
  character_variant?: { character: string; variant: string };
}

export interface QuestDef {
  id: string;
  trigger: string;
  speaker: string;
  location: string;
  icon: string;
  highlight_target?: string;
  objective?: ObjectiveDef;
  reward?: QuestReward;
  text: string;
  audio: string;
  hint_text?: string;
  hint_audio?: string;
}

export interface ChapterDef {
  chapter_id: number;
  title: string;
  summary: string;
  quests: QuestDef[];
}

export interface SideQuestDef {
  id: string;
  title: string;
  available_from_chapter: number;
  giver: string;
  location: string;
  icon: string;
  highlight_target?: string;
  objective: ObjectiveDef;
  reward?: QuestReward;
  start_text: string;
  audio: string;
  hint_text?: string;
  hint_audio?: string;
  complete_text?: string;
  complete_audio?: string;
}

export interface LocationIntroDef {
  id: string;
  speaker: string;
  location: string;
  text: string;
  audio: string;
}

export interface AmbientLineDef {
  id: string;
  trigger: string;
  speaker: string;
  text: string;
  audio: string;
}

export interface StoryData {
  meta: StoryMeta;
  characters: Record<string, CharacterDef>;
  items: ItemsCatalog;
  locations: Record<string, LocationDef>;
  crafting_stations: Record<string, CraftingStationDef>;
  chapters: ChapterDef[];
  side_quests: SideQuestDef[];
  location_intros: LocationIntroDef[];
  ambient_lines: AmbientLineDef[];
}

export interface FlatQuestInfo {
  quest: QuestDef;
  chapterId: number;
  chapterTitle: string;
  indexInChapter: number;
  globalIndex: number;
}
