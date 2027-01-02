export type VisitorFlowNodeKind = "start" | "step" | "decision" | "yes" | "no" | "end";

export type VisitorFlowNode = {
  kind: VisitorFlowNodeKind;
  text: string;
};

export type VisitorFlowLane = {
  title: string;
  nodes: VisitorFlowNode[];
};

export type VisitorFlowView = {
  id: "visit" | "registration" | "inside";
  label: string;
  kicker: string;
  title: string;
  subtitle: string;
  note: string;
  lanes: VisitorFlowLane[];
};

export const VISITOR_FLOW_VIEWS: VisitorFlowView[] = [
  {
    id: "visit",
    label: "Visit flow",
    kicker: "Flow chart",
    title: "Visitor management flow chart",
    subtitle:
      "From arrival to the searchable history. A visit starts with pre-registration or spot registration, then uses one QR pass for check-in and check-out.",
    note: "Scan the generated QR visitor pass to mark check-in, then scan the same pass again to mark check-out. A paper book cannot show who entered or when they left.",
    lanes: [
      {
        title: "Arrival · Register and issue pass",
        nodes: [
          { kind: "start", text: "Start: Visitor arrives" },
          { kind: "decision", text: "Pre-registered?" },
          { kind: "yes", text: "YES — Pre-register the visit" },
          { kind: "no", text: "NO — Spot-register at the gate" },
          {
            kind: "step",
            text: "Capture name, mobile, host, purpose and expected time",
          },
          { kind: "step", text: "Mobile app generates the QR visitor pass" },
          { kind: "step", text: "Guard scans the pass" },
        ],
      },
      {
        title: "Gate · Host approval and check-in",
        nodes: [
          { kind: "decision", text: "Host approves the arrival SOS?" },
          { kind: "no", text: "NO — Deny: visit does not proceed" },
          { kind: "yes", text: "YES — Check-in is marked" },
        ],
      },
      {
        title: "Inside · SOS checks",
        nodes: [
          {
            kind: "decision",
            text: "Restricted zone or long-stay SOS needed?",
          },
          {
            kind: "yes",
            text: "YES — Raise SOS and keep the visit open",
          },
          {
            kind: "no",
            text: "NO — Visit continues until the visitor returns",
          },
        ],
      },
      {
        title: "Exit · Check-out and history",
        nodes: [
          { kind: "step", text: "Guard scans the same pass at exit" },
          { kind: "step", text: "Check-out is marked" },
          {
            kind: "end",
            text: "End: visit stays in the searchable history",
          },
        ],
      },
    ],
  },
  {
    id: "registration",
    label: "Registration paths",
    kicker: "Two ways a visit starts",
    title: "Pre-registration or spot registration",
    subtitle:
      "A visit starts with pre-registration or spot registration at the gate. Both paths join at the same QR visitor pass.",
    note: "Both paths join here: QR visitor pass generated. Guard scans the pass. Host approves. Check-in is marked.",
    lanes: [
      {
        title: "Path A · Pre-registration",
        nodes: [
          { kind: "step", text: "A1 — The visitor is registered ahead of arrival" },
          {
            kind: "step",
            text: "A2 — Visit details are stored: name, mobile, host, purpose and expected time",
          },
          {
            kind: "step",
            text: "A3 — The QR visitor pass is generated and ready for the gate",
          },
          {
            kind: "step",
            text: "A4 — On arrival, security scans the pass instead of writing a paper entry",
          },
          {
            kind: "step",
            text: "A5 — Gate scan, host approval and check-in follow from that pass",
          },
        ],
      },
      {
        title: "Path B · Spot registration",
        nodes: [
          {
            kind: "step",
            text: "B1 — The visitor arrives without a prepared pass",
          },
          {
            kind: "step",
            text: "B2 — Spot registration happens at the gate on a registration form.",
          },
          {
            kind: "step",
            text: "B3 — The same details are captured: name, mobile, host, purpose, expected time",
          },
          {
            kind: "step",
            text: "B4 — The QR visitor pass is generated immediately",
          },
          {
            kind: "step",
            text: "B5 — Security scans that pass. Host approval and check-in follow",
          },
        ],
      },
      {
        title: "Shared registration fields",
        nodes: [
          { kind: "step", text: "Visitor name — identifies the person entering" },
          { kind: "step", text: "Mobile number — contact for the visit record" },
          { kind: "step", text: "Host / invitee — person who approves the arrival" },
          { kind: "step", text: "Purpose of visit — why the visitor is on site" },
          { kind: "step", text: "Expected time — when the visit is planned" },
        ],
      },
      {
        title: "Join · Same QR pass",
        nodes: [
          { kind: "step", text: "QR visitor pass generated" },
          { kind: "step", text: "Guard scans the pass" },
          { kind: "step", text: "Host approves" },
          { kind: "end", text: "Check-in is marked" },
        ],
      },
    ],
  },
  {
    id: "inside",
    label: "While inside",
    kicker: "Visit controls",
    title: "While the visitor is inside",
    subtitle:
      "After check-in the visit stays open. SOS alerts fire if the visitor enters a restricted zone or stays too long. Checkout still happens by scanning the same QR pass.",
    note: "If the same gate also handles cars, Gate Duo can pair this visitor pass with vehicle ANPR. That vehicle path is separate: plate match, boom barrier, overstay and blacklist or whitelist SOS.",
    lanes: [
      {
        title: "Arrival approval SOS",
        nodes: [
          { kind: "step", text: "Triggered when the visitor arrives" },
          { kind: "step", text: "The alert goes to the host or invitee" },
          { kind: "step", text: "The host screen offers Approve or Deny" },
          {
            kind: "step",
            text: "Visitor passes, host approval and a clear entry trail",
          },
        ],
      },
      {
        title: "Restricted-zone SOS",
        nodes: [
          {
            kind: "step",
            text: "Triggered if the visitor moves into a restricted zone",
          },
          { kind: "step", text: "Security receives an immediate SOS alert" },
          { kind: "step", text: "The open visit stays visible to the security team" },
          {
            kind: "step",
            text: "The visitor still checks out by scanning the QR pass",
          },
        ],
      },
      {
        title: "Long-stay SOS",
        nodes: [
          { kind: "step", text: "Triggered if the visitor remains inside too long" },
          { kind: "step", text: "Security is alerted while the visit is still open" },
          {
            kind: "step",
            text: "The team can follow up before the visit is forgotten",
          },
          {
            kind: "step",
            text: "Checkout remains a QR scan of the same pass",
          },
        ],
      },
      {
        title: "Checkout closes the same visit",
        nodes: [
          {
            kind: "step",
            text: "1. Visitor returns — reaches the exit gate with the QR pass issued for this visit",
          },
          {
            kind: "step",
            text: "2. Guard scans again — security scans the same auto-generated QR visitor pass",
          },
          {
            kind: "step",
            text: "3. Check-out marked — exit is marked and the visit is closed securely",
          },
          {
            kind: "end",
            text: "4. Record remains — searchable history keeps who entered, the host, and when they left",
          },
        ],
      },
    ],
  },
];

/** Blog posts that explain visitor management / QR visitor passes. */
export function isVisitorManagementBlogPost(post: {
  slug: string;
  title: string;
  relatedSlugs?: string[];
  editorial?: { solutionId?: string };
}) {
  if (post.editorial?.solutionId === "visitor") return true;
  if (post.relatedSlugs?.[0] === "visitor-management-system") return true;
  const text = `${post.slug} ${post.title}`.toLowerCase();
  return /visitor[- ]management|visitor pass|visitor system|(^|-)visitor-/.test(text);
}
