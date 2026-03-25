This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Environment

Copy the example env file and fill in your database URL:

```bash
cp .env.example .env.local
```

Set `DATABASE_URL` to a Postgres connection string (required for `/api/auth/*` routes).

### Database

This project currently syncs schema changes using Prisma `db push` (the committed migration history was created for SQLite, while the app runs on Postgres).

```bash
npx prisma db push
npx prisma generate
```

## Phone OTP Auth (Production SMS)

This project uses **phone-number-only login/register**:

- `POST /api/auth/otp/start` creates an OTP and sends it by SMS
- `POST /api/auth/register` requires `phone + otp` to create an account
- `POST /api/auth/login` requires `phone + otp` to log in

### Development mode (no SMS provider)

For local testing you can enable a dev shortcut that returns the OTP in the API response:

1. Copy env:

```bash
cp .env.example .env.local
```

2. Set:

```bash
OTP_DEV_MODE=true
```

With this enabled, `POST /api/auth/otp/start` may return `{ otp: "123456" }` so you can test quickly.

### Production mode (real SMS required)

In production (`NODE_ENV=production`) the server will **never** return the OTP.
You must configure an SMS provider for `POST /api/auth/otp/start` to succeed.

#### Twilio (supported out of the box)

The implementation uses Twilio's REST API (no SDK dependency).

1. Create a Twilio account and get:
	- `TWILIO_ACCOUNT_SID`
	- `TWILIO_AUTH_TOKEN`
	- a sending phone number (`TWILIO_FROM_NUMBER`) capable of sending SMS

2. Set env vars in your production environment:

```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_FROM_NUMBER=+14155550123

OTP_DEV_MODE=false
OTP_SECRET=some-long-random-string
JWT_SECRET=some-long-random-string
```

3. Ensure phone numbers are passed in **E.164** format (example: `+919876543210`).

4. Deploy.

If Twilio credentials are missing in production, `POST /api/auth/otp/start` returns `500` with an error indicating SMS is not configured.

#### Using another SMS provider

If you prefer another provider (AWS SNS, MessageBird, Vonage, etc.), replace the implementation in:

- `src/lib/sms.ts`

Keep the signature `sendSms({ to, body })` and the OTP route will continue to work.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
