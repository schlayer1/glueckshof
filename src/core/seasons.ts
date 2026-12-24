export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export type WeatherId = 'sunny' | 'rain' | 'snow';

export const DAYS_PER_SEASON = 7;

export interface SeasonMeta {
  id: SeasonId;
  name: string;
  emoji: string;
  icon: string;
  accent: string;
  hint: string;
}

export const SEASON_META: Record<SeasonId, SeasonMeta> = {
  spring: {
    id: 'spring',
    name: 'Frühling',
    emoji: '🌸',
    icon: 'season_spring',
    accent: '#ff8fb8',
    hint: 'Blüten schweben über den Glückshof!',
  },
  summer: {
    id: 'summer',
    name: 'Sommer',
    emoji: '☀️',
    icon: 'season_summer',
    accent: '#ffc83d',
    hint: 'Warme Sommersonne und bunte Schmetterlinge!',
  },
  autumn: {
    id: 'autumn',
    name: 'Herbst',
    emoji: '🍂',
    icon: 'season_autumn',
    accent: '#e8823c',
    hint: 'Goldene Blätter tanzen im Wind!',
  },
  winter: {
    id: 'winter',
    name: 'Winter',
    emoji: '❄️',
    icon: 'season_winter',
    accent: '#7acbff',
    hint: 'Zeit für Schneemänner und das warme Gewächshaus!',
  },
};

const SEASON_ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export function getSeasonFromDay(dayNumber: number): SeasonId {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  const idx = Math.floor((safeDay - 1) / DAYS_PER_SEASON) % 4;
  return SEASON_ORDER[idx];
}

export function getDayOfSeason(dayNumber: number): number {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  return ((safeDay - 1) % DAYS_PER_SEASON) + 1;
}

export function getYearNumber(dayNumber: number): number {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  return Math.floor((safeDay - 1) / (DAYS_PER_SEASON * 4)) + 1;
}

export function getWeatherEmoji(weather: WeatherId): string {
  if (weather === 'rain') return '🌧️';
  if (weather === 'snow') return '❄️';
  return '☀️';
}

export function getWeatherLabel(weather: WeatherId): string {
  if (weather === 'rain') return 'Regen (gießt Beete automatisch!)';
  if (weather === 'snow') return 'Schnee (ab ins warme Gewächshaus!)';
  return 'Sonnenschein';
}

/**
 * Deterministic cozy weather roller: Day 1 is always sunny;
 * roughly 1 in 3 days in spring/summer/autumn is gentle rain,
 * and winter alternates between crisp sun and friendly snowfall.
 */
export function rollDailyWeather(dayNumber: number, season?: SeasonId): WeatherId {
  if (dayNumber <= 1) return 'sunny';
  const s = season ?? getSeasonFromDay(dayNumber);
  const hash = Math.abs((dayNumber * 37 + 13) % 10);
  if (s === 'winter') {
    return hash <= 4 ? 'snow' : 'sunny';
  }
  return hash <= 2 ? 'rain' : 'sunny';
}
