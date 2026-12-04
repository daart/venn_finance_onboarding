import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it, vi } from 'vitest'
import { API_BASE_URL } from '../../api/client'
import { server } from '../../test/server'
import { OnboardingForm } from './onboarding-form'

const checkUrl = `${API_BASE_URL}/corporation-number/:number`
const submitUrl = `${API_BASE_URL}/profile-details`

const profile = {
  firstName: 'Ada',
  lastName: 'O’Neil',
  phone: '+13062776103',
  corporationNumber: '012345678',
}

function form() {
  return screen.getByRole('form', { name: 'Onboarding Form' })
}

function field(name: string) {
  return screen.getByRole('textbox', { name })
}

function submitButton() {
  return screen.getByRole('button', { name: 'Submit' })
}

async function fillProfile(user: UserEvent, number = profile.corporationNumber) {
  await user.type(field('First Name'), ` ${profile.firstName} `)
  await user.type(field('Last Name'), profile.lastName)
  await user.type(field('Phone Number'), profile.phone)
  await user.type(field('Corporation Number'), number)
}

function validCorporation(number: string) {
  return HttpResponse.json({ corporationNumber: number, valid: true })
}

function deferred() {
  let release: () => void = () => {}
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })

  return { pending, release }
}

describe('onboarding form', () => {
  it('only shows required messages after an empty submit and focuses the first field', async () => {
    const request = vi.fn(() => validCorporation(profile.corporationNumber))
    server.use(http.get(checkUrl, request), http.post(submitUrl, request))
    const user = userEvent.setup()
    render(<OnboardingForm />)

    expect(screen.queryByText(/is required/)).not.toBeInTheDocument()
    await user.click(submitButton())

    const expectedErrors = {
      'First Name': 'First name is required',
      'Last Name': 'Last name is required',
      'Phone Number': 'Phone number is required',
      'Corporation Number': 'Corporation number is required',
    }

    for (const [label, message] of Object.entries(expectedErrors)) {
      expect(await screen.findByText(message)).toBeVisible()
      expect(field(label)).toHaveAccessibleDescription(message)
      expect(field(label)).toHaveAttribute('aria-invalid', 'true')
    }

    expect(field('First Name')).toHaveFocus()
    expect(request).not.toHaveBeenCalled()
  })

  it('validates the phone and corporation length when each field loses focus', async () => {
    const check = vi.fn(() => validCorporation(profile.corporationNumber))
    server.use(http.get(checkUrl, check))
    const user = userEvent.setup()
    render(<OnboardingForm />)

    const phone = field('Phone Number')
    const phoneError = 'Enter a valid Canadian phone number starting with +1'
    await user.type(phone, '+14155552671')
    expect(screen.queryByText(phoneError)).not.toBeInTheDocument()
    await user.tab()
    expect(await screen.findByText(phoneError)).toBeVisible()
    expect(phone).toHaveAccessibleDescription(phoneError)

    await user.clear(phone)
    await user.type(phone, profile.phone)
    await user.tab()
    await waitFor(() => expect(phone).not.toHaveAttribute('aria-invalid'))

    await user.type(field('Corporation Number'), '01234567')
    await user.tab()
    expect(await screen.findByText('Corporation number must be exactly 9 characters')).toBeVisible()
    expect(check).not.toHaveBeenCalled()
  })

  it('encodes the corporation number, shows a remote rejection and clears it on edit', async () => {
    const rejected = '001/23 45'
    const urls: string[] = []
    const submit = vi.fn(() => new HttpResponse(null, { status: 200 }))
    server.use(
      http.get(checkUrl, ({ request }) => {
        urls.push(request.url)
        if (request.url === `${API_BASE_URL}/corporation-number/${encodeURIComponent(rejected)}`) {
          return HttpResponse.json({ valid: false, message: 'Corporation is not registered.' }, { status: 400 })
        }

        return validCorporation(profile.corporationNumber)
      }),
      http.post(submitUrl, submit),
    )
    const user = userEvent.setup()
    render(<OnboardingForm />)

    await fillProfile(user, rejected)
    await user.tab()
    expect(await screen.findByText('Corporation is not registered.')).toBeVisible()
    expect(field('Corporation Number')).toHaveAccessibleDescription('Corporation is not registered.')
    expect(urls[0]).toBe(`${API_BASE_URL}/corporation-number/001%2F23%2045`)

    await user.click(submitButton())
    await waitFor(() => expect(submitButton()).toBeEnabled())
    expect(submit).not.toHaveBeenCalled()

    await user.clear(field('Corporation Number'))
    await user.type(field('Corporation Number'), profile.corporationNumber)
    expect(screen.queryByText('Corporation is not registered.')).not.toBeInTheDocument()
    await user.tab()

    expect(await screen.findByText('Corporation number verified.')).toBeVisible()
    expect(urls.at(-1)).toBe(`${API_BASE_URL}/corporation-number/${profile.corporationNumber}`)
  })

  it('treats a server error as retryable even if its body resembles a rejection', async () => {
    const check = vi.fn(() => validCorporation(profile.corporationNumber))
      .mockImplementationOnce(() =>
        HttpResponse.json({ valid: false, message: 'Internal upstream message' }, { status: 503 }),
      )
    server.use(http.get(checkUrl, check))
    const user = userEvent.setup()
    render(<OnboardingForm />)

    const corporation = field('Corporation Number')
    await user.type(corporation, profile.corporationNumber)
    await user.tab()
    expect(await screen.findByText('Could not verify the corporation number. Please try again.')).toBeVisible()
    expect(screen.queryByText('Internal upstream message')).not.toBeInTheDocument()
    expect(corporation).toHaveValue(profile.corporationNumber)

    await user.click(corporation)
    await user.tab()
    expect(await screen.findByText('Corporation number verified.')).toBeVisible()
    expect(check).toHaveBeenCalledTimes(2)
  })

  it('verifies on Enter before submission when the corporation field has not blurred', async () => {
    const verification = deferred()
    const check = vi.fn(async () => {
      await verification.pending
      return validCorporation(profile.corporationNumber)
    })
    const submit = vi.fn(() => new HttpResponse(null, { status: 200 }))
    server.use(http.get(checkUrl, check), http.post(submitUrl, submit))
    const user = userEvent.setup()
    render(<OnboardingForm />)

    try {
      await fillProfile(user)
      expect(field('Corporation Number')).toHaveFocus()
      expect(check).not.toHaveBeenCalled()

      await user.keyboard('{Enter}')
      await waitFor(() => expect(check).toHaveBeenCalledTimes(1))
      expect(submit).not.toHaveBeenCalled()

      verification.release()
      expect(await screen.findByText('Profile details submitted successfully.')).toBeVisible()
      expect(submit).toHaveBeenCalledTimes(1)
    } finally {
      verification.release()
    }
  })

  it('shares an in-flight blur check and submits the four typed fields only once', async () => {
    const verification = deferred()
    const posting = deferred()
    const submittedPayload = vi.fn()
    const check = vi.fn(async () => {
      await verification.pending
      return validCorporation(profile.corporationNumber)
    })
    const submit = vi.fn(async ({ request }: { request: Request }) => {
      submittedPayload(await request.json(), request.headers.get('content-type'))
      await posting.pending
      return new HttpResponse(null, { status: 200 })
    })
    server.use(http.get(checkUrl, check), http.post(submitUrl, submit))
    const user = userEvent.setup()
    render(<OnboardingForm />)

    try {
      await fillProfile(user)
      await user.tab()
      expect(await screen.findByText('Verifying corporation number…')).toBeVisible()
      expect(submitButton()).toBeEnabled()
      await waitFor(() => expect(check).toHaveBeenCalledTimes(1))

      await user.click(submitButton())
      fireEvent.submit(form())
      expect(check).toHaveBeenCalledTimes(1)
      expect(submit).not.toHaveBeenCalled()

      verification.release()
      await waitFor(() => expect(submittedPayload).toHaveBeenCalledExactlyOnceWith(profile, 'application/json'))
      fireEvent.submit(form())
      expect(submit).toHaveBeenCalledTimes(1)

      posting.release()
      expect(await screen.findByText('Profile details submitted successfully.')).toBeVisible()
      fireEvent.submit(form())
      expect(check).toHaveBeenCalledTimes(1)
      expect(submit).toHaveBeenCalledTimes(1)
    } finally {
      verification.release()
      posting.release()
    }
  })

  it('shows a 400 response at form level, preserves entered data and allows a deliberate retry', async () => {
    const check = vi.fn(() => validCorporation(profile.corporationNumber))
    const submit = vi.fn(() => new HttpResponse(null, { status: 200 }))
      .mockImplementationOnce(() => HttpResponse.json({ message: 'Phone number is already on file.' }, { status: 400 }))
    server.use(http.get(checkUrl, check), http.post(submitUrl, submit))
    const user = userEvent.setup()
    render(<OnboardingForm />)

    await fillProfile(user)
    await user.click(submitButton())

    expect(await screen.findByText('Phone number is already on file.')).toBeVisible()
    expect(field('First Name')).toHaveValue(' Ada ')
    expect(field('Last Name')).toHaveValue(profile.lastName)
    expect(field('Phone Number')).toHaveValue(profile.phone)
    expect(field('Corporation Number')).toHaveValue(profile.corporationNumber)
    expect(field('Phone Number')).not.toHaveAttribute('aria-invalid', 'true')
    expect(submit).toHaveBeenCalledTimes(1)

    await user.click(submitButton())
    expect(await screen.findByText('Profile details submitted successfully.')).toBeVisible()
    expect(screen.queryByText('Phone number is already on file.')).not.toBeInTheDocument()
    expect(check).toHaveBeenCalledTimes(1)
    expect(submit).toHaveBeenCalledTimes(2)
  })

  it('aborts an in-flight submission when the form unmounts', async () => {
    const posting = deferred()
    let submitSignal: AbortSignal | undefined
    server.use(
      http.get(checkUrl, () => validCorporation(profile.corporationNumber)),
      http.post(submitUrl, async ({ request }) => {
        submitSignal = request.signal
        await posting.pending
        return new HttpResponse(null, { status: 200 })
      }),
    )
    const user = userEvent.setup()
    const { unmount } = render(<OnboardingForm />)

    try {
      await fillProfile(user)
      await user.click(submitButton())
      await waitFor(() => expect(submitSignal).toBeDefined())

      unmount()
      expect(submitSignal?.aborted).toBe(true)
    } finally {
      posting.release()
    }
  })

  it('cancels the first check and ignores its late rejection after an A → B → A edit', async () => {
    const firstCheck = deferred()
    const firstResponse = deferred()
    let firstSignal: AbortSignal | undefined
    const check = vi.fn(() => validCorporation(profile.corporationNumber))
    server.use(
      http.get(checkUrl, ({ request }) => {
        if (!firstSignal) {
          firstSignal = request.signal
          return firstCheck.pending.then(() => {
            firstResponse.release()
            return HttpResponse.json({ valid: false, message: 'Outdated rejection.' })
          })
        }

        return check()
      }),
    )
    const user = userEvent.setup()
    render(<OnboardingForm />)
    const corporation = field('Corporation Number')

    try {
      await user.type(corporation, profile.corporationNumber)
      await user.tab()
      await waitFor(() => expect(firstSignal).toBeDefined())

      await user.clear(corporation)
      await user.type(corporation, '987654321')
      expect(firstSignal?.aborted).toBe(true)
      await user.clear(corporation)
      await user.type(corporation, profile.corporationNumber)
      await user.tab()
      expect(await screen.findByText('Corporation number verified.')).toBeVisible()

      await act(async () => {
        firstCheck.release()
        await firstResponse.pending
      })
      expect(screen.queryByText('Outdated rejection.')).not.toBeInTheDocument()
      expect(screen.getByText('Corporation number verified.')).toBeVisible()
      expect(check).toHaveBeenCalledTimes(1)
    } finally {
      firstCheck.release()
    }
  })
})
