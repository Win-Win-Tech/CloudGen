export type FlowNodeKind = "step" | "decision" | "yes" | "no";

export type FlowNode = {
  kind: FlowNodeKind;
  text: string;
};

export type FlowLane = {
  title: string;
  nodes: FlowNode[];
};

export type FlowWorkflow = {
  id: "scheduled" | "incidents" | "unscheduled";
  label: string;
  kicker: string;
  title: string;
  subtitle: string;
  note: string;
  lanes: FlowLane[];
};

export const QR_PATROL_WORKFLOWS: FlowWorkflow[] = [
  {
    id: "scheduled",
    label: "Scheduled patrol",
    kicker: "Workflow 01",
    title: "Scheduled QR checkpoint scan patrolling",
    subtitle:
      "Guards follow a timed scan plan. SmartPatrol watches each checkpoint window and flags MISSED scans for supervisors.",
    note: "Each checkpoint has its own scheduled scan window. The default tolerance is 15 minutes before / after the scheduled time; administrators can change the buffer in Settings.",
    lanes: [
      {
        title: "Security guard · Mobile app",
        nodes: [
          { kind: "step", text: "Start patrol — open SmartPatrol Mobile App" },
          { kind: "step", text: "Log in with individual Guard User ID and password" },
          {
            kind: "step",
            text: "Select Shift, Site and Checkpoint Template from dropdowns",
          },
          {
            kind: "step",
            text: "Walk to the assigned checkpoint and scan its QR code",
          },
          {
            kind: "step",
            text: "Complete the checkpoint-linked checklist (where configured)",
          },
        ],
      },
      {
        title: "SmartPatrol · Automated system",
        nodes: [
          {
            kind: "step",
            text: "Validate login and load user permissions / assigned sites",
          },
          {
            kind: "step",
            text: "On template selection: auto-assign linked checkpoints and checklists",
          },
          {
            kind: "step",
            text: "Build scheduled scan plan for each assigned checkpoint",
          },
          {
            kind: "step",
            text: "Validate QR scan against checkpoint, shift and configured time window",
          },
          {
            kind: "step",
            text: "Save scan, checklist answers, time and evidence to patrol log",
          },
        ],
      },
      {
        title: "Supervision · Exceptions",
        nodes: [
          {
            kind: "step",
            text: "Monitor scan window (±15 minutes by default; configurable in Settings)",
          },
          {
            kind: "decision",
            text: "Checkpoint scanned within allowed time window?",
          },
          { kind: "yes", text: "YES — scan accepted; continue the round" },
          {
            kind: "no",
            text: "NO — if not scanned by the end of the window, mark MISSED",
          },
          {
            kind: "step",
            text: "Notify / flag missed checkpoint for supervisory follow-up",
          },
        ],
      },
      {
        title: "Management · Web app",
        nodes: [
          {
            kind: "step",
            text: "Real-time patrol dashboard (scan progress / status)",
          },
          {
            kind: "step",
            text: "Historical patrol records (checkpoint-wise / guard-wise)",
          },
          {
            kind: "step",
            text: "Review missed scans, exceptions and compliance",
          },
          {
            kind: "step",
            text: "Export / review daily, weekly and monthly patrol reports",
          },
        ],
      },
    ],
  },
  {
    id: "incidents",
    label: "Incidents & SLA",
    kicker: "Workflow 02",
    title: "Incident management, SLA and reporting",
    subtitle:
      "Unexpected events found on patrol become tickets with evidence, an owner, response and resolution clocks, and scheduled email reports.",
    note: "Reporting fields: ticket creation time, first response time, resolution time, priority, assignee, closure status and SLA outcome. SLA thresholds are configurable by priority.",
    lanes: [
      {
        title: "Security guard · Mobile app",
        nodes: [
          {
            kind: "decision",
            text: "Unexpected event identified during patrol?",
          },
          { kind: "yes", text: "YES — raise a ticket from the round" },
          {
            kind: "step",
            text: "Create incident ticket in SmartPatrol Mobile App",
          },
          {
            kind: "step",
            text: "Enter issue details and priority (High / Medium / Low)",
          },
          {
            kind: "step",
            text: "Attach supporting evidence: photos / videos / voice recordings",
          },
          { kind: "step", text: "Submit ticket" },
        ],
      },
      {
        title: "SmartPatrol · Ticketing & SLA",
        nodes: [
          {
            kind: "step",
            text: "Create ticket and record creation timestamp",
          },
          {
            kind: "step",
            text: "Notify relevant supervisors and show ticket in open queue",
          },
          {
            kind: "step",
            text: "Start response / resolution clock and apply priority SLA",
          },
          {
            kind: "step",
            text: "Track response and resolution timestamps against SLA targets",
          },
          { kind: "step", text: "Calculate SLA result" },
        ],
      },
      {
        title: "SO / FO / Assignment manager",
        nodes: [
          {
            kind: "step",
            text: "Review new / open ticket and assess priority",
          },
          {
            kind: "step",
            text: "Assign ticket to self or another SO / FO / Manager",
          },
          {
            kind: "step",
            text: "Acknowledge / respond; update progress and actions",
          },
          {
            kind: "step",
            text: "Coordinate corrective action and verify issue resolution",
          },
          { kind: "step", text: "Close ticket in mobile app" },
        ],
      },
      {
        title: "Management · Web app & email",
        nodes: [
          {
            kind: "step",
            text: "Web App: monitor live ticket status and ownership",
          },
          {
            kind: "step",
            text: "View ticket history, evidence, response and resolution times",
          },
          {
            kind: "step",
            text: "SLA status by priority: Met / Breached (High / Medium / Low)",
          },
          {
            kind: "step",
            text: "Auto-email reports: Daily / Weekly / Monthly at configured delivery time",
          },
          { kind: "step", text: "Review performance and trends" },
        ],
      },
    ],
  },
  {
    id: "unscheduled",
    label: "Unscheduled patrol",
    kicker: "Workflow 03",
    title: "Unscheduled / ad-hoc QR checkpoint patrolling",
    subtitle:
      "Guards scan checkpoints during patrol without predefined scan times. Scans are recorded whenever the guard reaches a checkpoint.",
    note: "Unscheduled patrol principle: there is no predefined checkpoint scan time, no ±15-minute scan window and no automatic MISSED status based on time. Patrol scans are recorded whenever the guard reaches a checkpoint. Ticket SLA timing remains applicable to incidents.",
    lanes: [
      {
        title: "Security guard · Mobile app",
        nodes: [
          { kind: "step", text: "Start patrol — open SmartPatrol Mobile App" },
          { kind: "step", text: "Log in with individual Guard User ID and password" },
          { kind: "step", text: "Select Shift and Site from the dropdown menus" },
          {
            kind: "step",
            text: "Walk to any assigned checkpoint as per patrol instructions",
          },
          {
            kind: "step",
            text: "Scan the QR code displayed at the checkpoint",
          },
          {
            kind: "step",
            text: "Raise an incident ticket if an unexpected event is found",
          },
        ],
      },
      {
        title: "SmartPatrol · System",
        nodes: [
          {
            kind: "step",
            text: "Validate guard login and load permitted shift / site",
          },
          {
            kind: "step",
            text: "Validate QR code against registered checkpoint and site",
          },
          {
            kind: "step",
            text: "Record scan timestamp, guard identity and checkpoint status",
          },
          {
            kind: "step",
            text: "Update real-time patrol dashboard and historical scan records",
          },
          {
            kind: "step",
            text: "For incidents: create ticket, record creation time and start SLA",
          },
        ],
      },
      {
        title: "SO / FO / Assignment manager",
        nodes: [
          {
            kind: "step",
            text: "Review newly opened ticket and assess priority",
          },
          {
            kind: "step",
            text: "Assign ticket to self or another SO / FO / Manager",
          },
          {
            kind: "step",
            text: "Acknowledge / respond; update actions and progress",
          },
          {
            kind: "step",
            text: "Coordinate corrective action and verify issue resolution",
          },
          { kind: "step", text: "Close ticket in SmartPatrol Mobile App" },
        ],
      },
      {
        title: "Management · Web app & email",
        nodes: [
          {
            kind: "step",
            text: "Real-time Web App: patrol and ticket status",
          },
          {
            kind: "step",
            text: "Historical reports: checkpoint / guard / site-wise",
          },
          {
            kind: "step",
            text: "Daily ticket metrics: creation, response and resolution time",
          },
          {
            kind: "step",
            text: "SLA outcome by priority: High / Medium / Low — Met / Breached",
          },
          {
            kind: "step",
            text: "Auto-email Daily / Weekly / Monthly at configured delivery time",
          },
        ],
      },
    ],
  },
];

/** Blog posts that explain QR checkpoint / guard-tour patrolling. */
export function isQrPatrolBlogPost(post: {
  slug: string;
  title: string;
  relatedSlugs?: string[];
  editorial?: { solutionId?: string };
}) {
  if (post.editorial?.solutionId === "qr-patrol") return true;
  if (post.relatedSlugs?.[0] === "qr-checkpoint-guard-tour") return true;
  const text = `${post.slug} ${post.title}`.toLowerCase();
  return /qr[- ]checkpoint|guard[- ]tour|qr[- ]patrol/.test(text);
}
