import type { ReactElement } from 'react'

interface Props {
  value: string | number
  label: React.ReactNode
  sublabel?: string
  loading?: boolean
  muted?: boolean
  accent?: 'none' | 'bleed' | 'clear'
  type?: 'default' | 'success' | 'warning' | 'error'
  style?: React.CSSProperties
}

export default function StatCard(props: Props): ReactElement {
  const {
    value,
    label,
    sublabel,
    loading = false,
    muted = false,
    accent = 'none',
    type = 'default',
    style,
  } = props

  const typeClasses = {
    default: '',
    success: 'bg-success-50',
    warning: 'bg-warning-50',
    error: 'bg-error-50',
  }

  const isBleedAccent = accent === 'bleed'
  const cardSurfaceClass = isBleedAccent
    ? 'rounded-2xl border border-primary-200 bg-primary-50/80 dark:bg-primary-50'
    : `surface ${typeClasses[type]}`

  const valueColorClass = isBleedAccent
    ? 'text-primary-600'
    : muted
      ? 'text-slate'
      : 'text-ink'

  const labelColorClass = isBleedAccent ? 'text-primary-800/80' : 'text-slate'

  return (
    <div
      className={`${cardSurfaceClass} flex min-h-[112px] flex-col justify-between p-4 sm:p-5`}
      style={style}
    >
      {loading ? (
        <div className='animate-pulse space-y-3' aria-hidden='true'>
          <div className='h-7 w-16 rounded-lg bg-line' />
          <div className='h-4 w-24 rounded-md bg-line/70' />
        </div>
      ) : (
        <>
          <div
            className={`font-mono text-xl font-medium tracking-tight sm:text-2xl ${valueColorClass}`}
          >
            {value}
          </div>
          <div
            className={`mt-2 text-xs leading-snug sm:text-sm ${labelColorClass}`}
          >
            {label}
          </div>
          {sublabel ? (
            <div
              className={`mt-1 text-xs ${
                accent === 'clear'
                  ? 'font-medium text-success-700'
                  : 'text-slate/80'
              }`}
            >
              {sublabel}
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
