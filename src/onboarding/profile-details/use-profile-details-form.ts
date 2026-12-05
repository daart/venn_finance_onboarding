import { zodResolver } from '@hookform/resolvers/zod';
import type { SubmitEvent } from 'react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { getApiErrorMessage } from '@/api/error-handler';
import { useSubmitProfileDetails } from '@/api/profile-details';
import { useValidateCorporationNumber } from '@/api/validate-corporation-number';

import { FIELDS } from './constants';
import type { ProfileDetailsData } from './schema';
import { profileDetailsSchema } from './schema';

const CORPORATION_FIELD = FIELDS.CORPORATION_NUMBER.name;

export const useProfileDetailsForm = () => {
  const [validationTarget, setValidationTarget] = useState<string | null>(null);
  const submissionLock = useRef<'idle' | 'pending' | 'completed'>('idle');
  const {
    mutateAsync: submitProfileDetails,
    isSuccess: isSubmittedSuccessfully,
    reset: resetSubmission,
  } = useSubmitProfileDetails();

  const { validate, data, isFetching, isError } = useValidateCorporationNumber(validationTarget);

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileDetailsData>({
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      corporationNumber: '',
    },
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    shouldFocusError: false,
    resolver: zodResolver(profileDetailsSchema),
  });

  const corporationField = register(CORPORATION_FIELD, {
    onChange: () => {
      setValidationTarget(null);
    },
    onBlur: () => {
      if (isSubmittedSuccessfully) return;

      const value = getValues(CORPORATION_FIELD);

      const result = profileDetailsSchema.shape.corporationNumber.safeParse(value);

      if (result.success) {
        setValidationTarget(value);
        void validate(value).catch(() => undefined);
      } else {
        setValidationTarget(null);
      }
    },
  });

  let corporationError = errors.corporationNumber?.message;

  if (!corporationError && !isFetching) {
    if (isError) {
      corporationError = 'Unable to validate corporation number';
    } else if (data?.valid === false) {
      corporationError = data.message;
    }
  }

  const submit = async (formData: ProfileDetailsData) => {
    setValidationTarget(formData.corporationNumber);

    try {
      const result = await validate(formData.corporationNumber);

      if (!result.valid) {
        return;
      }
    } catch {
      // Corporation validation error is exposed through isError.
      return;
    }

    try {
      await submitProfileDetails(formData);
      submissionLock.current = 'completed';
    } catch (error) {
      setError('root.server', {
        type: 'server',
        message: getApiErrorMessage(error, 'Unable to submit profile details. Please try again.'),
      });
    }
  };

  const onFormChange = () => {
    if (submissionLock.current !== 'completed') return;

    submissionLock.current = 'idle';
    resetSubmission();
  };

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    if (submissionLock.current !== 'idle') {
      event.preventDefault();
      return;
    }

    // Another submit event can arrive before React renders the disabled button.
    submissionLock.current = 'pending';
    try {
      await handleSubmit(submit)(event);
    } finally {
      if (submissionLock.current === 'pending') {
        submissionLock.current = 'idle';
      }
    }
  };

  return {
    register,
    corporationField,
    corporationError,
    onFormChange,
    onSubmit,
    errors,
    isSubmitting,
    isValidatingCorporation: isFetching,
    isSubmittedSuccessfully,
    submissionError: errors.root?.server?.message,
  };
};
