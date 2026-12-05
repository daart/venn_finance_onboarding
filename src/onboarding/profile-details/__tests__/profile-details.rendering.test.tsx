import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PROFILE_FIELDS } from '@/test/fixtures/profile-details';
import { renderWithProviders } from '@/test/renderer';

import { ProfileDetails } from '../profile-details';

describe('Profile details rendering', () => {
  it('renders the onboarding form with all fields empty', () => {
    renderWithProviders(<ProfileDetails />);

    expect(screen.getByRole('heading', { name: 'Onboarding Form', level: 1 })).toBeVisible();
    for (const { label } of PROFILE_FIELDS) {
      const field = screen.getByRole('textbox', { name: label });
      expect(field).toHaveValue('');
      expect(field).toBeRequired();
    }
  });

  it('renders the submit button enabled', () => {
    renderWithProviders(<ProfileDetails />);

    const submitButton = screen.getByRole('button', { name: 'Submit' });

    expect(submitButton).toBeEnabled();
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('does not display validation errors initially', () => {
    renderWithProviders(<ProfileDetails />);

    for (const { requiredError } of PROFILE_FIELDS) {
      expect(screen.queryByText(requiredError)).not.toBeInTheDocument();
    }
  });

  it('does not display submission feedback initially', () => {
    renderWithProviders(<ProfileDetails />);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it('shows validation errors when empty fields lose focus', async () => {
    const { user } = renderWithProviders(<ProfileDetails />);

    await user.tab();

    for (const { label, requiredError } of PROFILE_FIELDS) {
      const field = screen.getByRole('textbox', { name: label });

      expect(field).toHaveFocus();
      expect(screen.queryByText(requiredError)).not.toBeInTheDocument();

      await user.tab();

      expect(await screen.findByText(requiredError)).toBeVisible();
      expect(field).toHaveAccessibleDescription(requiredError);
    }
  });
});
