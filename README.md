# EcoRx

A web platform for registering unused, expired and damaged medicines across the seven emirates of the UAE, classifying each record into a proposed pathway, and tracking the results. The pilot region is Al Dhafra, Abu Dhabi.

**Live:** https://ecorx-aldhafra.vercel.app

**Demo video:** https://ecorx-aldhafra.vercel.app/demo.mp4

Built for Tatweer Hackathon, Edition 2, Environment Track.

> Early-stage prototype. Not an operational medicine collection, take-back or redistribution service.

## Features

| Route | Module |
| --- | --- |
| `/` | Overview of the problem, the Al Dhafra context, how a record moves and the three pathways |
| `/register` | Three-step medicine registration (name, category, dosage form, quantity, expiry, condition, packaging, emirate and area). No personal data is collected. Each record receives a unique ID and a QR code |
| `/admin` | Classification queue with emirate and pathway filters, search, rule-based proposals, reviewer notes, a full audit trail and CSV export |
| `/impact` | Dashboard computed live from saved records: totals, daily registrations, pathway split and breakdowns by emirate, category, area, condition and form |
| `/track/[id]` | Public record page with its pathway history |

- All seven emirates: a visitor picks their emirate once and the whole site follows it
- Record IDs carry the emirate code, for example `ERX-AUH-…` for Abu Dhabi and `ERX-DXB-…` for Dubai
- Arabic and English with full right-to-left layout
- Responsive from 360px phones to wide desktops
- Keyboard accessible, WCAG AA contrast, respects reduced-motion settings

## Pathways

Every new record starts as **Requires assessment**. A fixed rule set proposes a pathway and a reviewer confirms it:

- Expired, damaged or past the expiry date → **Requires authorised safe disposal**
- Opened, inhaler or injection pen, expiring within 90 days, or a non-solid form → **Requires assessment**
- Sealed, in-date tablet or capsule → **Eligible for professional and regulatory recovery assessment**

Actual recovery and disposal are carried out only by authorised partners with regulatory approval.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) with React 19 and TypeScript
- Tailwind CSS 4
- [Motion](https://motion.dev) for animation
- [Neon](https://neon.tech) serverless Postgres
- Zod validation on client and server
- Deployed on [Vercel](https://vercel.com)

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. Tables are created and seeded on first request. Without it, records are stored in the browser |
| `ADMIN_PASSCODE` | Reviewer passcode for the classification module. Defaults to `dhafra2026` |

### Deploy

```bash
npx vercel deploy --prod
```

## Project structure

```
src/
  app/            routes and API handlers
    api/          records, health and reset endpoints
    admin/        classification module
    impact/       dashboard
    register/     registration flow
    track/        record tracking
  components/     interface components
  lib/            data access, rules, types and translations
public/img/       brand assets
```

## Contact

ecorx23@gmail.com
