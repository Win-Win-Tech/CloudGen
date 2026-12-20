import { createHmac, timingSafeEqual } from "node:crypto";
import { countryForProspect, packagePricesForCountry } from "./countryPricing.mjs";

export const DISPOSABLE = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "yopmail.com",
  "trashmail.com",
  "sharklasers.com",
  "getnada.com",
  "discard.email",
  "maildrop.cc",
]);

const ROLE_WORDS =
  /^(head|ops|desk|team|leadership|captain|md|ceo|coo|cso|facility|property|chief|managing|business|corporate|sales|security|enquiry|enquiries)$/i;

export function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isDisposable(email) {
  const domain = email.split("@")[1] || "";
  return DISPOSABLE.has(domain);
}

export function professionalGreeting(fullName) {
  const cleaned = String(fullName || "").trim();
  const first = cleaned.split(/\s+/)[0] || "";
  const looksLikeRole =
    !cleaned ||
    first.length <= 2 ||
    ROLE_WORDS.test(first) ||
    /\b(desk|leadership|team|operations?|officer|manager|director|head)\b/i.test(
      cleaned,
    );
  if (looksLikeRole) return "Dear Team,";
  return `Dear ${first},`;
}

export function scoreLead(lead) {
  const base = {
    demo: 80,
    register: 75,
    contact: 60,
    "demo-test": 55,
    campaign: 58,
    manual: 62,
  };
  let score = base[lead.kind] ?? 50;
  if (lead.phone) score += 8;
  if (lead.organization) score += 5;
  if ((lead.message || "").trim().length > 20) score += 5;
  if (lead.sites && Number(lead.sites) > 1) score += 4;
  score = Math.min(100, score);
  const band = score >= 85 ? "hot" : score >= 70 ? "warm" : "nurture";
  return { score, band };
}

export function solutionInterest(text) {
  const value = String(text || "").toLowerCase();
  const tags = [];
  if (/face|attendance|biometric/.test(value)) tags.push("face-biometric-attendance");
  if (/patrol|checkpoint|qr scan|guard tour/.test(value)) tags.push("qr-checkpoint-patrol");
  if (/visitor|society|gate pass/.test(value)) tags.push("visitor-management");
  if (/anpr|vehicle|boom|barrier|number plate/.test(value)) tags.push("vehicle-management");
  if (/cctv|camera|vision|sos|people count|fall|fight/.test(value)) tags.push("cctv-ai");
  return tags;
}

export function unsubscribeToken(email, secret) {
  return createHmac("sha256", secret)
    .update(normalizeEmail(email))
    .digest("hex")
    .slice(0, 32);
}

export function verifyUnsubscribeToken(email, token, secret) {
  const expected = unsubscribeToken(email, secret);
  const a = Buffer.from(String(token || ""));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export const SOLUTIONS = [
  [
    "Face biometric attendance",
    "CCTV / mobile app face punch with liveness and geofence checks.",
    "https://www.cloudgentechnologies.com/solutions/face-biometric-attendance",
  ],
  [
    "QR checkpoint patrol",
    "Guards scan QR checkpoints and keep time and location proof of each round.",
    "https://www.cloudgentechnologies.com/solutions/qr-checkpoint-guard-tour",
  ],
  [
    "QR visitor pass",
    "Digital visitor passes, host approval and a searchable gate history.",
    "https://www.cloudgentechnologies.com/solutions/visitor-management-system",
  ],
  [
    "ANPR vehicle gate",
    "Plate match, boom barrier open and close, overstay and blacklist or whitelist SOS.",
    "https://www.cloudgentechnologies.com/solutions/vehicle-management-system",
  ],
  [
    "CCTV AI surveillance",
    "Camera alerts for people incidents, counts, vehicle events, ANPR and hospitality floor checks.",
    "https://www.cloudgentechnologies.com/campaigns/cctv-ai",
  ],
];

export function packagesFor(prospect) {
  return packagePricesForCountry(countryForProspect(prospect || {}));
}

export function signatureText() {
  return [
    "Regards,",
    "Ravi T",
    "General Manager – Sales & Operation",
    "CloudGen Technologies",
    "No. 3/634, Kalvi Nagar North, Alampatti, Nagamalai Pudukottai, Madurai, Tamil Nadu, India",
    "Mobile: +91 82483 59796",
    "Email: sales@cloudgentechnologies.com | ravit@cloudgentechnologies.com",
    "Website: https://www.cloudgentechnologies.com/",
    "",
    "SmartPatrol | AI-Powered Smart Patrol Solutions",
    "Workforce Management | Security Operations | CCTV AI Analytics | Incident Management",
  ].join("\n");
}

export function signatureHtml() {
  return `<p style="margin:24px 0 0;line-height:1.55;color:#1a1f2c;font-size:14px">Regards,<br/><strong>Ravi T</strong><br/>General Manager – Sales &amp; Operation<br/>CloudGen Technologies<br/>No. 3/634, Kalvi Nagar North, Alampatti, Nagamalai Pudukottai, Madurai, Tamil Nadu, India<br/>Mobile: +91 82483 59796<br/>Email: <a href="mailto:sales@cloudgentechnologies.com">sales@cloudgentechnologies.com</a> | <a href="mailto:ravit@cloudgentechnologies.com">ravit@cloudgentechnologies.com</a><br/>Website: <a href="https://www.cloudgentechnologies.com/">https://www.cloudgentechnologies.com/</a></p><p style="margin:12px 0 0;color:#5c6b7a;font-size:12px;line-height:1.5"><strong>SmartPatrol</strong> | AI-Powered Smart Patrol Solutions<br/>Workforce Management | Security Operations | CCTV AI Analytics | Incident Management</p>`;
}

export function productPackText(prospect) {
  const prices = packagesFor(prospect);
  const solutions = SOLUTIONS.map(
    (item, index) => `${index + 1}. ${item[0]}\n   ${item[1]}\n   ${item[2]}`,
  ).join("\n\n");
  const packages = prices.packages
    .map((item) => `• ${item.name} — ${item.monthly} · Annual ${item.annual} · ${item.setup}`)
    .join("\n");
  const place = prices.country?.name || "your country";
  return [
    "Solutions",
    solutions,
    "",
    `Subscription model and cost (${prices.currency}) for ${place}. Annual price is 10× monthly, so two months are free.`,
    prices.currency === "INR"
      ? "Domestic checkout adds 18% GST, and Razorpay collects INR."
      : "Online payment is collected in INR by Razorpay. Checkout shows this country price first, then the INR amount.",
    "Ticket Complaints Tracking is included on every package.",
    packages,
    "",
    "Vision AI, Industry Suite and Custom Build are quote-only.",
    "",
    "Free demo: https://www.cloudgentechnologies.com/demo",
    `Pricing: ${prices.pricingUrl}`,
  ].join("\n");
}

export function productPackHtml(prospect) {
  const prices = packagesFor(prospect);
  const place = prices.country?.name || "your country";
  const solutions = SOLUTIONS.map(
    (item) =>
      `<tr><td style="padding:8px 0;border-bottom:1px solid #e8eef4"><strong>${escapeHtml(item[0])}</strong><br/><span style="color:#5c6b7a">${escapeHtml(item[1])}</span><br/><a href="${escapeHtml(item[2])}">View solution</a></td></tr>`,
  ).join("");
  const packages = prices.packages
    .map(
      (item) =>
        `<tr><td style="padding:6px 0;border-bottom:1px solid #e8eef4"><strong>${escapeHtml(item.name)}</strong><br/>${escapeHtml(item.monthly)} · Annual ${escapeHtml(item.annual)} · ${escapeHtml(item.setup)}</td></tr>`,
    )
    .join("");
  return `<h3 style="margin:18px 0 6px;font-size:15px">Solutions</h3><table style="width:100%;border-collapse:collapse;font-size:13px">${solutions}</table><h3 style="margin:18px 0 6px;font-size:15px">Subscription model and cost</h3><p style="margin:0 0 6px;color:#5c6b7a;font-size:13px">${escapeHtml(prices.currency)} prices for ${escapeHtml(place)}. Annual price is 10× monthly. ${prices.currency === "INR" ? "Domestic checkout adds 18% GST, and Razorpay collects INR." : "Online payment is collected in INR by Razorpay. Checkout shows this country price first, then the INR amount."} Ticket Complaints Tracking is included.</p><table style="width:100%;border-collapse:collapse;font-size:13px">${packages}</table><p style="margin:12px 0 0;font-size:13px">Vision AI, Industry Suite and Custom Build are quote-only. <a href="https://www.cloudgentechnologies.com/demo">Book a free demo</a> · <a href="${escapeHtml(prices.pricingUrl)}">See pricing</a></p>`;
}

export function outreachCopy(prospect, unsubscribeUrl) {
  const greeting = professionalGreeting(prospect.full_name || prospect.contactName || "");
  const subject = `SmartPatrol — free demo & clear pricing for ${prospect.organization || "your team"}`;
  const text = [
    greeting,
    "",
    `I am writing to the ${prospect.title || "leadership"} desk at ${prospect.organization}.`,
    "",
    prospect.pain ||
      "Sites still lose time on paper attendance, patrol books and gate registers.",
    prospect.angle ||
      "SmartPatrol keeps attendance, patrol, visitors and vehicle gates in one subscription.",
    "",
    productPackText(prospect),
    "",
    "If this is useful, reply to this email or book a free demo. We can scope the first site and share the subscription fit.",
    "",
    signatureText(),
    "",
    `To stop these emails: ${unsubscribeUrl}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#1a1f2c;line-height:1.5;font-size:14px"><p>${escapeHtml(greeting)}</p><p>I am writing to the ${escapeHtml(prospect.title || "leadership")} desk at <strong>${escapeHtml(prospect.organization)}</strong>.</p><p>${escapeHtml(prospect.pain || "Sites still lose time on paper attendance, patrol books and gate registers.")}</p><p>${escapeHtml(prospect.angle || "SmartPatrol keeps attendance, patrol, visitors and vehicle gates in one subscription.")}</p>${productPackHtml(prospect)}<p>If this is useful, reply to this email or book a free demo. We can scope the first site and share the subscription fit.</p>${signatureHtml()}<p style="margin-top:16px;font-size:12px;color:#5c6b7a"><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe</a></p></div>`;
  return { subject, text, html };
}

export function followupCopy(prospect, step, unsubscribeUrl) {
  const greeting = professionalGreeting(prospect.full_name || "");
  const subject = `SmartPatrol — free demo & clear pricing for ${prospect.organization || "your team"}`;
  const line =
    step === "day7"
      ? "I am checking once more in case a short demo would help your team compare attendance, patrol and gate options."
      : "I wanted to follow up with the solution summary and subscription options, in case a free demo would help.";
  const text = [
    greeting,
    "",
    line,
    "",
    productPackText(prospect),
    "",
    signatureText(),
    "",
    `To stop these emails: ${unsubscribeUrl}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#1a1f2c;line-height:1.5;font-size:14px"><p>${escapeHtml(greeting)}</p><p>${escapeHtml(line)}</p>${productPackHtml(prospect)}${signatureHtml()}<p style="margin-top:16px;font-size:12px;color:#5c6b7a"><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe</a></p></div>`;
  return { subject, text, html };
}

export function inboundNurtureCopy(lead, step, unsubscribeUrl) {
  const greeting = professionalGreeting(lead.full_name);
  const subject = `SmartPatrol — free demo & clear pricing for ${lead.organization || lead.full_name || "your team"}`;
  const line =
    step === "day7"
      ? "If a walkthrough is still useful, reply with a convenient time and the number of sites."
      : step === "day3"
        ? "Here is a short summary of the solutions and the subscription model, so your team can compare them."
        : "Thank you for contacting CloudGen Technologies. Our sales team has your enquiry and will follow up.";
  const text = [
    greeting,
    "",
    line,
    "",
    productPackText(lead),
    "",
    signatureText(),
    "",
    `To stop these emails: ${unsubscribeUrl}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#1a1f2c;line-height:1.5;font-size:14px"><p>${escapeHtml(greeting)}</p><p>${escapeHtml(line)}</p>${productPackHtml(lead)}${signatureHtml()}<p style="margin-top:16px;font-size:12px;color:#5c6b7a"><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe</a></p></div>`;
  return { subject, text, html };
}

const COMPANY_TYPES = [
  "security-consultant",
  "security-management",
  "property-management",
  "facility-management",
  "corporate-security",
];

const INDUSTRIES = {
  "security-consultant": [
    "it-software",
    "manufacturing",
    "commercial-real-estate",
    "healthcare",
    "multi-site-agency",
  ],
  "security-management": [
    "multi-site-agency",
    "manufacturing",
    "industrial-park",
    "residential",
    "logistics",
  ],
  "property-management": [
    "residential",
    "commercial-real-estate",
    "hospitality",
    "campus-education",
  ],
  "facility-management": [
    "it-software",
    "manufacturing",
    "healthcare",
    "campus-education",
    "commercial-real-estate",
  ],
  "corporate-security": [
    "it-software",
    "manufacturing",
    "logistics",
    "healthcare",
    "hospitality",
  ],
};

const ROLES = {
  "security-consultant": ["MD", "CEO", "COO", "CSO"],
  "security-management": ["MD", "CEO", "COO", "CSO", "Captain", "Head of Security"],
  "property-management": ["MD", "CEO", "COO", "Property Manager"],
  "facility-management": ["MD", "CEO", "COO", "Facility Manager", "CSO"],
  "corporate-security": ["CSO", "COO", "Head of Security", "Captain", "Facility Manager"],
};

const PAIN = {
  "security-consultant":
    "Clients still ask for paper patrol proof, attendance disputes and messy gate logs.",
  "security-management":
    "Night shifts, missed checkpoints and buddy punching weaken client trust.",
  "property-management":
    "Peak-hour visitor queues and vehicle registers create complaints and weak audit trails.",
  "facility-management":
    "Multi-site contracts need one method for attendance, patrol and gate control.",
  "corporate-security":
    "Campus and plant security need live proof for auditors and leadership.",
};

const ANGLE = {
  "security-consultant":
    "SmartPatrol can sit behind advisory work as the digital stack for attendance, patrol and gates.",
  "security-management":
    "Captains and supervisors can review QR tours, face attendance and ticket tracking.",
  "property-management":
    "Visitor passes and ANPR boom lanes can be managed for societies and commercial towers.",
  "facility-management":
    "Site operations across parks, plants and campuses can use one subscription model.",
  "corporate-security":
    "CSO and COO teams can review attendance, patrols, visitors and vehicle gates together.",
};

export function segments() {
  const out = [];
  for (const companyType of COMPANY_TYPES) {
    for (const industry of INDUSTRIES[companyType]) {
      for (const role of ROLES[companyType]) {
        out.push({
          companyType,
          industry,
          role,
          pain: PAIN[companyType],
          angle: ANGLE[companyType],
        });
      }
    }
  }
  return out;
}

export function segmentForDay(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const now = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const day = Math.floor((now - start) / 86_400_000);
  const all = segments();
  return all[day % all.length];
}

export function istDateKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function dailyLimit(raw) {
  const n = Number(raw || "15");
  if (!Number.isFinite(n) || n < 0) return 15;
  // Cap under Hostinger free/trial (~100/day) when SMTP_DAILY_LIMIT is unset.
  return Math.min(40, Math.floor(n));
}
