# Backend (Firebase Functions + Firestore + Scheduler + Storage)

## Prerequisites
- Node.js 20
- Firebase CLI
- Firebase project configured

## Install
- `cd functions`
- `npm install`

## Local
- `npm run build`
- `npm run serve`

## Deploy (Firebase)
- `npm run deploy`

## Deploy (Vercel)
This repo is ready to be deployed from the `functions/` directory as a Vercel project.

1. In Vercel, set **Root Directory** to `functions`.
2. Add environment variables:
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY` (with `\\n` escaped line breaks)
- `FIREBASE_STORAGE_BUCKET` (optional but recommended)
- `BLOB_READ_WRITE_TOKEN` (recommended if using Vercel Blob for `.ics`)
- `PERSIST_ICS=true` (optional)
- `CRON_SECRET` (required to protect internal cron endpoint)
3. Deploy.

Included Vercel files:
- `functions/api/index.ts` (Express entrypoint for Vercel)
- `functions/vercel.json` (global rewrite + cron every 15 minutes)

## Environment variables
- `PERSIST_ICS=true` to store `.ics` files.
- `BLOB_READ_WRITE_TOKEN=<token>` enables `.ics` persistence in Vercel Blob (preferred on Vercel).
- `FIREBASE_STORAGE_BUCKET=<bucket-name>` optional fallback bucket when Blob token is not configured.

## Endpoints
- `GET /health`
- `GET /api/availability`
- `POST /api/bookings/confirm`
- `GET /api/bookings/:bookingId/ics`
- `POST /api/clawbot/webhook`
- `POST /internal/jobs/booking-reminders` (requires `CRON_SECRET` if configured)

## Scheduler
- `bookingRemindersJob`: runs every 15 minutes (`America/Santiago`) in Firebase.
- On Vercel, cron is configured in `functions/vercel.json` to hit `/internal/jobs/booking-reminders` every 15 minutes.

## Docs
- API contract: `docs/openapi.yaml`
