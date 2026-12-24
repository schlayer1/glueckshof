import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import {
  SAVE_STORAGE_KEY,
  createInitialState,
  deserializeState,
  serializeState,
  setNativeSaveHook,
  type GameState,
} from './gameState';
import { SEASON_META, getDayOfSeason, getSeasonFromDay } from './seasons';
import { story } from './storyLoader';

export type SaveSlotId = 1 | 2 | 3;
export const SAVE_SLOTS: SaveSlotId[] = [1, 2, 3];

const SAVE_DIR = 'glueckshof-saves';
const ACTIVE_SLOT_KEY = 'glueckshof_active_slot';
const slotStorageKey = (slot: SaveSlotId) => `glueckshof_save_slot_${slot}`;
const slotFilePath = (slot: SaveSlotId) => `${SAVE_DIR}/slot_${slot}.json`;
const ACTIVE_SLOT_FILE = `${SAVE_DIR}/active_slot.txt`;

export interface SaveSlotSummary {
  slot: SaveSlotId;
  empty: boolean;
  savedAt: number;
  dayNumber: number;
  dayInSeason: number;
  seasonEmoji: string;
  seasonName: string;
  gold: number;
  chapter: number;
  locationName: string;
}

const memorySlots = new Map<SaveSlotId, string>();
let activeSlot: SaveSlotId = 1;
let initialized = false;
let pendingNativeWriteTimer: number | null = null;

export function isNativeAndroidApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function readLs(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLs(key: string, val: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, val);
  } catch {
    // ignore storage quota errors
  }
}

function removeLs(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

function parseSlotId(raw: string | null | undefined): SaveSlotId | null {
  if (raw === '1') return 1;
  if (raw === '2') return 2;
  if (raw === '3') return 3;
  return null;
}

function readRawSlotSync(slot: SaveSlotId): string | null {
  const mem = memorySlots.get(slot);
  if (mem) return mem;
  const ls = readLs(slotStorageKey(slot));
  if (ls) {
    memorySlots.set(slot, ls);
    return ls;
  }
  if (slot === 1) {
    const legacy = readLs(SAVE_STORAGE_KEY);
    if (legacy && deserializeState(legacy)) {
      memorySlots.set(1, legacy);
      writeLs(slotStorageKey(1), legacy);
      return legacy;
    }
  }
  return null;
}

function syncActiveSlotFromLs(): void {
  const saved = parseSlotId(readLs(ACTIVE_SLOT_KEY));
  if (saved) activeSlot = saved;
}

async function ensureNativeSaveDir(): Promise<void> {
  if (!isNativeAndroidApp()) return;
  try {
    await Filesystem.mkdir({
      path: SAVE_DIR,
      directory: Directory.Data,
      recursive: true,
    });
  } catch {
    // directory may already exist
  }
}

async function writeNativeFile(path: string, data: string): Promise<boolean> {
  if (!isNativeAndroidApp()) return true;
  try {
    await ensureNativeSaveDir();
    await Filesystem.writeFile({
      path,
      data,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return true;
  } catch {
    return false;
  }
}

async function readNativeFile(path: string): Promise<string | null> {
  if (!isNativeAndroidApp()) return null;
  try {
    const res = await Filesystem.readFile({
      path,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    return typeof res.data === 'string' ? res.data : null;
  } catch {
    return null;
  }
}

async function deleteNativeFile(path: string): Promise<void> {
  if (!isNativeAndroidApp()) return;
  try {
    await Filesystem.deleteFile({
      path,
      directory: Directory.Data,
    });
  } catch {
    // ignore missing file
  }
}

/**
 * Loads persisted native Android save files (if running in APK) into memory/localStorage
 * and migrates any legacy single-slot localStorage save into Slot 1.
 */
export async function initSaveStorage(): Promise<void> {
  if (initialized) return;
  initialized = true;
  syncActiveSlotFromLs();

  if (isNativeAndroidApp()) {
    await ensureNativeSaveDir();
    const nativeSlotRaw = await readNativeFile(ACTIVE_SLOT_FILE);
    const parsedNativeSlot = parseSlotId(nativeSlotRaw?.trim());
    if (parsedNativeSlot) {
      activeSlot = parsedNativeSlot;
      writeLs(ACTIVE_SLOT_KEY, String(parsedNativeSlot));
    }

    for (const slot of SAVE_SLOTS) {
      const nativeData = await readNativeFile(slotFilePath(slot));
      if (nativeData && deserializeState(nativeData)) {
        memorySlots.set(slot, nativeData);
        writeLs(slotStorageKey(slot), nativeData);
      }
    }
  }

  // Migrate legacy single-slot save into Slot 1 if Slot 1 is empty
  if (!readRawSlotSync(1)) {
    const legacy = readLs(SAVE_STORAGE_KEY);
    if (legacy && deserializeState(legacy)) {
      memorySlots.set(1, legacy);
      writeLs(slotStorageKey(1), legacy);
      if (isNativeAndroidApp()) {
        await writeNativeFile(slotFilePath(1), legacy);
      }
    }
  } else if (isNativeAndroidApp()) {
    // Ensure Slot 1 from cache is also flushed natively if native file didn't exist yet
    for (const slot of SAVE_SLOTS) {
      const cached = memorySlots.get(slot);
      if (cached) {
        const existingNative = await readNativeFile(slotFilePath(slot));
        if (!existingNative) {
          await writeNativeFile(slotFilePath(slot), cached);
        }
      }
    }
  }
}

export function getActiveSaveSlot(): SaveSlotId {
  syncActiveSlotFromLs();
  return activeSlot;
}

export function setActiveSaveSlot(slot: SaveSlotId): void {
  activeSlot = slot;
  writeLs(ACTIVE_SLOT_KEY, String(slot));
  if (isNativeAndroidApp()) {
    void writeNativeFile(ACTIVE_SLOT_FILE, String(slot));
  }
  const raw = readRawSlotSync(slot);
  if (raw) {
    writeLs(SAVE_STORAGE_KEY, raw);
  } else {
    removeLs(SAVE_STORAGE_KEY);
  }
}

export function hasAnySavedGame(): boolean {
  return SAVE_SLOTS.some((slot) => deserializeState(readRawSlotSync(slot)) !== null);
}

export function hasSavedSlot(slot: SaveSlotId = getActiveSaveSlot()): boolean {
  return deserializeState(readRawSlotSync(slot)) !== null;
}

export function loadSlotSync(slot: SaveSlotId = getActiveSaveSlot()): GameState {
  setActiveSaveSlot(slot);
  const raw = readRawSlotSync(slot);
  const loaded = deserializeState(raw);
  return loaded ?? createInitialState();
}

function writeSlotCacheSync(slot: SaveSlotId, serialized: string): void {
  memorySlots.set(slot, serialized);
  writeLs(slotStorageKey(slot), serialized);
  if (slot === getActiveSaveSlot()) {
    writeLs(SAVE_STORAGE_KEY, serialized);
  }
}

/**
 * Synchronous save entry point used across gameplay actions.
 * Immediately updates in-memory & localStorage mirrors and queues native file write.
 */
export function saveSlotSync(state: GameState, slot: SaveSlotId = getActiveSaveSlot()): void {
  const serialized = serializeState(state);
  writeSlotCacheSync(slot, serialized);
  if (isNativeAndroidApp()) {
    if (pendingNativeWriteTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(pendingNativeWriteTimer);
    }
    if (typeof window !== 'undefined') {
      pendingNativeWriteTimer = window.setTimeout(() => {
        pendingNativeWriteTimer = null;
        void writeNativeFile(slotFilePath(slot), serialized);
      }, 250);
    } else {
      void writeNativeFile(slotFilePath(slot), serialized);
    }
  }
}

/**
 * Explicit confirmed save that immediately writes to native Android Filesystem (or localStorage on web).
 */
export async function saveGameNow(
  state: GameState,
  slot: SaveSlotId = getActiveSaveSlot(),
): Promise<boolean> {
  if (pendingNativeWriteTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pendingNativeWriteTimer);
    pendingNativeWriteTimer = null;
  }
  const serialized = serializeState(state);
  activeSlot = slot;
  writeLs(ACTIVE_SLOT_KEY, String(slot));
  writeSlotCacheSync(slot, serialized);
  if (isNativeAndroidApp()) {
    await writeNativeFile(ACTIVE_SLOT_FILE, String(slot));
    return writeNativeFile(slotFilePath(slot), serialized);
  }
  return true;
}

export async function deleteSaveSlot(slot: SaveSlotId): Promise<void> {
  memorySlots.delete(slot);
  removeLs(slotStorageKey(slot));
  if (slot === getActiveSaveSlot()) {
    removeLs(SAVE_STORAGE_KEY);
  }
  await deleteNativeFile(slotFilePath(slot));
}

export function listSaveSlots(): SaveSlotSummary[] {
  return SAVE_SLOTS.map((slot) => {
    const state = deserializeState(readRawSlotSync(slot));
    if (!state) {
      return {
        slot,
        empty: true,
        savedAt: 0,
        dayNumber: 1,
        dayInSeason: 1,
        seasonEmoji: '🌸',
        seasonName: 'Frühling',
        gold: 0,
        chapter: 1,
        locationName: 'Freier Spielstand',
      };
    }
    const season = getSeasonFromDay(state.dayNumber);
    const meta = SEASON_META[season];
    const locName =
      state.currentLocation === 'innen_wohnhaus'
        ? state.houseLevel === 3
          ? 'Glückshof-Villa'
          : state.houseLevel === 2
            ? 'Großes Bauernhaus'
            : 'Mein Wohnhaus'
        : state.currentLocation === 'innen_gewaechshaus'
          ? 'Gewächshaus'
          : state.currentLocation === 'innen_baumhaus'
            ? 'Baumhaus'
            : (story.locations[state.currentLocation]?.name ?? 'Hofmitte');
    return {
      slot,
      empty: false,
      savedAt: state.savedAt,
      dayNumber: state.dayNumber,
      dayInSeason: getDayOfSeason(state.dayNumber),
      seasonEmoji: meta.emoji,
      seasonName: meta.name,
      gold: state.gold,
      chapter: state.currentChapter,
      locationName: locName,
    };
  });
}

setNativeSaveHook((slot, serialized) => {
  memorySlots.set(slot, serialized);
  if (!isNativeAndroidApp()) return;
  if (pendingNativeWriteTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pendingNativeWriteTimer);
  }
  if (typeof window !== 'undefined') {
    pendingNativeWriteTimer = window.setTimeout(() => {
      pendingNativeWriteTimer = null;
      void writeNativeFile(slotFilePath(slot), serialized);
    }, 350);
  } else {
    void writeNativeFile(slotFilePath(slot), serialized);
  }
});

export function exportSlotJson(slot: SaveSlotId = getActiveSaveSlot(), fallbackState?: GameState): string {
  const raw = readRawSlotSync(slot);
  if (raw && deserializeState(raw)) return raw;
  return serializeState(fallbackState ?? createInitialState());
}

export async function importSlotJson(raw: string, targetSlot: SaveSlotId): Promise<GameState | null> {
  const parsed = deserializeState(raw);
  if (!parsed) return null;
  await saveGameNow(parsed, targetSlot);
  return parsed;
}

export async function exportBackupToNativeDevice(slot: SaveSlotId, raw: string): Promise<string | null> {
  if (!isNativeAndroidApp()) return null;
  const filename = `glueckshof-spielstand-${slot}.json`;
  try {
    await Filesystem.writeFile({
      path: `Glueckshof-Backups/${filename}`,
      data: raw,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return `Dokumente/Glueckshof-Backups/${filename}`;
  } catch {
    const ok = await writeNativeFile(`backups/${filename}`, raw);
    return ok ? `App-Daten/backups/${filename}` : null;
  }
}
