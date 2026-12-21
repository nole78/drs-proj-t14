import { Icon } from '../ui/Icon'

export type FavoriteButtonProps = {
  isFavorite: boolean
  onChange: (favorite: boolean) => void
  pending: boolean
}

export function FavoriteButton({ isFavorite, onChange, pending }: FavoriteButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      disabled={pending}
      onClick={() => onChange(!isFavorite)}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 font-bold transition duration-200 disabled:opacity-60 ${
        isFavorite
          ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 ring-inset hover:bg-rose-100'
          : 'bg-white text-ink ring-1 ring-ink/15 ring-inset hover:bg-brand-50'
      }`}
    >
      <Icon name="heart" size={20} filled={isFavorite} className={isFavorite ? 'text-rose-600' : ''} />
      {isFavorite ? 'U omiljenim' : 'Dodaj u omiljene'}
    </button>
  )
}
