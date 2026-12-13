import { NextResponse } from "next/server";
import { optOutWhatsAppPhone } from "@/lib/whatsappOutreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Meta webhook verification for the WhatsApp Business number. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge") || "";
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (mode === "subscribe" && expected && token === expected) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
}

/** Record STOP replies so the daily workflow does not message that number again. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | {
        entry?: Array<{
          changes?: Array<{
            value?: {
              messages?: Array<{ from?: string; text?: { body?: string } }>;
            };
          }>;
        }>;
      }
    | null;

  const messages =
    body?.entry?.flatMap((entry) =>
      (entry.changes || []).flatMap((change) => change.value?.messages || []),
    ) || [];

  let optedOut = 0;
  for (const message of messages) {
    const text = (message.text?.body || "").trim().toLowerCase();
    if (!message.from) continue;
    if (/^(stop|unsubscribe|opt out|optout)$/.test(text)) {
      await optOutWhatsAppPhone(message.from);
      optedOut += 1;
    }
  }

  return NextResponse.json({ ok: true, optedOut });
}
