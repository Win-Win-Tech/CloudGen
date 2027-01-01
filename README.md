# SmartPatrol Website

Professional Next.js website for **CloudGen Technologies — SmartPatrol**.

Includes:

- SEO-ready App Router pages (`metadata`, `sitemap.xml`, `robots.txt`, JSON-LD, `llms.txt`, hreflang)
- Semrush project snapshot (domain visibility, organic keywords, backlinks, Site Audit progress) when `SEMRUSH_API_KEY` is set
- Regional SEO for **India, APAC, EMEA and US countries** (`/regions` country pages) across Face Attendance, QR Patrol, Visitor Pass and ANPR Vehicle
- **Daily auto blog** + sequential **Facebook / YouTube** campaign posts (Face → QR Patrol → Visitor → Vehicle) with country rotation
- Full **15-solution** CloudGen catalog (workforce, security, CCTV AI, industry apps, custom)
- **Smart Patrol USD packages**: Attendance, Checkpoint, Visitor, Vehicle, Workforce Duo, Gate Duo, Site Ops Suite
- Quote-only: **Smart Patrol Vision AI**, **Industry Suite**, **Custom Build**
- Ticket Complaints Tracking included on every package
- Registration, demo booking, free demo test
- Play Store–style app download page (`com.guards.app`)
- Razorpay checkout (INR) for Smart Patrol packages
- **Daily outreach agent** for MD/CEO/COO/CSO/Captain at security, FM, PMC and corporate buyers — product pack + subscription pricing + free demo CTA

## Pricing

Commercial packages live in `lib/solutions.ts` (INR monthly / annual / setup).

## Develop

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

## Razorpay

Set:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`

Without keys, checkout runs in **demo mode** and still records the subscription intent.

## Semrush

1. Create a v4 API key in Semrush.
2. Put `SEMRUSH_API_KEY` in `.env.local` and in the production environment.
3. Run `npm run semrush:setup` with a read-and-write key to create the project, weekly Site Audit, and optional India Position Tracking.
4. In the Semrush project, connect GA4 `G-XKMY6JJQ1T` and Search Console `sc-domain:cloudgentechnologies.com`.

The daily SEO pipeline then stores the Semrush snapshot on `/seo-dashboard`.

## Scripts

```bash
npm run build
npm run start
npm run semrush:setup
```
