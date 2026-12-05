import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';

import { corporationNumberKey } from './keys';
import { validateCorporationNumber } from './requests';

const corporationOptions = (corpNumber: string) =>
  queryOptions({
    queryKey: corporationNumberKey(corpNumber),
    queryFn: ({ signal }) => validateCorporationNumber(corpNumber, signal),
    staleTime: 30_000,
    // Surface connection failures during the current validation attempt.
    networkMode: 'always',
    retry: false,
  });

export const useValidateCorporationNumber = (corpNumber: string | null) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    ...corporationOptions(corpNumber ?? ''),
    enabled: false,
  });

  const validate = (value: string) => queryClient.query(corporationOptions(value));

  return {
    validate,
    data: corpNumber !== null ? query.data : undefined,
    isFetching: corpNumber !== null && query.isFetching,
    isError: corpNumber !== null && query.isError,
  };
};
