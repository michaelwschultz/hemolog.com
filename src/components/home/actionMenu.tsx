'use client'

import { IconDots } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { TreatmentType } from '@/lib/db/treatments'

interface ActionMenuProps {
  treatment: TreatmentType
  onEdit: (treatment: TreatmentType) => void
  onDelete: (treatment: TreatmentType) => void
}

const MENU_WIDTH = 144
const ESTIMATED_MENU_HEIGHT = 104
const VIEWPORT_PADDING = 8

export default function ActionMenu({
  treatment,
  onEdit,
  onDelete,
}: ActionMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Calculate viewport-safe menu position when opening
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      const opensUpward =
        rect.bottom + 4 + ESTIMATED_MENU_HEIGHT >
        window.innerHeight - VIEWPORT_PADDING
      const top = opensUpward
        ? Math.max(VIEWPORT_PADDING, rect.top - ESTIMATED_MENU_HEIGHT - 4)
        : rect.bottom + 4
      const left = Math.max(
        VIEWPORT_PADDING,
        Math.min(
          rect.right - MENU_WIDTH,
          window.innerWidth - MENU_WIDTH - VIEWPORT_PADDING
        )
      )
      setMenuPosition({ top, left })
    }
  }, [isOpen])

  // Close menu when clicking outside, scrolling, or pressing Escape
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setIsOpen(false)
        buttonRef.current?.focus()
      }
    }

    const handleScroll = () => setIsOpen(false)

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleScroll, true)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [isOpen])

  const handleEdit = () => {
    setIsOpen(false)
    onEdit(treatment)
  }

  const handleDelete = () => {
    setIsOpen(false)
    if (treatment.uid) {
      onDelete(treatment)
    }
  }

  const menu =
    isOpen && mounted ? (
      <div
        ref={menuRef}
        role='menu'
        className='fixed z-[9999] w-36 rounded-2xl border border-line bg-surface py-1 shadow-lg'
        style={{ top: menuPosition.top, left: menuPosition.left }}
      >
        <button
          type='button'
          role='menuitem'
          className='block w-full cursor-pointer px-4 py-2.5 text-left text-sm text-ink hover:bg-paper'
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleEdit()
          }}
        >
          Edit
        </button>
        <div className='my-1 border-t border-line' />
        <button
          type='button'
          role='menuitem'
          className='block w-full cursor-pointer px-4 py-2.5 text-left text-sm text-primary-700 hover:bg-primary-50'
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleDelete()
          }}
        >
          Delete
        </button>
      </div>
    ) : null

  return (
    <>
      <button
        ref={buttonRef}
        type='button'
        className='-my-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-slate transition-colors hover:bg-paper hover:text-ink'
        aria-label='Treatment actions'
        aria-haspopup='menu'
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        <IconDots size={18} />
      </button>

      {menu && createPortal(menu, document.body)}
    </>
  )
}
