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

type SendResult = { ok: true; id: string | null } | { ok: false; error: string };

export async function sendWhatsAppBusinessMessage(input: {
  to: string;
  text: string;
  templateParams?: string[];
  templateName?: string;
}): Promise<SendResult> {
  if (!whatsappBusinessConfigured()) {
    return { ok: false, error: "WhatsApp Business API is not configured" };
  }
  if (!whatsappSendEnabled()) {
    return { ok: false, error: "WhatsApp sending is turned off" };
  }

  const template =
    input.templateName !== undefined
      ? input.templateName.trim()
      : process.env.WHATSAPP_DEMO_TEMPLATE?.trim();
  const language = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en";
  const payload = template
    ? {
        messaging_product: "whatsapp",
        to: input.to,
        type: "template",
        template: {
          name: template,
          language: { code: language },
          components: [
            {
              type: "body",
              parameters: (input.templateParams || []).map((text) => ({
                type: "text",
                text: text.slice(0, 120) || "-",
              })),
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to: input.to,
        type: "text",
        text: { preview_url: false, body: input.text },
      };

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId()}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );
  const body = (await response.json().catch(() => null)) as
    | { messages?: { id?: string }[]; error?: { message?: string } }
    | null;
  if (!response.ok) {
    return {
      ok: false,
      error: body?.error?.message || `WhatsApp send failed (${response.status})`,
    };
  }
  return { ok: true, id: body?.messages?.[0]?.id || null };
}
