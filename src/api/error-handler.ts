import axios from 'axios';
import { z } from 'zod';

const errorSchema = z.object({
  message: z.string().trim().min(1),
});

export const getApiErrorMessage = (error: unknown, fallbackMessage: string): string => {
  if (axios.isAxiosError<unknown>(error) && error.response?.status === 400) {
    const result = errorSchema.safeParse(error.response.data);

    if (result.success) {
      return result.data.message;
    }
  }

  return fallbackMessage;
};
