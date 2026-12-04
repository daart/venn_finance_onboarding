import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent } from 'react'
import { useForm } from 'react-hook-form'
import { getProfileSubmissionError, submitProfileDetails } from '../api/requests'
import { corporationNumberSchema, profileDetailsSchema } from '../validation/profile-details'
import { useCorporationValidation } from './use-corporation-validation'

type SubmitFeedback =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; message: string }

export function useOnboardingForm() {
  const { check, invalidate, verify } = useCorporationValidation()
  const [feedback, setFeedback] = useState<SubmitFeedback>({ status: 'idle' })
  const submission = useRef<AbortController | 'succeeded' | null>(null)
  const {
    register,
    handleSubmit,
    getValues,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      corporationNumber: '',
    },
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(profileDetailsSchema),
  })

  useEffect(() => {
    return () => {
      const attempt = submission.current
      submission.current = null
      if (attempt instanceof AbortController) {
        attempt.abort()
      }
    }
  }, [])

  // React Hook Form focuses invalid fields in registration order.
  const fields = {
    firstName: register('firstName'),
    lastName: register('lastName'),
    phone: register('phone'),
    corporationNumber: register('corporationNumber'),
  }

  function onCorporationChange(event: ChangeEvent<HTMLInputElement>) {
    invalidate()
    return fields.corporationNumber.onChange(event)
  }

  function onCorporationBlur(event: FocusEvent<HTMLInputElement>) {
    const value = event.currentTarget.value
    const localValidation = fields.corporationNumber.onBlur(event)

    if (submission.current !== 'succeeded' && corporationNumberSchema.safeParse(value).success) {
      void verify(value)
    }

    return localValidation
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (submission.current !== null) {
      event.preventDefault()
      return
    }

    const controller = new AbortController()
    submission.current = controller
    setFeedback({ status: 'idle' })

    return handleSubmit(async (values) => {
      if (controller.signal.aborted) {
        return
      }

      const result = await verify(values.corporationNumber)
      if (controller.signal.aborted || getValues('corporationNumber') !== values.corporationNumber) {
        return
      }

      if (result.status !== 'valid') {
        if (result.status !== 'cancelled') {
          setFocus('corporationNumber')
        }
        return
      }

      try {
        await submitProfileDetails(values, controller.signal)
        if (!controller.signal.aborted) {
          submission.current = 'succeeded'
          setFeedback({ status: 'success' })
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setFeedback({ status: 'error', message: getProfileSubmissionError(error) })
        }
      }
    })(event).finally(() => {
      if (submission.current === controller) {
        submission.current = null
      }
    })
  }

  return {
    fields: {
      ...fields,
      corporationNumber: {
        ...fields.corporationNumber,
        onChange: onCorporationChange,
        onBlur: onCorporationBlur,
      },
    },
    errors,
    check,
    feedback,
    isSubmitting,
    readOnly: isSubmitting || feedback.status === 'success',
    onSubmit,
  }
}
