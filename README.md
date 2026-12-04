# Venn onboarding

The application implements Step 1 of the Venn onboarding assignment. It validates the four fields on blur and on submit, verifies the corporation number, and sends the profile once both checks pass.

## Run locally

Use Node.js 22.22.2 or newer in the Node 22 release line and npm.

```bash
npm ci
npm run dev
```

By default, the application uses the QA API supplied in the assignment. Set `VITE_API_BASE_URL` when starting Vite to use a different API origin.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run test:watch` reruns tests as files change. The tests use MSW to intercept HTTP requests and fail on unhandled requests. They cover field validation, stale corporation checks, deduplication, and recovery after verification or submission failures.

## Implementation notes

- React Hook Form owns the field values and local errors. Zod checks the raw name length before trimming, validates the Canadian phone number with full numbering metadata, and keeps the nine-character corporation identifier as entered.
- Corporation checks track the exact value and current request. Editing a number cancels its pending check. Submit can await an identical in-flight check or reuse a successful check for the current value.
- The form sends at most one POST at a time and locks a successfully submitted profile. While submit is pending, the inputs are read-only. A failed submission preserves the values and permits an explicit retry. HTTP 400 messages appear at form level because the API returns message text alone.
- The HTTP client and request schemas sit outside the UI. The form and its field component use colocated LESS modules. A future step can compose these components and schemas under a shared onboarding form when its contract is defined.

The PDF gives the invalid corporation response shape but leaves its HTTP status unspecified. The client recognizes that shape on 2xx, 400, 404, and 422. Live QA response details and browser CORS require a separate smoke test.
