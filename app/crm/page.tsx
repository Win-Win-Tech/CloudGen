import type { Metadata } from "next";
import Link from "next/link";
import {
  crmEmailStats,
  listCrmEmails,
  listScheduledFollowups,
} from "@/lib/emailCrm";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: `Email CRM | ${site.company}`,
  robots: { index: false, follow: false },
};

function viewSecret() {
  return (
    process.env.CRM_VIEW_SECRET?.trim() ||
    process.env.CRM_API_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    ""
  );
}

function formatIst(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default async function CrmPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>;
}) {
  const params = await searchParams;
  const key = params.key?.trim() || "";
  const secret = viewSecret();

  if (!secret || key !== secret) {
    return (
      <main className="shell py-16">
        <h1 className="display text-3xl font-extrabold">Email CRM</h1>
        <p className="mt-3 max-w-xl text-[var(--steel)]">
          This board is private. Open it with your CRM view key:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg border border-[var(--line)] bg-white p-4 text-sm">
          {`${site.url}/crm?key=YOUR_CRM_VIEW_SECRET`}
        </pre>
        <p className="mt-4 text-sm text-[var(--steel)]">
          Set <code>CRM_VIEW_SECRET</code> (or reuse <code>CRON_SECRET</code>) in
          Vercel, then redeploy.
        </p>
      </main>
    );
  }

  const [emails, scheduled, stats] = await Promise.all([
    listCrmEmails({ limit: 150, sinceDays: 45 }),
    listScheduledFollowups(40),
    crmEmailStats(30),
  ]);

  const initialSent = stats.outreach
    .filter((r) => r.kind !== "followup" && r.status === "sent")
    .reduce((n, r) => n + r.count, 0);
  const followupSent =
    stats.outreach
      .filter((r) => r.kind === "followup" && r.status === "sent")
      .reduce((n, r) => n + r.count, 0) +
    stats.leadNurture
      .filter((r) => r.status === "sent")
      .reduce((n, r) => n + r.count, 0);

  return (
    <main className="bg-[var(--paper)] pb-16">
      <section className="border-b border-[var(--line)] bg-white py-10">
        <div className="shell">
          <p className="eyebrow">Internal sales CRM</p>
          <h1 className="display mt-2 text-3xl font-extrabold sm:text-4xl">
            Email CRM
          </h1>
          <p className="mt-3 max-w-2xl text-[var(--steel)]">
            Every outreach and follow-up email with send dates. Daily auto-email
            reports are also delivered to {site.email} at 10:00 AM IST.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <span className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2">
              Initial sent (30d): <strong>{initialSent}</strong>
            </span>
            <span className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2">
              Follow-ups sent (30d): <strong>{followupSent}</strong>
            </span>
            <span className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2">
              Scheduled follow-ups: <strong>{stats.scheduledFollowups}</strong>
            </span>
          </div>
        </div>
      </section>

      <div className="shell mt-10 space-y-10">
        <section>
          <h2 className="display text-2xl font-extrabold">Sent emails</h2>
          <p className="mt-1 text-sm text-[var(--steel)]">
            Outreach initial + follow-up, and website lead nurture — newest first.
          </p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[var(--paper)] text-[var(--steel)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Date (IST)</th>
                  <th className="px-4 py-3 font-medium">Recipient</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Subject / step</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {emails.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-[var(--steel)]" colSpan={5}>
                      No emails logged yet.
                    </td>
                  </tr>
                ) : (
                  emails.map((row) => (
                    <tr
                      key={`${row.source}-${row.email}-${row.sentAt}-${row.stepKey}`}
                      className="border-t border-[var(--line)]"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        {formatIst(row.sentAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{row.email}</div>
                        <div className="text-xs text-[var(--steel)]">
                          {row.organization || row.fullName || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize">
                        {row.source === "lead-nurture"
                          ? "Lead nurture"
                          : row.kind === "followup"
                            ? "Outreach follow-up"
                            : "Initial outreach"}
                      </td>
                      <td className="px-4 py-3">
                        {row.subject || row.stepKey || "—"}
                      </td>
                      <td className="px-4 py-3">{row.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="display text-2xl font-extrabold">
            Scheduled follow-ups
          </h2>
          <p className="mt-1 text-sm text-[var(--steel)]">
            Day-3 and day-7 outreach follow-ups waiting to send.
          </p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[var(--paper)] text-[var(--steel)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Due (IST)</th>
                  <th className="px-4 py-3 font-medium">Recipient</th>
                  <th className="px-4 py-3 font-medium">Organization</th>
                  <th className="px-4 py-3 font-medium">Step</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {scheduled.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-[var(--steel)]" colSpan={5}>
                      No follow-ups scheduled.
                    </td>
                  </tr>
                ) : (
                  scheduled.map((row) => (
                    <tr
                      key={`${row.email}-${row.step_key}-${row.due_at}`}
                      className="border-t border-[var(--line)]"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        {formatIst(String(row.due_at))}
                      </td>
                      <td className="px-4 py-3">{row.email}</td>
                      <td className="px-4 py-3">
                        {row.organization || row.full_name || "—"}
                      </td>
                      <td className="px-4 py-3">{row.step_key}</td>
                      <td className="px-4 py-3">{row.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <p className="text-sm text-[var(--steel)]">
          API:{" "}
          <Link className="underline" href="/api/crm/emails">
            /api/crm/emails
          </Link>{" "}
          with Bearer <code>CRON_SECRET</code>.
        </p>
      </div>
    </main>
  );
}
