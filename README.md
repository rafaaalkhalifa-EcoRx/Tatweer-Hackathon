# EcoRx

A web platform that coordinates information and referrals for potential donations of unused medicines and medical consumables across the seven emirates of the UAE. Donors register items in a personal account, a reviewer assesses each item, and eligible items are referred to authorised partners. Every step is recorded, and the public impact dashboard counts only what has been verified. The pilot region is Al Dhafra, Abu Dhabi.

**Live:** https://ecorx-aldhafra.vercel.app

**Demo video:** https://ecorx-aldhafra.vercel.app/demo.mp4

Built for Tatweer Hackathon, Edition 2, Environment Track.

> EcoRx is an early-stage, non-profit initiative. It does not operate as a licensed medicine collection, storage, transportation, dispensing or redistribution service. Submitting an item does not mean the item is accepted or eligible for reuse. The full notice is shown on the site and must be accepted before every submission.

## Features

| Route | Module |
| --- | --- |
| `/` | What EcoRx does, how an item moves, and the Majra recognition |
| `/signup`, `/signin`, `/forgot`, `/reset/[token]`, `/verify/[token]` | Accounts with email verification and password reset |
| `/account` | The donor's items with their status, profile and password |
| `/donate` | Register several items in one request: medicines from a searchable list of generic names (English and Arabic) or typed freely, and medical consumables in twelve categories. Quantity, boxes, expiry, batch number, packaging condition, storage and up to four photos per item. A preliminary screening is shown as the donor types |
| `/items/[id]` | One item: its details, photos, full status history and any request for more information, which the donor can answer |
| `/admin` | Review dashboard for admins: filters, decisions with a required reason, referral to a partner, flags, confirmed outcomes, users, reports and CSV export |
| `/impact` | Public dashboard built on verified stages: registered, screened, referred, received, recovered and safely disposed. Environmental indicators stay marked "Not yet verified" until a validated method exists |
| `/partner` | Partner portal: licensed organisations apply, then accept or decline referrals, confirm receipt and record the outcome, with an overview of their referrals. Donor details are never shared |
| `/impact/[emirate]` | Community dashboard for one emirate |
| `/items/[id]/label` | Printable item label with a QR code for partners, without personal data |
| `/notice` | The full important notice |
| `/track/[id]` | Public view of records made before accounts existed |

- Scan the GS1 DataMatrix on a medicine pack to fill in the expiry date and batch number
- Environmental methodologies: an admin adds factors with a documented source and approves them; figures are computed only from partner-confirmed outcomes, and stay "Not yet verified" otherwise
- In-site notifications, plus email for verification, password reset, status changes, partner decisions and referrals
- Arabic and English with full right-to-left layout, from 360px phones to wide desktops
- Keyboard accessible, WCAG AA contrast, respects reduced-motion settings
- Demonstration data is marked and left out of every count unless a visitor turns it on

## Item statuses

Submitted → Under assessment → Information required / Eligible for referral / Not eligible → Referred to an authorised partner → Closed

A reason is required for every decision. A referral names the partner. Received, recovered and disposed outcomes can be recorded only after a referral and only as confirmed by the partner.

## Preliminary screening

Screening runs on the UAE date and is repeated on the server. It never accepts an item, it only tells the donor what to expect.

- Medicines that are expired, opened or used, or controlled do not meet the preliminary criteria
- Medicines expiring within six months, with opened outer packaging, needing refrigeration, of uncertain control status or without confirmed storage go to specialist review
- Consumables that are expired do not meet the criteria, and syringes, urine collectors, diapers and underpads must be sealed in their original packaging

## Security

- Passwords hashed with scrypt; sessions are random tokens stored only as hashes, in httpOnly cookies
- Rate limits on sign-in, sign-up, reset and uploads, stored in the database
- Same-origin check on every request that changes data
- Photos are kept in a private store and served only to the owner and reviewers
- A per-request nonce content security policy, HSTS and the usual hardening headers
- Links in emails are built from the configured site address, never from the request

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) with React 19 and TypeScript
- Tailwind CSS 4 and [Motion](https://motion.dev)
- [Neon](https://neon.tech) serverless Postgres
- [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) for photos
- Nodemailer over Gmail SMTP for email
- Zod validation on client and server
- Vitest and Playwright for tests

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. Tables are created and seeded on the first request.

### Environment variables

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (required) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for the private photo store |
| `SMTP_USER` | Gmail address that sends email |
| `SMTP_APP_PASSWORD` | Gmail app password for that address. Without it, accounts still work and admins can create reset links |
| `ADMIN_EMAILS` | Comma-separated emails that get the admin role |
| `DEMO_REVIEWER_EMAIL` | Account that can see the review dashboard with personal data masked and can change only demonstration items |
| `SITE_URL` | Public address used in email links and labels, for example `https://ecorx-aldhafra.vercel.app` |
| `ALLOW_CLEAR_TEST_DATA` | Set to `1` only while clearing test data before launch; remove it afterwards |

### Tests

```bash
npm test            # unit tests
npm run test:int    # database tests, needs DATABASE_URL in .env.local
python3 tests/e2e/accounts.py http://localhost:3000   # browser tests (also donate, admin, public)
```

### Deploy

```bash
npx vercel deploy          # preview
npx vercel deploy --prod   # production
```

## Project structure

```
src/
  app/              routes and API handlers
  components/       shared interface components
  lib/              domain rules, screening, statuses, catalogues and text
    server/         database, accounts, sessions, email and review logic
  proxy.ts          content security policy
tests/              unit, database and browser tests
```

## Contact

ecorx23@gmail.com
