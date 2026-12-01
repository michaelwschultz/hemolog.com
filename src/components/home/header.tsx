'use client'

import Link from 'next/link'
import React, { type ReactElement, useCallback, useId, useRef } from 'react'
import FeedbackModal from '@/components/home/feedbackModal'
import TreatmentModalContent from '@/components/home/treatmentModalContent'
import Logo from '@/components/shared/logo'
import { Popup } from '@/components/shared/popup'
import ThemeToggle from '@/components/shared/themeToggle'
import { appVersion } from '@/lib/appVersion'
import { useAuth } from '@/lib/auth'
import type { TreatmentType } from '@/lib/db/treatments'
import { useTreatmentsQuery } from '@/lib/hooks/useTreatmentsQuery'
import { useUserQuery } from '@/lib/hooks/useUserQuery'
import { registerTreatmentDialog } from '@/lib/treatmentDialog'

const Header = (): ReactElement | null => {
  const { user, signout } = useAuth()
  const { data: treatments } = useTreatmentsQuery()
  const { person } = useUserQuery(user?.uid)
  const treatmentFormId = useId()
  const avatarButtonRef = useRef<HTMLButtonElement>(null)

  const [dropdownOpen, setDropdownOpen] = React.useState(false)
  const [feedbackOpen, setFeedbackOpen] = React.useState(false)
  const [treatmentOpen, setTreatmentOpen] = React.useState(false)
  const [isSavingTreatment, setIsSavingTreatment] = React.useState(false)
  const [editingTreatment, setEditingTreatment] = React.useState<
    TreatmentType | undefined
  >()

  React.useEffect(() => {
    return registerTreatmentDialog((treatment) => {
      setEditingTreatment(treatment)
      setTreatmentOpen(true)
    })
  }, [])

  const closeTreatment = useCallback(() => {
    setTreatmentOpen(false)
    setEditingTreatment(undefined)
    setIsSavingTreatment(false)
  }, [])

  // Close dropdown when clicking outside or pressing Escape
  React.useEffect(() => {
    if (!dropdownOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest('.dropdown-container')) {
        setDropdownOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false)
        avatarButtonRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dropdownOpen])

  if (user) {
    const avatarInitial = user.name?.charAt(0) || user.email?.charAt(0) || '?'

    return (
      <>
        <div className='flex items-center justify-between gap-2'>
          <Logo href='/app' />
          <div className='flex items-center gap-2' suppressHydrationWarning>
            <ThemeToggle />
            <button
              type='button'
              onClick={() => {
                setEditingTreatment(undefined)
                setTreatmentOpen(true)
              }}
              className='btn btn-primary min-h-[40px]'
            >
              New treatment
            </button>
            <div className='dropdown-container relative'>
              <button
                ref={avatarButtonRef}
                type='button'
                aria-label='Account menu'
                aria-haspopup='menu'
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-surface ring-1 ring-line transition-colors hover:bg-paper'
              >
                {user.photoUrl ? (
                  <img
                    src={user.photoUrl}
                    alt={user.name || avatarInitial}
                    className='h-8 w-8 rounded-full'
                  />
                ) : (
                  <span className='text-sm font-medium text-slate'>
                    {avatarInitial}
                  </span>
                )}
              </button>
              {dropdownOpen && (
                <div
                  role='menu'
                  className='absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-line bg-surface py-1 shadow-lg'
                >
                  <div className='border-b border-line px-4 py-2.5'>
                    <div className='truncate font-medium text-ink'>
                      {user?.name || user?.email}
                    </div>
                    {appVersion ? (
                      <div className='mt-0.5 font-mono text-xs text-slate'>
                        v{appVersion}
                      </div>
                    ) : null}
                  </div>
                  <Link
                    role='menuitem'
                    href='/app/profile'
                    onClick={() => setDropdownOpen(false)}
                    className='block px-4 py-2.5 text-sm text-ink hover:bg-paper'
                  >
                    Profile & emergency card
                  </Link>
                  <button
                    type='button'
                    role='menuitem'
                    onClick={() => {
                      setDropdownOpen(false)
                      setFeedbackOpen(true)
                    }}
                    className='block w-full cursor-pointer px-4 py-2.5 text-left text-sm text-ink hover:bg-paper'
                  >
                    Give feedback
                  </button>
                  <div className='my-1 border-t border-line' />
                  <Link
                    role='menuitem'
                    href='/changelog'
                    onClick={() => setDropdownOpen(false)}
                    className='block px-4 py-2.5 text-sm text-ink hover:bg-paper'
                  >
                    Latest updates
                  </Link>
                  <Link
                    role='menuitem'
                    href='/docs'
                    onClick={() => setDropdownOpen(false)}
                    className='block px-4 py-2.5 text-sm text-ink hover:bg-paper'
                  >
                    API docs
                  </Link>
                  <div className='my-1 border-t border-line' />
                  <button
                    type='button'
                    role='menuitem'
                    onClick={() => {
                      void signout?.()
                      setDropdownOpen(false)
                    }}
                    className='block w-full cursor-pointer px-4 py-2.5 text-left text-sm text-primary-700 hover:bg-primary-50'
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <Popup
          open={treatmentOpen}
          title={editingTreatment ? 'Edit treatment' : 'Log treatment'}
          onClose={closeTreatment}
          footer={
            <button
              type='submit'
              form={treatmentFormId}
              disabled={isSavingTreatment}
              className='btn btn-primary min-h-[44px] w-full'
            >
              {isSavingTreatment && (
                <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white' />
              )}
              {isSavingTreatment
                ? 'Saving...'
                : editingTreatment
                  ? 'Save'
                  : 'Log treatment'}
            </button>
          }
        >
          <TreatmentModalContent
            key={
              editingTreatment?.uid ??
              `create-${person?.medication ?? ''}-${person?.monoclonalAntibody ?? ''}`
            }
            formId={treatmentFormId}
            treatment={editingTreatment}
            previousTreatment={editingTreatment ? undefined : treatments?.[0]}
            onSuccess={closeTreatment}
            onPendingChange={setIsSavingTreatment}
          />
        </Popup>

        <FeedbackModal visible={feedbackOpen} setVisible={setFeedbackOpen} />
      </>
    )
  }

  return null
}

export default Header
