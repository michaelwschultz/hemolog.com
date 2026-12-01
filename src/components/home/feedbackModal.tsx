'use client'

import { useFormik } from 'formik'
import type React from 'react'
import { useId, useRef } from 'react'

import { Popup } from '@/components/shared/popup'
import { useAuth } from '@/lib/auth'
import type { FeedbackType } from '@/lib/db/feedback'
import { useFeedbackMutations } from '@/lib/hooks/useFeedbackMutations'
import type { AttachedUserType } from '@/lib/types/users'

interface FeedbackModalProps {
  visible: boolean
  setVisible: (flag: boolean) => void
}

export default function FeedbackModal(
  props: FeedbackModalProps
): React.ReactElement {
  const { visible, setVisible } = props
  const { user } = useAuth()
  const formId = useId()
  const messageId = useId()
  const errorId = useId()
  const resetFormRef = useRef<(() => void) | null>(null)

  const { createFeedback, isCreating } = useFeedbackMutations({
    onCreateSuccess: () => {
      setVisible(false)
      resetFormRef.current?.()
    },
  })

  const formik = useFormik({
    initialValues: {
      message: '',
    },
    validate: (values) => {
      const errors: { message?: string } = {}
      if (!values.message.trim()) {
        errors.message = 'Please enter a short note before sending.'
      }
      return errors
    },
    onSubmit: (values) => {
      const feedbackUser: AttachedUserType = {
        email: user?.email || '',
        name: user?.name || '',
        photoUrl: user?.photoUrl || '',
        uid: user?.uid || '',
      }

      const feedbackPayload: FeedbackType = {
        message: values.message.trim(),
        createdAt: new Date().toISOString(),
        user: feedbackUser,
      }

      createFeedback(feedbackPayload)
    },
  })
  resetFormRef.current = formik.resetForm

  const closeModal = () => {
    setVisible(false)
    formik.resetForm()
  }

  const showError = Boolean(
    (formik.touched.message || formik.submitCount > 0) && formik.errors.message
  )

  return (
    <Popup
      open={visible}
      title='Feedback'
      onClose={closeModal}
      footer={
        <div className='flex justify-end gap-2'>
          <button
            type='button'
            className='btn btn-secondary'
            onClick={closeModal}
          >
            Cancel
          </button>
          <button
            type='submit'
            form={formId}
            className='btn btn-primary'
            disabled={isCreating || !formik.values.message.trim()}
          >
            {isCreating && (
              <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white' />
            )}
            {isCreating ? 'Sending...' : 'Send feedback'}
          </button>
        </div>
      }
    >
      <p className='text-sm leading-relaxed text-slate'>
        If you've run into a bug or have an idea for how Hemolog could work
        better for you, let me know.
      </p>
      <form id={formId} className='mt-4' onSubmit={formik.handleSubmit}>
        <label
          htmlFor={messageId}
          className='mb-1.5 block text-sm font-medium text-ink'
        >
          Your feedback
        </label>
        <textarea
          id={messageId}
          name='message'
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          placeholder="Your thoughts are appreciated, feel free to write as much or as little as you'd like."
          value={formik.values.message}
          aria-invalid={showError}
          aria-describedby={showError ? errorId : undefined}
          rows={4}
          className='field resize-y'
        />
        {showError && (
          <p id={errorId} className='mt-1 text-sm text-primary-600'>
            {formik.errors.message}
          </p>
        )}
      </form>
    </Popup>
  )
}
