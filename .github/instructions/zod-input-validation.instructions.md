---
applyTo: "web/src/**/*.ts,web/src/**/*.tsx,buyer-app/src/**/*.ts,buyer-app/src/**/*.tsx,seller-app/src/**/*.ts,seller-app/src/**/*.tsx"
description: "Use when any code change touches user or system inputs across forms, API handlers, controllers, query params, route params, headers, auth claims, or multipart metadata."
---

# Zod Input Validation Rules

## Scope

- Treat all external input as untrusted.
- These rules apply when a change touches any input surface, including:
  - frontend form data and submit payloads
  - API/controller request bodies
  - query parameters and route parameters
  - request headers and auth claims
  - multipart/form-data metadata and upload descriptors

## Required Validation Behavior

- Validate input with Zod before business logic runs.
- Use `safeParse` or `parse` at trust boundaries and handle failures explicitly.
- Ensure validation failure behavior is deterministic:
  - APIs return consistent 4xx responses with safe, structured payloads.
  - UI surfaces show constant-backed validation messages.

## Schema Location and Ownership

- Do not define Zod schemas inline in feature files.
- Define and export input schemas in app constants entrypoints, or constants submodules re-exported from those entrypoints:
  - `web/src/lib/constants.ts`
  - `buyer-app/src/constants.ts`
  - `seller-app/src/constants.ts`
- Keep schemas as the single source of truth for input contracts.
- If an input contract changes, update the centralized schema in the same change.

## Type Alignment

- Prefer schema-derived typing with `z.infer<typeof SchemaName>` where practical.
- Keep runtime validation and TypeScript types aligned; avoid duplicating contract definitions that can drift.

## i18n and Error Messages

- For user-facing validation text, follow i18n rules and use app `UI_STRINGS` constants.
- Avoid hardcoded user-facing validation strings in feature files.

## Testing Expectations

- Add or update tests for changed input contracts.
- Cover valid and invalid cases for each touched input surface.
- Assert constant-backed messages and structured validation responses rather than hardcoded literals.
