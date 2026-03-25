# Wholesale Copilot Working Agreement

## Mandatory Quality Gate

After every code change, run quality checks in each touched project before sending the final response.

- For changes in `web/`: run `cd web && npm run pr`
- For changes in `buyer-app/`: run `cd buyer-app && npm run pr`
- For changes in `seller-app/`: run `cd seller-app && npm run pr`

## What `npm run pr` Must Cover

- Build validation where applicable
- Type checking
- Lint validation where configured
- Unit test coverage where configured (`test:coverage` if present)
- Prisma migration application for web (`prisma migrate deploy`)

## Enforcement Rules

- Do not skip the quality gate unless the user explicitly asks to skip.
- If a check fails, fix the issue and rerun the same checks.
- If a required check is not configured in a project, clearly call it out and continue with available checks.
- In final responses, summarize which checks were run and whether they passed.

## Prompt History Requirement

- Maintain a persistent prompt log at `/memories/user-prompt-history.md`.
- For every new user message, append one markdown bullet with `YYYY-MM-DD` date and the exact user prompt text.
- Append before substantial implementation work so prompts are never missed.
- Keep history append-only unless the user explicitly asks to correct or delete entries.
