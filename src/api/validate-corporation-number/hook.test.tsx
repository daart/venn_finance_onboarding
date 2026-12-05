import { onlineManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import {
  CORPORATION_NUMBER_VALIDATION_ROUTE,
  VALID_CORPORATION_RESPONSE,
  VALID_PROFILE_DETAILS,
} from '../../test/fixtures/profile-details';
import { server } from '../../test/mocks/server';
import { createQueryWrapper } from '../../test/renderer';
import { useValidateCorporationNumber } from './hook';

const number = VALID_PROFILE_DETAILS.corporationNumber;

describe('useValidateCorporationNumber', () => {
  it('reuses the current value for 30 seconds and requests it again when the cache expires', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const requests: string[] = [];
    server.use(
      http.get<{ number: string }>(CORPORATION_NUMBER_VALIDATION_ROUTE, ({ params }) => {
        requests.push(params.number);
        return HttpResponse.json(VALID_CORPORATION_RESPONSE);
      }),
    );
    const { result } = renderHook(() => useValidateCorporationNumber(number), {
      wrapper: createQueryWrapper(),
    });

    await act(async () => {
      await expect(result.current.validate(number)).resolves.toEqual(VALID_CORPORATION_RESPONSE);
    });
    expect(requests).toEqual([number]);

    const expiresAt = Date.now() + 30_000;
    vi.setSystemTime(expiresAt - 1);
    await act(async () => {
      await result.current.validate(number);
    });
    expect(requests).toEqual([number]);

    vi.setSystemTime(expiresAt + 1);
    await act(async () => {
      await result.current.validate(number);
    });
    expect(requests).toEqual([number, number]);
  });

  it('reports the offline failure and lets the user retry explicitly after reconnecting', async () => {
    onlineManager.setOnline(false);
    onTestFinished(() => onlineManager.setOnline(true));

    let checks = 0;
    server.use(
      http.get(CORPORATION_NUMBER_VALIDATION_ROUTE, () => {
        checks += 1;
        return onlineManager.isOnline()
          ? HttpResponse.json(VALID_CORPORATION_RESPONSE)
          : HttpResponse.error();
      }),
    );
    const { result } = renderHook(() => useValidateCorporationNumber(number), {
      wrapper: createQueryWrapper(),
    });

    await act(async () => {
      await expect(result.current.validate(number)).rejects.toMatchObject({ isAxiosError: true });
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(checks).toBe(1);

    await act(async () => onlineManager.setOnline(true));
    expect(checks).toBe(1);

    await act(async () => {
      await expect(result.current.validate(number)).resolves.toEqual(VALID_CORPORATION_RESPONSE);
    });
    await waitFor(() => expect(result.current.isError).toBe(false));
    expect(checks).toBe(2);
  });
});
