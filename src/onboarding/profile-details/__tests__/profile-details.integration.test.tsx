import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, onTestFinished } from 'vitest';

import {
  CORPORATION_NUMBER_VALIDATION_ROUTE,
  INVALID_CORPORATION_NUMBER,
  INVALID_CORPORATION_RESPONSE,
  PROFILE_DETAILS_SUBMISSION_ROUTE,
  PROFILE_FIELDS,
  SUBMISSION_FAILURE_CASES,
  VALID_CORPORATION_RESPONSE,
  VALID_PROFILE_DETAILS,
} from '@/test/fixtures/profile-details';
import { server } from '@/test/mocks/server';
import { renderWithProviders } from '@/test/renderer';

import { ProfileDetails } from '../profile-details';
import { fillProfileDetails, holdResponse } from './helpers';

const pendingMessage = 'Submitting profile details…';
const successMessage = 'Profile details submitted successfully.';
const validNumber = VALID_PROFILE_DETAILS.corporationNumber;

describe('Profile details integration', () => {
  it('validates the corporation number on blur before submitting the profile', async () => {
    const requests: string[] = [];
    const submissions: unknown[] = [];
    server.use(
      http.get(CORPORATION_NUMBER_VALIDATION_ROUTE, ({ params }) => {
        requests.push('GET ' + params.number);
        return HttpResponse.json(VALID_CORPORATION_RESPONSE);
      }),
      http.post(PROFILE_DETAILS_SUBMISSION_ROUTE, async ({ request }) => {
        requests.push('POST');
        submissions.push(await request.json());
        return new HttpResponse(null, { status: 200 });
      }),
    );
    const { user } = renderWithProviders(<ProfileDetails />);
    const corporation = screen.getByRole('textbox', { name: 'Corporation Number' });

    await fillProfileDetails(user);
    expect(requests).toEqual([]);
    await user.tab();
    await waitFor(() => {
      expect(requests).toEqual(['GET ' + validNumber]);
      expect(corporation).toHaveAttribute('aria-busy', 'false');
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText(successMessage)).toBeVisible();
    expect(requests).toEqual(['GET ' + validNumber, 'POST']);
    expect(submissions).toEqual([VALID_PROFILE_DETAILS]);
  });

  it('shows required errors on submit and lets the user correct local and remote errors', async () => {
    const checks: string[] = [];
    const submissions: unknown[] = [];
    server.use(
      http.get<{ number: string }>(CORPORATION_NUMBER_VALIDATION_ROUTE, ({ params }) => {
        checks.push(params.number);
        return params.number === INVALID_CORPORATION_NUMBER
          ? HttpResponse.json(INVALID_CORPORATION_RESPONSE, { status: 404 })
          : HttpResponse.json(VALID_CORPORATION_RESPONSE);
      }),
      http.post(PROFILE_DETAILS_SUBMISSION_ROUTE, async ({ request }) => {
        submissions.push(await request.json());
        return HttpResponse.text('OK');
      }),
    );
    const { user } = renderWithProviders(<ProfileDetails />);
    const submit = screen.getByRole('button', { name: 'Submit' });
    const phone = screen.getByRole('textbox', { name: 'Phone Number' });
    const corporation = screen.getByRole('textbox', { name: 'Corporation Number' });

    await user.click(submit);
    for (const { label, requiredError } of PROFILE_FIELDS) {
      expect(await screen.findByText(requiredError)).toBeVisible();
      const field = screen.getByRole('textbox', { name: label });
      expect(field).toHaveAccessibleDescription(requiredError);
      expect(field).not.toHaveFocus();
    }
    expect(checks).toEqual([]);
    expect(submissions).toEqual([]);

    await user.type(
      screen.getByRole('textbox', { name: 'First Name' }),
      VALID_PROFILE_DETAILS.firstName,
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Last Name' }),
      VALID_PROFILE_DETAILS.lastName,
    );
    await user.type(phone, '+1416-555-0123');
    await user.tab();
    expect(await screen.findByText('Invalid phone number format')).toBeVisible();

    await user.type(corporation, '12345678');
    await user.tab();
    expect(await screen.findByText('Corporation number must contain 9 characters')).toBeVisible();
    expect(checks).toEqual([]);

    await user.clear(phone);
    await user.type(phone, VALID_PROFILE_DETAILS.phone);
    await user.clear(corporation);
    await user.type(corporation, INVALID_CORPORATION_NUMBER);
    await user.tab();
    expect(await screen.findByText(INVALID_CORPORATION_RESPONSE.message)).toBeVisible();
    expect(phone).not.toHaveAttribute('aria-invalid');

    await user.click(submit);
    await waitFor(() => expect(submit).toBeEnabled());
    expect(submissions).toEqual([]);

    await user.clear(corporation);
    expect(screen.queryByText(INVALID_CORPORATION_RESPONSE.message)).not.toBeInTheDocument();
    await user.type(corporation, validNumber);
    await user.tab();
    await user.click(submit);

    expect(await screen.findByText(successMessage)).toBeVisible();
    expect(checks).toEqual([INVALID_CORPORATION_NUMBER, validNumber]);
    expect(submissions).toEqual([VALID_PROFILE_DETAILS]);
  });

  it.each(SUBMISSION_FAILURE_CASES)(
    'preserves the form and permits a retry after $description',
    async ({ offline, message }) => {
      const checks: string[] = [];
      const submissions: unknown[] = [];
      server.use(
        http.get<{ number: string }>(CORPORATION_NUMBER_VALIDATION_ROUTE, ({ params }) => {
          checks.push(params.number);
          return HttpResponse.json(VALID_CORPORATION_RESPONSE);
        }),
        http.post(PROFILE_DETAILS_SUBMISSION_ROUTE, async ({ request }) => {
          submissions.push(await request.json());
          if (!onlineManager.isOnline()) return HttpResponse.error();
          if (!offline && submissions.length === 1) {
            return HttpResponse.json({ message }, { status: 400 });
          }
          return HttpResponse.text('OK');
        }),
      );
      const { user } = renderWithProviders(<ProfileDetails />);
      const submit = screen.getByRole('button', { name: 'Submit' });

      await fillProfileDetails(user);
      if (offline) {
        const corporation = screen.getByRole('textbox', { name: 'Corporation Number' });
        await user.tab();
        await waitFor(() => {
          expect(checks).toEqual([validNumber]);
          expect(corporation).toHaveAttribute('aria-busy', 'false');
        });
        onTestFinished(() => onlineManager.setOnline(true));
        await act(async () => onlineManager.setOnline(false));
        await user.click(submit);
      } else {
        await user.keyboard('{Enter}');
      }

      expect(await screen.findByText(message)).toHaveAttribute('role', 'alert');
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      expect(screen.getByRole('alert')).toHaveTextContent(message);
      expect(submit).toBeEnabled();
      for (const { name, label } of PROFILE_FIELDS) {
        expect(screen.getByRole('textbox', { name: label })).toHaveValue(
          VALID_PROFILE_DETAILS[name],
        );
      }
      expect(submissions).toEqual([VALID_PROFILE_DETAILS]);

      if (offline) await act(async () => onlineManager.setOnline(true));
      expect(submissions).toEqual([VALID_PROFILE_DETAILS]);
      await user.click(submit);

      expect(await screen.findByText(successMessage)).toBeVisible();
      expect(screen.getByRole('status')).toHaveTextContent(successMessage);
      expect(screen.getByRole('alert')).toBeEmptyDOMElement();
      expect(checks).toEqual([validNumber]);
      expect(submissions).toEqual([VALID_PROFILE_DETAILS, VALID_PROFILE_DETAILS]);
    },
  );

  it('shares a pending blur check and ignores repeated submit events before and during POST', async () => {
    const validation = holdResponse(() => HttpResponse.json(VALID_CORPORATION_RESPONSE));
    const submission = holdResponse(() => HttpResponse.text('OK'));
    const checks: string[] = [];
    const submissions: unknown[] = [];
    server.use(
      http.get<{ number: string }>(CORPORATION_NUMBER_VALIDATION_ROUTE, ({ params }) => {
        checks.push(params.number);
        return validation.respond();
      }),
      http.post(PROFILE_DETAILS_SUBMISSION_ROUTE, async ({ request }) => {
        submissions.push(await request.json());
        return submission.respond();
      }),
    );
    const { user } = renderWithProviders(<ProfileDetails />);
    const submit = screen.getByRole('button', { name: 'Submit' });
    const form = submit.closest('form');
    if (!form) throw new Error('Expected the submit button to belong to a form');

    await fillProfileDetails(user);
    await user.tab();
    await waitFor(() => expect(checks).toEqual([validNumber]));
    act(() => {
      form.requestSubmit();
      form.requestSubmit();
    });

    expect(submit).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(pendingMessage);
    expect(submissions).toEqual([]);
    validation.release();

    await waitFor(() => expect(submissions).toEqual([VALID_PROFILE_DETAILS]));
    expect(submit).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(pendingMessage);
    for (const { label } of PROFILE_FIELDS) {
      expect(screen.getByRole('textbox', { name: label })).toHaveAttribute('readonly');
    }
    act(() => form.requestSubmit());
    submission.release();

    expect(await screen.findByText(successMessage)).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(successMessage);
    expect(screen.getByRole('status')).not.toHaveTextContent(pendingMessage);
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    expect(submit).toBeDisabled();
    expect(checks).toEqual([validNumber]);
    expect(submissions).toEqual([VALID_PROFILE_DETAILS]);
  });

  it('allows editing and resubmitting after a successful submission', async () => {
    const submissions: unknown[] = [];
    server.use(
      http.get(CORPORATION_NUMBER_VALIDATION_ROUTE, () =>
        HttpResponse.json(VALID_CORPORATION_RESPONSE),
      ),
      http.post(PROFILE_DETAILS_SUBMISSION_ROUTE, async ({ request }) => {
        submissions.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<ProfileDetails />);
    const submit = screen.getByRole('button', { name: 'Submit' });
    const form = submit.closest('form');
    if (!form) throw new Error('Expected the submit button to belong to a form');

    await fillProfileDetails(user);
    await user.keyboard('{Enter}');

    expect(await screen.findByText(successMessage)).toBeVisible();
    expect(submit).toBeDisabled();
    for (const { label } of PROFILE_FIELDS) {
      expect(screen.getByRole('textbox', { name: label })).not.toHaveAttribute('readonly');
    }

    await act(async () => {
      form.requestSubmit();
    });
    expect(submissions).toEqual([VALID_PROFILE_DETAILS]);

    const updatedProfile = { ...VALID_PROFILE_DETAILS, firstName: 'Grace' };
    const firstName = screen.getByRole('textbox', { name: 'First Name' });
    await user.clear(firstName);
    await user.type(firstName, updatedProfile.firstName);
    await waitFor(() => {
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      expect(submit).toBeEnabled();
    });

    await user.click(submit);

    expect(await screen.findByText(successMessage)).toBeVisible();
    expect(submit).toBeDisabled();
    expect(submissions).toEqual([VALID_PROFILE_DETAILS, updatedProfile]);
  });

  it('keeps the latest result when a number changes from A to B and back to A', async () => {
    const firstA = holdResponse(() =>
      HttpResponse.json(
        { valid: false, message: 'Rejected by the first check of A' },
        { status: 404 },
      ),
    );
    const checkB = holdResponse(() =>
      HttpResponse.json({ valid: false, message: 'Rejected by the check of B' }, { status: 404 }),
    );
    const lastA = holdResponse(() => HttpResponse.json(VALID_CORPORATION_RESPONSE));
    const responses = [firstA, checkB, lastA];
    const checks: { number: string; signal: AbortSignal }[] = [];
    const submissions: unknown[] = [];
    const checkedNumbers = () => checks.map(({ number }) => number);
    server.use(
      http.get<{ number: string }>(CORPORATION_NUMBER_VALIDATION_ROUTE, ({ params, request }) => {
        const reply = responses[checks.length];
        checks.push({ number: params.number, signal: request.signal });
        return reply ? reply.respond() : HttpResponse.error();
      }),
      http.post(PROFILE_DETAILS_SUBMISSION_ROUTE, async ({ request }) => {
        submissions.push(await request.json());
        return HttpResponse.text('OK');
      }),
    );
    const { user } = renderWithProviders(<ProfileDetails />);
    const corporation = screen.getByRole('textbox', { name: 'Corporation Number' });

    await fillProfileDetails(user);
    await user.tab();
    await waitFor(() => expect(checkedNumbers()).toEqual([validNumber]));

    await user.clear(corporation);
    await waitFor(() => expect(checks[0]?.signal.aborted).toBe(true));
    await user.type(corporation, INVALID_CORPORATION_NUMBER);
    await user.tab();
    await waitFor(() =>
      expect(checkedNumbers()).toEqual([validNumber, INVALID_CORPORATION_NUMBER]),
    );

    await user.clear(corporation);
    await user.type(corporation, validNumber);
    await user.tab();
    await waitFor(() => {
      expect(checkedNumbers()).toEqual([validNumber, INVALID_CORPORATION_NUMBER, validNumber]);
      expect(checks[1]?.signal.aborted).toBe(true);
    });

    lastA.release();
    await waitFor(() => expect(corporation).toHaveAttribute('aria-busy', 'false'));
    await act(async () => {
      checkB.release();
      firstA.release();
    });

    expect(corporation).not.toHaveAttribute('aria-invalid');
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText(successMessage)).toBeVisible();
    expect(submissions).toEqual([VALID_PROFILE_DETAILS]);
    expect(checkedNumbers()).toEqual([validNumber, INVALID_CORPORATION_NUMBER, validNumber]);
  });
});
