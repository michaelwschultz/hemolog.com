'use client'

import Link from 'next/link'
import { type ReactElement, useEffect, useState } from 'react'
import FeedbackModal from '@/components/home/feedbackModal'
import EmergencySnippet from '@/components/shared/emergencySnippet'
import { appVersion } from '@/lib/appVersion'
import { useAuth } from '@/lib/auth'

export default function AppFooter(): ReactElement {
  const { user, loading } = useAuth()
  const [mounted, setMounted] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const alertId = !mounted || loading ? 'example' : user?.alertId || 'example'

  return (
    <>
      <footer className='mt-auto px-4 py-10 sm:px-6'>
        <div className='mb-8 h-px bg-line' />
        <div className='flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between'>
          <div className='max-w-md flex-1'>
            <p className='mb-2 text-xs font-medium tracking-[0.14em] text-slate uppercase'>
              Emergency link
            </p>
            <EmergencySnippet alertId={alertId} />
          </div>

          <div className='flex flex-wrap items-center gap-x-5 gap-y-2 text-sm'>
            <button
              type='button'
              onClick={() => setFeedbackOpen(true)}
              className='cursor-pointer font-medium text-primary-600 hover:text-primary-700'
            >
              Give feedback
            </button>
            <Link className='text-slate hover:text-ink' href='/docs'>
              API docs
            </Link>
            <Link className='text-slate hover:text-ink' href='/changelog'>
              Latest updates
            </Link>
            {appVersion ? (
              <span className='font-mono text-xs text-slate'>
                v{appVersion}
              </span>
            ) : null}
          </div>
        </div>
      </footer>
      <FeedbackModal visible={feedbackOpen} setVisible={setFeedbackOpen} />
    </>
  )
}
