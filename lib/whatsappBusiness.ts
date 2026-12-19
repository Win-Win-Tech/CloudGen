const GRAPH_VERSION = "v21.0";

function token() {
  return (
    process.env.WHATSAPP_TOKEN?.trim() ||
    process.env.WHATSAPP_ACCESS_TOKEN?.trim() ||
    ""
  );
}

function phoneNumberId() {
  return process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "";
}

export function whatsappBusinessConfigured() {
  return Boolean(token() && phoneNumberId());
}

export function whatsappSendEnabled() {
  return process.env.WHATSAPP_SEND_ENABLED?.trim().toLowerCase() === "true";
}

export function whatsappDemoTemplate() {
  return process.env.WHATSAPP_DEMO_TEMPLATE?.trim() || "";
}

export function whatsappSendBlockers() {
  const blockers: string[] = [];
  if (!token()) blockers.push("WHATSAPP_TOKEN is missing");
  if (!phoneNumberId()) blockers.push("WHATSAPP_PHONE_NUMBER_ID is missing");
  if (!whatsappSendEnabled()) blockers.push("WHATSAPP_SEND_ENABLED is not true");
  if (!whatsappDemoTemplate()) blockers.push("WHATSAPP_DEMO_TEMPLATE is missing");
  return blockers;
}

export function whatsappReminderRetryable(error: string | null | undefined) {
  return /template|language|translation|13200|131047|24 hour|re-engagement|not configured|turned off|required for this message|rate limit|temporar|timeout|ECONN|fetch failed/i.test(
    String(error || ""),
  );
}

/** Normalize a visitor phone to WhatsApp digits, defaulting 10-digit numbers to India. */
export function whatsappRecipient(phone: string | null | undefined) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return "";
}

export function formatIst(value: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(value);
}

/** datetime-local values from the demo form are treated as India time. */
export function parsePreferredDemoAt(value: string | undefined) {
  const raw = value?.trim();
  if (!raw) return null;
  const withTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) ? `${raw}:00` : raw;
  const iso = /Z$|[+-]\d{2}:\d{2}$/.test(withTime) ? withTime : `${withTime}+05:30`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

type SendResult = { ok: true; id: string | null } | { ok: false; error: string; queued?: boolean };

function templateLanguages() {
  const primary = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en_US";
  return [...new Set([primary, "en_US", "en", "en_IN", "en_GB"])];
}

function templateParamCount() {
  const raw = Number(process.env.WHATSAPP_DEMO_TEMPLATE_PARAMS || 4);
  if (!Number.isFinite(raw)) return 4;
  return Math.min(10, Math.max(0, Math.round(raw)));
}

async function postWhatsApp(payload: unknown) {
  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId()}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    },
  );
  const body = (await response.json().catch(() => null)) as
    | {
        messages?: { id?: string }[];
        error?: { message?: string; error_data?: { details?: string } };
      }
    | null;
  if (!response.ok) {
    return {
      ok: false as const,
      error:
        body?.error?.error_data?.details ||
        body?.error?.message ||
        `WhatsApp send failed (${response.status})`,
    };
  }
  return { ok: true as const, id: body?.messages?.[0]?.id || null };
}

export async function sendWhatsAppBusinessMessage(input: {
  to: string;
  text: string;
  templateParams?: string[];
}): Promise<SendResult> {
  if (!whatsappBusinessConfigured()) {
    return { ok: false, queued: true, error: "WhatsApp Business API is not configured" };
  }
  if (!whatsappSendEnabled()) {
    return { ok: false, queued: true, error: "WhatsApp sending is turned off" };
  }

  const template = whatsappDemoTemplate();
  if (!template) {
    return {
      ok: false,
      queued: true,
      error: "Approved WhatsApp template is required for this message",
    };
  }

  const recipient = whatsappRecipient(input.to) || String(input.to || "").replace(/\D/g, "");
  if (!recipient) return { ok: false, error: "WhatsApp recipient phone is invalid" };

  const params = (input.templateParams || [])
    .slice(0, templateParamCount())
    .map((text) => text.slice(0, 120) || "-");
  let lastError = "WhatsApp template send failed";
  for (const language of templateLanguages()) {
    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipient,
      type: "template",
      template: {
        name: template,
        language: { code: language },
        ...(params.length
          ? {
              components: [
                {
                  type: "body",
                  parameters: params.map((text) => ({
                    type: "text",
                    text,
                  })),
                },
              ],
            }
          : {}),
      },
    };
    const result = await postWhatsApp(payload);
    if (result.ok) return result;
    lastError = result.error;
    if (!/does not exist|translation|132001|language/i.test(result.error)) {
      return { ok: false, error: result.error };
    }
  }
  return { ok: false, error: lastError };
}
