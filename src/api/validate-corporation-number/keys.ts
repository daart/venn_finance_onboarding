import { ONBOARDING_QUERY_KEY } from '@/api/constants';

export const corporationNumberKey = (corpNumber: string) =>
  [ONBOARDING_QUERY_KEY, 'corporation-number', corpNumber] as const;
