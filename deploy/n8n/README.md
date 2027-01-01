# CloudGen lead generation on n8n

This package installs n8n, Postgres, and the CloudGen lead service on a Hostinger VPS.

## What it runs

- Inbound webhook for website demo, contact, registration and free demo requests
- Lead scoring, duplicate handling for 14 days, and a sales alert to `sales@cloudgentechnologies.com`, copied to `sales@`
- Daily lead generation at 7:00 IST: search public business contacts, fill from the catalog when needed, store new leads, email the generated list to sales, then queue those leads. Each morning stores at least 25 new leads, or more when `OUTREACH_DAILY_LIMIT` is higher, up to 50. The daily list takes a share from India, APAC, EMEA and the US, so one morning is not limited to a single market. The website outreach agent uses the same regional split.
- Outreach, follow-up, and inbound emails quote subscription prices in the recipient country's currency and package amounts. India stays on the INR rate card. A Singapore lead receives SGD prices, and the same rule applies to the other published countries.
- The same generation can be started from **CloudGen daily lead generation** with Execute workflow
- Optional handoff of the generated leads to the website outreach list when `CLOUDGEN_CRON_SECRET` is set
- Generated contacts are emailed by n8n when `OUTREACH_SEND_ENABLED=true`. Each send copies `sales@`. The daily generated send stops at `N8N_GENERATED_DAILY_LIMIT` (default 15). A later run can email generated leads that were stored earlier but never contacted, still inside that day's cap. Catalog outreach stays on the website, so the same prospect is not emailed by both sides.
- Hostinger allows about 100 emails a day on `sales@`. The shared operating ceiling is 90, and a sales copy counts as its own message:
  - website outreach: 10 customers, 20 messages
  - n8n generated leads: 15 customers, 30 messages
  - n8n follow-ups: 5 customers, 10 messages
  - website CRM follow-ups: 5 customers, 10 messages
  - other automatic mail and lead alerts: 20 messages
- Follow-up checks every 15 minutes, with day-3 and day-7 messages when n8n sending is enabled
- Reply detection through Hostinger IMAP, which stops further follow-ups
- Unsubscribe links
- Daily lead report at 18:30 IST

Website CRM already thanks inbound leads. Inbound nurture stays off unless `INBOUND_NURTURE_ENABLED=true`.

## WhatsApp pipeline

These workflows run without a manual send step:

- **CloudGen WhatsApp daily audience** runs at 8:00 AM IST. It extracts public WhatsApp or mobile numbers from target company contact pages, sends a personalized SmartPatrol introduction with brochure and demo video links, and emails sales a digest. Daily volume defaults to 20.
- **CloudGen WhatsApp demo reminders** runs every 15 minutes. A website demo booking with a phone number schedules a confirmation, then a reminder 24 hours before and 1 hour before the preferred time. Without a preferred time, it confirms receipt and follows up after 1 day and 3 days.
- The same 15-minute workflow follows up interested prospects with the brochure and demo videos, 1 day and 3 days after they reply.
- **CloudGen WhatsApp inbound replies** receives replies at `/webhook/cloudgen-whatsapp`. STOP opts the number out. Questions are answered from the SmartPatrol FAQ, or by the optional OpenAI model when `OPENAI_API_KEY` is set.
- **CloudGen WhatsApp webhook verification** answers Meta's GET check on the same path.
- **CloudGen WhatsApp pipeline status** is available at `/webhook/cloudgen-whatsapp-status`.

Messages are sent only when `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `WHATSAPP_SEND_ENABLED=true` are set. Until then, introductions are queued. Business-initiated messages outside the 24-hour reply window need approved templates in `WHATSAPP_OUTREACH_TEMPLATE` and `WHATSAPP_DEMO_TEMPLATE`. Use the exact template language code in `WHATSAPP_TEMPLATE_LANG`, usually `en_US`. The status webhook reports which of these values are still missing. Queued introductions and held reminders are retried after sending is enabled.

On the website / Vercel, set the same token, phone number ID, `WHATSAPP_DEMO_TEMPLATE`, and `WHATSAPP_SEND_ENABLED=true` so demo booking reminders can send.

In Meta, set the WhatsApp webhook callback to `https://n8n.cloudgentechnologies.com/webhook/cloudgen-whatsapp` and the verify token to `WHATSAPP_VERIFY_TOKEN`.

To update an existing VPS install without replacing `.env`:

```bash
sudo bash /opt/cloudgen-n8n/update-whatsapp.sh
```

Then edit `/opt/cloudgen-n8n/.env`, set the WhatsApp values, and rerun the same update command so the leads container reloads them.

n8n sends the leads it generated, up to 15 customers a day, and copies `sales@`. The website keeps a separate outreach list of 10 customers a day. Both stop before the shared mailbox passes 90.

To turn that split on for an existing VPS install without replacing the rest of `.env`:

```bash
sudo bash /opt/cloudgen-n8n/update-outreach.sh
```

## SEO pipeline

n8n on this VPS orchestrates the website SEO engine. The website keeps Search Console, GA4 and mail credentials. n8n only needs `CLOUDGEN_SITE_URL` and `CLOUDGEN_CRON_SECRET`.

- **CloudGen complete SEO pipeline** runs at 8:30 AM IST. It checks technical health, recovers indexing, verifies India / APAC / EMEA / US sitemap coverage, publishes the daily guide, reviews striking-distance keywords, monitors GA/GSC/PageSpeed, researches competitor page keywords, records referral backlinks, tracks Search Console ranks, checks AI visibility, reads the Semrush domain snapshot when `SEMRUSH_API_KEY` is set, revalidates broken paths, resubmits the sitemap, pings IndexNow, and emails sales only when unfixed issues remain.
- **CloudGen SEO index recovery** runs every 6 hours. It rescans crawl and canonical issues, revalidates, and resubmits the sitemap.
- **CloudGen SEO performance monitor** runs at 6:00 PM IST and repeats rank, competitor, backlink and AI visibility checks.

Google still decides indexing and rankings. The pipeline auto-fixes what the site controls and reports everything else.

## AI video marketing

n8n produces one SmartPatrol marketing video pack each day.

- **CloudGen AI video production** runs at 9:00 AM IST. It picks the day's product and region, writes a script from the published product flow, and starts a Runway or Luma generation when that key is set.
- **CloudGen AI video poll** runs every 15 minutes. It checks open generations, stores the MP4 on the VPS, and emails sales when a clip is ready.
- **CloudGen AI video status** is available at `/webhook/cloudgen-ai-video-status`.

`OPENAI_API_KEY` is optional and only rewrites the script. Video generation uses `RUNWAY_API_KEY` first, or `LUMA_API_KEY` when Runway is empty. Without either key, sales still receives the script, caption, and the existing campaign video. Generated clips are for review before posting. The daily Facebook and YouTube campaign continues to use the published campaign videos.

Copy the updated `deploy/n8n` folder to the VPS, then:

```bash
sudo bash /opt/cloudgen-n8n/update-video.sh
```

Then edit `/opt/cloudgen-n8n/.env`, add `RUNWAY_API_KEY` or `LUMA_API_KEY`, and rerun the same update command so the leads container reloads the key.

On the website / Vercel, set `CRON_SECRET`, Search Console credentials, and optionally `INDEXNOW_KEY`, `OPENAI_API_KEY`, `PAGESPEED_API_KEY`, `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD`. `OPENAI_API_KEY` is also used for the AI visibility check. Without DataForSEO credentials, backlink analysis uses GA4 referral visits.

Copy the updated `deploy/n8n` folder to the VPS, then add the SEO workflows without replacing `.env`:

```bash
sudo bash /opt/cloudgen-n8n/update-seo.sh
```

`CLOUDGEN_CRON_SECRET` on the VPS must match the website `CRON_SECRET`. Deploy the website pipeline to Vercel before the first n8n run.

## Install on the VPS

Copy this folder to the VPS, then run:

```bash
sudo N8N_DOMAIN=n8n.cloudgentechnologies.com SMTP_PASS='mailbox-password' bash install.sh
```

Point an A record for that hostname at the VPS before starting, so HTTPS can be issued. If no domain is ready, omit `N8N_DOMAIN` and the editor is served on port 5678.

Allow ports 22, 80 and 443 in the Hostinger firewall. Without a domain, allow 5678 instead of 80 and 443.

## Connect the website

In Vercel, set:

- `N8N_LEAD_WEBHOOK_URL` to `https://n8n.cloudgentechnologies.com/webhook/cloudgen-lead`
- `N8N_WEBHOOK_SECRET` to the value in `/opt/cloudgen-n8n/.env`

Optional: set `CLOUDGEN_CRON_SECRET` in the VPS `.env` to the website `CRON_SECRET` so daily prospects are added to the website outreach list.

## Useful checks

```bash
cd /opt/cloudgen-n8n
docker compose ps
curl -fsS "$N8N_PUBLIC_URL/webhook/cloudgen-lead-status"
```

The status webhook returns lead counts. It does not return mailbox passwords.

## Backup

```bash
sudo bash /opt/cloudgen-n8n/backup.sh
```

Keep `/opt/cloudgen-n8n/.env`. It contains the n8n encryption key.
