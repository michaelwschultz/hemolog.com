import { useFormik } from 'formik'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { track } from '@/components/shared/analytics'
import { useAuth } from '@/lib/auth'
import {
  type TreatmentType,
  TreatmentTypeEnum,
  type TreatmentTypeOptions,
} from '@/lib/db/treatments'
import { useTreatmentMutations } from '@/lib/hooks/useTreatmentMutations'
import { useUserQuery } from '@/lib/hooks/useUserQuery'
import {
  buildTreatmentPayload,
  getTreatmentFormInitialValues,
  type TreatmentFormValues,
  validateTreatmentValues,
} from '@/lib/treatmentForm'
import { TREATMENT_TYPE_STYLES } from '@/lib/treatmentStyles'
import type { AttachedUserType } from '@/lib/types/users'

interface TreatmentModalProps {
  formId: string
  treatment?: TreatmentType
  previousTreatment?: TreatmentType
  onSuccess?: () => void
  onPendingChange?: (pending: boolean) => void
}

const PRIMARY_TYPES: TreatmentTypeOptions[] = [
  TreatmentTypeEnum.PROPHY,
  TreatmentTypeEnum.BLEED,
  TreatmentTypeEnum.PREVENTATIVE,
]

export default function TreatmentModalContent(props: TreatmentModalProps) {
  const { formId, treatment, previousTreatment, onSuccess, onPendingChange } =
    props
  const { user } = useAuth()
  const { person } = useUserQuery(user?.uid)

  const dateId = useId()
  const dateErrorId = useId()
  const brandId = useId()
  const brandErrorId = useId()
  const unitsId = useId()
  const unitsErrorId = useId()
  const lotId = useId()
  const sitesId = useId()
  const causeId = useId()

  const hasSubmittedRef = useRef(false)
  const onSuccessRef = useRef(onSuccess)
  onSuccessRef.current = onSuccess

  const mutations = useTreatmentMutations({
    onCreateSuccess: () => onSuccessRef.current?.(),
    onUpdateSuccess: () => onSuccessRef.current?.(),
    onError: () => {
      hasSubmittedRef.current = false
    },
  })
  const mutationsRef = useRef(mutations)
  mutationsRef.current = mutations

  const isSubmitting = mutations.isCreating || mutations.isUpdating

  useEffect(() => {
    onPendingChange?.(isSubmitting)
    return () => {
      onPendingChange?.(false)
    }
  }, [isSubmitting, onPendingChange])

  const userRef = useRef(user)
  userRef.current = user

  const personRef = useRef(person)
  personRef.current = person

  const treatmentRef = useRef(treatment)
  treatmentRef.current = treatment

  const submitTreatment = useCallback((values: TreatmentFormValues) => {
    const treatmentUser: AttachedUserType = {
      email: userRef.current?.email || '',
      name: userRef.current?.name || '',
      photoUrl: userRef.current?.photoUrl || '',
      uid: userRef.current?.uid || '',
    }

    const payload = buildTreatmentPayload(
      values,
      treatmentUser,
      personRef.current?.monoclonalAntibody
    )

    track('Logged Treatment', {
      type: values.type,
    })

    if (treatmentRef.current?.uid) {
      mutationsRef.current.updateTreatment({
        uid: treatmentRef.current.uid,
        userUid: userRef.current?.uid || '',
        data: {
          ...payload,
          createdAt: treatmentRef.current.createdAt,
        },
      })
      return
    }

    mutationsRef.current.createTreatment(payload)
  }, [])

  const submitTreatmentRef = useRef(submitTreatment)
  submitTreatmentRef.current = submitTreatment

  const onSubmit = useCallback((values: TreatmentFormValues) => {
    if (hasSubmittedRef.current) {
      return
    }
    hasSubmittedRef.current = true

    if (treatmentRef.current && !treatmentRef.current.uid) {
      toast.error('Treatment database entry not found')
      hasSubmittedRef.current = false
      return
    }

    submitTreatmentRef.current(values)
  }, [])

  const [initialValues] = useState(() =>
    getTreatmentFormInitialValues(
      treatment,
      previousTreatment,
      person?.medication,
      person?.monoclonalAntibody
    )
  )

  const formik = useFormik({
    initialValues,
    enableReinitialize: false,
    validate: validateTreatmentValues,
    onSubmit,
  })

  const formikRef = useRef(formik)
  formikRef.current = formik

  const selectTreatmentType = (type: TreatmentTypeOptions) => {
    const current = formikRef.current.values
    if (type === TreatmentTypeEnum.ANTIBODY) {
      formikRef.current.setValues({
        ...current,
        type,
        brand: personRef.current?.monoclonalAntibody || '',
        cause: '',
        sites: '',
        units: '0',
        lot: '',
      })
      return
    }

    const leavingAntibody = current.type === TreatmentTypeEnum.ANTIBODY
    formikRef.current.setValues({
      ...current,
      type,
      cause: type === TreatmentTypeEnum.BLEED ? current.cause : '',
      sites: type === TreatmentTypeEnum.BLEED ? current.sites : '',
      ...(leavingAntibody
        ? {
            brand: personRef.current?.medication || '',
            cause: '',
            sites: '',
            units: '',
            lot: '',
          }
        : {}),
    })
  }

  const inputBase = 'field min-h-[44px] px-4 py-2.5 text-base'
  const typeButtonBase =
    'rounded-xl px-2.5 sm:px-3 text-sm font-medium transition-all active:scale-[0.98] min-h-[44px] cursor-pointer'
  const inactiveTypeButton =
    'bg-paper text-slate border border-line hover:bg-line/60 hover:text-ink'
  const showBleedFields = formik.values.type === TreatmentTypeEnum.BLEED
  const showMedicationFields = formik.values.type !== TreatmentTypeEnum.ANTIBODY

  const showDateError = Boolean(
    (formik.touched.date || formik.submitCount > 0) && formik.errors.date
  )
  const showBrandError = Boolean(
    (formik.touched.brand || formik.submitCount > 0) && formik.errors.brand
  )
  const showUnitsError = Boolean(
    (formik.touched.units || formik.submitCount > 0) && formik.errors.units
  )

  return (
    <form id={formId} onSubmit={formik.handleSubmit} className='space-y-4'>
      <fieldset className='m-0 border-0 p-0 pb-1'>
        <legend className='mb-3 text-xs font-medium tracking-wide text-slate uppercase'>
          Treatment type
        </legend>
        <div className='grid grid-cols-3 gap-3'>
          {PRIMARY_TYPES.map((typeOption) => {
            const meta = TREATMENT_TYPE_STYLES[typeOption]
            const isSelected = formik.values.type === typeOption
            return (
              <button
                key={typeOption}
                type='button'
                aria-pressed={isSelected}
                onClick={() => selectTreatmentType(typeOption)}
                className={`${typeButtonBase} ${
                  isSelected ? meta.activeButtonClass : inactiveTypeButton
                }`}
              >
                {meta.buttonLabel}
              </button>
            )
          })}
        </div>

        {person?.monoclonalAntibody && (
          <button
            type='button'
            aria-pressed={formik.values.type === TreatmentTypeEnum.ANTIBODY}
            onClick={() => selectTreatmentType(TreatmentTypeEnum.ANTIBODY)}
            className={`mt-3 w-full ${typeButtonBase} ${
              formik.values.type === TreatmentTypeEnum.ANTIBODY
                ? TREATMENT_TYPE_STYLES[TreatmentTypeEnum.ANTIBODY]
                    .activeButtonClass
                : inactiveTypeButton
            }`}
          >
            {TREATMENT_TYPE_STYLES[TreatmentTypeEnum.ANTIBODY].buttonLabel}
          </button>
        )}
      </fieldset>

      <div>
        <label
          htmlFor={dateId}
          className='mb-1.5 block text-sm font-medium text-ink'
        >
          Date
        </label>
        <input
          id={dateId}
          name='date'
          type='date'
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          value={formik.values.date}
          aria-invalid={showDateError}
          aria-describedby={showDateError ? dateErrorId : undefined}
          className={inputBase}
        />
        {showDateError && (
          <p id={dateErrorId} className='mt-1 text-sm text-primary-600'>
            {formik.errors.date}
          </p>
        )}
      </div>

      {showMedicationFields && (
        <>
          <div>
            <label
              htmlFor={brandId}
              className='mb-1.5 block text-sm font-medium text-ink'
            >
              Medication
            </label>
            <input
              id={brandId}
              name='brand'
              type='text'
              autoComplete='off'
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder='Brand name'
              value={formik.values.brand}
              aria-invalid={showBrandError}
              aria-describedby={showBrandError ? brandErrorId : undefined}
              className={inputBase}
            />
            {showBrandError && (
              <p id={brandErrorId} className='mt-1 text-sm text-primary-600'>
                {formik.errors.brand}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={unitsId}
              className='mb-1.5 block text-sm font-medium text-ink'
            >
              Units
            </label>
            <div className='relative'>
              <input
                id={unitsId}
                name='units'
                type='text'
                inputMode='numeric'
                autoComplete='off'
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder='3000'
                value={formik.values.units}
                aria-invalid={showUnitsError}
                aria-describedby={showUnitsError ? unitsErrorId : undefined}
                className={`${inputBase} pr-12 font-mono`}
              />
              <span
                aria-hidden='true'
                className='pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 font-mono text-xs font-medium text-slate'
              >
                IU
              </span>
            </div>
            {showUnitsError && (
              <p id={unitsErrorId} className='mt-1 text-sm text-primary-600'>
                {formik.errors.units}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={lotId}
              className='mb-1.5 block text-sm font-medium text-ink'
            >
              Lot number{' '}
              <span className='font-normal text-slate'>(optional)</span>
            </label>
            <input
              id={lotId}
              name='lot'
              type='text'
              autoComplete='off'
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder='Lot number'
              value={formik.values.lot}
              className={inputBase}
            />
          </div>
        </>
      )}

      {showBleedFields && (
        <>
          <div>
            <label
              htmlFor={sitesId}
              className='mb-1.5 block text-sm font-medium text-ink'
            >
              Bleed sites{' '}
              <span className='font-normal text-slate'>(optional)</span>
            </label>
            <input
              id={sitesId}
              name='sites'
              type='text'
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder='Left ankle, right knee'
              value={formik.values.sites}
              className={inputBase}
            />
          </div>

          <div>
            <label
              htmlFor={causeId}
              className='mb-1.5 block text-sm font-medium text-ink'
            >
              Cause <span className='font-normal text-slate'>(optional)</span>
            </label>
            <input
              id={causeId}
              name='cause'
              type='text'
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder='Ran into a door'
              value={formik.values.cause}
              className={inputBase}
            />
          </div>
        </>
      )}
    </form>
  )
}
