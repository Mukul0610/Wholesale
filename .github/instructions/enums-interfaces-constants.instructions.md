---
applyTo: "web/src/**/*.ts,web/src/**/*.tsx,buyer-app/src/**/*.ts,buyer-app/src/**/*.tsx,seller-app/src/**/*.ts,seller-app/src/**/*.tsx"
description: "Use when editing enum, interface, types, constants, or magic-string migration tasks across web, buyer-app, and seller-app."
---

# Enum, Interface, and Constants Rules

- Do not define `enum` or `interface` declarations in feature files.
- Add and export enums/interfaces from app entrypoint type modules only:
  - `web/src/lib/types.ts`
  - `buyer-app/src/types.ts`
  - `seller-app/src/types.ts`
- Import enums/interfaces from those modules wherever needed.
- Do not introduce new magic strings or magic numbers in feature files when values are reusable.
- Keep reusable constants in app constants entrypoints only:
  - `web/src/lib/constants.ts`
  - `buyer-app/src/constants.ts`
  - `seller-app/src/constants.ts`
- When adding a new constant or type, include it in the entrypoint in the same change.
- Prefer const objects with `as const` plus union types unless a runtime `enum` is explicitly required.
