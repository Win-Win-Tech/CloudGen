import { indexNowKey } from "@/lib/indexNow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const key = indexNowKey();
  if (!key) {
    return new Response("IndexNow key is not configured", { status: 404 });
  }
  return new Response(key, {
    status: 200,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
