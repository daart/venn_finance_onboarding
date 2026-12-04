import { useEffect, useRef, useState } from 'react'
import { validateCorporationNumber } from '../api/requests'

type CompletedCheck =
  | { status: 'valid'; value: string }
  | { status: 'invalid'; value: string; message: string }
  | { status: 'unavailable'; value: string }

type CheckResult = CompletedCheck | { status: 'cancelled' }
type CheckState = CompletedCheck | { status: 'checking'; value: string } | { status: 'idle' }

type PendingCheck = {
  value: string
  controller: AbortController
  promise: Promise<CheckResult>
}

const idle: CheckState = { status: 'idle' }

export function useCorporationValidation() {
  const [check, setCheck] = useState<CheckState>(idle)
  const pending = useRef<PendingCheck | null>(null)
  const verifiedValue = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      const request = pending.current
      pending.current = null
      request?.controller.abort()
    }
  }, [])

  function invalidate() {
    const request = pending.current
    pending.current = null
    verifiedValue.current = null
    request?.controller.abort()
    setCheck(idle)
  }

  function verify(value: string): Promise<CheckResult> {
    if (pending.current?.value === value) {
      return pending.current.promise
    }

    if (verifiedValue.current === value) {
      return Promise.resolve({ status: 'valid', value })
    }

    pending.current?.controller.abort()
    verifiedValue.current = null
    const controller = new AbortController()

    async function run(): Promise<CheckResult> {
      let result: CompletedCheck

      try {
        const response = await validateCorporationNumber(value, controller.signal)
        result = response.valid
          ? { status: 'valid', value }
          : { status: 'invalid', value, message: response.message }
      } catch {
        result = { status: 'unavailable', value }
      }

      // An older request can settle even after cancellation, including after A → B → A.
      if (pending.current?.controller !== controller) {
        return { status: 'cancelled' }
      }

      pending.current = null
      if (result.status === 'valid') {
        verifiedValue.current = value
      }
      setCheck(result)
      return result
    }

    const promise = run()
    pending.current = { value, controller, promise }
    setCheck({ status: 'checking', value })
    return promise
  }

  return { check, invalidate, verify }
}
