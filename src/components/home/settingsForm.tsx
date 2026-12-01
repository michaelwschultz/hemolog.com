'use client'

import { useFormik } from 'formik'
import { type ReactElement, useState } from 'react'
import { track } from '@/components/shared/analytics'
import { useAuth } from '@/lib/auth'
import { useUserMutations } from '@/lib/hooks/useUserMutations'
import { useUserQuery } from '@/lib/hooks/useUserQuery'

const SEVERITY_OPTIONS = [
  { label: 'Mild', value: 'Mild' },
  { label: 'Moderate', value: 'Moderate' },
  { label: 'Severe', value: 'Severe' },
]

const HEMOPHILIA_TYPE_OPTIONS = [
  { label: 'A', value: 'A' },
  { label: 'B', value: 'B' },
  { label: 'Von Willebrand Disease', value: 'Von Willebrand Disease' },
]

const FACTOR_OPTIONS = [
  { label: 'Advate', value: 'Advate' },
  { label: 'Adynovate', value: 'Adynovate' },
  { label: 'Afstyla', value: 'Afstyla' },
  { label: 'Alprolix', value: 'Alprolix' },
  { label: 'Benefix', value: 'Benefix' },
  { label: 'Eloctate', value: 'Eloctate' },
  { label: 'Esperoct', value: 'Esperoct' },
  { label: 'Idelvion', value: 'Idelvion' },
  { label: 'Ixinity', value: 'Ixinity' },
  { label: 'Jivi', value: 'Jivi' },
  { label: 'Kogenate FS', value: 'Kogenate FS' },
  { label: 'Kovaltry', value: 'Kovaltry' },
  { label: 'NovoEight', value: 'NovoEight' },
  { label: 'NovoSeven', value: 'NovoSeven' },
  { label: 'NUWIQ', value: 'NUWIQ' },
  { label: 'Rebinyn', value: 'Rebinyn' },
  { label: 'Recombinate', value: 'Recombinate' },
  { label: 'Rixubis', value: 'Rixubis' },
  { label: 'Xyntha', value: 'Xyntha' },
]

const MONOCLONAL_ANTIBODY_OPTIONS = [{ label: 'Hemlibra', value: 'Hemlibra' }]

const INJECTION_FREQUENCY_OPTIONS = [
  { label: 'Weekly', value: 'Weekly' },
  { label: 'Every other week', value: 'Every other week' },
  { label: 'Monthly', value: 'Monthly' },
]

const SettingsForm = (): ReactElement => {
  const { user } = useAuth()
  const { person, isLoading } = useUserQuery(user?.uid)
  const { updateUser, isUpdating } = useUserMutations()

  const formik = useFormik({
    initialValues: {
      hemophiliaType: person?.hemophiliaType ?? '',
      severity: person?.severity ?? '',
      factor: person?.factor ? person.factor.toString() : '',
      medication: person?.medication ?? '',
      monoclonalAntibody: person?.monoclonalAntibody ?? '',
      injectionFrequency: person?.injectionFrequency ?? '',
    },
    enableReinitialize: true,
    onSubmit: (values) => {
      if (!user?.uid) return
      const cleaned = {
        ...values,
        factor: values.factor.trim(),
        medication: values.medication.trim(),
        monoclonalAntibody: values.monoclonalAntibody.trim(),
        injectionFrequency: values.monoclonalAntibody.trim()
          ? values.injectionFrequency
          : '',
      }
      track('Updated Profile', cleaned)
      updateUser({ uid: user.uid, userData: cleaned })
    },
  })

  const [filteredFactorOptions, setFilteredFactorOptions] =
    useState(FACTOR_OPTIONS)

  const filterFactorOptions = (currentValue: string) => {
    if (!currentValue) {
      setFilteredFactorOptions(FACTOR_OPTIONS)
      return
    }
    const lower = currentValue.toLowerCase()
    setFilteredFactorOptions(
      FACTOR_OPTIONS.filter((item) => item.value.toLowerCase().includes(lower))
    )
  }

  const handleHemophiliaTypeChange = (nextType: string) => {
    formik.setFieldValue('hemophiliaType', nextType)
    // Auto-fill standard clotting factor numbers for Hemophilia A/B while
    // leaving custom user entries editable.
    const currentFactor = formik.values.factor.trim()
    if (nextType === 'A' && (!currentFactor || currentFactor === '9')) {
      formik.setFieldValue('factor', '8')
    } else if (nextType === 'B' && (!currentFactor || currentFactor === '8')) {
      formik.setFieldValue('factor', '9')
    }
  }

  const showInjectionFrequency =
    formik.values.monoclonalAntibody.trim().length > 0 ||
    Boolean(formik.values.injectionFrequency)

  if (isLoading && !person) {
    return (
      <div className='animate-pulse space-y-5' aria-hidden='true'>
        <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
          <div className='h-16 rounded-xl bg-paper' />
          <div className='h-16 rounded-xl bg-paper' />
          <div className='h-16 rounded-xl bg-paper' />
          <div className='h-16 rounded-xl bg-paper' />
          <div className='h-16 rounded-xl bg-paper' />
        </div>
        <div className='h-10 w-32 rounded-full bg-line' />
      </div>
    )
  }

  return (
    <form onSubmit={formik.handleSubmit} className='space-y-5'>
      <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
        <div>
          <label
            htmlFor='hemophiliaType'
            className='mb-1.5 block text-sm font-medium text-ink'
          >
            Type of hemophilia
          </label>
          <select
            id='hemophiliaType'
            name='hemophiliaType'
            className='field min-h-[44px]'
            value={formik.values.hemophiliaType ?? ''}
            onChange={(e) => handleHemophiliaTypeChange(e.target.value)}
          >
            <option value=''>Select type</option>
            {HEMOPHILIA_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor='severity'
            className='mb-1.5 block text-sm font-medium text-ink'
          >
            Severity
          </label>
          <select
            id='severity'
            name='severity'
            className='field min-h-[44px]'
            value={formik.values.severity ?? ''}
            onChange={(e) => formik.setFieldValue('severity', e.target.value)}
          >
            <option value=''>Select severity</option>
            {SEVERITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor='factor'
            className='mb-1.5 block text-sm font-medium text-ink'
          >
            Factor number
          </label>
          <input
            id='factor'
            name='factor'
            type='text'
            inputMode='numeric'
            className='field min-h-[44px] font-mono'
            placeholder='8'
            onChange={formik.handleChange}
            value={formik.values.factor ?? ''}
          />
          <p className='mt-1 text-xs text-slate'>
            Clotting factor (e.g. 8 for A, 9 for B).
          </p>
        </div>

        <div>
          <label
            htmlFor='medication'
            className='mb-1.5 block text-sm font-medium text-ink'
          >
            Default medication
          </label>
          <input
            id='medication'
            name='medication'
            type='text'
            className='field min-h-[44px]'
            placeholder='Advate'
            value={formik.values.medication ?? ''}
            onChange={(e) => {
              formik.setFieldValue('medication', e.target.value)
              filterFactorOptions(e.target.value)
            }}
            list='factor-options'
          />
          <p className='mt-1 text-xs text-slate'>
            Pre-filled when logging new treatments.
          </p>
          <datalist id='factor-options'>
            {filteredFactorOptions.map((option) => (
              <option key={option.value} value={option.value} />
            ))}
          </datalist>
        </div>

        <div>
          <label
            htmlFor='monoclonalAntibody'
            className='mb-1.5 block text-sm font-medium text-ink'
          >
            Monoclonal antibody{' '}
            <span className='font-normal text-slate'>(optional)</span>
          </label>
          <input
            id='monoclonalAntibody'
            name='monoclonalAntibody'
            type='text'
            className='field min-h-[44px]'
            placeholder='Hemlibra'
            value={formik.values.monoclonalAntibody ?? ''}
            onChange={(e) =>
              formik.setFieldValue('monoclonalAntibody', e.target.value)
            }
            list='antibody-options'
          />
          <p className='mt-1 text-xs text-slate'>
            Adds the antibody option to Log treatment.
          </p>
          <datalist id='antibody-options'>
            {MONOCLONAL_ANTIBODY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} />
            ))}
          </datalist>
        </div>

        {showInjectionFrequency ? (
          <div>
            <label
              htmlFor='injectionFrequency'
              className='mb-1.5 block text-sm font-medium text-ink'
            >
              Antibody frequency{' '}
              <span className='font-normal text-slate'>(optional)</span>
            </label>
            <select
              id='injectionFrequency'
              name='injectionFrequency'
              className='field min-h-[44px]'
              value={formik.values.injectionFrequency ?? ''}
              onChange={(e) =>
                formik.setFieldValue('injectionFrequency', e.target.value)
              }
            >
              <option value=''>Select frequency</option>
              {INJECTION_FREQUENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className='flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4'>
        <div className='flex items-center gap-2'>
          <button
            type='submit'
            disabled={!formik.isValid || !formik.dirty || isUpdating}
            className='btn btn-primary min-h-[42px]'
          >
            {isUpdating ? (
              <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white' />
            ) : null}
            {isUpdating ? 'Saving...' : 'Save profile'}
          </button>
          {formik.dirty && !isUpdating ? (
            <button
              type='button'
              onClick={() => formik.resetForm()}
              className='btn btn-secondary min-h-[42px]'
            >
              Reset
            </button>
          ) : null}
        </div>
        {formik.dirty ? (
          <span className='text-xs font-medium text-slate'>
            Unsaved changes
          </span>
        ) : null}
      </div>
    </form>
  )
}

export default SettingsForm
