// Remembers, per user, which decision on their author request they have already seen,
// so the envelope in the navbar shows a badge only for a decision they have not opened yet.
const key = (userId: string) => `verification_seen:${userId}`

export const seenRequestStorage = {
  get(userId: string): string | null {
    return localStorage.getItem(key(userId))
  },

  set(userId: string, value: string) {
    localStorage.setItem(key(userId), value)
  },
}
