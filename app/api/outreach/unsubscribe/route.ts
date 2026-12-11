import { NextResponse } from "next/server";
import {
  unsubscribeOutreach,
  verifyOutreachUnsubscribeToken,
} from "@/lib/outreachAgent";
import { site } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const email = url.searchParams.get("email") || "";
  const token = url.searchParams.get("token") || "";

  if (!email || !verifyOutreachUnsubscribeToken(email, token)) {
    return new NextResponse("Invalid or expired unsubscribe link.", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  await unsubscribeOutreach(email);

  return new NextResponse(
    `You have been unsubscribed from ${site.company} outreach emails (${email}).`,
    {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    },
  );
}
