import { useMutation } from '@tanstack/react-query';

import { submitProfileDetails } from './requests';

export const useSubmitProfileDetails = () =>
  useMutation({
    mutationFn: submitProfileDetails,
    // Keep the write tied to the submit action that started it.
    networkMode: 'always',
    retry: false,
  });
