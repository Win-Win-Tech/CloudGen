export type N8nLead = {
  id: string;
  kind: "demo" | "demo-test" | "register" | "contact";
  fullName: string;
  email: string;
  phone?: string;
  organization: string;
  interest?: string;
  message?: string;
  sites?: string;
  preferredDemoAt?: string;
};

/** Forward a saved website lead to the n8n intake webhook when it is configured. */
export async function forwardLeadToN8n(lead: N8nLead) {
  const url = process.env.N8N_LEAD_WEBHOOK_URL?.trim();
  if (!url) return;
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(secret ? { "x-cloudgen-webhook-secret": secret } : {}),
      },
      body: JSON.stringify({
        ...lead,
        source: "website",
        receivedAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      console.error("[n8n] lead webhook rejected", response.status, lead.kind);
    }
  } catch (error) {
    console.error("[n8n] lead webhook failed", error);
  }
}
