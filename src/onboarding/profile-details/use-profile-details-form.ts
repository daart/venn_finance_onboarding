import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { getApiErrorMessage } from '@/api/error-handler';
import { useSubmitProfileDetails } from '@/api/profile-details';
import { useValidateCorporationNumber } from '@/api/validate-corporation-number';

import {
  CORPORATION_VALIDATION_PENDING_TEXT,
  FIELDS,
  SUBMISSION_PENDING_TEXT,
  SUBMISSION_SUCCESS_TEXT,
} from './constants';
import type { ProfileDetailsData } from './schema';
import { profileDetailsSchema } from './schema';

const CORPORATION_FIELD = FIELDS.CORPORATION_NUMBER.name;

export const useProfileDetailsForm = () => {
  const [validationTarget, setValidationTarget] = useState<string | null>(null);

  const {
    mutateAsync: submitProfileDetails,
    isSuccess: isSubmittedSuccessfully,
    reset: resetSubmission,
  } = useSubmitProfileDetails();

  const {
    validate,
    data,
    isFetching: isValidatingCorporation,
    isError,
  } = useValidateCorporationNumber(validationTarget);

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

  if (!corporationError && !isValidatingCorporation) {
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
    } catch (error) {
      setError('root.server', {
        type: 'server',
        message: getApiErrorMessage(error, 'Unable to submit profile details. Please try again.'),
      });
    }
  };

  const onFormChange = () => {
    if (isSubmittedSuccessfully) {
      resetSubmission();
    }
  };

  const corporationStatus =
    isValidatingCorporation && !isSubmitting ? CORPORATION_VALIDATION_PENDING_TEXT : undefined;

  const isSubmitDisabled = isSubmitting || isSubmittedSuccessfully;

  let submissionStatus: string | null = null;

  if (isSubmittedSuccessfully) {
    submissionStatus = SUBMISSION_SUCCESS_TEXT;
  } else if (isSubmitting) {
    submissionStatus = SUBMISSION_PENDING_TEXT;
  }

  return {
    register,
    corporationField,
    corporationError,
    corporationStatus,
    onFormChange,
    onSubmit: handleSubmit(submit),
    errors,
    isSubmitting,
    isSubmitDisabled,
    isValidatingCorporation,
    isSubmittedSuccessfully,
    submissionStatus,
    submissionError: isSubmitting ? undefined : errors.root?.server?.message,
  };
};
