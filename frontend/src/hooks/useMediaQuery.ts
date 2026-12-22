import { useCallback, useSyncExternalStore } from 'react'

// Narrower than Tailwind's sm breakpoint (40rem = 640 px): the layout where the page's classes
// without a sm: prefix apply. Kept in step with it, so CSS and JavaScript agree on "phone".
export const PHONE_QUERY = '(width < 40rem)'

// Whether a CSS media query matches right now. Re-renders when the answer changes (rotating a
// phone, resizing the window). For looks alone, Tailwind classes are enough; this is for when a
// component has to behave differently.
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}
