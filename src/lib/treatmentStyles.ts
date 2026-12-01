import {
  TreatmentTypeEnum,
  type TreatmentTypeOptions,
} from '@/lib/db/treatments'

export interface TreatmentStyleMeta {
  key: TreatmentTypeOptions
  label: string
  buttonLabel: string
  chartColor: string
  dotClass: string
  badgeClass: string
  activeButtonClass: string
}

export const TREATMENT_TYPE_STYLES: Record<
  TreatmentTypeOptions,
  TreatmentStyleMeta
> = {
  [TreatmentTypeEnum.BLEED]: {
    key: TreatmentTypeEnum.BLEED,
    label: 'Bleed',
    buttonLabel: 'Bleed',
    chartColor: 'var(--color-primary-500)',
    dotClass: 'bg-primary-500',
    badgeClass: 'bg-primary-50 text-primary-800',
    activeButtonClass:
      'bg-primary-50 text-primary-800 border-2 border-primary-300 shadow-sm',
  },
  [TreatmentTypeEnum.PREVENTATIVE]: {
    key: TreatmentTypeEnum.PREVENTATIVE,
    label: 'Preventative',
    buttonLabel: 'Preventative',
    chartColor: 'var(--color-success-500)',
    dotClass: 'bg-success-500',
    badgeClass: 'bg-success-50 text-success-800',
    activeButtonClass:
      'bg-success-50 text-success-800 border-2 border-success-300 shadow-sm',
  },
  [TreatmentTypeEnum.PROPHY]: {
    key: TreatmentTypeEnum.PROPHY,
    label: 'Prophy',
    buttonLabel: 'Prophy',
    chartColor: 'var(--color-warning-500)',
    dotClass: 'bg-warning-500',
    badgeClass: 'bg-warning-50 text-warning-800',
    activeButtonClass:
      'bg-warning-50 text-warning-800 border-2 border-warning-300 shadow-sm',
  },
  [TreatmentTypeEnum.ANTIBODY]: {
    key: TreatmentTypeEnum.ANTIBODY,
    label: 'Antibody',
    buttonLabel: 'Monoclonal antibody',
    chartColor: 'var(--color-slate)',
    dotClass: 'bg-slate',
    badgeClass: 'bg-paper text-slate',
    activeButtonClass: 'bg-paper text-ink border-2 border-slate/50 shadow-sm',
  },
}

export const TREATMENT_TYPE_ORDER: TreatmentTypeOptions[] = [
  TreatmentTypeEnum.BLEED,
  TreatmentTypeEnum.PREVENTATIVE,
  TreatmentTypeEnum.PROPHY,
  TreatmentTypeEnum.ANTIBODY,
]

export function getTreatmentTypeMeta(
  type: TreatmentTypeOptions | string | undefined
): TreatmentStyleMeta {
  if (type && type in TREATMENT_TYPE_STYLES) {
    return TREATMENT_TYPE_STYLES[type as TreatmentTypeOptions]
  }
  return TREATMENT_TYPE_STYLES[TreatmentTypeEnum.PROPHY]
}
