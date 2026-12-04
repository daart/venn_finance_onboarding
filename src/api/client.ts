const configuredApiBaseUrl: unknown = import.meta.env.VITE_API_BASE_URL

export const API_BASE_URL =
  typeof configuredApiBaseUrl === 'string' && configuredApiBaseUrl.trim()
    ? configuredApiBaseUrl.trim().replace(/\/+$/, '')
    : 'https://fe-hometask-api.qa.vault.tryvault.com'

export class HttpError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(status: number, body: unknown) {
    super(`Request failed with status ${status}`)
    this.name = 'HttpError'
    this.status = status
    this.body = body
  }
}

async function readErrorBody(response: Response, signal?: AbortSignal | null): Promise<unknown> {
  let text: string
  try {
    text = await response.text()
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw error
    }

    return undefined
  }

  if (!text.trim()) {
    return undefined
  }

  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export async function request(path: `/${string}`, options?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}${path}`, options)

  if (!response.ok) {
    throw new HttpError(response.status, await readErrorBody(response, options?.signal))
  }

  return response
}

export async function fetchJson(path: `/${string}`, options?: RequestInit): Promise<unknown> {
  const response = await request(path, options)
  return response.json()
}
