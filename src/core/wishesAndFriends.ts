import { getItemCount, removeItem, type GameState } from './gameState';

export interface FriendDef {
  id: string;
  name: string;
  portrait: string;
  favoriteText: string;
}

export const FRIENDS_LIST: FriendDef[] = [
  { id: 'bibo', name: 'Bibo', portrait: 'portrait_bibo', favoriteText: 'Mag frische Möhren!' },
  { id: 'mila', name: 'Mila', portrait: 'portrait_mila', favoriteText: 'Liebt knuspriges Korn!' },
  { id: 'lotta', name: 'Lotta', portrait: 'portrait_lotta', favoriteText: 'Liebt süße Erdbeeren!' },
  { id: 'brumm', name: 'Brumm', portrait: 'portrait_brumm', favoriteText: 'Braucht Holz & Steine!' },
  { id: 'frida', name: 'Frida', portrait: 'portrait_frida', favoriteText: 'Backt gern mit Äpfeln!' },
  { id: 'quaki', name: 'Quaki', portrait: 'portrait_quaki', favoriteText: 'Freut sich über Fische!' },
  { id: 'pip', name: 'Pip', portrait: 'portrait_pip', favoriteText: 'Sammelt Waldbeeren!' },
];

export const MAX_FRIENDSHIP_POINTS = 10; // 5 full hearts (2 points per heart)

export function getFriendshipPoints(state: GameState, friendId: string): number {
  return Math.max(0, Math.min(MAX_FRIENDSHIP_POINTS, state.friendships?.[friendId] ?? 0));
}

export function getFriendHearts(state: GameState, friendId: string): number {
  return Math.floor(getFriendshipPoints(state, friendId) / 2);
}

export interface AddFriendshipResult {
  added: boolean;
  points: number;
  hearts: number;
  bonusGold: number;
  heartUp: boolean;
}

export function addFriendship(
  state: GameState,
  friendId: string,
  points: number,
  dailyTalkOnly = false,
): AddFriendshipResult {
  if (!state.friendships) state.friendships = {};
  if (!Array.isArray(state.friendTalkedToday)) state.friendTalkedToday = [];

  if (dailyTalkOnly && state.friendTalkedToday.includes(friendId)) {
    const pts = getFriendshipPoints(state, friendId);
    return { added: false, points: pts, hearts: Math.floor(pts / 2), bonusGold: 0, heartUp: false };
  }
  if (dailyTalkOnly) {
    state.friendTalkedToday.push(friendId);
  }

  const prevPts = getFriendshipPoints(state, friendId);
  const prevHearts = Math.floor(prevPts / 2);
  const nextPts = Math.min(MAX_FRIENDSHIP_POINTS, prevPts + Math.max(0, points));
  state.friendships[friendId] = nextPts;
  const nextHearts = Math.floor(nextPts / 2);

  let bonusGold = 0;
  if (prevHearts < 3 && nextHearts >= 3) bonusGold += 40;
  if (prevHearts < 5 && nextHearts >= 5) bonusGold += 80;
  if (bonusGold > 0) state.gold += bonusGold;

  return {
    added: nextPts > prevPts || bonusGold > 0,
    points: nextPts,
    hearts: nextHearts,
    bonusGold,
    heartUp: nextHearts > prevHearts,
  };
}

export interface DailyWish {
  id: string;
  friendId: string;
  friendName: string;
  item: string;
  count: number;
  goldReward: number;
  title: string;
}

interface WishTemplate {
  friendId: string;
  item: string;
  count: number;
  goldReward: number;
  title: string;
  requiresLocation?: string;
}

const WISH_POOL: WishTemplate[] = [
  { friendId: 'bibo', item: 'carrot', count: 2, goldReward: 40, title: 'Frische Möhren für Bibo' },
  { friendId: 'bibo', item: 'wood', count: 3, goldReward: 32, title: 'Feuerholz für Bibo' },
  { friendId: 'bibo', item: 'meadow_flower', count: 2, goldReward: 34, title: 'Blumen für den Marktstand' },
  { friendId: 'mila', item: 'wheat', count: 2, goldReward: 38, title: 'Körner für Mila', requiresLocation: 'tierwiese' },
  { friendId: 'lotta', item: 'strawberry', count: 1, goldReward: 45, title: 'Erdbeere für Lotta', requiresLocation: 'tierwiese' },
  { friendId: 'brumm', item: 'stone', count: 3, goldReward: 44, title: 'Bausteine für Brumm', requiresLocation: 'glitzerhoehle' },
  { friendId: 'frida', item: 'apple', count: 2, goldReward: 46, title: 'Backäpfel für Frida', requiresLocation: 'kornfeld_apfelwiese' },
  { friendId: 'quaki', item: 'fish_goldfish', count: 1, goldReward: 50, title: 'Fisch-Snack für Quaki', requiresLocation: 'glitzersee' },
  { friendId: 'pip', item: 'wild_berry', count: 2, goldReward: 42, title: 'Waldbeeren für Pip', requiresLocation: 'beerenpfad' },
  { friendId: 'pip', item: 'mushroom', count: 1, goldReward: 38, title: 'Pilz für Pips Suppe', requiresLocation: 'beerenpfad' },
  { friendId: 'lotta', item: 'honey', count: 1, goldReward: 52, title: 'Honig für Lotta', requiresLocation: 'blumenhuegel' },
  { friendId: 'brumm', item: 'copper_ore', count: 1, goldReward: 54, title: 'Kupfer für Brumm', requiresLocation: 'glitzerhoehle' },
];

export function generateDailyWishes(dayNumber: number, state: GameState): DailyWish[] {
  const unlocked = new Set(state.unlockedLocations);
  const available = WISH_POOL.filter(
    (w) => !w.requiresLocation || unlocked.has(w.requiresLocation),
  );
  const pool = available.length >= 3 ? available : WISH_POOL.slice(0, 3);
  const chosen: DailyWish[] = [];
  const usedIdx = new Set<number>();

  for (let slot = 0; slot < 3; slot++) {
    let idx = Math.abs((dayNumber * 5 + slot * 3 + 1) % pool.length);
    while (usedIdx.has(idx) && usedIdx.size < pool.length) {
      idx = (idx + 1) % pool.length;
    }
    usedIdx.add(idx);
    const t = pool[idx];
    const friend = FRIENDS_LIST.find((f) => f.id === t.friendId);
    chosen.push({
      id: `wish_d${dayNumber}_${slot}_${t.friendId}_${t.item}`,
      friendId: t.friendId,
      friendName: friend?.name ?? t.friendId,
      item: t.item,
      count: t.count,
      goldReward: t.goldReward,
      title: t.title,
    });
  }
  return chosen;
}

export function canFulfillWish(state: GameState, wish: DailyWish): boolean {
  if (state.completedDailyWishes?.includes(wish.id)) return false;
  return getItemCount(state, wish.item) >= wish.count;
}

export interface WishRewardResult {
  ok: boolean;
  goldEarned: number;
  bonusGold: number;
  hearts: number;
  heartUp: boolean;
}

export function fulfillDailyWish(state: GameState, wish: DailyWish): WishRewardResult {
  if (!Array.isArray(state.completedDailyWishes)) state.completedDailyWishes = [];
  if (!canFulfillWish(state, wish)) {
    return { ok: false, goldEarned: 0, bonusGold: 0, hearts: getFriendHearts(state, wish.friendId), heartUp: false };
  }
  removeItem(state, wish.item, wish.count);
  state.gold += wish.goldReward;
  state.completedDailyWishes.push(wish.id);
  const fr = addFriendship(state, wish.friendId, 2, false);
  return {
    ok: true,
    goldEarned: wish.goldReward,
    bonusGold: fr.bonusGold,
    hearts: fr.hearts,
    heartUp: fr.heartUp,
  };
}
