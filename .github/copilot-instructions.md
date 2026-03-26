# Wholesale Copilot Working Agreement

## Mandatory Quality Gate

After every code change, run quality checks in each touched project before sending the final response.

- For changes in `web/`: run `cd web && npm run pr`
- For changes in `buyer-app/`: run `cd buyer-app && npm run pr`
- For changes in `seller-app/`: run `cd seller-app && npm run pr`

## What `npm run pr` Must Cover

- Build validation where applicable
- Type checking

- Lint validation (mandatory in all apps)
- Unit test coverage where configured (`test:coverage` if present)
- Prisma migration application for web (`prisma migrate deploy`)

## Strict ESLint Contract

- Keep ESLint configured and enforced in `web/`, `buyer-app/`, and `seller-app`.
- Require `npm run lint` as the first gate inside each app `npm run pr` script.
- Treat ESLint violations as blocking errors in local checks and CI.
- Enforce these rule families across apps:
	- TypeScript safety and typing: `@typescript-eslint/no-explicit-any`, `@typescript-eslint/explicit-function-return-type`, `@typescript-eslint/no-non-null-assertion`, `@typescript-eslint/consistent-type-imports`, `@typescript-eslint/prefer-optional-chain`, `@typescript-eslint/no-unused-vars`, and `@typescript-eslint/naming-convention`.
	- React and hooks: `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`, `react/jsx-boolean-value`, and `react/no-danger` where applicable.
	- Accessibility for web JSX: `jsx-a11y/alt-text`, `jsx-a11y/no-redundant-roles`, and `jsx-a11y/anchor-is-valid`.
	- Maintainability and style: `complexity` (max 10), `max-lines` (max 300), `max-len` (max 120), single quotes, semicolons, trailing commas, `prefer-const`, `no-var`, and `object-shorthand`.
- Enforce no-literal-strings for user-facing UI text and keep scope aligned with `UI_STRINGS` i18n policy.

## Enforcement Rules

- Do not skip the quality gate unless the user explicitly asks to skip.
- If a check fails, fix the issue and rerun the same checks.
- If a required check is not configured in a project, clearly call it out and continue with available checks.
- In final responses, summarize which checks were run and whether they passed.

## Environment Variables Contract

- Keep `env.example` updated whenever environment variables are added, removed, or renamed anywhere in the application.
- Ensure `env.example` includes every required variable used by `web/`, `buyer-app/`, and `seller-app` with safe placeholder values only.
- Never place real secrets, production credentials, API keys, tokens, private URLs, or personal data in `env.example`.
- Use descriptive placeholder values (for example, `your_api_key_here`) and add brief inline comments only when a variable's purpose is not obvious.

## Constants Organization Contract

- Keep reusable constants in dedicated constants modules instead of defining them inline in feature files.
- Use one constants entrypoint per app:
	- `web/src/lib/constants.ts`
	- `buyer-app/src/constants.ts`
	- `seller-app/src/constants.ts`
- Prefer named exports with clear, domain-specific names (for example, `OTP_TTL_MS`, `STORAGE_KEYS`, `API_BASE_URL`).
- Import constants from these modules wherever needed and avoid repeating magic strings or values.
- If a new constant is introduced during implementation, add it to the corresponding constants file in the same change.

## Internationalization (i18n) Contract

- Follow `.github/instructions/i18n.instructions.md` for all user-facing string work across web, buyer-app, and seller-app.
- Treat user-facing text as translatable content and source it from each app constants entrypoint through `UI_STRINGS`.
- Use template placeholders for runtime values and avoid direct string concatenation for user-facing messages.
- Keep tests aligned with constants by asserting against `UI_STRINGS` values (including template output) instead of hardcoded literals.

## Enums and Interfaces Organization Contract

- Keep enums and interfaces in dedicated type modules instead of defining them inline in feature files.
- Use one types entrypoint per app:
	- `web/src/lib/types.ts`
	- `buyer-app/src/types.ts`
	- `seller-app/src/types.ts`
- Import enums/interfaces from the app types entrypoint in components, screens, route handlers, and tests.
- If a new enum or interface is needed during implementation, add it to the corresponding types entrypoint in the same change.

## Zod Input Validation Contract

- Follow `.github/instructions/zod-input-validation.instructions.md` whenever any change touches user or system inputs.
- Treat all external input as untrusted data that must be validated before business logic runs.
- Required validation surfaces include frontend forms, API route/controller request bodies, query parameters, route parameters, headers, auth claims, and multipart metadata.
- Use Zod for runtime input validation and use schema-derived types (`z.infer`) where practical to keep runtime and compile-time contracts aligned.
- Do not define Zod schemas inline in feature files.
- Keep Zod schemas in app constants entrypoints (or constants submodules re-exported from those entrypoints):
	- `web/src/lib/constants.ts`
	- `buyer-app/src/constants.ts`
	- `seller-app/src/constants.ts`
- If an input contract changes, update the corresponding centralized Zod schema in the same change.
- For API validation failures, return consistent 4xx responses with safe, structured error payloads.
- For UI validation feedback, use constant-backed user-facing strings and keep i18n rules enforced.

## Responsiveness for Web and Mobile

- Build UI features to be fully responsive on both mobile and desktop by default.
- For `web/`, implement responsive layouts with mobile-first CSS and verify behavior at common breakpoints (for example: 320px, 768px, 1024px, and 1440px).
- For `buyer-app/` and `seller-app/`, ensure screens adapt correctly to small and large phone sizes and tablet form factors.
- Avoid fixed widths/heights that break layouts on smaller screens unless there is a clear product requirement.
- Ensure navigation, forms, tables, cards, dialogs, and dashboard widgets remain usable on touch devices and narrow viewports.
- When adding or updating UI tests, include assertions for responsive behavior whenever practical.

## Logging and Observability Contract

- Use structured, centralized logging in all apps. Avoid adding new direct `console.log`, `console.warn`, or `console.error` calls in feature code.
- For `web/`, use `web/src/lib/logger.ts` and per-feature logger scopes (for example, `api.orders`).
- For local development in `web/`, persist logs to the local filesystem (JSONL) to support debugging and auditability.
- Keep log entries searchable: include stable fields such as `scope`, `message`, `level`, and contextual metadata.
- Keep automatic log purging enabled via retention settings to control storage growth and support compliance.
- For `buyer-app/` and `seller-app/`, use the centralized app logger and include request-level details (method/path/status/duration) for API calls.
- When detailed logging is required, enable it through environment configuration (`LOG_DETAILED` or `EXPO_PUBLIC_LOG_DETAILED`) rather than scattered code changes.
