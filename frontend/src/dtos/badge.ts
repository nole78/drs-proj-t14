// Badge codes seeded in backend/src/development/seed_badges.py. The backend can hold more:
// a code missing here is still valid and gets a generic icon (see BadgeIcon).
export const BadgeCode = {
  NIGHT_FISHING: 'night_fishing',
  FREE: 'free',
  KID_FRIENDLY: 'kid_friendly',
  PERMIT_REQUIRED: 'permit_required',
  PARKING: 'parking',
} as const
export type BadgeCode = (typeof BadgeCode)[keyof typeof BadgeCode]

// Must match BadgeDTO in backend/src/dtos/badge_dto.py
export type BadgeDTO = {
  id: number
  // Stable identifier for icons and filters; never shown to users
  code: string
  // Display text
  name: string
  description: string | null
}
