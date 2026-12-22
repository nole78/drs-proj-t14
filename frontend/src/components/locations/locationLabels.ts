import { Difficulty, Season, TimeOfDay, WaterType } from '../../dtos/location'

// Serbian display text for the location enums; the values themselves come from the backend
export const WATER_TYPE_LABELS: Record<WaterType, string> = {
  [WaterType.RIVER]: 'Reka',
  [WaterType.LAKE]: 'Jezero',
  [WaterType.CANAL]: 'Kanal',
  [WaterType.SEA]: 'More',
  [WaterType.GRAVEL_PIT]: 'Šljunčara',
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.BEGINNER]: 'Početnik',
  [Difficulty.INTERMEDIATE]: 'Srednji',
  [Difficulty.ADVANCED]: 'Napredni',
}

export const SEASON_LABELS: Record<Season, string> = {
  [Season.SPRING]: 'Proleće',
  [Season.SUMMER]: 'Leto',
  [Season.AUTUMN]: 'Jesen',
  [Season.WINTER]: 'Zima',
}

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  [TimeOfDay.MORNING]: 'Jutro',
  [TimeOfDay.AFTERNOON]: 'Popodne',
  [TimeOfDay.EVENING]: 'Veče',
  [TimeOfDay.NIGHT]: 'Noć',
}

// "4,7" with a Serbian decimal comma; null when there are no ratings yet
export function formatRating(value: number | null): string | null {
  return value === null ? null : value.toLocaleString('sr-Latn-RS', { maximumFractionDigits: 1 })
}

// "1 ocena", "3 ocene", "5 ocena" (Serbian plural forms)
export function ratingCountLabel(count: number): string {
  const lastTwo = count % 100
  const last = count % 10
  if (last === 1 && lastTwo !== 11) return `${count} ocena`
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${count} ocene`
  return `${count} ocena`
}
