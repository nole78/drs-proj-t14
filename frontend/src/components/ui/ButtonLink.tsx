import type { ReactNode } from 'react'
import { Link } from 'react-router'

export type ButtonLinkProps = {
  to: string
  children: ReactNode
  /** primary: filled blue; secondary: outlined, for light grounds; light: white, for blue grounds;
   *  outlineLight: outlined in white, the second button on a blue ground */
  variant?: 'primary' | 'secondary' | 'light' | 'outlineLight'
  size?: 'md' | 'lg'
  className?: string
  onClick?: () => void
}

const VARIANTS: Record<NonNullable<ButtonLinkProps['variant']>, string> = {
  primary:
    'bg-brand-600 text-white shadow-md shadow-brand-700/25 hover:bg-brand-700 hover:shadow-lg hover:shadow-brand-700/30',
  secondary: 'bg-white text-brand-700 ring-1 ring-brand-200 ring-inset hover:bg-brand-50 hover:ring-brand-300',
  light: 'bg-white text-brand-700 shadow-md shadow-brand-900/20 hover:bg-brand-50',
  outlineLight: 'text-white ring-2 ring-white/70 ring-inset hover:bg-white/10 hover:ring-white',
}

const SIZES: Record<NonNullable<ButtonLinkProps['size']>, string> = {
  md: 'min-h-11 px-5 text-[0.95rem]',
  lg: 'min-h-13 px-7 text-base',
}

// A router link that looks like a button: steps up on hover, presses on click
export function ButtonLink({ to, children, variant = 'primary', size = 'md', className = '', onClick }: ButtonLinkProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold tracking-[-0.01em] transition duration-200 ease-out-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98] ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {children}
    </Link>
  )
}
