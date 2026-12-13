# CloudGen lead generation on n8n

This package installs n8n, Postgres, and the CloudGen lead service on a Hostinger VPS.

## What it runs

- Inbound webhook for website demo, contact, registration and free demo requests
- Lead scoring, duplicate handling for 14 days, and a sales alert to `sales@cloudgentechnologies.com`, copied to `sales@`
- Daily lead generation at 7:00 IST: search public business contacts, fill from the catalog when needed, store new leads, email the generated list to sales, then queue those leads
- The same generation can be started from **CloudGen daily lead generation** with Execute workflow
- Optional handoff of the generated leads to the website outreach list when `CLOUDGEN_CRON_SECRET` is set
- Generated contacts are emailed by n8n only when `OUTREACH_SEND_ENABLED=true`
- Follow-up checks every 15 minutes, with day-3 and day-7 messages when n8n sending is enabled
- Reply detection through Hostinger IMAP, which stops further follow-ups
- Unsubscribe links
- Daily lead report at 18:30 IST

Website CRM already thanks inbound leads. Inbound nurture stays off unless `INBOUND_NURTURE_ENABLED=true`.

n8n outreach sending stays off while the website daily outreach agent is sending. Set `OUTREACH_SEND_ENABLED=true` only when n8n should send those emails itself.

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
