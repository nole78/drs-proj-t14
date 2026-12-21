import { BRAND_NAME } from './homeContent'

export type BrandLogoProps = {
  /** `onLight` sets the mark on a blue tile beside ink text; `onBlue` drops the tile on a blue ground */
  tone?: 'onLight' | 'onBlue'
  size?: 'md' | 'lg'
}

// The logo's fisherman (white, cut from the logo's blue) with the name set in the brand face
export function BrandLogo({ tone = 'onLight', size = 'md' }: BrandLogoProps) {
  const tile = size === 'lg' ? 'size-14' : 'size-11'
  const text = size === 'lg' ? 'text-3xl' : 'text-[1.6rem]'

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`${tile} grid shrink-0 place-items-center rounded-2xl ${
          tone === 'onLight' ? 'bg-brand-500 shadow-sm shadow-brand-700/20' : 'bg-white/10'
        }`}
      >
        <img src="/images/home/logo-mark.png" alt="" className="h-[78%] w-auto" draggable={false} />
      </span>
      <span
        className={`${text} font-extrabold leading-none tracking-[-0.02em] ${
          tone === 'onLight' ? 'text-brand-600' : 'text-white'
        }`}
      >
        {BRAND_NAME}
      </span>
    </span>
  )
}
