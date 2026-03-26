---
applyTo: "web/src/**/*.ts,web/src/**/*.tsx,buyer-app/src/**/*.ts,buyer-app/src/**/*.tsx,seller-app/src/**/*.ts,seller-app/src/**/*.tsx"
description: "Use when changing linting, formatting, TypeScript strictness, or code-quality enforcement across web, buyer-app, and seller-app."
---

# Strict ESLint Enforcement Rules

## Required Gate Coverage

- Every app must expose a `lint` script and include lint execution in `npm run pr`.
- Lint failures are blocking for local quality gates and CI.
- GitHub Actions must run each app `npm run pr` so lint errors block merge.

## Required TypeScript and Error Prevention Rules

- Enforce `@typescript-eslint/no-explicit-any`.
- Enforce `@typescript-eslint/explicit-function-return-type`.
- Enforce `@typescript-eslint/no-non-null-assertion`.
- Enforce `@typescript-eslint/consistent-type-imports`.
- Enforce `@typescript-eslint/prefer-optional-chain`.
- Enforce `@typescript-eslint/no-unused-vars`.
- Enforce `@typescript-eslint/naming-convention`:
  - `PascalCase` for type-like identifiers.
  - `camelCase` for variables and functions (allowing `UPPER_CASE` constants).

## Required React and Accessibility Rules

- Enforce `react-hooks/rules-of-hooks`.
- Enforce `react-hooks/exhaustive-deps`.
- Enforce `react/no-danger` where DOM rendering is used.
- Enforce `react/jsx-boolean-value` for consistent boolean props.
- Enforce `jsx-a11y/alt-text`, `jsx-a11y/no-redundant-roles`, and `jsx-a11y/anchor-is-valid` for web-facing JSX.

## Required General Code Quality and Style Rules

- Enforce `complexity` with max 10.
- Enforce `max-lines` with max 300 per file.
- Enforce `max-len` with max 120.
- Enforce single quotes.
- Enforce semicolons.
- Enforce trailing commas (`comma-dangle`).
- Enforce `prefer-const`, `no-var`, and `object-shorthand`.

## Literal Strings and i18n Alignment

- Enforce a no-literal-strings policy for user-facing UI text.
- Scope no-literal-strings checks to user-facing JSX/screen content.
- Keep non-user-facing technical literals (for example API routes, logger scopes, test IDs, and test internals) outside the no-literal-strings rule scope.
- Keep all user-facing text sourced from app constants entrypoints and `UI_STRINGS` per i18n rules.
