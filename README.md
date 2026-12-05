# Venn Onboarding

A React and TypeScript application implementing the Profile Details form shown as **Step 1 of 5** in the Venn frontend assignment.

The implementation focuses on reliable form validation, asynchronous API interactions, predictable state management, accessibility, and maintainable application architecture.

## Getting Started

Verified with Node.js 22.23.4 and npm 10.9.9.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite.

In development, use the TanStack Query DevTools toggle in the lower-right corner to inspect queries and mutations. The panel starts closed on your first visit and remembers your preference.

The application communicates with the QA API provided in the assignment. The base URL is configured in `src/api/constants.ts`.

## Available Scripts

| Command                | Description                                         |
| ---------------------- | --------------------------------------------------- |
| `npm run dev`          | Start the development server                        |
| `npm run build`        | Run TypeScript checks and create a production build |
| `npm run preview`      | Preview the production build                        |
| `npm test`             | Run tests in watch mode                             |
| `npm run test:run`     | Run all tests once                                  |
| `npm run lint`         | Run ESLint                                          |
| `npm run lint:fix`     | Run ESLint with automatic fixes                     |
| `npm run format`       | Format files with Prettier                          |
| `npm run format:check` | Check code formatting                               |
| `npm run lint:staged`  | Run configured checks against staged files          |

## Technology Stack

| Technology                    | Purpose                                                                   |
| ----------------------------- | ------------------------------------------------------------------------- |
| React                         | Component-based UI development                                            |
| TypeScript                    | Static typing and explicit application contracts                          |
| Vite                          | Development server and production build tooling                           |
| React Hook Form               | Form state management and validation lifecycle                            |
| Zod                           | Declarative validation schemas and runtime API response validation        |
| TanStack Query                | Server state, caching, request deduplication, cancellation, and mutations |
| Axios                         | Shared HTTP client and request configuration                              |
| libphonenumber-js             | Country-specific phone number validation                                  |
| LESS Modules                  | Scoped component styling and shared design tokens                         |
| Vitest                        | Automated test runner                                                     |
| React Testing Library         | Component and integration testing                                         |
| Testing Library user-event    | User interaction simulation                                               |
| MSW                           | HTTP-level mocking                                                        |
| ESLint, Prettier, lint-staged | Code quality and consistent formatting                                    |

## Project Structure

```text
src/
├── api/
│   ├── profile-details/                Profile submission
│   ├── validate-corporation-number/    Remote corporation validation
│   ├── client.ts                       Shared HTTP client
│   ├── constants.ts                    API configuration
│   └── error-handler.ts                API error handling
├── components/
│   ├── button/
│   ├── text-field/
│   └── icons/
├── onboarding/
│   └── profile-details/
│       ├── __tests__/
│       ├── profile-details.tsx
│       ├── use-profile-details-form.ts
│       ├── schema.ts
│       └── constants.ts
├── validators/                         Phone number validation
├── styles/                             Global styles and design tokens
├── test/                               Shared fixtures and test infrastructure
├── App.tsx
└── main.tsx
```

The application follows feature-based organization and colocation. Components, hooks, schemas, styles, and tests are kept close to the functionality they support.

## Architecture

### Framework Choice

Vite was chosen over Next.js because the application is a client-side onboarding form communicating with an existing backend API.

The current requirements do not involve server-side rendering, static site generation, server components, or server-side routing. Vite provides the necessary development and build tooling without introducing additional framework conventions or infrastructure.

### Component Architecture

The onboarding shell is separated from the individual Profile Details step.

- `Onboarding` owns the shared layout, branding, and step indicator.
- `ProfileDetails` renders the form and its feedback states.
- `useProfileDetailsForm` coordinates validation, remote requests, and submission.
- Shared UI components provide reusable input and button behavior.

This separation provides a natural extension point for additional onboarding steps without introducing a generic form framework prematurely.

### State Management

Application state is separated according to its ownership and responsibility.

| State                                        | Owner                          |
| -------------------------------------------- | ------------------------------ |
| Field values and local validation errors     | React Hook Form                |
| Remote validation results and request status | TanStack Query                 |
| Submission mutation state                    | TanStack Query                 |
| Active corporation validation target         | React local state              |
| Submission concurrency guard                 | Ref in `useProfileDetailsForm` |

During submission, the fields are read-only and Submit is disabled through validation and the POST request. After success, the fields are editable and Submit stays disabled until the first edit. That edit clears the success message and enables another submission.
