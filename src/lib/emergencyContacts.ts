import type { EmergencyContact } from '@/lib/types/person'

export const MAX_EMERGENCY_CONTACTS = 3

export const RELATIONSHIP_SUGGESTIONS = [
  'Spouse',
  'Partner',
  'Parent',
  'Sibling',
  'Hematologist',
  'Caregiver',
  'Friend',
]

export const EXAMPLE_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    name: 'Alex Jordan',
    relationship: 'Spouse',
    phone: '(555) 010-1234',
  },
  {
    name: 'Dr. Priya Patel',
    relationship: 'Hematologist',
    phone: '(555) 010-5678',
  },
]

export function normalizeEmergencyContacts(raw: unknown): EmergencyContact[] {
  if (!Array.isArray(raw)) {
    return []
  }

  const normalized: EmergencyContact[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const name = typeof record.name === 'string' ? record.name.trim() : ''
    const phone = typeof record.phone === 'string' ? record.phone.trim() : ''
    const relationship =
      typeof record.relationship === 'string' ? record.relationship.trim() : ''

    if (!name && !phone) continue

    normalized.push({ name, relationship, phone })
    if (normalized.length >= MAX_EMERGENCY_CONTACTS) {
      break
    }
  }

  return normalized
}

export function countPhoneDigits(phone: string): number {
  return phone.replace(/\D/g, '').length
}

/** Converts user-entered phone formatting into a clean tel: URI for mobile dialing. */
export function toTelHref(phone: string): string {
  const trimmed = phone.trim()
  const hasLeadingPlus = trimmed.startsWith('+')
  const digits = trimmed.replace(/\D/g, '')
  if (!digits) {
    return ''
  }
  return `tel:${hasLeadingPlus ? '+' : ''}${digits}`
}
