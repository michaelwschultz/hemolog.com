'use client'

import { IconPlus, IconTrash } from '@tabler/icons-react'
import {
  type FormEvent,
  type ReactElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { track } from '@/components/shared/analytics'
import { useAuth } from '@/lib/auth'
import {
  countPhoneDigits,
  MAX_EMERGENCY_CONTACTS,
  normalizeEmergencyContacts,
  RELATIONSHIP_SUGGESTIONS,
} from '@/lib/emergencyContacts'
import { useUserMutations } from '@/lib/hooks/useUserMutations'
import { useUserQuery } from '@/lib/hooks/useUserQuery'
import type { EmergencyContact } from '@/lib/types/person'

interface DraftContact extends EmergencyContact {
  key: string
}

interface ContactErrors {
  name?: string
  phone?: string
}

function serializeContacts(contacts: EmergencyContact[]): string {
  return JSON.stringify(
    contacts.map((c) => ({
      name: c.name.trim(),
      relationship: c.relationship.trim(),
      phone: c.phone.trim(),
    }))
  )
}

export default function EmergencyContactsForm(): ReactElement {
  const { user } = useAuth()
  const { person, isLoading } = useUserQuery(user?.uid)
  const { updateUser, isUpdating } = useUserMutations()
  const relationshipListId = useId()
  const nextKeyRef = useRef(0)

  const makeKey = () => {
    nextKeyRef.current += 1
    return `contact-${nextKeyRef.current}`
  }

  const savedContacts = useMemo(
    () => normalizeEmergencyContacts(person?.emergencyContacts),
    [person?.emergencyContacts]
  )
  const savedSerialized = useMemo(
    () => serializeContacts(savedContacts),
    [savedContacts]
  )

  const [drafts, setDrafts] = useState<DraftContact[]>([])
  const [errors, setErrors] = useState<Record<string, ContactErrors>>({})
  const [hasInitialized, setHasInitialized] = useState(false)

  const isReady = !isLoading || Boolean(person)

  useEffect(() => {
    if (!isReady) return
    const parsed = JSON.parse(savedSerialized) as EmergencyContact[]
    setDrafts(
      parsed.map((contact) => {
        nextKeyRef.current += 1
        return {
          ...contact,
          key: `contact-${nextKeyRef.current}`,
        }
      })
    )
    setErrors({})
    setHasInitialized(true)
  }, [isReady, savedSerialized])

  const isDirty = useMemo(() => {
    if (!hasInitialized) return false
    return serializeContacts(drafts) !== savedSerialized
  }, [drafts, savedSerialized, hasInitialized])

  const addContact = () => {
    if (drafts.length >= MAX_EMERGENCY_CONTACTS) return
    setDrafts((prev) => [
      ...prev,
      { key: makeKey(), name: '', relationship: '', phone: '' },
    ])
  }

  const removeContact = (key: string) => {
    setDrafts((prev) => prev.filter((item) => item.key !== key))
    setErrors((prev) => {
      if (!(key in prev)) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const updateField = (
    key: string,
    field: keyof EmergencyContact,
    value: string
  ) => {
    setDrafts((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, [field]: value } : item
      )
    )
    if (field === 'name' || field === 'phone') {
      setErrors((prev) => {
        if (!prev[key]?.[field]) return prev
        return {
          ...prev,
          [key]: { ...prev[key], [field]: undefined },
        }
      })
    }
  }

  const handleReset = () => {
    setDrafts(
      savedContacts.map((contact) => ({
        ...contact,
        key: makeKey(),
      }))
    )
    setErrors({})
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!user?.uid || isUpdating) return

    const nextErrors: Record<string, ContactErrors> = {}
    const cleaned: EmergencyContact[] = []

    for (const draft of drafts) {
      const name = draft.name.trim()
      const relationship = draft.relationship.trim()
      const phone = draft.phone.trim()

      // Ignore completely blank draft cards.
      if (!name && !relationship && !phone) {
        continue
      }

      const rowError: ContactErrors = {}
      if (!name) {
        rowError.name = 'Name is required'
      }
      if (!phone) {
        rowError.phone = 'Phone number is required'
      } else if (countPhoneDigits(phone) < 7) {
        rowError.phone = 'Enter a valid phone number'
      }

      if (rowError.name || rowError.phone) {
        nextErrors[draft.key] = rowError
      } else {
        cleaned.push({ name, relationship, phone })
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    track('Updated Emergency Contacts', { count: cleaned.length })
    updateUser({
      uid: user.uid,
      userData: { emergencyContacts: cleaned },
    })
  }

  if (isLoading && !person) {
    return (
      <div className='animate-pulse space-y-3' aria-hidden='true'>
        <div className='h-24 rounded-xl bg-paper' />
        <div className='h-10 w-36 rounded-full bg-line' />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className='space-y-4'>
      <datalist id={relationshipListId}>
        {RELATIONSHIP_SUGGESTIONS.map((suggestion) => (
          <option key={suggestion} value={suggestion} />
        ))}
      </datalist>

      {drafts.length === 0 ? (
        <div className='rounded-xl border border-dashed border-line bg-paper/40 p-5 text-center'>
          <p className='text-sm font-medium text-ink'>
            No emergency contacts added yet
          </p>
          <p className='mt-1 text-sm text-slate'>
            Add 2–3 people (family, partner, or hematologist) so first
            responders can call them in one tap.
          </p>
          <button
            type='button'
            onClick={addContact}
            className='btn btn-secondary mt-4 min-h-[40px]'
          >
            <IconPlus size={16} aria-hidden='true' />
            Add emergency contact
          </button>
        </div>
      ) : (
        <div className='space-y-3'>
          {drafts.map((contact, index) => {
            const rowErrors = errors[contact.key]
            const nameId = `${contact.key}-name`
            const relationshipId = `${contact.key}-relationship`
            const phoneId = `${contact.key}-phone`

            return (
              <div
                key={contact.key}
                className='rounded-xl border border-line bg-paper/40 p-4'
              >
                <div className='mb-3 flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2'>
                    <span className='text-xs font-medium tracking-wide text-slate uppercase'>
                      Contact {index + 1}
                    </span>
                    {index === 0 ? (
                      <span className='rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-slate ring-1 ring-line'>
                        Primary
                      </span>
                    ) : null}
                  </div>
                  <button
                    type='button'
                    onClick={() => removeContact(contact.key)}
                    className='inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-primary-700 transition-colors hover:bg-primary-50'
                    aria-label={`Remove contact ${index + 1}`}
                  >
                    <IconTrash size={14} aria-hidden='true' />
                    Remove
                  </button>
                </div>

                <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
                  <div>
                    <label
                      htmlFor={nameId}
                      className='mb-1 block text-sm font-medium text-ink'
                    >
                      Name
                    </label>
                    <input
                      id={nameId}
                      type='text'
                      autoComplete='off'
                      value={contact.name}
                      onChange={(e) =>
                        updateField(contact.key, 'name', e.target.value)
                      }
                      placeholder='Alex Jordan'
                      aria-invalid={Boolean(rowErrors?.name)}
                      className='field min-h-[42px] text-sm'
                    />
                    {rowErrors?.name ? (
                      <p className='mt-1 text-xs text-primary-600'>
                        {rowErrors.name}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor={relationshipId}
                      className='mb-1 block text-sm font-medium text-ink'
                    >
                      Relationship{' '}
                      <span className='font-normal text-slate'>(optional)</span>
                    </label>
                    <input
                      id={relationshipId}
                      type='text'
                      autoComplete='off'
                      list={relationshipListId}
                      value={contact.relationship}
                      onChange={(e) =>
                        updateField(contact.key, 'relationship', e.target.value)
                      }
                      placeholder='Spouse, Hematologist'
                      className='field min-h-[42px] text-sm'
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={phoneId}
                      className='mb-1 block text-sm font-medium text-ink'
                    >
                      Phone number
                    </label>
                    <input
                      id={phoneId}
                      type='tel'
                      inputMode='tel'
                      autoComplete='off'
                      value={contact.phone}
                      onChange={(e) =>
                        updateField(contact.key, 'phone', e.target.value)
                      }
                      placeholder='(555) 123-4567'
                      aria-invalid={Boolean(rowErrors?.phone)}
                      className='field min-h-[42px] font-mono text-sm'
                    />
                    {rowErrors?.phone ? (
                      <p className='mt-1 text-xs text-primary-600'>
                        {rowErrors.phone}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            )
          })}

          {drafts.length < MAX_EMERGENCY_CONTACTS ? (
            <button
              type='button'
              onClick={addContact}
              className='btn btn-secondary min-h-[40px]'
            >
              <IconPlus size={16} aria-hidden='true' />
              Add another contact ({drafts.length}/{MAX_EMERGENCY_CONTACTS})
            </button>
          ) : (
            <p className='text-xs text-slate'>
              Up to {MAX_EMERGENCY_CONTACTS} contacts can be listed so first
              responders can scan them quickly.
            </p>
          )}
        </div>
      )}

      {drafts.length > 0 || isDirty ? (
        <div className='flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4'>
          <div className='flex items-center gap-2'>
            <button
              type='submit'
              disabled={!isDirty || isUpdating}
              className='btn btn-primary min-h-[42px]'
            >
              {isUpdating ? (
                <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white' />
              ) : null}
              {isUpdating ? 'Saving...' : 'Save contacts'}
            </button>
            {isDirty && !isUpdating ? (
              <button
                type='button'
                onClick={handleReset}
                className='btn btn-secondary min-h-[42px]'
              >
                Reset
              </button>
            ) : null}
          </div>
          {isDirty ? (
            <span className='text-xs font-medium text-slate'>
              Unsaved changes
            </span>
          ) : null}
        </div>
      ) : null}
    </form>
  )
}
