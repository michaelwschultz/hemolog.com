'use client'

import { IconMoon, IconSun } from '@tabler/icons-react'
import { type ReactElement, useEffect, useState } from 'react'

const STORAGE_KEY = 'hemolog-theme'
const THEME_CHANGE_EVENT = 'hemolog-theme-change'

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  return (
    target.isContentEditable ||
    target.closest('input, textarea, select, [contenteditable="true"]') !== null
  )
}

function toggleTheme(): boolean {
  const next = !document.documentElement.classList.contains('dark')
  document.documentElement.classList.toggle('dark', next)
  try {
    localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light')
  } catch {
    // Private mode etc. — theme still applies for this session.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
  return next
}

let shortcutSubscribers = 0

function handleThemeShortcut(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.repeat ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey
  ) {
    return
  }

  if (event.key.toLowerCase() !== 'd' || isEditableTarget(event.target)) {
    return
  }

  toggleTheme()
}

const ThemeToggle = (): ReactElement => {
  const [dark, setDark] = useState<boolean | null>(null)

  useEffect(() => {
    const syncTheme = () => {
      setDark(document.documentElement.classList.contains('dark'))
    }

    syncTheme()
    window.addEventListener(THEME_CHANGE_EVENT, syncTheme)

    if (shortcutSubscribers === 0) {
      window.addEventListener('keydown', handleThemeShortcut)
    }
    shortcutSubscribers += 1

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, syncTheme)
      shortcutSubscribers -= 1
      if (shortcutSubscribers === 0) {
        window.removeEventListener('keydown', handleThemeShortcut)
      }
    }
  }, [])

  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button
      type='button'
      onClick={() => toggleTheme()}
      className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate ring-1 ring-line transition-colors hover:text-ink'
      title={`${label} (D)`}
      aria-label={label}
      aria-keyshortcuts='d'
    >
      {dark === null ? (
        <span className='h-4 w-4' />
      ) : dark ? (
        <IconSun className='h-4 w-4' />
      ) : (
        <IconMoon className='h-4 w-4' />
      )}
    </button>
  )
}

export default ThemeToggle
