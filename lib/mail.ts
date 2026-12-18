import nodemailer from "nodemailer";
import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import { site } from "@/lib/site";
import { isUnsafeOutboundRecipient } from "@/lib/spamGuard";
import {
  canSendSmtp,
  markSmtpRateLimited,
  recordSmtpSend,
  smtpBudgetStatus,
  type MailPriority,
} from "@/lib/smtpBudget";

export type LeadMailPayload = {
  kind: string;
  fullName: string;
  email: string;
  phone?: string | null;
  organization: string;
  interest?: string | null;
  message?: string | null;
  sites?: string | null;
  id: string;
};

/**
 * Lead notification recipients.
 * LEAD_INBOX may be a single address or comma/semicolon-separated list.
 * Default: sales@ only. Founder (ravit@) is excluded unless LEAD_COPY_FOUNDER=true
 * so Hostinger does not lock that mailbox when bots flood the forms.
 */
export function leadRecipients(): string[] {
  const raw = process.env.LEAD_INBOX?.trim();
  let list: string[];
  if (raw) {
    const parsed = raw
      .split(/[,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.includes("@"));
    list = parsed.length ? [...new Set(parsed)] : [...site.leadEmails];
  } else {
    list = [...site.leadEmails];
  }

  const founder = site.founderEmail.toLowerCase();
  const copyFounder =
    process.env.LEAD_COPY_FOUNDER?.trim().toLowerCase() === "true";
  if (!copyFounder) {
    list = list.filter((addr) => addr !== founder);
  }
  if (!list.length) list = [site.email.toLowerCase()];
  return list;
}

/** @deprecated use leadRecipients() — kept for call sites expecting a string */
function inbox() {
  return leadRecipients().join(", ");
}

function extractEmail(raw: string) {
  const angle = raw.match(/<\s*([^>]+@[^>]+)\s*>/);
  if (angle?.[1]) return angle[1].trim().toLowerCase();
  return raw.trim().toLowerCase();
}

/**
 * Hostinger/MailChannels requires From mailbox === SMTP login mailbox.
 * If SMTP_USER is ravit@, From must be ravit@ or outbound is rejected.
 * Prefer SMTP_USER=sales@ for website automation (lower spam-lock risk).
 */
export function outboundFromAddress(): string {
  const sales = site.email.toLowerCase();
  const founder = site.founderEmail.toLowerCase();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpAddr = smtpUser ? extractEmail(smtpUser) : "";
  const configured = process.env.MAIL_FROM?.trim();
  const configuredAddr = configured ? extractEmail(configured) : "";

  // Auth mailbox wins — mismatched From is a common Hostinger silent failure.
  if (smtpAddr === founder || smtpAddr === sales) {
    if (configuredAddr && configuredAddr !== smtpAddr) {
      console.warn(
        `[mail] MAIL_FROM (${configuredAddr}) != SMTP_USER (${smtpAddr}); using SMTP_USER for From so Hostinger delivers.`,
      );
    }
    return `"${site.company}" <${smtpAddr}>`;
  }

  if (configured && configuredAddr) {
    return configured;
  }
  if (smtpAddr) {
    return `"${site.company}" <${smtpAddr}>`;
  }
  return `"${site.company}" <${sales}>`;
}

function smtpAuthUser(): string | null {
  const user = process.env.SMTP_USER?.trim();
  if (!user) return null;
  return user;
}

/** Safe diagnostics for /api/mail/health (no secrets). */
export async function mailConfigStatus() {
  const smtpUser = process.env.SMTP_USER?.trim() || null;
  const smtpAddr = smtpUser ? extractEmail(smtpUser) : null;
  const from = outboundFromAddress();
  const fromAddr = extractEmail(from);
  const founder = site.founderEmail.toLowerCase();
  const budget = await smtpBudgetStatus().catch(() => null);
  return {
    configured: mailConfigured(),
    provider: process.env.RESEND_API_KEY?.trim()
      ? "resend"
      : smtpUser
        ? "smtp"
        : "none",
    smtpUser: smtpAddr,
    from: fromAddr,
    fromMatchesSmtp: !smtpAddr || smtpAddr === fromAddr,
    usingFounderMailbox: smtpAddr === founder || fromAddr === founder,
    leadInbox: leadRecipients(),
    smtpBudget: budget,
    recommendation:
      smtpAddr === founder
        ? "Outbound as ravit@ is allowed, but prefer SMTP_USER=sales@ for website mail to avoid MailChannels spam locks. Keep SPF/DKIM enabled in Hostinger."
        : budget && budget.limit <= 100
          ? "Hostinger free/trial is ~100 emails/day. Bulk outreach stays under SMTP_DAILY_LIMIT with SMTP_RESERVE_TRANSACTIONAL held for leads. Upgrade Hostinger Business Email or set RESEND_API_KEY for higher volume."
          : "Using sales@ (recommended for website automation).",
  };
}

function subjectFor(_kind: string, fullName?: string) {
  return smartPatrolPricingSubject(fullName?.trim() || "your team");
}

function textBody(payload: LeadMailPayload) {
  return [
    "NEW LEAD DETAILS",
    "----------------",
    `Kind: ${payload.kind}`,
    `Name: ${payload.fullName}`,
    `Email: ${payload.email}`,
    `Phone: ${payload.phone || "—"}`,
    `Organization: ${payload.organization}`,
    `Interest: ${payload.interest || "—"}`,
    `Sites: ${payload.sites || "—"}`,
    `Message: ${payload.message || "—"}`,
    `Reference: ${payload.id}`,
    "",
    `Sent from ${site.url}`,
    `Notify: ${leadRecipients().join(", ")}`,
  ].join("\n");
}

function htmlBody(payload: LeadMailPayload) {
  const rows: [string, string][] = [
    ["Kind", payload.kind],
    ["Name", payload.fullName],
    ["Email", payload.email],
    ["Phone", payload.phone || "—"],
    ["Organization", payload.organization],
    ["Interest", payload.interest || "—"],
    ["Sites", payload.sites || "—"],
    ["Message", payload.message || "—"],
    ["Reference", payload.id],
  ];
  return `
    <div style="font-family:Segoe UI,Arial,sans-serif;line-height:1.5;color:#1a1f2c">
      <h2 style="margin:0 0 12px">${subjectFor(payload.kind, payload.fullName)}</h2>
      <table style="border-collapse:collapse;width:100%;max-width:560px">
        ${rows
          .map(
            ([label, value]) => `
          <tr>
            <td style="padding:8px 10px;border:1px solid #d9e2ec;font-weight:600;width:140px">${label}</td>
            <td style="padding:8px 10px;border:1px solid #d9e2ec">${escapeHtml(value)}</td>
          </tr>`,
          )
          .join("")}
      </table>
      <p style="margin-top:16px;color:#5c6b7a;font-size:13px">Sent from ${escapeHtml(site.url)}</p>
    </div>
  `;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function sendWithResend(payload: LeadMailPayload) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return false;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: outboundFromAddress(),
      to: leadRecipients(),
      reply_to: payload.email,
      subject: subjectFor(payload.kind, payload.fullName),
      text: textBody(payload),
      html: htmlBody(payload),
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Resend failed: ${detail}`);
  }
  return true;
}

async function sendWithSmtp(payload: LeadMailPayload) {
  const host = process.env.SMTP_HOST?.trim();
  const user = smtpAuthUser();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return false;

  const budget = await canSendSmtp("transactional");
  if (!budget.ok) {
    console.warn("[mail] lead SMTP blocked by daily limit", budget.reason);
    return false;
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const to = leadRecipients();

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 20_000,
  });

  try {
    await transporter.sendMail({
      from: outboundFromAddress(),
      to,
      replyTo: payload.email,
      subject: subjectFor(payload.kind, payload.fullName),
      text: textBody(payload),
      html: htmlBody(payload),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    markSmtpRateLimited(message);
    throw err;
  }
  await recordSmtpSend({
    priority: "transactional",
    kind: `lead:${payload.kind}`,
    subject: subjectFor(payload.kind, payload.fullName),
    recipientCount: to.length,
  });
  return true;
}

export function mailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() ||
      (process.env.SMTP_HOST?.trim() &&
        smtpAuthUser() &&
        process.env.SMTP_PASS?.trim()),
  );
}

export type SimpleMail = {
  to?: string | string[];
  /** Optional CC list (daily digests only — do not CC sales on every prospect email). */
  cc?: string | string[];
  /** Optional BCC list. */
  bcc?: string | string[];
  subject: string;
  text: string;
  html: string;
  /**
   * transactional = lead/demo alerts (may use reserved quota).
   * bulk = outreach / nurture (stops when reserve is hit).
   */
  priority?: MailPriority;
  /** Optional label stored in smtp_send_log. */
  kind?: string;
};

/** Daily digest recipients always include sales@ so that inbox receives every scheduled email. */
export function dailyDigestRecipients(configured?: string) {
  const sales = site.email.trim().toLowerCase();
  const extra = configured?.trim() ? filterOutboundRecipients(configured) : [];
  return [...new Set([sales, ...extra])];
}

function normalizeTo(to: string | string[] | undefined) {
  if (Array.isArray(to)) {
    return to.map((s) => s.trim()).filter(Boolean);
  }
  if (to?.trim()) {
    return to
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return leadRecipients();
}

/** Drop unsafe customer recipients so we never mail spam traps / junk. */
export function filterOutboundRecipients(to: string | string[] | undefined) {
  const list = normalizeTo(to);
  const safe = list.filter((addr) => !isUnsafeOutboundRecipient(addr));
  return [...new Set(safe.map((a) => a.toLowerCase()))];
}

/**
 * People to CC on automated daily emails (SEO / social / campaign / outreach).
 * DAILY_EMAIL_CC may be comma/semicolon-separated. Defaults to the ops inbox
 * so the owner is always copied.
 */
export function dailyEmailCc(): string[] {
  const raw =
    process.env.DAILY_EMAIL_CC?.trim() ||
    process.env.OUTREACH_CC?.trim() ||
    site.email;
  const configured = filterOutboundRecipients(raw);
  const sales = site.email.trim().toLowerCase();
  return [...new Set([sales, ...configured])];
}

/**
 * Copy of an outbound daily email for sales@.
 * Prefer a single daily digest instead — each sales copy burns Hostinger quota.
 * Disabled unless MAIL_SALES_COPY=true.
 */
export async function sendSalesCopy(mail: SimpleMail, originalTo: string) {
  if (process.env.MAIL_SALES_COPY?.trim().toLowerCase() !== "true") {
    return { sent: false as const, skipped: true as const };
  }
  const sales = site.email.trim().toLowerCase();
  const recipients = filterOutboundRecipients(mail.to);
  if (recipients.includes(sales)) return { sent: false as const, skipped: true as const };
  if (originalTo.trim().toLowerCase() === sales) {
    return { sent: false as const, skipped: true as const };
  }
  return sendSimpleEmail({
    to: sales,
    subject: mail.subject,
    text: [
      `Copy for ${sales}`,
      `Original recipient: ${originalTo}`,
      "",
      mail.text,
    ].join("\n"),
    html: `<p style="font-family:Segoe UI,Arial,sans-serif;color:#5c6b7a;font-size:13px">Copy for ${sales}<br/>Original recipient: ${originalTo.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</p>${mail.html}`,
    priority: "bulk",
    kind: "sales-copy",
  });
}

function resolveCc(mail: SimpleMail, to: string[]) {
  const toSet = new Set(to.map((a) => a.toLowerCase()));
  const smtpAddr = smtpAuthUser() ? extractEmail(smtpAuthUser()!) : "";
  // Never CC the sending mailbox — Hostinger still counts it and Sent already keeps a copy.
  return filterOutboundRecipients(mail.cc).filter(
    (addr) => !toSet.has(addr) && addr !== smtpAddr,
  );
}

function resolveBcc(mail: SimpleMail, to: string[]) {
  const toSet = new Set(to.map((a) => a.toLowerCase()));
  const smtpAddr = smtpAuthUser() ? extractEmail(smtpAuthUser()!) : "";
  // Do not auto-BCC sales@ on every message — that doubles daily quota usage.
  return filterOutboundRecipients(mail.bcc).filter(
    (addr) => !toSet.has(addr) && addr !== smtpAddr,
  );
}

async function sendSimpleWithResend(mail: SimpleMail) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return false;

  const to = filterOutboundRecipients(mail.to);
  if (!to.length) {
    console.warn("[mail] Resend skipped — no safe recipients", mail.subject);
    return false;
  }
  const cc = resolveCc(mail, to);
  const bcc = resolveBcc(mail, to);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: outboundFromAddress(),
      to,
      ...(cc.length ? { cc } : {}),
      ...(bcc.length ? { bcc } : {}),
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Resend failed: ${detail}`);
  }
  // Resend does not burn Hostinger quota — do not record against SMTP budget.
  return true;
}

let cachedSmtp: {
  key: string;
  transporter: ReturnType<typeof nodemailer.createTransport>;
} | null = null;

function smtpTransport(
  host: string,
  user: string,
  pass: string,
  port: number,
  secure: boolean,
) {
  const key = `${host}:${port}:${user}`;
  if (cachedSmtp?.key === key) return cachedSmtp.transporter;
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    pool: true,
    maxConnections: 1,
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 20_000,
  });
  cachedSmtp = { key, transporter };
  return transporter;
}

async function sendSimpleWithSmtp(mail: SimpleMail) {
  const host = process.env.SMTP_HOST?.trim();
  const user = smtpAuthUser();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return false;

  const to = filterOutboundRecipients(mail.to);
  if (!to.length) {
    console.warn("[mail] SMTP skipped — no safe recipients", mail.subject);
    return false;
  }
  const cc = resolveCc(mail, to);
  const bcc = resolveBcc(mail, to);
  const priority = mail.priority || "bulk";
  const budget = await canSendSmtp(priority);
  if (!budget.ok) {
    console.warn("[mail] SMTP budget blocked", budget.reason, mail.subject);
    return false;
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  const transporter = smtpTransport(host, user, pass, port, secure);

  const payload = {
    from: outboundFromAddress(),
    to,
    ...(cc.length ? { cc } : {}),
    ...(bcc.length ? { bcc } : {}),
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  };
  try {
    await transporter.sendMail(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    markSmtpRateLimited(message);
    throw err;
  }
  await recordSmtpSend({
    priority,
    kind: mail.kind || "simple",
    subject: mail.subject,
    recipientCount: to.length + cc.length + bcc.length,
  });
  return true;
}

/** Generic transactional email (SEO digests, alerts). Uses same Resend/SMTP as leads. */
export async function sendSimpleEmail(mail: SimpleMail) {
  if (await sendSimpleWithResend(mail)) {
    return { sent: true as const, provider: "resend" as const };
  }
  if (await sendSimpleWithSmtp(mail)) {
    return { sent: true as const, provider: "smtp" as const };
  }
  return { sent: false as const, provider: "none" as const };
}

/**
 * Notify sales inbox via Resend or SMTP.
 * When no provider is set, returns { sent:false } so the API can still save the lead.
 */
export async function sendLeadEmail(payload: LeadMailPayload) {
  if (await sendWithResend(payload)) {
    return { sent: true as const, provider: "resend" as const };
  }
  if (await sendWithSmtp(payload)) {
    return { sent: true as const, provider: "smtp" as const };
  }

  console.warn(
    "[mail] No Resend/SMTP configured. Lead saved to DB only.",
    payload.id,
    payload.kind,
    "recipients=",
    inbox(),
  );
  return { sent: false as const, provider: "none" as const };
}
