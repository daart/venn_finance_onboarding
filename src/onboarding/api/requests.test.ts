import { HttpResponse, http } from 'msw/http'
import { describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../api/client'
import { server } from '../../test/server'
import {
  getProfileSubmissionError,
  submitProfileDetails,
  validateCorporationNumber,
} from './requests'

const corporationUrl = `${API_BASE_URL}/corporation-number/:number`
const profileUrl = `${API_BASE_URL}/profile-details`
const profile = {
  firstName: 'Avery',
  lastName: 'Roy',
  phone: '+14165550105',
  corporationNumber: '001234567',
}
const invalidCorporation = { valid: false, message: 'Invalid corporation number' }

describe('corporation verification', () => {
  it('encodes the identifier as one path segment and accepts its exact echo', async () => {
    const number = '12/A?B#78'
    let requestUrl: string | undefined
    server.use(
      http.get(corporationUrl, ({ request }) => {
        requestUrl = request.url
        return HttpResponse.json({ corporationNumber: number, valid: true })
      }),
    )

    await expect(validateCorporationNumber(number)).resolves.toEqual({
      corporationNumber: number,
      valid: true,
    })
    expect(requestUrl).toBe(`${API_BASE_URL}/corporation-number/12%2FA%3FB%2378`)
  })

  it.each([200, 400, 404, 422])('recognizes a documented rejection on HTTP %i', async (status) => {
    server.use(http.get(corporationUrl, () => HttpResponse.json(invalidCorporation, { status })))

    await expect(validateCorporationNumber(profile.corporationNumber)).resolves.toEqual(
      invalidCorporation,
    )
  })

  it.each([401, 429, 503])('preserves HTTP %i as a request failure', async (status) => {
    server.use(http.get(corporationUrl, () => HttpResponse.json(invalidCorporation, { status })))

    await expect(validateCorporationNumber(profile.corporationNumber)).rejects.toMatchObject({
      status,
    })
  })

  it('rejects a response that claims success for a different identifier', async () => {
    server.use(
      http.get(corporationUrl, () =>
        HttpResponse.json({ corporationNumber: '999999999', valid: true }),
      ),
    )

    await expect(validateCorporationNumber(profile.corporationNumber)).rejects.toThrow()
  })

  it('rejects malformed JSON and an invalid response shape', async () => {
    server.use(
      http.get(corporationUrl, () =>
        HttpResponse.text('{', { headers: { 'Content-Type': 'application/json' } }),
      ),
    )
    await expect(validateCorporationNumber(profile.corporationNumber)).rejects.toThrow()

    server.use(http.get(corporationUrl, () => HttpResponse.json({ valid: false })))
    await expect(validateCorporationNumber(profile.corporationNumber)).rejects.toThrow()
  })

  it('forwards cancellation to fetch', async () => {
    server.use(
      http.get(corporationUrl, () =>
        HttpResponse.json({ corporationNumber: profile.corporationNumber, valid: true }),
      ),
    )
    const controller = new AbortController()
    controller.abort()

    await expect(
      validateCorporationNumber(profile.corporationNumber, controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' })
  })
})

describe('profile submission', () => {
  it('sends exactly the four JSON fields and accepts an empty HTTP 200 response', async () => {
    let sentBody: unknown
    let contentType: string | null = null
    server.use(
      http.post(profileUrl, async ({ request }) => {
        contentType = request.headers.get('Content-Type')
        sentBody = await request.json()
        return new HttpResponse(null, { status: 200 })
      }),
    )

    const valuesWithExtraField = { ...profile, draftId: 'draft-1' }
    await expect(submitProfileDetails(valuesWithExtraField)).resolves.toBeUndefined()
    expect(contentType).toBe('application/json')
    expect(sentBody).toEqual(profile)
  })

  it('preserves the message in a structured HTTP 400 response', async () => {
    const body = { message: 'Invalid phone number' }
    server.use(http.post(profileUrl, () => HttpResponse.json(body, { status: 400 })))

    const result = submitProfileDetails(profile)
    await expect(result).rejects.toMatchObject({ status: 400, body })
    await expect(result.catch(getProfileSubmissionError)).resolves.toBe(body.message)
  })

  it('keeps the HTTP status when the server sends a non-JSON error body', async () => {
    const body = 'Temporarily unavailable'
    server.use(http.post(profileUrl, () => HttpResponse.text(body, { status: 503 })))

    const result = submitProfileDetails(profile)
    await expect(result).rejects.toMatchObject({ status: 503, body })
    await expect(result.catch(getProfileSubmissionError)).resolves.toBe(
      'Could not submit your profile details. Please try again.',
    )
  })
})
