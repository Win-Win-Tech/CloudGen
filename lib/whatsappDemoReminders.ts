import { sql } from "@/lib/db";
import { dailyDigestRecipients, dailyEmailCc, mailConfigured, sendSimpleEmail } from "@/lib/mail";
import { site } from "@/lib/site";
import {
  formatIst,
  sendWhatsAppBusinessMessage,
  whatsappBusinessConfigured,
  whatsappDemoTemplate,
  whatsappRecipient,
  whatsappReminderRetryable,
  whatsappSendEnabled,
} from "@/lib/whatsappBusiness";

type ReminderRow = {
  id: string;
  phone: string;
  full_name: string;
  organization: string;
  interest: string | null;
  kind: string;
  message: string;
  template_params: string | null;
  status: string;
  error: string | null;
};

function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] || "there";
}

async function insertReminder(input: {
  requestId: string;
  phone: string;
  fullName: string;
  organization: string;
  interest?: string | null;
  kind: string;
  message: string;
  templateParams: string[];
  sendAt: Date;
}) {
  await sql(
    `INSERT INTO whatsapp_demo_reminders
      (id, request_id, phone, full_name, organization, interest, kind, message, template_params, send_at, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'scheduled')`,
    [
      crypto.randomUUID(),
      input.requestId,
      input.phone,
      input.fullName,
      input.organization,
      input.interest || null,
      input.kind,
      input.message,
      JSON.stringify(input.templateParams),
      input.sendAt.toISOString(),
    ],
  );
}

/** Queue a WhatsApp confirmation and the later demo booking reminders. */
export async function scheduleDemoBookingReminders(input: {
  requestId: string;
  fullName: string;
  phone: string;
  organization: string;
  interest?: string | null;
  preferredAt: Date | null;
}) {
  const phone = whatsappRecipient(input.phone);
  if (!phone) return { scheduled: 0 };

  const name = firstName(input.fullName);
  const org = input.organization.trim() || "your team";
  const interest = input.interest?.trim() || "SmartPatrol";
  const now = new Date();
  let scheduled = 0;

  const queue = async (
    kind: string,
    message: string,
    when: string,
    sendAt: Date,
  ) => {
    await insertReminder({
      requestId: input.requestId,
      phone,
      fullName: input.fullName,
      organization: org,
      interest,
      kind,
      message,
      templateParams: [name, org, when, interest],
      sendAt,
    });
    scheduled += 1;
  };

  if (input.preferredAt) {
    const when = `${formatIst(input.preferredAt)} IST`;
    await queue(
      "booking_confirm",
      `Hi ${name}, your SmartPatrol demo for ${org} is booked for ${when}. We will remind you before the walkthrough. Reply here or call ${site.phone} if you need to change the time.`,
      when,
      now,
    );

    const dayBefore = new Date(input.preferredAt.getTime() - 24 * 60 * 60 * 1000);
    if (dayBefore.getTime() > now.getTime() + 5 * 60 * 1000) {
      await queue(
        "reminder_day_before",
        `Hi ${name}, this is a reminder that your SmartPatrol demo for ${org} is scheduled for ${when}. Reply YES to confirm, or tell us a better time.`,
        when,
        dayBefore,
      );
    }

    const hourBefore = new Date(input.preferredAt.getTime() - 60 * 60 * 1000);
    if (hourBefore.getTime() > now.getTime() + 5 * 60 * 1000) {
      await queue(
        "reminder_hour_before",
        `Hi ${name}, your SmartPatrol demo for ${org} starts in about an hour, at ${when}. See you then. ${site.url}/demo`,
        when,
        hourBefore,
      );
    }
  } else {
    await queue(
      "booking_confirm",
      `Hi ${name}, we received your SmartPatrol demo request for ${org}. We will remind you to confirm a walkthrough time. Reply here or call ${site.phone}.`,
      "time to be confirmed",
      now,
    );
    await queue(
      "reminder_confirm_slot",
      `Hi ${name}, following up on your SmartPatrol demo request for ${org}. Reply with a preferred time and we will confirm the walkthrough.`,
      "time to be confirmed",
      new Date(now.getTime() + 24 * 60 * 60 * 1000),
    );
    await queue(
      "reminder_confirm_slot_followup",
      `Hi ${name}, a reminder to book your SmartPatrol demo for ${org}. Share a convenient time and we will schedule the walkthrough. ${site.url}/demo`,
      "time to be confirmed",
      new Date(now.getTime() + 72 * 60 * 60 * 1000),
    );
  }

  await processDueWhatsAppDemoReminders(20);
  return { scheduled };
}

async function notifySales(row: ReminderRow, reason: string) {
  if (!mailConfigured()) return;
  const text = [
    "A WhatsApp demo booking reminder is ready, but it was not sent on WhatsApp.",
    "",
    `Reason: ${reason}`,
    `Prospect: ${row.full_name} · ${row.organization}`,
    `Phone: ${row.phone}`,
    `Reminder: ${row.kind}`,
    "",
    row.message,
    "",
    "Set WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_DEMO_TEMPLATE, and WHATSAPP_SEND_ENABLED=true to send these reminders automatically.",
  ].join("\n");
  await sendSimpleEmail({
    to: dailyDigestRecipients(process.env.LEAD_INBOX),
    cc: dailyEmailCc(),
    subject: `WhatsApp demo reminder for ${row.organization}`,
    text,
    html: `<pre style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45">${text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")}</pre>`,
    priority: "transactional",
    kind: "whatsapp-reminder-fallback",
  }).catch((error: unknown) => {
    console.error("[whatsapp-reminder-mail]", error);
  });
}

export async function processDueWhatsAppDemoReminders(limit = 40) {
  const rows = await sql<ReminderRow>(
    `SELECT id, phone, full_name, organization, interest, kind, message, template_params, status, error
     FROM whatsapp_demo_reminders
     WHERE send_at <= NOW()
       AND (
         status IN ('scheduled', 'awaiting_whatsapp')
         OR (status = 'failed' AND COALESCE(error, '') ~* 'template|language|translation|13200|131047|24 hour|re-engagement|not configured|turned off|required for this message|rate limit|temporar|timeout|ECONN|fetch failed')
       )
     ORDER BY send_at ASC
     LIMIT $1`,
    [limit],
  );

  let sent = 0;
  let held = 0;
  let failed = 0;
  const canSend =
    whatsappBusinessConfigured() && whatsappSendEnabled() && Boolean(whatsappDemoTemplate());

  for (const row of rows) {
    if (!canSend) {
      const reason = !whatsappBusinessConfigured()
        ? "WhatsApp Business API is not configured"
        : !whatsappSendEnabled()
          ? "WhatsApp sending is turned off"
          : "Approved WhatsApp template is required for this message";
      if (row.status === "scheduled") await notifySales(row, reason);
      await sql(
        `UPDATE whatsapp_demo_reminders SET status = 'awaiting_whatsapp', error = $2 WHERE id = $1`,
        [row.id, reason],
      );
      held += 1;
      continue;
    }

    let templateParams: string[] = [];
    try {
      templateParams = row.template_params ? (JSON.parse(row.template_params) as string[]) : [];
    } catch {
      templateParams = [];
    }

    const result = await sendWhatsAppBusinessMessage({
      to: row.phone,
      text: row.message,
      templateParams,
    });
    if (result.ok) {
      await sql(
        `UPDATE whatsapp_demo_reminders
         SET status = 'sent', provider_id = $2, error = NULL, sent_at = NOW()
         WHERE id = $1`,
        [row.id, result.id],
      );
      sent += 1;
    } else if (result.queued || whatsappReminderRetryable(result.error)) {
      await sql(
        `UPDATE whatsapp_demo_reminders SET status = 'awaiting_whatsapp', error = $2 WHERE id = $1`,
        [row.id, result.error],
      );
      held += 1;
    } else {
      await sql(
        `UPDATE whatsapp_demo_reminders SET status = 'failed', error = $2 WHERE id = $1`,
        [row.id, result.error],
      );
      failed += 1;
    }
  }

  return { processed: rows.length, sent, held, failed };
}

export async function listWhatsAppDemoReminders(limit = 30) {
  return sql<{
    id: string;
    request_id: string;
    full_name: string;
    organization: string;
    kind: string;
    status: string;
    send_at: string;
    error: string | null;
  }>(
    `SELECT id, request_id, full_name, organization, kind, status, send_at, error
     FROM whatsapp_demo_reminders
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit],
  );
}
