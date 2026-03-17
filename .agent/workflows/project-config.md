---
description: Project configuration and rules for the wholesale marketplace application
---

# Wholesale Marketplace - Project Configuration

## Project Structure

This is a multi-platform wholesale marketplace application with the following structure:

```
wholesale/
├── web/           # Next.js web application (frontend + backend API)
├── buyer-app/     # Expo React Native app for retailers (buyers)
└── seller-app/    # Expo React Native app for wholesalers (sellers)
```

## Technology Stack

| Platform    | Directory     | Framework        | Purpose                          |
|-------------|---------------|------------------|----------------------------------|
| Web         | `web/`        | Next.js          | Full-stack web app (UI + API)    |
| Buyer App   | `buyer-app/`  | Expo (React Native) | Android app for retailers     |
| Seller App  | `seller-app/` | Expo (React Native) | Android app for wholesalers   |

## Rules for Making Changes

### UI Changes
- **Any UI change MUST be applied to all three platforms**: `web/`, `buyer-app/`, and `seller-app/`.
- When adding a new screen or feature, implement it in the web app first, then replicate the equivalent UI in both Expo apps.
- Maintain consistent UX patterns across all platforms while respecting platform-specific conventions.

### Backend Changes
- **Backend/API code lives ONLY in the `web/` directory** (Next.js API routes).
- Both Expo apps (`buyer-app/`, `seller-app/`) consume the API from the web backend.
- Never add backend logic to the Expo apps — they are API consumers only.

### Shared Types / Constants
- Shared TypeScript types, constants, and utility functions should be consistent across all three apps.
- If a new data model or type is added to the backend, ensure corresponding types are added to both mobile apps.

## Development Commands

### Web (Next.js)
```bash
// turbo
cd /home/pelocal/Documents/pelocal\ Projects/wholesale/web && npm run dev
```

### Buyer App (Expo)
```bash
// turbo
cd /home/pelocal/Documents/pelocal\ Projects/wholesale/buyer-app && npx expo start
```

### Seller App (Expo)
```bash
// turbo
cd /home/pelocal/Documents/pelocal\ Projects/wholesale/seller-app && npx expo start
```

## Domain Concepts

- **Wholesalers (Sellers)**: List products for sale in bulk quantities
- **Retailers (Buyers)**: Browse and purchase products from wholesalers
- The web app serves both roles; mobile apps are role-specific
