'use client'

import Link from 'next/link'
import type { ReactElement } from 'react'
import QRCode from 'react-qr-code'
import { useAuth } from '@/lib/auth'
import { useUserQuery } from '@/lib/hooks/useUserQuery'

interface Props {
  forPrint?: boolean
}

function formatDiagnosis(
  severity?: string,
  hemophiliaType?: string
): string | null {
  const cleanSeverity = severity?.trim()
  const cleanType = hemophiliaType?.trim()

  if (cleanType === 'Von Willebrand Disease') {
    return cleanSeverity ? `${cleanSeverity} ${cleanType}` : cleanType
  }
  if (cleanType) {
    return cleanSeverity
      ? `${cleanSeverity} Hemophilia ${cleanType}`
      : `Hemophilia ${cleanType}`
  }
  if (cleanSeverity) {
    return `${cleanSeverity} bleeding disorder`
  }
  return null
}

export default function EmergencyCard({
  forPrint = false,
}: Props): ReactElement {
  const { user } = useAuth()
  const { person, isLoading } = useUserQuery(user?.uid)

  // The auth profile may lack a photo (e.g. the seeded test user); the
  // Firestore person doc carries the same avatar, so use it as a fallback.
  const photoUrl = user?.photoUrl ?? person?.photoUrl ?? undefined
  const alertId = person?.alertId ?? user?.alertId
  const alertDisplayUrl = alertId
    ? `hemolog.com/emergency/${alertId}`
    : 'hemolog.com/emergency/...'
  const alertHref = alertId ? `/emergency/${alertId}` : null
  const diagnosis = formatDiagnosis(person?.severity, person?.hemophiliaType)

  if (forPrint) {
    return (
      <div
        className='emergency-card relative h-48 w-80 overflow-hidden rounded-xl bg-white shadow-lg'
        suppressHydrationWarning
      >
        <div className='relative h-14 w-full bg-primary-500'>
          <div className='absolute inset-y-0 left-0 flex flex-col justify-center px-4'>
            <p className='m-0 text-xs leading-[15px] font-bold text-white'>
              Emergency
            </p>
            <p className='m-0 text-xs leading-[15px] font-bold text-white'>
              Bleeding Disorder
            </p>
          </div>
          {photoUrl ? (
            <img
              src={photoUrl}
              alt='User avatar'
              className='absolute top-[26px] right-2 h-15 w-15 rounded-full border-4 border-white object-cover'
            />
          ) : null}
        </div>
        <div className='h-2' />
        <div className='flex gap-3 p-2'>
          <div className='shrink-0'>
            <div className='relative h-24 w-24 rounded-lg border-[3px] border-primary-500 p-1.5'>
              {alertId ? (
                <QRCode value={`https://${alertDisplayUrl}`} size={80} />
              ) : (
                <div className='h-full w-full animate-pulse rounded bg-line' />
              )}
              <img
                src='/images/blood-drop.png'
                alt=''
                aria-hidden='true'
                className='absolute -top-4.5 left-[34px] h-6 w-6 border-none'
              />
            </div>
          </div>
          <div className='min-w-0 flex-1 pl-1'>
            <p className='m-0 truncate text-xs leading-[15px] font-semibold text-night'>
              {person?.name || user?.name}
            </p>
            {diagnosis ? (
              <p className='m-0 text-xs leading-[15px] text-night/70'>
                {diagnosis}
              </p>
            ) : null}
            {person?.factor ? (
              <p className='m-0 text-xs leading-[15px] text-night/70'>
                Treat with factor {person.factor}
              </p>
            ) : null}
            <div className='pt-2'>
              <p className='m-0 mb-0.5 text-xs font-semibold text-night'>
                Scan or visit for treatment history
              </p>
              <p className='m-0 break-all text-[11px] leading-[14px] text-primary-600'>
                {alertDisplayUrl}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className='emergency-card relative w-full max-w-[525px] overflow-hidden rounded-2xl border border-line bg-white shadow-md'
      suppressHydrationWarning
    >
      <div className='relative flex h-[72px] w-full items-center bg-primary-500 px-5 sm:h-[84px] sm:px-6'>
        <div>
          <p className='m-0 text-base leading-tight font-bold text-white sm:text-lg'>
            Emergency
          </p>
          <p className='m-0 text-base leading-tight font-bold text-white sm:text-lg'>
            Bleeding Disorder
          </p>
        </div>

        {photoUrl ? (
          <img
            src={photoUrl}
            alt={person?.name || user?.name || 'User avatar'}
            className='absolute top-[30px] right-4 h-16 w-16 rounded-full border-4 border-white object-cover shadow-sm sm:top-[34px] sm:h-20 sm:w-20 sm:border-[6px]'
          />
        ) : null}
      </div>

      <div className='flex flex-col gap-4 p-4 pt-6 sm:flex-row sm:items-center sm:gap-5 sm:p-5 sm:pt-7'>
        <div className='shrink-0 self-start sm:self-center'>
          <div className='relative h-[116px] w-[116px] rounded-xl border-[3px] border-primary-500 bg-white p-2 sm:h-[132px] sm:w-[132px]'>
            {alertId && !isLoading ? (
              <QRCode
                value={`https://${alertDisplayUrl}`}
                size={112}
                style={{ width: '100%', height: '100%' }}
              />
            ) : (
              <div
                className='h-full w-full animate-pulse rounded bg-line/70'
                aria-hidden='true'
              />
            )}
            <img
              src='/images/blood-drop.png'
              alt=''
              aria-hidden='true'
              className='absolute -top-4 left-1/2 h-7 w-7 -translate-x-1/2 border-none'
            />
          </div>
        </div>

        <div className='min-w-0 flex-1'>
          {isLoading && !person ? (
            <div className='animate-pulse space-y-2.5' aria-hidden='true'>
              <div className='h-5 w-36 rounded bg-line' />
              <div className='h-4 w-48 rounded bg-line/70' />
              <div className='h-4 w-32 rounded bg-line/70' />
              <div className='mt-3 h-4 w-52 rounded bg-line/70' />
            </div>
          ) : (
            <>
              <p className='m-0 text-base leading-snug font-semibold text-night'>
                {person?.name || user?.name || 'Your name'}
              </p>
              <p className='m-0 mt-0.5 text-sm leading-snug text-night/75'>
                {diagnosis || 'Add your diagnosis in About you'}
              </p>
              {person?.factor ? (
                <p className='m-0 mt-0.5 text-sm leading-snug text-night/75'>
                  Treat with factor {person.factor}
                </p>
              ) : null}

              <div className='mt-3 border-t border-night/10 pt-3'>
                <p className='m-0 text-xs font-semibold text-night'>
                  Scan or visit for treatment history
                </p>
                {alertHref ? (
                  <Link
                    href={alertHref}
                    className='mt-0.5 inline-block break-all font-mono text-xs text-primary-600 hover:underline'
                  >
                    {alertDisplayUrl}
                  </Link>
                ) : (
                  <p className='m-0 mt-0.5 break-all font-mono text-xs text-night/60'>
                    {alertDisplayUrl}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
