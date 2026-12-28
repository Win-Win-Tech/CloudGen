export type BlogImage = { src: string; alt: string };

export type BlogAngle = {
  id: string;
  /** Short phrase used in titles, e.g. "ending buddy punching". */
  topic: string;
  problem: string;
  outcome: string;
};

export type BlogSolution = {
  id: string;
  label: string;
  /** Lower-case phrase for running text. */
  phrase: string;
  product: string;
  kind: "mobile" | "camera" | "hospitality";
  images: BlogImage[];
  relatedSlugs: string[];
  path: (countrySlug: string) => string;
  quoteOnly: boolean;
  keywords: string[];
  summary: string;
  capabilities: Array<{ title: string; body: string }>;
  angles: BlogAngle[];
  rollout: string[];
  mistakes: Array<{ mistake: string; fix: string }>;
  metrics: string[];
  criteria: string[];
  faqs: Array<{ q: string; a: string }>;
  dataNote: string;
};

const img = (file: string, alt: string): BlogImage => ({
  src: `/blog/solutions/${file}.jpg`,
  alt,
});

const pillar = (slug: string) => (country: string) => `/solutions/${slug}/${country}`;
const cctv = (slug: string) => (country: string) => `/campaigns/cctv-ai/${slug}/${country}`;

export const BLOG_SOLUTIONS: BlogSolution[] = [
  {
    id: "face-attendance",
    label: "Face biometric attendance",
    phrase: "face biometric attendance",
    product: "SmartPatrol Attendance",
    kind: "mobile",
    images: [
      img("face-attendance", "Employee checking in with face recognition attendance on a smartphone"),
      img("face-attendance-2", "Security guard using face biometric attendance on a mobile phone at a site gate"),
    ],
    relatedSlugs: ["face-biometric-attendance", "qr-checkpoint-guard-tour"],
    path: pillar("face-biometric-attendance"),
    quoteOnly: false,
    keywords: ["face biometric attendance", "face recognition attendance app", "geofence attendance"],
    summary:
      "SmartPatrol Attendance lets staff clock in on the Guards Android app with a liveness-aware face check and confirms that the punch happened inside the approved site geofence.",
    capabilities: [
      { title: "Liveness-aware face check", body: "The app checks that a live person is in front of the camera before accepting a punch, which discourages the use of printed photos." },
      { title: "Geofenced clock-in", body: "Each site has an approved boundary, so attendance is tied to the place where the shift is actually worked." },
      { title: "Supervisor visibility", body: "Managers can review who has reported for duty and follow up on late or missing punches during the shift." },
      { title: "Cleaner payroll inputs", body: "Verified attendance records give payroll teams a more dependable starting point than handwritten registers." },
    ],
    angles: [
      { id: "buddy-punching", topic: "stopping buddy punching", problem: "When one worker can sign in for another, paid hours drift away from the hours actually worked.", outcome: "a record that shows the person on the roster was the person who clocked in" },
      { id: "multi-site", topic: "managing attendance across multiple sites", problem: "Supervisors responsible for several locations cannot stand at every entrance at the start of a shift.", outcome: "one view of who has reported for duty at each location" },
      { id: "payroll", topic: "cleaner payroll records", problem: "Handwritten timesheets lead to corrections, disputes and late payroll runs.", outcome: "verified start and finish times that payroll can rely on" },
      { id: "contract-proof", topic: "proving staffing levels to clients", problem: "Clients who pay for a set number of guards want evidence that those posts were filled.", outcome: "time-stamped proof of on-site presence for each contracted post" },
    ],
    rollout: [
      "Choose one pilot site with a predictable shift pattern and a supervisor willing to review results daily.",
      "Draw the geofence around the real working area and test it at the edges of the property.",
      "Enrol staff in good light and explain what is recorded and why.",
      "Run the app alongside the existing register for a short period and compare the two.",
      "Agree how exceptions such as a lost phone or a failed check will be handled.",
    ],
    mistakes: [
      { mistake: "Drawing a geofence that is too tight", fix: "Test punches at gates, car parks and basements before go-live and adjust the boundary." },
      { mistake: "Enrolling staff in poor lighting", fix: "Capture enrolment images in even light and re-enrol anyone whose checks fail repeatedly." },
      { mistake: "Skipping communication with staff", fix: "Explain the purpose, retention period and who can see attendance records." },
      { mistake: "Leaving exceptions unmanaged", fix: "Assign a supervisor to clear missing or disputed punches the same day." },
    ],
    metrics: ["share of shifts with a verified punch", "late arrivals by site", "attendance disputes raised each month", "time spent preparing payroll inputs"],
    criteria: ["Does the system confirm the worker is physically on site?", "Is there a liveness check to resist photo spoofing?", "Can supervisors see attendance across all sites in one place?", "How are failed checks and exceptions recorded?"],
    faqs: [
      { q: "Can attendance be limited to a specific site?", a: "Yes. Geofence controls tie punches to the approved site boundary." },
      { q: "What device do staff use?", a: "Staff punch in through the SmartPatrol Guards app on Android." },
      { q: "Can attendance be combined with patrol tracking?", a: "Yes. The Workforce Duo package combines face attendance with QR checkpoint patrol." },
    ],
    dataNote: "Face data is sensitive in many jurisdictions. Confirm the lawful basis for using it, give staff clear notice and consider whether an alternative method is required.",
  },
  {
    id: "qr-patrol",
    label: "QR checkpoint guard patrol",
    phrase: "QR checkpoint guard patrol",
    product: "SmartPatrol Checkpoint",
    kind: "mobile",
    images: [
      img("qr-patrol", "Security guard scanning a QR checkpoint with a smartphone during a patrol"),
      img("qr-patrol-2", "Operations manager showing a successful QR checkpoint scan on a smartphone"),
    ],
    relatedSlugs: ["qr-checkpoint-guard-tour", "face-biometric-attendance"],
    path: pillar("qr-checkpoint-guard-tour"),
    quoteOnly: false,
    keywords: ["guard tour system", "QR checkpoint patrol", "security guard patrol app"],
    summary:
      "SmartPatrol Checkpoint places QR codes at key points on a route. Guards scan each one with the mobile app, creating a time and location trail of every round.",
    capabilities: [
      { title: "Proof at every checkpoint", body: "Each scan records the checkpoint and the time it was visited." },
      { title: "Missed-scan visibility", body: "Supervisors can see which checkpoints were skipped and follow up while the shift is still running." },
      { title: "Audit-ready history", body: "A searchable patrol trail replaces loose paper logs when a client or insurer asks for evidence." },
      { title: "Issues logged on the round", body: "Ticket Complaints Tracking is included, so a hazard found on patrol can be raised and followed through." },
    ],
    angles: [
      { id: "night-shift", topic: "verifying night-shift patrols", problem: "Overnight rounds are the hardest to supervise and the easiest to shortcut.", outcome: "a time-stamped record of each overnight checkpoint" },
      { id: "paperless", topic: "replacing paper patrol logs", problem: "Paper patrol books can be filled in after the fact and are slow to review.", outcome: "digital patrol evidence captured at the moment of each visit" },
      { id: "client-reporting", topic: "reporting patrol performance to clients", problem: "Security providers often struggle to show clients that contracted rounds were completed.", outcome: "clear patrol completion records that can be shared with clients" },
      { id: "route-design", topic: "designing better patrol routes", problem: "Routes that grew informally often miss high-risk areas or repeat low-value ones.", outcome: "a deliberate route where every checkpoint has a purpose" },
    ],
    rollout: [
      "Walk the site with a supervisor and mark the points that genuinely need a visit.",
      "Fix durable QR labels at a consistent height where they are easy to scan.",
      "Set a realistic schedule for each route and shift.",
      "Train guards on one route first and review the first week's scans together.",
      "Decide who responds when a checkpoint is missed.",
    ],
    mistakes: [
      { mistake: "Adding too many checkpoints", fix: "Start with the points that matter most and add more only when the route is stable." },
      { mistake: "Using flimsy labels outdoors", fix: "Choose weather-resistant labels and inspect them regularly." },
      { mistake: "Setting unrealistic round times", fix: "Time a real walk of the route before fixing the schedule." },
      { mistake: "Ignoring missed scans", fix: "Review exceptions every shift and record the reason." },
    ],
    metrics: ["checkpoint completion rate", "missed scans by route and shift", "average time to complete a round", "issues raised during patrols"],
    criteria: ["Does each scan capture time and location?", "Are missed checkpoints visible during the shift?", "Can patrol history be shared with clients?", "How easily can new checkpoints be added?"],
    faqs: [
      { q: "Is QR patrol only for security agencies?", a: "No. Factories, hospitals, campuses and residential communities also use it to prove presence." },
      { q: "Can we add more checkpoints later?", a: "Yes. SmartPatrol Checkpoint starts with a base band of QR codes and scales as you add more." },
      { q: "Can guards report problems found on patrol?", a: "Yes. Ticket Complaints Tracking is included on every SmartPatrol package." },
    ],
    dataNote: "Patrol records show where individual guards were and when. Tell staff how this information is used and limit access to those who need it.",
  },
  {
    id: "visitor",
    label: "Visitor management",
    phrase: "visitor management",
    product: "SmartPatrol QR Visitor Pass",
    kind: "mobile",
    images: [img("visitor", "Guard scanning a QR visitor pass on a mobile phone for check-in and check-out")],
    relatedSlugs: ["visitor-management-system", "vehicle-management-system"],
    path: pillar("visitor-management-system"),
    quoteOnly: false,
    keywords: ["visitor management system", "QR visitor pass", "digital visitor check-in"],
    summary:
      "SmartPatrol QR Visitor Pass gives each visitor a digital pass that security scans on arrival and again on departure, leaving a searchable record of every visit.",
    capabilities: [
      { title: "QR visitor passes", body: "A generated pass identifies the visit, and scanning it marks check-in and check-out." },
      { title: "Pre-registration and spot entry", body: "Expected guests can be registered in advance, and walk-ins can be handled at the gate." },
      { title: "Host approval", body: "The host can be notified when a visitor arrives so entry is approved by the right person." },
      { title: "Long-stay and restricted-zone alerts", body: "SOS alerts can flag a visitor who stays too long or enters a restricted area." },
    ],
    angles: [
      { id: "peak-hours", topic: "shortening queues at busy entrances", problem: "Manual sign-in books create queues whenever several visitors arrive together.", outcome: "faster, more consistent check-in at peak times" },
      { id: "contractors", topic: "controlling contractor access", problem: "Contractors come and go throughout the day, and it is easy to lose track of who is still on site.", outcome: "a live picture of which contractors are currently inside" },
      { id: "audit", topic: "keeping searchable visitor records", problem: "When an incident occurs, finding a past visitor in a paper book can take hours.", outcome: "visitor history that can be searched in moments" },
      { id: "host-workflow", topic: "connecting reception with hosts", problem: "Reception staff lose time phoning hosts to confirm unexpected arrivals.", outcome: "a clear approval step between the entrance and the host" },
    ],
    rollout: [
      "List the visitor types you receive, such as guests, contractors, deliveries and interviews.",
      "Decide which details are truly needed for each type.",
      "Set up hosts and agree how approvals are given.",
      "Pilot at one entrance and measure check-in time before and after.",
      "Set long-stay limits and restricted zones once the basic flow is working.",
    ],
    mistakes: [
      { mistake: "Collecting more data than needed", fix: "Keep the form short and collect only what the visit requires." },
      { mistake: "Forgetting check-out", fix: "Make the exit scan part of the gate routine so the on-site list stays accurate." },
      { mistake: "Leaving hosts untrained", fix: "Show hosts how approvals work before launch." },
      { mistake: "Having no plan for walk-ins", fix: "Define a quick spot-registration process for unexpected visitors." },
    ],
    metrics: ["average check-in time", "visitors currently on site", "long-stay alerts per week", "share of visits pre-registered"],
    criteria: ["Can expected visitors be registered in advance?", "Is check-out captured as well as check-in?", "Can hosts approve arrivals?", "How quickly can past visits be found?"],
    faqs: [
      { q: "Can we start with one property?", a: "Yes. Visitor management is licensed per site, so you can begin with a single property." },
      { q: "Do visitors need to install an app?", a: "Gate workflows are designed for staff-led check-in. A demo can walk through the exact visitor journey." },
      { q: "Can visitors and vehicles be managed together?", a: "Yes. Gate Duo combines visitor passes with ANPR vehicle management." },
    ],
    dataNote: "Visitor logs contain personal information. Collect only what is needed, set a retention period and tell visitors how their details are used.",
  },
  {
    id: "vehicle",
    label: "ANPR vehicle management",
    phrase: "ANPR vehicle management",
    product: "SmartPatrol ANPR Vehicle",
    kind: "camera",
    images: [img("vehicle", "Vehicle gate workflow with ID capture, number plate photo and QR check-in and check-out")],
    relatedSlugs: ["vehicle-management-system", "visitor-management-system"],
    path: pillar("vehicle-management-system"),
    quoteOnly: false,
    keywords: ["ANPR boom barrier", "vehicle management system", "vehicle entry exit software"],
    summary:
      "SmartPatrol ANPR Vehicle reads number plates with a CCTV camera or the mobile app, opens and closes a boom barrier through a relay, and logs every entry and exit.",
    capabilities: [
      { title: "CCTV or mobile plate reading", body: "Busy main lanes can use a fixed camera, while secondary gates can use the mobile app." },
      { title: "Automatic boom barrier control", body: "After an approved plate is read, a relay opens the barrier and closes it after the vehicle passes." },
      { title: "Overstay alerts", body: "Check-in and check-out records show which vehicles have stayed beyond the allowed time." },
      { title: "Blacklist and whitelist alerts", body: "Denied plates raise an SOS and can keep the barrier closed, while trusted plates can be confirmed to the desk." },
    ],
    angles: [
      { id: "gate-queues", topic: "reducing queues at the vehicle gate", problem: "Writing down each plate by hand slows the lane whenever traffic builds up.", outcome: "hands-free entry for approved vehicles" },
      { id: "overstay", topic: "catching vehicle overstays", problem: "Vehicles that remain on site too long often go unnoticed until parking fills up.", outcome: "timely alerts when a vehicle exceeds its allowed stay" },
      { id: "access-lists", topic: "enforcing vehicle access lists", problem: "Guards cannot memorise every approved and banned vehicle.", outcome: "consistent decisions based on maintained access lists" },
      { id: "secondary-gates", topic: "covering secondary gates", problem: "Smaller entrances rarely justify fixed camera installations but still need control.", outcome: "the same vehicle rules applied through the mobile app" },
    ],
    rollout: [
      "Survey each lane for traffic volume, lighting and barrier hardware.",
      "Choose CCTV for high-volume lanes and mobile reading for quieter ones.",
      "Clean up the list of approved vehicles before importing it.",
      "Test plate reads in daylight and after dark.",
      "Agree the procedure for unreadable plates and barrier faults.",
    ],
    mistakes: [
      { mistake: "Importing an outdated vehicle list", fix: "Ask departments or residents to confirm their vehicles before launch." },
      { mistake: "Poor camera angle", fix: "Position the camera so plates are square, well lit and in focus." },
      { mistake: "Ignoring barrier compatibility", fix: "Confirm the barrier make and relay wiring during the site survey." },
      { mistake: "No fallback for unreadable plates", fix: "Give guards a simple manual process and log every override." },
    ],
    metrics: ["vehicles processed per hour", "plate read success rate", "overstay alerts", "manual barrier overrides"],
    criteria: ["Can it work with our existing barrier?", "Are both fixed and mobile plate reading supported?", "Does it track how long vehicles stay?", "How are denied vehicles flagged?"],
    faqs: [
      { q: "Can it open and close our boom barrier?", a: "Yes. After a successful read and rule check, SmartPatrol can drive a relay to open and close the barrier. Hardware compatibility is confirmed during the site survey." },
      { q: "Do we need CCTV, or is the mobile app enough?", a: "Either works. CCTV suits busy main lanes and the mobile app suits secondary gates." },
      { q: "What happens with a blacklisted vehicle?", a: "An SOS alert goes to supervisors and the barrier can remain closed." },
    ],
    dataNote: "Number plates can be personal data. Display signage at the gate, limit retention and restrict who can search vehicle history.",
  },
  {
    id: "incident-management",
    label: "Incident management",
    phrase: "incident management",
    product: "SmartPatrol Ticket Complaints Tracking",
    kind: "mobile",
    images: [img("incident-management", "Supervisor reviewing a queue of site incident tickets on a laptop")],
    relatedSlugs: ["qr-checkpoint-guard-tour", "face-biometric-attendance"],
    path: () => "/app",
    quoteOnly: false,
    keywords: ["incident management software", "security incident reporting app", "complaint tracking system"],
    summary:
      "SmartPatrol incident management lets site teams report incidents and complaints from the mobile app and track each ticket until it is closed.",
    capabilities: [
      { title: "Reporting from the field", body: "Staff raise an incident or complaint from the mobile app as soon as they find it." },
      { title: "Ticket tracking", body: "Each report becomes a ticket that can be followed until it is closed." },
      { title: "Alerts for supervisors", body: "Supervisors are alerted to new issues instead of discovering them at the end of the day." },
      { title: "Included with every package", body: "Ticket Complaints Tracking comes with every SmartPatrol package." },
    ],
    angles: [
      { id: "chat-groups", topic: "moving incidents out of chat groups", problem: "Issues reported in messaging groups are quickly buried and nobody owns the follow-up.", outcome: "one tracked ticket for every reported issue" },
      { id: "accountability", topic: "making follow-up accountable", problem: "Without a clear status, the same problem is reported again and again.", outcome: "visibility of which issues are open and which are resolved" },
      { id: "client-trust", topic: "showing clients that issues are handled", problem: "Clients lose confidence when they cannot see what happened to a complaint.", outcome: "a record of each complaint from report to closure" },
      { id: "recurring", topic: "spotting recurring site problems", problem: "Repeated faults look like isolated events when reports are scattered.", outcome: "a history that reveals patterns by site and issue type" },
    ],
    rollout: [
      "Agree a short list of incident categories.",
      "Define what counts as urgent and who must be told.",
      "Assign owners for each site or category.",
      "Ask staff to log every issue in the app from the first day.",
      "Review open and overdue tickets in a weekly meeting.",
    ],
    mistakes: [
      { mistake: "Too many categories", fix: "Use a handful of clear categories that staff can choose quickly." },
      { mistake: "Keeping a parallel chat process", fix: "Move incident reporting fully into tickets so there is one source of truth." },
      { mistake: "No owner for new tickets", fix: "Name a responsible person for each site and shift." },
      { mistake: "Closing tickets without a note", fix: "Require a brief resolution note before closure." },
    ],
    metrics: ["open tickets by site", "time from report to closure", "repeat incidents by category", "overdue tickets"],
    criteria: ["Can staff report an issue in a few taps?", "Is every issue tracked to closure?", "Are supervisors alerted promptly?", "Can history be reviewed by site?"],
    faqs: [
      { q: "Is incident management a separate purchase?", a: "Ticket Complaints Tracking is included on every SmartPatrol package." },
      { q: "How do staff report an incident?", a: "They raise a ticket from the SmartPatrol mobile app." },
      { q: "Can it be used alongside patrols?", a: "Yes. Guards can log issues they find while completing their rounds." },
    ],
    dataNote: "Incident reports may name individuals. Limit access to the people handling the case and keep records only as long as needed.",
  },
  {
    id: "vision-ai-cctv",
    label: "Vision AI for CCTV",
    phrase: "Vision AI for CCTV",
    product: "SmartPatrol Vision AI",
    kind: "camera",
    images: [img("vision-ai-cctv", "Operator viewing live CCTV cameras with an SOS alert on the gate camera")],
    relatedSlugs: ["vision-ai-cctv", "vehicle-management-system"],
    path: pillar("vision-ai-cctv"),
    quoteOnly: true,
    keywords: ["CCTV AI analytics", "CCTV attendance system", "AI video surveillance"],
    summary:
      "SmartPatrol Vision AI adds automated detection to existing CCTV cameras, covering attendance at fixed gates, people counting, number plate recognition, ID card OCR and SOS alerts.",
    capabilities: [
      { title: "CCTV attendance", body: "Cameras at well-lit choke points can log presence without a phone punch at that lane." },
      { title: "People counting", body: "Footfall counts show peak load at lobbies, canteens and event areas." },
      { title: "Number plate recognition", body: "Plates are read at configured lanes and can feed barrier control and alerts." },
      { title: "ID card OCR", body: "Details such as name and ID number are extracted from an ID card image instead of being retyped." },
    ],
    angles: [
      { id: "existing-cameras", topic: "getting more from existing CCTV", problem: "Most camera footage is only watched after something has already gone wrong.", outcome: "live alerts and counts from cameras already installed" },
      { id: "pilot", topic: "choosing a first Vision AI pilot", problem: "Teams that try to automate every camera at once often stall.", outcome: "one well-scoped use case that proves value before expansion" },
      { id: "choke-points", topic: "automating busy entry points", problem: "Manual checks at main entrances slow down large groups of people.", outcome: "automated presence and count data at the main choke points" },
      { id: "hybrid", topic: "combining cameras with mobile workflows", problem: "Cameras cover fixed points well, while mobile staff cover the rest of the site.", outcome: "a joined-up approach that uses each tool where it fits best" },
    ],
    rollout: [
      "Pick one measurable outcome for the pilot.",
      "Review camera angles, lighting and resolution at the chosen points.",
      "Agree privacy signage and retention before switching on.",
      "Run the model in observation mode and compare results with manual checks.",
      "Expand to further cameras once the first set is stable.",
    ],
    mistakes: [
      { mistake: "Assuming every camera is suitable", fix: "Assess each view for angle, distance and lighting." },
      { mistake: "Starting with too many use cases", fix: "Prove one outcome first." },
      { mistake: "Skipping a privacy review", fix: "Involve the privacy or legal owner during scoping." },
      { mistake: "No owner for alerts", fix: "Decide who acts on each alert type." },
    ],
    metrics: ["detection accuracy against manual checks", "false alerts per camera", "response time to alerts", "coverage of key entry points"],
    criteria: ["Can it use our current cameras?", "Is accuracy validated on our own site?", "Can we start with a single use case?", "How are alerts routed to staff?"],
    faqs: [
      { q: "Can Vision AI use our existing cameras?", a: "Often yes. Lighting, framing and angle are checked during scoping." },
      { q: "Can we start with just one feature?", a: "Yes. Many sites pilot one outcome and expand later." },
      { q: "How is Vision AI priced?", a: "It is quote-only because camera sets and accuracy requirements vary by site." },
    ],
    dataNote: "Video analytics should be limited to a clear purpose. Use visible signage, restrict access and review whether each detection is necessary.",
  },
  {
    id: "ppe-compliance-sos",
    label: "PPE compliance detection",
    phrase: "PPE compliance detection",
    product: "SmartPatrol PPE compliance SOS",
    kind: "camera",
    images: [img("ppe-compliance-sos", "Worker wearing helmet, gloves, jacket and mask beside a worker missing PPE, with an SOS alert")],
    relatedSlugs: ["vision-ai-cctv", "qr-checkpoint-guard-tour"],
    path: pillar("vision-ai-cctv"),
    quoteOnly: true,
    keywords: ["PPE detection CCTV", "PPE compliance monitoring", "safety helmet detection camera"],
    summary:
      "SmartPatrol PPE compliance detection uses CCTV to spot when a person is not wearing required protective equipment, such as a helmet, gloves, jacket or mask, and raises an SOS alert.",
    capabilities: [
      { title: "Required equipment checks", body: "Cameras look for the protective items defined for the area, such as helmets, gloves, jackets and masks." },
      { title: "Immediate SOS alerts", body: "Supervisors are notified when missing PPE is detected." },
      { title: "Zone-based coverage", body: "Monitoring can focus on entrances to hazardous areas where equipment is mandatory." },
      { title: "Event history", body: "Recorded alerts help safety teams see where and when lapses happen." },
    ],
    angles: [
      { id: "spot-checks", topic: "moving beyond occasional safety spot checks", problem: "A supervisor walking the floor sees only a fraction of each shift.", outcome: "continuous checks at the points where PPE matters most" },
      { id: "contractors", topic: "keeping contractors compliant", problem: "Visiting contractors may be unfamiliar with site safety rules.", outcome: "early warnings when someone enters a work zone without the right equipment" },
      { id: "safety-culture", topic: "supporting a stronger safety culture", problem: "Safety reminders fade when lapses pass unnoticed.", outcome: "consistent, timely prompts that reinforce site rules" },
      { id: "hazard-zones", topic: "protecting high-risk work zones", problem: "The areas with the greatest hazards are often noisy and hard to watch.", outcome: "focused monitoring at the entrances to hazardous zones" },
    ],
    rollout: [
      "List the PPE required in each zone.",
      "Identify camera views at zone entrances where people are clearly visible.",
      "Tell workers and contractors what is monitored and why.",
      "Test detection across shifts and lighting conditions.",
      "Agree a supportive response process for each alert.",
    ],
    mistakes: [
      { mistake: "Monitoring areas where PPE is optional", fix: "Limit detection to zones with clear requirements." },
      { mistake: "Using distant camera views", fix: "Choose closer views where equipment is easy to see." },
      { mistake: "Treating alerts as punishment only", fix: "Use the data to improve training and equipment availability." },
      { mistake: "Ignoring lighting changes", fix: "Validate detection on every shift." },
    ],
    metrics: ["PPE alerts per shift", "repeat lapses by zone", "time to respond to an alert", "false alert rate"],
    criteria: ["Which PPE items can be detected?", "Can rules differ by zone?", "Who receives the alerts?", "Is detection tested on our own cameras?"],
    faqs: [
      { q: "What PPE can be checked?", a: "Typical items include helmets, gloves, jackets and masks. The exact set is agreed during scoping." },
      { q: "Does this replace safety supervisors?", a: "No. It alerts supervisors so they can act sooner." },
      { q: "How is it priced?", a: "CCTV AI solutions are quoted per site based on the camera set." },
    ],
    dataNote: "Monitoring workers on camera should be transparent and proportionate. Explain the safety purpose and who reviews alerts.",
  },
  {
    id: "people-incident-sos",
    label: "CCTV incident detection",
    phrase: "CCTV incident detection",
    product: "SmartPatrol People incident SOS",
    kind: "camera",
    images: [img("people-incident-sos", "CCTV views of shouting, fighting and a fall with an SOS alert")],
    relatedSlugs: ["vision-ai-cctv", "qr-checkpoint-guard-tour"],
    path: cctv("people-incident-sos"),
    quoteOnly: true,
    keywords: ["CCTV fight detection", "CCTV fall detection", "AI surveillance SOS alert"],
    summary:
      "SmartPatrol People incident SOS watches camera feeds for shouting, fighting or a person falling and alerts security with the camera, time and location.",
    capabilities: [
      { title: "Shouting detection", body: "Sudden loud distress or confrontation audio is flagged and tied to the nearest camera view." },
      { title: "Fighting detection", body: "Aggressive movement is recognised so staff can intervene early." },
      { title: "Fall detection", body: "A person who falls or remains on the ground is spotted." },
      { title: "Routed SOS alerts", body: "Alerts reach the security, facility or operations contacts configured for the site." },
    ],
    angles: [
      { id: "response-time", topic: "responding to incidents as they happen", problem: "Fights and falls are often discovered only when someone reviews the recording.", outcome: "an alert while the incident is still unfolding" },
      { id: "falls", topic: "detecting falls in shared spaces", problem: "A person who falls in a quiet corridor may wait a long time for help.", outcome: "prompt notice when someone is on the ground" },
      { id: "control-room", topic: "helping control rooms watch many screens", problem: "Operators cannot give full attention to dozens of camera feeds.", outcome: "attention directed to the camera that needs it" },
      { id: "lone-areas", topic: "covering less supervised areas", problem: "Stairwells, yards and back corridors see few passing staff.", outcome: "automated watch over areas that are rarely visited" },
    ],
    rollout: [
      "Identify the zones where incidents are most likely or most serious.",
      "Check that cameras give a clear view of those zones.",
      "Decide which detections to enable in each zone.",
      "Set up alert recipients and an escalation path.",
      "Review alerts weekly and tune sensitivity.",
    ],
    mistakes: [
      { mistake: "Enabling every detection everywhere", fix: "Match each detection type to the zones where it is relevant." },
      { mistake: "Unclear response ownership", fix: "Name the person who responds on each shift." },
      { mistake: "Overlooking blind spots", fix: "Walk the zone and confirm camera coverage." },
      { mistake: "Never reviewing false alerts", fix: "Tune settings using the first weeks of results." },
    ],
    metrics: ["time from alert to response", "alerts by zone", "false alert rate", "incidents confirmed by staff"],
    criteria: ["Which incident types are detected?", "Does each alert include camera and location?", "Can alerts go to several people?", "Can sensitivity be tuned per zone?"],
    faqs: [
      { q: "Does this replace guards?", a: "No. Cameras detect the event and raise SOS alerts so the on-site team can intervene faster." },
      { q: "Can alerts go to more than one person?", a: "Yes. SOS routing is configured per site for supervisors, control rooms and client contacts." },
      { q: "How is it priced?", a: "CCTV AI solutions are quoted per site based on the camera set." },
    ],
    dataNote: "Audio and video detection can be intrusive. Confirm what is permitted locally and limit monitoring to areas with a clear safety need.",
  },
  {
    id: "people-demographics-sos",
    label: "CCTV people counting",
    phrase: "CCTV people counting",
    product: "SmartPatrol People count & demographics SOS",
    kind: "camera",
    images: [img("people-demographics-sos", "Crowd on CCTV with a live people count above the site limit and an SOS alert")],
    relatedSlugs: ["vision-ai-cctv", "visitor-management-system"],
    path: cctv("people-demographics-sos"),
    quoteOnly: true,
    keywords: ["CCTV people counting", "occupancy monitoring", "crowd density alert"],
    summary:
      "SmartPatrol People count & demographics SOS counts people by zone, with optional gender and age-band estimates, and raises an alert when occupancy crosses a site rule.",
    capabilities: [
      { title: "Live people counts", body: "Headcount is tracked for lobbies, canteens, event spaces and shift gates." },
      { title: "Demographic estimates", body: "Gender counts and age bands can support operational reporting where appropriate." },
      { title: "Threshold alerts", body: "Over-capacity, after-hours presence or entry to a restricted area triggers an SOS." },
      { title: "Management reporting", body: "Daily digests and alert events can be shared with site management." },
    ],
    angles: [
      { id: "capacity", topic: "keeping spaces within safe capacity", problem: "Manual headcounts cannot keep up when a space fills quickly.", outcome: "an alert as soon as occupancy passes the agreed limit" },
      { id: "staffing", topic: "matching staff to footfall", problem: "Rosters based on guesswork leave some hours overstaffed and others stretched.", outcome: "footfall patterns that inform staffing decisions" },
      { id: "after-hours", topic: "detecting after-hours presence", problem: "People in a closed area overnight may not be noticed until morning.", outcome: "immediate notice of presence outside permitted hours" },
      { id: "restricted", topic: "watching restricted zones", problem: "Restricted areas need more than a sign on the door.", outcome: "alerts when people enter a zone that should be empty" },
    ],
    rollout: [
      "Choose the zones where occupancy matters most.",
      "Set a capacity limit for each zone with the safety team.",
      "Confirm camera views cover entrances or the full zone.",
      "Compare automated counts with a manual sample.",
      "Share the first reports with the managers who will act on them.",
    ],
    mistakes: [
      { mistake: "Setting limits without a response plan", fix: "Define what staff do when a threshold is crossed." },
      { mistake: "Counting at poorly framed entrances", fix: "Use views where people pass clearly through the frame." },
      { mistake: "Treating estimates as exact", fix: "Use demographic figures as operational estimates." },
      { mistake: "Collecting data nobody uses", fix: "Enable only the counts that support a decision." },
    ],
    metrics: ["peak occupancy by zone", "capacity alerts per week", "count accuracy against manual samples", "after-hours presence events"],
    criteria: ["Can limits be set per zone?", "Are counts available live and historically?", "How is accuracy checked on site?", "Can demographic features be switched off?"],
    faqs: [
      { q: "Is age segregation exact?", a: "It is an operational estimate by age band, scoped during discovery for lighting, angle and privacy policy." },
      { q: "Can counts be emailed to management?", a: "Yes. Daily digests and SOS events can be shared with the site management list." },
      { q: "How is it priced?", a: "CCTV AI solutions are quoted per site based on the camera set." },
    ],
    dataNote: "Demographic estimation may be restricted or sensitive locally. Enable it only where there is a lawful, clearly explained purpose.",
  },
  {
    id: "vehicle-overspeed-sos",
    label: "Vehicle overspeed detection",
    phrase: "vehicle overspeed detection",
    product: "SmartPatrol Vehicle overspeed SOS",
    kind: "camera",
    images: [img("vehicle-overspeed-sos", "Car on a site road exceeding the speed limit with a CCTV SOS alert")],
    relatedSlugs: ["vision-ai-cctv", "vehicle-management-system"],
    path: cctv("vehicle-overspeed-sos"),
    quoteOnly: true,
    keywords: ["vehicle overspeed detection", "site speed monitoring CCTV", "overspeed alert camera"],
    summary:
      "SmartPatrol Vehicle overspeed SOS counts vehicles on internal roads, estimates their speed and raises an alert when one exceeds the site limit.",
    capabilities: [
      { title: "Speed estimation", body: "Vehicles moving faster than the configured site limit are flagged." },
      { title: "Vehicle counts", body: "Traffic volume is logged by lane, direction and time window." },
      { title: "Lane context", body: "Each event keeps the camera, direction and timestamp." },
      { title: "Optional plate capture", body: "Where ANPR runs on the same lane, the alert can include the number plate." },
    ],
    angles: [
      { id: "pedestrian-safety", topic: "protecting pedestrians on internal roads", problem: "A single speeding vehicle on a shared internal road puts people on foot at risk.", outcome: "prompt alerts when drivers exceed the site limit" },
      { id: "enforcement", topic: "enforcing site speed limits", problem: "Posted speed limits have little effect when nobody checks them.", outcome: "consistent monitoring of the limit on key lanes" },
      { id: "repeat-offenders", topic: "identifying repeat speeding", problem: "Without records, the same drivers can speed day after day.", outcome: "a history of overspeed events for follow-up" },
      { id: "traffic-planning", topic: "understanding traffic on site roads", problem: "Managers rarely know how much traffic uses each internal road.", outcome: "volume and speed data to guide road layout and signage" },
    ],
    rollout: [
      "Select the internal roads where speed poses the greatest risk.",
      "Confirm the speed limit for each road.",
      "Assess whether camera angle, distance and frame rate support speed estimation.",
      "Calibrate against vehicles driven at known speeds.",
      "Decide how drivers and contractors will be informed of violations.",
    ],
    mistakes: [
      { mistake: "Skipping calibration", fix: "Validate estimates with test drives before relying on alerts." },
      { mistake: "Using unsuitable camera views", fix: "Choose a straight, clearly visible stretch of road." },
      { mistake: "Unclear limits", fix: "Make sure signage matches the configured limit." },
      { mistake: "No follow-up process", fix: "Agree who contacts the driver or contractor." },
    ],
    metrics: ["overspeed events per week", "events by lane and hour", "repeat violations", "traffic volume by road"],
    criteria: ["Can our cameras support speed estimation?", "How is speed calibrated?", "Can alerts include the number plate?", "Can limits differ by road?"],
    faqs: [
      { q: "Do we need special speed cameras?", a: "Sites are scoped during discovery. Existing CCTV can be used when angle, distance and frame rate support speed estimation." },
      { q: "Can overspeed alerts include the plate?", a: "Yes, when the same lane also runs ANPR plate extraction." },
      { q: "How is it priced?", a: "CCTV AI solutions are quoted per site based on the camera set." },
    ],
    dataNote: "Speed events linked to a number plate can identify a driver. Inform site users and keep records only for the stated safety purpose.",
  },
  {
    id: "anpr-extract-sos",
    label: "ANPR plate recognition alerts",
    phrase: "ANPR plate recognition alerts",
    product: "SmartPatrol ANPR plate extract SOS",
    kind: "camera",
    images: [img("anpr-extract-sos", "CCTV camera reading a vehicle number plate at a gate with an SOS alert")],
    relatedSlugs: ["vehicle-management-system", "vision-ai-cctv"],
    path: cctv("anpr-extract-sos"),
    quoteOnly: true,
    keywords: ["ANPR camera", "number plate recognition", "license plate recognition alert"],
    summary:
      "SmartPatrol ANPR plate extract SOS reads number plates from CCTV, matches them against site lists and alerts security to blacklisted, unknown or exception vehicles.",
    capabilities: [
      { title: "Plate extraction", body: "Registration characters are read at entry and exit lanes." },
      { title: "List matching", body: "Plates are compared with staff, resident, vendor, whitelist and blacklist records." },
      { title: "Exception alerts", body: "Denied or unknown plates raise an SOS for the security desk." },
      { title: "Audit trail", body: "Each read keeps the time, camera and outcome." },
    ],
    angles: [
      { id: "watchlist", topic: "acting on vehicle watchlists", problem: "A banned vehicle can pass a busy gate if the guard does not recognise it.", outcome: "an immediate alert when a listed plate appears" },
      { id: "unknown-vehicles", topic: "flagging unknown vehicles", problem: "Unfamiliar vehicles blend into normal traffic on large sites.", outcome: "visibility of vehicles that are not on any approved list" },
      { id: "investigations", topic: "speeding up vehicle investigations", problem: "Searching hours of footage for one car wastes investigators' time.", outcome: "a searchable log of plate reads" },
      { id: "vendors", topic: "monitoring vendor and delivery vehicles", problem: "Delivery traffic is frequent and hard to reconcile by hand.", outcome: "a record of which vendor vehicles arrived and when" },
    ],
    rollout: [
      "Choose the lanes where plate reads are most valuable.",
      "Check camera angle and night lighting.",
      "Build and verify the approved and denied lists.",
      "Decide which matches should raise an alert.",
      "Review read accuracy after the first week.",
    ],
    mistakes: [
      { mistake: "Alerting on every unknown plate at a public entrance", fix: "Tune rules so alerts remain meaningful." },
      { mistake: "Neglecting night performance", fix: "Test infrared and lighting after dark." },
      { mistake: "Stale lists", fix: "Assign someone to maintain the lists." },
      { mistake: "Keeping reads indefinitely", fix: "Set a retention period." },
    ],
    metrics: ["plate read rate", "exception alerts per day", "watchlist matches", "time to resolve an exception"],
    criteria: ["How accurate are reads on our lanes at night?", "Can we manage several vehicle lists?", "Which events can trigger alerts?", "Can it connect to barrier control later?"],
    faqs: [
      { q: "Does this also open a boom barrier?", a: "Plate extraction and SOS can work alongside SmartPatrol ANPR boom barrier control when the lane has a barrier relay." },
      { q: "What about night reads?", a: "Camera angle, infrared and lighting are checked during discovery." },
      { q: "How is it priced?", a: "CCTV AI solutions are quoted per site based on the camera set." },
    ],
    dataNote: "Plate recognition data should be covered by clear signage, a defined purpose and a limited retention period.",
  },
  {
    id: "vehicle-count-sos",
    label: "CCTV vehicle counting",
    phrase: "CCTV vehicle counting",
    product: "SmartPatrol Vehicle count SOS",
    kind: "camera",
    images: [img("vehicle-count-sos", "Aerial view of parked vehicles being counted by CCTV with an SOS alert")],
    relatedSlugs: ["vision-ai-cctv", "vehicle-management-system"],
    path: cctv("vehicle-count-sos"),
    quoteOnly: true,
    keywords: ["CCTV vehicle counting", "parking occupancy monitoring", "vehicle count alert"],
    summary:
      "SmartPatrol Vehicle count SOS counts vehicles at gates, yards and car parks and raises an alert when volume, occupancy or after-hours movement crosses a site rule.",
    capabilities: [
      { title: "Counts by zone", body: "Entry, exit, yard and parking areas each have their own count." },
      { title: "Capacity alerts", body: "Staff are notified when a lot or lane reaches its limit." },
      { title: "After-hours movement", body: "Unexpected vehicle activity outside operating hours raises an SOS." },
      { title: "Reporting", body: "Counts and alert history support staffing and audits." },
    ],
    angles: [
      { id: "parking", topic: "managing parking capacity", problem: "Drivers circle full car parks because nobody knows capacity has been reached.", outcome: "an alert when a car park reaches its limit" },
      { id: "yard", topic: "keeping yards under control", problem: "Yard congestion builds gradually and is noticed late.", outcome: "live vehicle counts for each yard zone" },
      { id: "overnight", topic: "detecting overnight vehicle movement", problem: "Vehicle movement after closing time is a common early sign of trouble.", outcome: "immediate notice of activity outside permitted hours" },
      { id: "planning", topic: "planning gate staffing with traffic data", problem: "Gate staffing is often fixed even though traffic varies through the day.", outcome: "traffic patterns that show when cover is needed" },
    ],
    rollout: [
      "Define the zones and count lines.",
      "Set capacity limits and operating hours for each zone.",
      "Confirm cameras see the full lane or area.",
      "Check counts against a manual tally.",
      "Assign responders for capacity and after-hours alerts.",
    ],
    mistakes: [
      { mistake: "Overlapping zones", fix: "Draw clear boundaries so vehicles are counted once." },
      { mistake: "Unrealistic capacity limits", fix: "Base limits on usable spaces." },
      { mistake: "Forgetting scheduled exceptions", fix: "Account for planned night deliveries." },
      { mistake: "Not reviewing trends", fix: "Use weekly counts to adjust operations." },
    ],
    metrics: ["peak occupancy by zone", "capacity alerts", "after-hours movement events", "daily inbound and outbound volume"],
    criteria: ["Can counts be separated by zone and direction?", "Are capacity and time-based rules supported?", "Is history available for reporting?", "How is accuracy validated?"],
    faqs: [
      { q: "Is vehicle counting the same as overspeed detection?", a: "No. Vehicle counting alerts on volume or timing rules. Overspeed detection is a separate solution." },
      { q: "Can counts support daily reports?", a: "Yes. Counts and SOS events can be included in management reporting." },
      { q: "How is it priced?", a: "CCTV AI solutions are quoted per site based on the camera set." },
    ],
    dataNote: "Counting vehicles can often be done without identifying drivers. Keep identification features off unless they are needed.",
  },
  {
    id: "table-cleanliness-sos",
    label: "Restaurant table cleanliness detection",
    phrase: "restaurant table cleanliness detection",
    product: "SmartPatrol Table cleanliness SOS",
    kind: "hospitality",
    images: [img("table-cleanliness-sos", "Uncleared restaurant table beside a clean table with a CCTV SOS alert")],
    relatedSlugs: ["vision-ai-cctv"],
    path: cctv("table-cleanliness-sos"),
    quoteOnly: true,
    keywords: ["restaurant table monitoring CCTV", "table cleanliness detection", "restaurant AI camera"],
    summary:
      "SmartPatrol Table cleanliness SOS uses dining-floor cameras to notice when a vacated table stays uncleared beyond the service rule and alerts the floor supervisor.",
    capabilities: [
      { title: "Uncleared table detection", body: "Tables still holding used crockery or waste after guests leave are identified." },
      { title: "Service timer", body: "An alert is raised only after the table has waited longer than the agreed turnaround time." },
      { title: "Zone context", body: "Each alert names the dining zone so the nearest team member can act." },
      { title: "Shift history", body: "Event history supports shift reviews and service standards." },
    ],
    angles: [
      { id: "turnover", topic: "turning tables faster", problem: "During a rush, vacated tables can sit uncleared while new guests wait.", outcome: "quicker resets and more usable seats at peak times" },
      { id: "standards", topic: "keeping dining standards consistent", problem: "Cleanliness standards often slip when the manager is off the floor.", outcome: "a steady check on table readiness throughout service" },
      { id: "multi-outlet", topic: "overseeing several outlets", problem: "Group operators cannot be present in every restaurant.", outcome: "comparable table-readiness data from each outlet" },
      { id: "guest-impression", topic: "protecting the guest's first impression", problem: "A dirty table in view of the entrance shapes how arriving guests judge the venue.", outcome: "fewer uncleared tables left in sight" },
    ],
    rollout: [
      "Map dining zones and the tables each camera can see.",
      "Agree a realistic clearing time.",
      "Choose who receives alerts on each shift.",
      "Test during a quiet service before a busy one.",
      "Review alert patterns with the floor team weekly.",
    ],
    mistakes: [
      { mistake: "Setting the timer too short", fix: "Allow for normal clearing time so alerts stay useful." },
      { mistake: "Leaving tables outside camera view", fix: "Check coverage of every zone you want monitored." },
      { mistake: "Alerting too many people", fix: "Send alerts to the floor lead on duty." },
      { mistake: "Using data only to blame staff", fix: "Look for staffing or layout causes behind repeated alerts." },
    ],
    metrics: ["average time to clear a table", "alerts per service", "alerts by dining zone", "tables waiting at peak"],
    criteria: ["Can the clearing time be configured?", "Do alerts identify the table zone?", "Will our existing cameras cover the floor?", "Can results be compared across outlets?"],
    faqs: [
      { q: "Will every used table raise an alert immediately?", a: "No. The alert waits for the configured clean-up window." },
      { q: "Can this run on existing restaurant cameras?", a: "Yes, when coverage and lighting of the dining floor are suitable." },
      { q: "How is it priced?", a: "CCTV AI solutions are quoted per site based on the camera set." },
    ],
    dataNote: "Dining-floor cameras capture guests and staff. Use clear signage and keep the focus on table status.",
  },
  {
    id: "waiter-response-sos",
    label: "Waiter response monitoring",
    phrase: "waiter response monitoring",
    product: "SmartPatrol Waiter response SOS",
    kind: "hospitality",
    images: [img("waiter-response-sos", "Restaurant guests waiting at a table with a CCTV alert to send a waiter")],
    relatedSlugs: ["vision-ai-cctv"],
    path: cctv("waiter-response-sos"),
    quoteOnly: true,
    keywords: ["waiter response monitoring", "restaurant service alert CCTV", "guest waiting detection"],
    summary:
      "SmartPatrol Waiter response SOS detects guests who have been seated too long without a waiter attending and alerts the floor lead.",
    capabilities: [
      { title: "Waiting-time detection", body: "Tables where guests have waited beyond the service target are flagged." },
      { title: "Waiter attendance check", body: "The system looks for staff attendance at the table before alerting." },
      { title: "Service recovery alerts", body: "The floor supervisor receives the zone and waiting time." },
      { title: "Peak-hour support", body: "Busy services get a second pair of eyes on tables that might be missed." },
    ],
    angles: [
      { id: "first-contact", topic: "greeting every table on time", problem: "Guests who sit unnoticed at the start of a meal often remember that wait most.", outcome: "a prompt when a new table has not been attended" },
      { id: "peak-service", topic: "holding service levels during peak hours", problem: "When the floor is full, even experienced teams lose track of tables.", outcome: "visibility of which tables are waiting" },
      { id: "complaints", topic: "acting before guests complain", problem: "Many unhappy guests leave without saying anything to staff.", outcome: "a chance to recover service while the guest is still seated" },
      { id: "floor-layout", topic: "finding weak spots on the dining floor", problem: "Corner tables and terraces are regularly overlooked.", outcome: "data showing where waits happen most" },
    ],
    rollout: [
      "Set a target time for first attendance at a table.",
      "Map tables and zones on the camera views.",
      "Choose the service periods to monitor.",
      "Route alerts to the floor lead.",
      "Review waiting patterns and adjust section assignments.",
    ],
    mistakes: [
      { mistake: "An unrealistic service target", fix: "Base the target on what the team can deliver at peak." },
      { mistake: "Monitoring quiet hours unnecessarily", fix: "Limit alerts to the periods that need support." },
      { mistake: "Not involving the waiting staff", fix: "Explain that alerts are there to support the team." },
      { mistake: "Ignoring repeated hotspots", fix: "Rebalance sections where waits recur." },
    ],
    metrics: ["average wait for first attendance", "alerts per service", "alerts by zone", "share of tables attended within target"],
    criteria: ["Can the waiting threshold be set per venue?", "Does it check whether a waiter attended?", "Can monitoring be limited to peak hours?", "Are alerts specific to a zone?"],
    faqs: [
      { q: "Does a long meal always raise an alert?", a: "No. The rule looks for waiting without waiter attendance." },
      { q: "Can alerts be limited to peak hours?", a: "Yes. Service windows and waiting thresholds are set per restaurant." },
      { q: "How is it priced?", a: "CCTV AI solutions are quoted per site based on the camera set." },
    ],
    dataNote: "Tell guests and staff that cameras support service quality, and avoid using the footage for unrelated purposes.",
  },
];

export function getBlogSolution(id: string) {
  return BLOG_SOLUTIONS.find((s) => s.id === id);
}
