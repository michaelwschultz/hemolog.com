'use client'

import {
  IconCopy,
  IconExternalLink,
  IconEye,
  IconEyeOff,
  IconPrinter,
} from '@tabler/icons-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  type FormEvent,
  type ReactElement,
  useEffect,
  useId,
  useState,
} from 'react'
import toast from 'react-hot-toast'
import EmergencyCard from '@/components/home/emergencyCard'
import EmergencyContactsForm from '@/components/home/emergencyContactsForm'
import SettingsForm from '@/components/home/settingsForm'
import { track } from '@/components/shared/analytics'
import EmergencySnippet from '@/components/shared/emergencySnippet'
import { Popup } from '@/components/shared/popup'
import { useAuth } from '@/lib/auth'
import {
  maskApiKey,
  useApiKeysMutations,
  useApiKeysQuery,
} from '@/lib/hooks/useApiKeys'
import type { ApiKeyEntry } from '@/lib/types/users'

const ProfilePage = (): ReactElement => {
  const { user, signout } = useAuth()
  const router = useRouter()
  const keyInputId = useId()
  const deleteConfirmId = useId()

  const [deleteModalVisible, setDeleteModalVisible] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)
  const [keyPendingRevoke, setKeyPendingRevoke] = useState<ApiKeyEntry | null>(
    null
  )

  const { apiKeys, isLoading: isLoadingKeys } = useApiKeysQuery(user?.uid)
  const { createApiKey, revokeApiKey, isCreating, isRevoking } =
    useApiKeysMutations()
  const [newKeyDescription, setNewKeyDescription] = useState('')
  const [revealedKeyIds, setRevealedKeyIds] = useState<string[]>([])

  const activeApiKeys = apiKeys.filter((key) => !key.revokedAt)
  const revokedApiKeys = apiKeys.filter((key) => Boolean(key.revokedAt))

  const handleCreateKey = (event: FormEvent) => {
    event.preventDefault()
    if (!user?.uid || !newKeyDescription.trim() || isCreating) return
    createApiKey({ uid: user.uid, description: newKeyDescription.trim() })
    setNewKeyDescription('')
  }

  const handleCopyKey = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key)
      toast.success('Copied to clipboard')
    } catch {
      toast.error('Unable to copy. Reveal the key and copy it manually.')
    }
  }

  const toggleRevealKey = (id: string) => {
    setRevealedKeyIds((prev) =>
      prev.includes(id) ? prev.filter((k) => k !== id) : [...prev, id]
    )
  }

  useEffect(() => {
    track('Viewed Profile Page', {})
  }, [])

  const handleOnPrintClick = () => {
    track('Clicked Print Button', { page: '/app/profile' })
    router.push('/emergency/print')
  }

  const closeDeleteModal = () => {
    if (isDeletingAccount) return
    setDeleteModalVisible(false)
    setDeleteConfirmText('')
  }

  const canConfirmDelete =
    deleteConfirmText.trim().toUpperCase() === 'DELETE' && !isDeletingAccount

  const handleDeleteAccount = async () => {
    if (!canConfirmDelete) return
    if (!user?.token) {
      toast.error('Unable to delete account. Please sign in again and retry.')
      return
    }

    try {
      setIsDeletingAccount(true)
      track('Confirmed Delete Account', {})
      const response = await fetch('/api/delete-account', {
        method: 'DELETE',
        headers: {
          token: user.token,
        },
      })

      if (!response.ok) {
        const errorMessage = await response.text()
        throw new Error(errorMessage || 'Unable to delete account.')
      }

      toast.success(
        'Your account has been deleted. Thank you for trying Hemolog.'
      )
      setDeleteModalVisible(false)
      setDeleteConfirmText('')
      await signout?.()
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to delete account. Please try again.'
      toast.error(errorMessage)
    } finally {
      setIsDeletingAccount(false)
    }
  }

  const alertId = user?.alertId || 'example'

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='m-0 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl'>
          Profile
        </h1>
        <p className='mt-1 text-sm text-slate'>
          Manage your medical details, emergency card, and API access.
        </p>
      </div>

      {/* Primary clinical & emergency cards */}
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
        <section aria-labelledby='about-heading' className='surface p-5 sm:p-6'>
          <h2
            id='about-heading'
            className='m-0 font-sans text-lg font-medium tracking-tight text-ink'
          >
            About you
          </h2>
          <p className='mt-1 mb-5 text-sm text-slate'>
            Used to pre-fill new treatment logs and populate your emergency
            card.
          </p>
          <SettingsForm />
        </section>

        <section
          aria-labelledby='emergency-heading'
          className='surface flex flex-col p-5 sm:p-6'
        >
          <h2
            id='emergency-heading'
            className='m-0 font-sans text-lg font-medium tracking-tight text-ink'
          >
            In case of emergency
          </h2>
          <p className='mt-1 mb-4 text-sm leading-relaxed text-slate'>
            A medical worker can visit the URL on your card or scan the QR code
            with their phone for a quick summary of your diagnosis, factor, 3
            most recent logs, and emergency contacts.
          </p>

          <div className='mb-4 space-y-3'>
            <EmergencySnippet alertId={alertId} />
            <div className='flex flex-wrap gap-2'>
              <button
                type='button'
                onClick={handleOnPrintClick}
                className='btn btn-secondary min-h-[40px]'
              >
                <IconPrinter size={16} aria-hidden='true' />
                Print your card
              </button>
              <Link
                href={`/emergency/${alertId}`}
                className='btn btn-secondary min-h-[40px]'
              >
                <IconExternalLink size={16} aria-hidden='true' />
                Preview page
              </Link>
            </div>
          </div>

          <div className='mt-auto pt-2'>
            <EmergencyCard />
          </div>
        </section>
      </div>

      {/* Emergency contacts */}
      <section
        aria-labelledby='emergency-contacts-heading'
        className='surface p-5 sm:p-6'
      >
        <h2
          id='emergency-contacts-heading'
          className='m-0 font-sans text-lg font-medium tracking-tight text-ink'
        >
          Emergency contacts
        </h2>
        <p className='mt-1 mb-5 text-sm text-slate'>
          Shown publicly on your emergency page with one-tap call buttons for
          first responders.
        </p>
        <EmergencyContactsForm />
      </section>

      {/* Secondary developer tools */}
      <section
        aria-labelledby='api-keys-heading'
        className='surface p-5 sm:p-6'
      >
        <div className='flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between'>
          <div>
            <h2
              id='api-keys-heading'
              className='m-0 font-sans text-lg font-medium tracking-tight text-ink'
            >
              API keys
            </h2>
            <p className='mt-1 text-sm text-slate'>
              Create keys to log or read treatments from shortcuts, scripts, or
              other apps.
            </p>
          </div>
          <Link
            href='/docs'
            className='shrink-0 text-sm font-medium text-primary-600 hover:text-primary-700'
          >
            View API docs
          </Link>
        </div>

        <form
          onSubmit={handleCreateKey}
          className='mt-4 flex flex-col gap-2 sm:flex-row'
        >
          <label htmlFor={keyInputId} className='sr-only'>
            API key description
          </label>
          <input
            id={keyInputId}
            type='text'
            value={newKeyDescription}
            onChange={(e) => setNewKeyDescription(e.target.value)}
            placeholder='Key description (e.g. "iOS Shortcut")'
            className='field min-h-[42px] flex-1 text-sm'
            maxLength={50}
          />
          <button
            type='submit'
            disabled={isCreating || !newKeyDescription.trim()}
            className='btn btn-primary min-h-[42px] shrink-0'
          >
            {isCreating ? (
              <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white' />
            ) : null}
            {isCreating ? 'Creating...' : 'Create key'}
          </button>
        </form>

        <div className='mt-4 space-y-2'>
          {isLoadingKeys ? (
            <div className='animate-pulse space-y-2' aria-hidden='true'>
              <div className='h-14 rounded-xl bg-paper' />
              <div className='h-14 rounded-xl bg-paper' />
            </div>
          ) : activeApiKeys.length === 0 ? (
            <p className='text-sm text-slate'>No active API keys yet.</p>
          ) : (
            activeApiKeys.map((key) => {
              const isRevealed = revealedKeyIds.includes(key.id)
              return (
                <div
                  key={key.id}
                  className='flex flex-col gap-2 rounded-xl border border-line bg-paper/50 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between'
                >
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-medium text-ink'>
                      {key.description}
                    </p>
                    <code className='font-mono text-xs break-all text-slate'>
                      {isRevealed ? key.key : maskApiKey(key.key)}
                    </code>
                  </div>
                  <div className='flex shrink-0 items-center gap-1'>
                    <button
                      type='button'
                      onClick={() => handleCopyKey(key.key)}
                      className='inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate transition-colors hover:bg-surface hover:text-ink'
                      title='Copy key'
                      aria-label={`Copy ${key.description} key`}
                    >
                      <IconCopy className='h-4 w-4' />
                    </button>
                    <button
                      type='button'
                      onClick={() => toggleRevealKey(key.id)}
                      className='inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate transition-colors hover:bg-surface hover:text-ink'
                      title={isRevealed ? 'Hide key' : 'Reveal key'}
                      aria-label={
                        isRevealed
                          ? `Hide ${key.description} key`
                          : `Reveal ${key.description} key`
                      }
                    >
                      {isRevealed ? (
                        <IconEyeOff className='h-4 w-4' />
                      ) : (
                        <IconEye className='h-4 w-4' />
                      )}
                    </button>
                    <span
                      className='mx-1 h-4 w-px bg-line'
                      aria-hidden='true'
                    />
                    <button
                      type='button'
                      onClick={() => setKeyPendingRevoke(key)}
                      className='min-h-[36px] cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-primary-700 transition-colors hover:bg-primary-50'
                    >
                      Revoke
                    </button>
                  </div>
                </div>
              )
            })
          )}

          {revokedApiKeys.length > 0 ? (
            <details className='pt-2'>
              <summary className='cursor-pointer text-xs font-medium text-slate hover:text-ink'>
                Revoked keys ({revokedApiKeys.length})
              </summary>
              <div className='mt-2 space-y-2'>
                {revokedApiKeys.map((key) => (
                  <div
                    key={key.id}
                    className='flex items-center justify-between gap-3 rounded-xl border border-line/70 bg-paper/40 px-3.5 py-2 opacity-70'
                  >
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-sm text-ink line-through'>
                        {key.description}
                      </p>
                      <code className='font-mono text-xs text-slate'>
                        {maskApiKey(key.key)}
                      </code>
                    </div>
                    <span className='shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-xs text-slate ring-1 ring-line'>
                      Revoked
                    </span>
                  </div>
                ))}
              </div>
            </details>
          ) : null}
        </div>
      </section>

      {/* Isolated Danger Zone */}
      <section
        aria-labelledby='danger-zone-heading'
        className='note note-urgent flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6'
      >
        <div>
          <h2
            id='danger-zone-heading'
            className='m-0 font-sans text-lg font-medium tracking-tight text-ink'
          >
            Delete account
          </h2>
          <p className='mt-1 text-sm text-slate'>
            Permanently removes your profile, treatment history, API keys, and
            emergency card. This cannot be undone.
          </p>
        </div>

        <button
          type='button'
          onClick={() => {
            track('Opened Delete Account Modal', {})
            setDeleteModalVisible(true)
          }}
          className='btn btn-danger min-h-[42px] w-fit shrink-0'
        >
          Delete account
        </button>
      </section>

      <Popup
        open={Boolean(keyPendingRevoke)}
        title='Revoke this API key?'
        onClose={() => setKeyPendingRevoke(null)}
        footer={
          <div className='flex justify-end gap-2'>
            <button
              type='button'
              onClick={() => setKeyPendingRevoke(null)}
              className='btn btn-secondary'
            >
              Cancel
            </button>
            <button
              type='button'
              disabled={isRevoking}
              onClick={() => {
                if (user?.uid && keyPendingRevoke) {
                  track('Revoked API Key', {})
                  revokeApiKey({ id: keyPendingRevoke.id, uid: user.uid })
                  setKeyPendingRevoke(null)
                }
              }}
              className='btn btn-danger'
            >
              {isRevoking ? 'Revoking...' : 'Revoke key'}
            </button>
          </div>
        }
      >
        <p className='text-sm leading-relaxed text-slate'>
          Anything using{' '}
          <strong className='font-medium text-ink'>
            {keyPendingRevoke?.description}
          </strong>{' '}
          will immediately lose access to the Hemolog API. This cannot be
          undone.
        </p>
      </Popup>

      <Popup
        open={deleteModalVisible}
        title='Delete your account?'
        onClose={closeDeleteModal}
        footer={
          <div className='flex justify-end gap-2'>
            <button
              type='button'
              onClick={closeDeleteModal}
              disabled={isDeletingAccount}
              className='btn btn-secondary'
            >
              Cancel
            </button>
            <button
              type='button'
              onClick={handleDeleteAccount}
              disabled={!canConfirmDelete}
              className='btn btn-danger'
            >
              {isDeletingAccount ? (
                <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white' />
              ) : null}
              {isDeletingAccount ? 'Deleting...' : 'Delete account'}
            </button>
          </div>
        }
      >
        <div className='space-y-4'>
          <p className='text-sm leading-relaxed text-slate'>
            This permanently deletes your Hemolog profile, logged treatments,
            API keys, and emergency card. You will need to create a new account
            to return.
          </p>
          <div>
            <label
              htmlFor={deleteConfirmId}
              className='mb-1.5 block text-sm font-medium text-ink'
            >
              Type <span className='font-mono'>DELETE</span> to confirm
            </label>
            <input
              id={deleteConfirmId}
              type='text'
              autoComplete='off'
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder='DELETE'
              className='field min-h-[42px] font-mono text-sm'
            />
          </div>
        </div>
      </Popup>
    </div>
  )
}

export default ProfilePage
