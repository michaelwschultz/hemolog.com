'use client'

import { type ReactNode, useEffect, useId, useRef } from 'react'

interface PopupProps {
  open: boolean
  title: string
  onClose: () => void
  children?: ReactNode
  footer?: ReactNode
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

export function Popup({ open, title, onClose, children, footer }: PopupProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const dialog = dialogRef.current
    if (dialog) {
      dialog.focus()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }

      if (event.key === 'Tab' && dialog) {
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null)

        if (focusables.length === 0) {
          event.preventDefault()
          dialog.focus()
          return
        }

        const first = focusables[0]
        const last = focusables[focusables.length - 1]

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <div className='fixed inset-0 z-[80] flex items-end justify-center p-0 min-[800px]:items-center min-[800px]:p-4'>
      <button
        type='button'
        tabIndex={-1}
        aria-label='Close dialog'
        onClick={onClose}
        className='fixed inset-0 cursor-default bg-night/60 backdrop-blur-[2px] dark:bg-black/75'
      />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        className='relative z-10 flex max-h-[min(92dvh,100%)] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-line/80 bg-surface shadow-xl outline-none min-[800px]:rounded-3xl dark:border-white/12 dark:bg-[#1d242e] dark:shadow-2xl dark:ring-1 dark:ring-white/8'
      >
        <div className='flex shrink-0 items-center justify-between border-b border-line px-5 py-4'>
          <h2 id={titleId} className='m-0 text-lg font-semibold text-ink'>
            {title}
          </h2>
          <button
            type='button'
            className='btn btn-secondary btn-sm min-h-[36px]'
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className='min-h-0 flex-1 overflow-y-auto px-5 py-4'>
          {children}
        </div>
        {footer ? (
          <div className='shrink-0 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]'>
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}
