# Venn onboarding

This React and TypeScript app implements the profile details form shown as **Step 1 of 5** in the Venn frontend assignment.

## Run locally

Verified with Node.js 22.23.4 and npm 10.9.9.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. The app uses the assignment's QA API, configured in `src/api/constants.ts`.

## Review the form

1. Click **Submit** on an empty form. Each field shows its own required error and red border.
2. Enter a phone number with spaces or hyphens and leave the field. The form shows a format error. A corporation number shorter than nine characters also shows an error on blur.
3. To try the QA flow, use sample values `Ada`, `Lovelace`, `+14165550123`, and `826417395`. Tab out of **Corporation Number** to start verification. After validation, **Submit** sends the profile to QA and shows a confirmation on success.

## Checks

```bash
npm run test:run
npm run lint
npm run build
```

`npm test` runs Vitest in watch mode. The production build includes TypeScript project checks. Use `npm run preview` after building to view the production output locally.

The suite covers validation rules, the HTTP contracts, corporation lookup caching, initial rendering, and full form flows. MSW intercepts HTTP requests and fails on unhandled requests. Integration tests exercise field errors, successful submission, failure and retry, duplicate submits, and out-of-order corporation checks.

## Project structure

```text
src/
  main.tsx                          Application entry and QueryClient provider
  onboarding/                       Onboarding shell and step layout
    profile-details/                First-step UI, form hook, schema, and tests
  components/                       Shared button, text field, and icons
  api/                              Shared transport and operation modules
    validate-corporation-number/    GET contract, query key, and query hook
    profile-details/                POST contract and mutation hook
  validators/                       Phone number validation
  styles/                           Global styles and LESS tokens
  test/                             Shared fixtures, providers, and MSW setup
```

## Architecture

The onboarding shell owns the header and step layout. `ProfileDetails` renders the current step, and `useProfileDetailsForm` coordinates validation, feedback, and submission. Shared components provide field and button behavior that each step can compose.

React Hook Form owns field values and errors. Zod checks the 50-character name limit before trimming, validates the `+1` format and Canadian numbering, and preserves the nine-character corporation identifier as entered.

The form acquires a submission lock before validation and holds it through the GET-to-POST flow. It preserves values after a failure and becomes read-only after a successful submission.

### API layers

1. **Transport.** `src/api/client.ts` creates the shared Axios client with the QA base URL and a 10-second timeout.
2. **Endpoint contracts.** Each operation's `requests.ts` owns its URL and HTTP contract. `GET /corporation-number/:number` validates the response with Zod. A `200` must confirm the exact requested number, and a well-formed `404` becomes a field error. Malformed or inconsistent replies are service failures. `POST /profile-details` selects the four API fields explicitly and accepts an empty `200` response or plain-text `OK`.
3. **Request lifecycle.** TanStack Query tracks lookup state and the submission mutation. Both hooks use `networkMode: 'always'` and `retry: false` so connection failures surface in the current attempt and the user decides when to retry. `getApiErrorMessage` extracts a valid HTTP `400` message for form-level feedback and supplies a fallback for other submission failures.

### Asynchronous corporation number validation

The form triggers remote validation on blur after the corporation number passes its local rule, and on submit after the form passes local validation. The validation target could be managed in three places.

- **Keep the target in the API hook.** This would encapsulate the lookup, while moving interaction state about when to select and clear a target into the API layer.
- **Derive the target from `useWatch`.** This would save one state value. Using the watched value directly as the query key would also make the observer follow intermediate input and could surface cached results before blur.
- **Keep the target in the form hook.** This adds one state value and lets the form select the number at the point where it handles blur or submit.

`useProfileDetailsForm` uses the third approach. React Hook Form owns the current input. The form hook records the number selected for validation and clears that target whenever the input changes. The target also identifies which completed result the form can display.

`useValidateCorporationNumber` receives the target and observes its query state through `useQuery` with `enabled: false`. Its `validate(value)` method calls `queryClient.query()` with the same options and exact-number query key. The form gets reactive loading, result, and error state while retaining explicit control over when a lookup starts.

The shared key lets blur and submit reuse an in-flight request. The 30-second freshness window also lets submit reuse a fresh result for the same number. An edit detaches the old query observer, so the forwarded `AbortSignal` can cancel an obsolete lookup. Query keys keep results for other numbers out of the selected field state.

## Possible next moves

`akuzko/venn/onboarding_future` is the proposed branch for a multi-step version.

- Add routes for individual steps so users can navigate with Back and Next and return to a step by URL.
- Establish shared state at the onboarding level for progress and confirmed step data. React Hook Form can continue to own each step's editable inputs, and TanStack Query can own server state.
- Evaluate Chakra UI for shared controls, layout primitives, and design tokens as more steps are added.
