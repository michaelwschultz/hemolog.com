import { IconPhone } from '@tabler/icons-react'
import Link from 'next/link'
import type React from 'react'
import TreatmentTable from '@/components/home/treatmentTable'
import { useAuth } from '@/lib/auth'
import type { TreatmentType } from '@/lib/db/treatments'
import { normalizeEmergencyContacts, toTelHref } from '@/lib/emergencyContacts'
import type { Person } from '@/lib/types/person'

interface Props {
  person: Person
  // Pre-fetched via /api/emergency — the visitor cannot read these from Firestore.
  treatments: TreatmentType[]
  isExample?: boolean
}

function formatResponderSummary(person: Person): string {
  const parts: string[] = []
  const severity = person.severity?.trim()
  const type = person.hemophiliaType?.trim()

  if (type === 'Von Willebrand Disease') {
    parts.push(severity ? `${severity} ${type}` : type)
  } else if (type) {
    parts.push(
      severity ? `${severity} Hemophilia ${type}` : `Hemophilia ${type}`
    )
  } else if (severity) {
    parts.push(`${severity} bleeding disorder`)
  }

  if (person.factor) {
    parts.push(`treat with factor ${person.factor}`)
  }

  return parts.join(', ')
}

export default function EmergencyInfo(props: Props): React.ReactElement {
  const { person, treatments, isExample = false } = props
  const { user } = useAuth()

  if (!person) {
    return (
      <div className='note'>
        <div className='note-title'>Not found</div>
        <p className='text-sm leading-relaxed text-slate'>
          This person's information could not be found.
        </p>
      </div>
    )
  }

  const contacts = normalizeEmergencyContacts(person.emergencyContacts)
  const isOwner = Boolean(user && user.uid === person.uid)
  const summary = formatResponderSummary(person)

  return (
    <>
      <div className='flex flex-shrink-0 items-center'>
        {person.photoUrl ? (
          <img
            src={person.photoUrl}
            alt={person.name || 'User'}
            className='h-12 w-12 rounded-full object-cover'
          />
        ) : (
          <div className='flex h-12 w-12 items-center justify-center rounded-full bg-line text-lg font-semibold text-slate'>
            {person.name?.charAt(0) || '?'}
          </div>
        )}

        <div className='flex flex-col pl-4'>
          <h2 className='m-0 font-sans text-xl font-semibold text-ink'>
            {person.name}
          </h2>
          {summary ? (
            <p className='m-0 mt-0.5 text-sm text-slate'>{summary}</p>
          ) : null}
        </div>
      </div>

      <div className='mt-8'>
        <div className='mb-3 flex items-center justify-between'>
          <h3 className='m-0 font-sans text-lg font-semibold text-ink'>
            Most recent treatments
          </h3>
        </div>
        {person.uid ? (
          <TreatmentTable
            limit={3}
            uid={person.uid}
            filterYear='All time'
            treatments={treatments}
          />
        ) : (
          <div className='note note-urgent'>
            <div className='note-title'>Missing user id</div>
            <p className='text-sm text-slate'>
              Treatment data cannot be loaded.
            </p>
          </div>
        )}
        <div className='note mt-4'>
          <div className='note-title'>Three most recent logs</div>
          <p className='text-sm leading-relaxed text-slate'>
            Check the date on each log. Only the latest three are shown. More
            history requires permission from {person.name?.split(' ')[0]}.
          </p>
        </div>
      </div>

      {contacts.length > 0 ? (
        <section aria-labelledby='responder-contacts-heading' className='mt-10'>
          <div className='mb-3 flex flex-wrap items-center gap-2'>
            <h3
              id='responder-contacts-heading'
              className='m-0 font-sans text-lg font-semibold text-ink'
            >
              Emergency contacts
            </h3>
            {isExample ? (
              <span className='rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-slate ring-1 ring-line'>
                Sample contacts
              </span>
            ) : null}
          </div>

          <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            {contacts.map((contact, index) => {
              const telHref = toTelHref(contact.phone)
              return (
                <div
                  key={`${contact.name}-${contact.phone}-${index}`}
                  className='surface flex items-center justify-between gap-4 p-4'
                >
                  <div className='min-w-0 flex-1'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <p className='m-0 truncate text-base font-medium text-ink'>
                        {contact.name}
                      </p>
                      {contact.relationship ? (
                        <span className='rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-slate'>
                          {contact.relationship}
                        </span>
                      ) : null}
                    </div>
                    <p className='m-0 mt-1 font-mono text-sm text-slate'>
                      {contact.phone}
                    </p>
                  </div>
                  {telHref ? (
                    <a
                      href={telHref}
                      aria-label={`Call ${contact.name}`}
                      className='btn btn-primary min-h-[44px] shrink-0 px-4'
                    >
                      <IconPhone size={16} aria-hidden='true' />
                      Call
                    </a>
                  ) : null}
                </div>
              )
            })}
          </div>
        </section>
      ) : isOwner ? (
        <section aria-labelledby='responder-contacts-heading' className='mt-10'>
          <h3
            id='responder-contacts-heading'
            className='m-0 mb-3 font-sans text-lg font-semibold text-ink'
          >
            Emergency contacts
          </h3>
          <div className='note flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <div className='note-title'>No emergency contacts yet</div>
              <p className='text-sm text-slate'>
                Add up to 3 people in your profile so responders can reach them
                in one tap.
              </p>
            </div>
            <Link
              href='/app/profile'
              className='btn btn-secondary btn-sm shrink-0 self-start sm:self-center'
            >
              Add in profile
            </Link>
          </div>
        </section>
      ) : null}
    </>
  )
}
