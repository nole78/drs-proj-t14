import { queryOptions, useQuery } from '@tanstack/react-query'
import { getBadges } from '../api/badges'
import type { BadgeDTO } from '../dtos/badge'

export const badgeKeys = {
  all: ['badges'] as const,
}

// Badges change only through a migration or the seed, so one load per visit is enough
const badgesQuery = queryOptions({
  queryKey: badgeKeys.all,
  queryFn: getBadges,
  staleTime: Infinity,
})

export function useBadges() {
  return useQuery(badgesQuery)
}

const toNameMap = (badges: BadgeDTO[]) => new Map(badges.map((badge) => [badge.code, badge.name]))

// Pins and cards carry badge codes only; the names for tooltips and screen readers come from here.
// Same query as useBadges (one request); select keeps the same Map between renders.
export function useBadgeNames(): Map<string, string> | undefined {
  return useQuery({ ...badgesQuery, select: toNameMap }).data
}
