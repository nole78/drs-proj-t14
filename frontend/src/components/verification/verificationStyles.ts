import { VerificationStatus } from '../../dtos/verificationRequests'

// Buttons in the style of ui/ButtonLink, a size smaller to fit the navbar panel
const BUTTON_BASE =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold tracking-[-0.01em] transition duration-200 ease-out-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:pointer-events-none disabled:opacity-50 motion-safe:active:scale-[0.98]'

export const BUTTON = {
  primary: `${BUTTON_BASE} bg-brand-600 text-white shadow-md shadow-brand-700/25 hover:bg-brand-700`,
  secondary: `${BUTTON_BASE} bg-white text-brand-700 ring-1 ring-brand-200 ring-inset hover:bg-brand-50 hover:ring-brand-300`,
  danger: `${BUTTON_BASE} bg-white text-rose-700 ring-1 ring-rose-200 ring-inset hover:bg-rose-50 hover:ring-rose-300`,
  dangerSolid: `${BUTTON_BASE} bg-rose-600 text-white shadow-md shadow-rose-700/25 hover:bg-rose-700`,
}

// Round icon button, like the phone menu button in HomeNavbar
export const ICON_BUTTON =
  'relative grid size-11 place-items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500'

export const STATUS_META: Record<VerificationStatus, { label: string; className: string }> = {
  [VerificationStatus.PENDING]: { label: 'Na čekanju', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  [VerificationStatus.ACCEPTED]: { label: 'Odobren', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  [VerificationStatus.DENIED]: { label: 'Odbijen', className: 'bg-rose-50 text-rose-800 ring-rose-200' },
}

const DATE_FORMAT = new Intl.DateTimeFormat('sr-Latn-RS', { dateStyle: 'medium', timeStyle: 'short' })

export const formatDate = (iso: string) => DATE_FORMAT.format(new Date(iso))
