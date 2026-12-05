import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { onTestFinished } from 'vitest';

import { PROFILE_FIELDS, VALID_PROFILE_DETAILS } from '../../../test/fixtures/profile-details';

export const fillProfileDetails = async (user: UserEvent) => {
  for (const { name, label } of PROFILE_FIELDS) {
    await user.type(screen.getByRole('textbox', { name: label }), VALID_PROFILE_DETAILS[name]);
  }
};

export const holdResponse = (respond: () => Response) => {
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  onTestFinished(() => release());

  return {
    release,
    respond: async () => {
      await pending;
      return respond();
    },
  };
};
