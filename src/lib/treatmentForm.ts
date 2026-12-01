import {
  type TreatmentType,
  TreatmentTypeEnum,
  type TreatmentTypeOptions,
} from '@/lib/db/treatments'
import type { AttachedUserType } from '@/lib/types/users'

export interface TreatmentFormValues {
  brand: string
  cause: string
  date: string
  lot?: string
  sites: string
  type: TreatmentTypeOptions
  units: string
  uid?: string | null
}

export function validateTreatmentValues(
  values: TreatmentFormValues
): Partial<Record<keyof TreatmentFormValues, string>> {
  const errors: Partial<Record<keyof TreatmentFormValues, string>> = {}

  if (!values.date) {
    errors.date = 'Date is required'
  }

  if (values.type === TreatmentTypeEnum.ANTIBODY) {
    return errors
  }

  if (!values.brand.trim()) {
    errors.brand = 'Medication is required'
  }

  if (parsePositiveUnits(values.units) === null) {
    errors.units = 'Enter a whole number of units'
  }

  return errors
}

export function buildTreatmentPayload(
  values: TreatmentFormValues,
  user: AttachedUserType,
  monoclonalAntibody: string | undefined,
  existingCreatedAt?: string
): TreatmentType {
  const isAntibody = values.type === TreatmentTypeEnum.ANTIBODY
  const isBleed = values.type === TreatmentTypeEnum.BLEED
  const medicationBrand = isAntibody
    ? monoclonalAntibody || ''
    : values.brand.trim()
  const lot = values.lot?.trim() || ''

  return {
    cause: isBleed ? values.cause.trim() : '',
    createdAt: existingCreatedAt ?? new Date().toISOString(),
    deletedAt: null,
    date: values.date,
    medication: {
      brand: medicationBrand,
      lot: isAntibody ? undefined : lot,
      units: isAntibody ? 0 : (parsePositiveUnits(values.units) ?? 0),
    },
    sites: isBleed ? values.sites.trim() : '',
    type: values.type,
    user,
  }
}

export function getTreatmentFormInitialValues(
  treatment: TreatmentType | undefined,
  previousTreatment: TreatmentType | undefined,
  profileMedication: string | undefined,
  profileMonoclonalAntibody: string | undefined
): TreatmentFormValues {
  if (treatment) {
    const isAntibody = treatment.type === TreatmentTypeEnum.ANTIBODY
    const medication = treatment.medication

    return {
      brand: isAntibody
        ? profileMonoclonalAntibody || medication?.brand || ''
        : medication?.brand || '',
      cause: isAntibody ? '' : treatment.cause || '',
      date: treatment.date || formatToday(),
      lot: isAntibody ? '' : medication?.lot || '',
      sites: isAntibody ? '' : treatment.sites || '',
      type: treatment.type,
      units: isAntibody
        ? '0'
        : medication?.units != null
          ? String(medication.units)
          : '',
      uid: treatment.uid || null,
    }
  }

  // Create mode: prefill recurring regimen/medication defaults without leaking
  // bleed-specific details (type, sites, cause) or old database IDs.
  const previousWasAntibody =
    previousTreatment?.type === TreatmentTypeEnum.ANTIBODY &&
    Boolean(profileMonoclonalAntibody)
  const defaultType: TreatmentTypeOptions = previousWasAntibody
    ? TreatmentTypeEnum.ANTIBODY
    : previousTreatment?.type === TreatmentTypeEnum.PREVENTATIVE
      ? TreatmentTypeEnum.PREVENTATIVE
      : TreatmentTypeEnum.PROPHY

  const medication = previousTreatment?.medication
  const defaultBrand = previousWasAntibody
    ? profileMonoclonalAntibody || ''
    : medication?.brand || profileMedication || ''

  return {
    brand: defaultBrand,
    cause: '',
    date: formatToday(),
    lot: previousWasAntibody ? '' : medication?.lot || '',
    sites: '',
    type: defaultType,
    units: previousWasAntibody
      ? '0'
      : medication?.units != null && medication.units > 0
        ? String(medication.units)
        : '',
    uid: null,
  }
}

/** Whole IU count. Accepts common formatting like "3,500" or "3 500" and normalizes to a positive integer. */
function parsePositiveUnits(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null
  }
  if (typeof raw !== 'string') {
    return null
  }
  const normalized = raw.trim().replace(/[,\s]+/g, '')
  if (!/^\d+$/.test(normalized)) {
    return null
  }
  const units = Number(normalized)
  if (!Number.isSafeInteger(units) || units <= 0) {
    return null
  }
  return units
}

function formatToday(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
