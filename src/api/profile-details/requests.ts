import { apiClient } from '@/api/client';

type ProfileDetailsPayload = {
  firstName: string;
  lastName: string;
  phone: string;
  corporationNumber: string;
};

export const submitProfileDetails = async ({
  firstName,
  lastName,
  phone,
  corporationNumber,
}: ProfileDetailsPayload): Promise<void> => {
  await apiClient.post('/profile-details', {
    firstName,
    lastName,
    phone,
    corporationNumber,
  });
};
