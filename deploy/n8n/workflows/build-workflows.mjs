import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));

function webhook(id, name, path, method = "POST") {
  return {
    parameters: {
      httpMethod: method,
      path,
      responseMode: "lastNode",
      options: {},
    },
    id,
    name,
    type: "n8n-nodes-base.webhook",
    typeVersion: 2,
    position: [0, 0],
    webhookId: path,
  };
}

function schedule(id, name, cron) {
  return {
    parameters: {
      rule: {
        interval: [{ field: "cronExpression", expression: cron }],
      },
    },
    id,
    name,
    type: "n8n-nodes-base.scheduleTrigger",
    typeVersion: 1.2,
    position: [0, 0],
  };
}

function http(id, name, method, url, jsonBody) {
  const parameters = {
    method,
    url,
    sendHeaders: true,
    headerParameters: {
      parameters: [
        {
          name: "Authorization",
          value: "Bearer __LEADS_INTERNAL_TOKEN__",
        },
      ],
    },
    options: {
      timeout: 300000,
      response: { response: { neverError: true } },
    },
  };
  if (method !== "GET") {
    parameters.sendBody = true;
    parameters.specifyBody = "json";
    parameters.jsonBody = jsonBody;
  }
  return {
    parameters,
    id,
    name,
    type: "n8n-nodes-base.httpRequest",
    typeVersion: 4.2,
    position: [280, 0],
  };
}

function workflow(id, name, nodes, connections) {
  let x = 280;
  for (const node of nodes) {
    const trigger =
      node.type === "n8n-nodes-base.scheduleTrigger" ||
      node.type === "n8n-nodes-base.webhook" ||
      node.type === "n8n-nodes-base.manualTrigger";
    if (trigger) continue;
    node.position = [x, 0];
    x += 280;
  }
  return {
    id,
    name,
    active: true,
    nodes,
    connections,
    settings: {
      executionOrder: "v1",
      timezone: "Asia/Kolkata",
      saveManualExecutions: true,
    },
  };
}

function link(from, to) {
  return {
    [from]: { main: [[{ node: to, type: "main", index: 0 }]] },
  };
}

const workflows = [
  workflow(
    "cgLeadIntake",
    "CloudGen inbound lead intake",
    [
      webhook("n1", "Lead webhook", "cloudgen-lead"),
      http(
        "n2",
        "Score and store lead",
        "POST",
        "__LEADS_BASE_URL__/leads",
        "={{ JSON.stringify($json) }}",
      ),
    ],
    link("Lead webhook", "Score and store lead"),
  ),
  workflow(
    "cgProspectIntake",
    "CloudGen prospect intake",
    [
      webhook("n1", "Prospect webhook", "cloudgen-prospect"),
      http(
        "n2",
        "Save prospect",
        "POST",
        "__LEADS_BASE_URL__/prospects",
        "={{ JSON.stringify($json) }}",
      ),
    ],
    link("Prospect webhook", "Save prospect"),
  ),
  workflow(
    "cgUnsubscribe",
    "CloudGen unsubscribe",
    [
      webhook("n1", "Unsubscribe webhook", "cloudgen-unsubscribe", "GET"),
      http(
        "n2",
        "Record unsubscribe",
        "POST",
        "__LEADS_BASE_URL__/unsubscribe",
        "={{ JSON.stringify({ email: $json.query.email, token: $json.query.token }) }}",
      ),
    ],
    link("Unsubscribe webhook", "Record unsubscribe"),
  ),
  workflow(
    "cgLeadStatus",
    "CloudGen lead status",
    [
      webhook("n1", "Status webhook", "cloudgen-lead-status", "GET"),
      http("n2", "Read lead status", "GET", "__LEADS_BASE_URL__/status"),
    ],
    link("Status webhook", "Read lead status"),
  ),
  workflow(
    "cgDailyOutreach",
    "CloudGen daily lead generation",
    [
      schedule("n1", "Every day at 7:00 IST", "0 7 * * *"),
      {
        parameters: {},
        id: "n0",
        name: "When clicking Execute workflow",
        type: "n8n-nodes-base.manualTrigger",
        typeVersion: 1,
        position: [0, 180],
      },
      http("n2", "Generate new leads", "POST", "__LEADS_BASE_URL__/leads/generate", "={{ JSON.stringify({ source: 'schedule' }) }}"),
      http(
        "n3",
        "Email sales the generated leads",
        "POST",
        "__LEADS_BASE_URL__/reports/generated",
        "={{ JSON.stringify({ batchId: $json.batchId }) }}",
      ),
      http(
        "n4",
        "Queue generated leads",
        "POST",
        "__LEADS_BASE_URL__/outreach/queue",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
    ],
    {
      "Every day at 7:00 IST": { main: [[{ node: "Generate new leads", type: "main", index: 0 }]] },
      "When clicking Execute workflow": { main: [[{ node: "Generate new leads", type: "main", index: 0 }]] },
      "Generate new leads": { main: [[{ node: "Email sales the generated leads", type: "main", index: 0 }]] },
      "Email sales the generated leads": { main: [[{ node: "Queue generated leads", type: "main", index: 0 }]] },
    },
  ),
  workflow(
    "cgFollowups",
    "CloudGen lead follow-ups",
    [
      schedule("n1", "Every 15 minutes", "*/15 * * * *"),
      http("n2", "Send due follow-ups", "POST", "__LEADS_BASE_URL__/followups/run", "={{ JSON.stringify({ source: 'schedule' }) }}"),
    ],
    link("Every 15 minutes", "Send due follow-ups"),
  ),
  workflow(
    "cgDailyReport",
    "CloudGen daily lead report",
    [
      schedule("n1", "Every day at 18:30 IST", "30 18 * * *"),
      http("n2", "Email daily report", "POST", "__LEADS_BASE_URL__/reports/daily", "={{ JSON.stringify({ source: 'schedule' }) }}"),
    ],
    link("Every day at 18:30 IST", "Email daily report"),
  ),
  workflow(
    "cgWhatsAppDaily",
    "CloudGen WhatsApp daily audience",
    [
      schedule("n1", "Every day at 8:00 IST", "0 8 * * *"),
      {
        parameters: {},
        id: "n0",
        name: "When clicking Execute workflow",
        type: "n8n-nodes-base.manualTrigger",
        typeVersion: 1,
        position: [0, 180],
      },
      {
        ...http(
          "n2",
          "Extract target audience WhatsApp numbers",
          "POST",
          "__LEADS_BASE_URL__/whatsapp/audience/extract",
          "={{ JSON.stringify({ source: 'schedule' }) }}",
        ),
        position: [280, 0],
      },
      {
        ...http(
          "n3",
          "Send personalized introductions",
          "POST",
          "__LEADS_BASE_URL__/whatsapp/audience/send",
          "={{ JSON.stringify({ source: 'schedule', extracted: $json.extracted }) }}",
        ),
        position: [560, 0],
      },
      {
        ...http(
          "n4",
          "Email sales the WhatsApp digest",
          "POST",
          "__LEADS_BASE_URL__/whatsapp/audience/digest",
          "={{ JSON.stringify({ source: 'schedule', sent: $json.sent, queued: $json.queued }) }}",
        ),
        position: [840, 0],
      },
    ],
    {
      "Every day at 8:00 IST": {
        main: [[{ node: "Extract target audience WhatsApp numbers", type: "main", index: 0 }]],
      },
      "When clicking Execute workflow": {
        main: [[{ node: "Extract target audience WhatsApp numbers", type: "main", index: 0 }]],
      },
      "Extract target audience WhatsApp numbers": {
        main: [[{ node: "Send personalized introductions", type: "main", index: 0 }]],
      },
      "Send personalized introductions": {
        main: [[{ node: "Email sales the WhatsApp digest", type: "main", index: 0 }]],
      },
    },
  ),
  workflow(
    "cgWhatsAppReminders",
    "CloudGen WhatsApp demo reminders",
    [
      schedule("n1", "Every 15 minutes", "*/15 * * * *"),
      http(
        "n2",
        "Send due demo booking reminders",
        "POST",
        "__LEADS_BASE_URL__/whatsapp/reminders/run",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
      {
        ...http(
          "n3",
          "Follow up interested prospects",
          "POST",
          "__LEADS_BASE_URL__/whatsapp/followups/run",
          "={{ JSON.stringify({ source: 'schedule' }) }}",
        ),
        position: [560, 0],
      },
    ],
    {
      "Every 15 minutes": {
        main: [[{ node: "Send due demo booking reminders", type: "main", index: 0 }]],
      },
      "Send due demo booking reminders": {
        main: [[{ node: "Follow up interested prospects", type: "main", index: 0 }]],
      },
    },
  ),
  workflow(
    "cgWhatsAppInbound",
    "CloudGen WhatsApp inbound replies",
    [
      {
        parameters: {
          httpMethod: "POST",
          path: "cloudgen-whatsapp",
          responseMode: "lastNode",
          options: {},
        },
        id: "n1",
        name: "WhatsApp reply webhook",
        type: "n8n-nodes-base.webhook",
        typeVersion: 2,
        position: [0, 0],
        webhookId: "cloudgen-whatsapp",
      },
      http(
        "n2",
        "Answer questions and record interest",
        "POST",
        "__LEADS_BASE_URL__/whatsapp/inbound",
        "={{ JSON.stringify($json.body || $json) }}",
      ),
    ],
    link("WhatsApp reply webhook", "Answer questions and record interest"),
  ),
  workflow(
    "cgWhatsAppVerify",
    "CloudGen WhatsApp webhook verification",
    [
      {
        parameters: {
          httpMethod: "GET",
          path: "cloudgen-whatsapp",
          responseMode: "responseNode",
          options: {},
        },
        id: "n1",
        name: "WhatsApp verification webhook",
        type: "n8n-nodes-base.webhook",
        typeVersion: 2,
        position: [0, 0],
        webhookId: "cloudgen-whatsapp-verify",
      },
      http(
        "n2",
        "Check WhatsApp verify token",
        "GET",
        "={{ '__LEADS_BASE_URL__/whatsapp/verify?hub.mode=' + encodeURIComponent($json.query['hub.mode'] || '') + '&hub.verify_token=' + encodeURIComponent($json.query['hub.verify_token'] || '') + '&hub.challenge=' + encodeURIComponent($json.query['hub.challenge'] || '') }}",
      ),
      {
        parameters: {
          respondWith: "text",
          responseBody: "={{ $json.ok ? $json.challenge : 'Unauthorized' }}",
          options: {
            responseCode: "={{ $json.ok ? 200 : 403 }}",
          },
        },
        id: "n3",
        name: "Return verification challenge",
        type: "n8n-nodes-base.respondToWebhook",
        typeVersion: 1.1,
        position: [560, 0],
      },
    ],
    {
      "WhatsApp verification webhook": {
        main: [[{ node: "Check WhatsApp verify token", type: "main", index: 0 }]],
      },
      "Check WhatsApp verify token": {
        main: [[{ node: "Return verification challenge", type: "main", index: 0 }]],
      },
    },
  ),
  workflow(
    "cgWhatsAppStatus",
    "CloudGen WhatsApp pipeline status",
    [
      webhook("n1", "WhatsApp status webhook", "cloudgen-whatsapp-status", "GET"),
      http("n2", "Read WhatsApp pipeline status", "GET", "__LEADS_BASE_URL__/whatsapp/status"),
    ],
    link("WhatsApp status webhook", "Read WhatsApp pipeline status"),
  ),
  workflow(
    "cgSeoPipeline",
    "CloudGen complete SEO pipeline",
    [
      schedule("n1", "Every day at 8:30 IST", "30 8 * * *"),
      {
        parameters: {},
        id: "n0",
        name: "When clicking Execute workflow",
        type: "n8n-nodes-base.manualTrigger",
        typeVersion: 1,
        position: [0, 180],
      },
      http(
        "n2",
        "Run full SEO pipeline",
        "POST",
        "__LEADS_BASE_URL__/seo/pipeline",
        "={{ JSON.stringify({ mode: 'full', source: 'schedule' }) }}",
      ),
    ],
    {
      "Every day at 8:30 IST": { main: [[{ node: "Run full SEO pipeline", type: "main", index: 0 }]] },
      "When clicking Execute workflow": { main: [[{ node: "Run full SEO pipeline", type: "main", index: 0 }]] },
    },
  ),
  workflow(
    "cgSeoIndexRecover",
    "CloudGen SEO index recovery",
    [
      schedule("n1", "Every 6 hours", "0 */6 * * *"),
      {
        parameters: {},
        id: "n0",
        name: "When clicking Execute workflow",
        type: "n8n-nodes-base.manualTrigger",
        typeVersion: 1,
        position: [0, 180],
      },
      http(
        "n2",
        "Recover index issues",
        "POST",
        "__LEADS_BASE_URL__/seo/index",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
    ],
    {
      "Every 6 hours": { main: [[{ node: "Recover index issues", type: "main", index: 0 }]] },
      "When clicking Execute workflow": { main: [[{ node: "Recover index issues", type: "main", index: 0 }]] },
    },
  ),
  workflow(
    "cgSeoMonitor",
    "CloudGen SEO performance monitor",
    [
      schedule("n1", "Every day at 18:00 IST", "0 18 * * *"),
      http(
        "n2",
        "Monitor SEO performance",
        "POST",
        "__LEADS_BASE_URL__/seo/monitor",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
    ],
    link("Every day at 18:00 IST", "Monitor SEO performance"),
  ),
  workflow(
    "cgAiVideoDaily",
    "CloudGen AI video production",
    [
      schedule("n1", "Every day at 9:00 IST", "0 9 * * *"),
      {
        parameters: {},
        id: "n0",
        name: "When clicking Execute workflow",
        type: "n8n-nodes-base.manualTrigger",
        typeVersion: 1,
        position: [0, 180],
      },
      http(
        "n2",
        "Write script and start video job",
        "POST",
        "__LEADS_BASE_URL__/ai-video/start",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
      http(
        "n3",
        "Poll video generation",
        "POST",
        "__LEADS_BASE_URL__/ai-video/poll",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
      http(
        "n4",
        "Email sales the video pack",
        "POST",
        "__LEADS_BASE_URL__/ai-video/digest",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
    ],
    {
      "Every day at 9:00 IST": {
        main: [[{ node: "Write script and start video job", type: "main", index: 0 }]],
      },
      "When clicking Execute workflow": {
        main: [[{ node: "Write script and start video job", type: "main", index: 0 }]],
      },
      "Write script and start video job": {
        main: [[{ node: "Poll video generation", type: "main", index: 0 }]],
      },
      "Poll video generation": {
        main: [[{ node: "Email sales the video pack", type: "main", index: 0 }]],
      },
    },
  ),
  workflow(
    "cgAiVideoPoll",
    "CloudGen AI video poll",
    [
      schedule("n1", "Every 15 minutes", "*/15 * * * *"),
      http(
        "n2",
        "Poll open video jobs",
        "POST",
        "__LEADS_BASE_URL__/ai-video/poll",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
      http(
        "n3",
        "Email sales when a video is ready",
        "POST",
        "__LEADS_BASE_URL__/ai-video/digest",
        "={{ JSON.stringify({ source: 'schedule' }) }}",
      ),
    ],
    {
      "Every 15 minutes": { main: [[{ node: "Poll open video jobs", type: "main", index: 0 }]] },
      "Poll open video jobs": {
        main: [[{ node: "Email sales when a video is ready", type: "main", index: 0 }]],
      },
    },
  ),
  workflow(
    "cgAiVideoStatus",
    "CloudGen AI video status",
    [
      webhook("n1", "AI video status webhook", "cloudgen-ai-video-status", "GET"),
      http("n2", "Read AI video status", "GET", "__LEADS_BASE_URL__/ai-video/status"),
    ],
    link("AI video status webhook", "Read AI video status"),
  ),
];

for (const item of workflows) {
  writeFileSync(join(dir, `${item.id}.json`), `${JSON.stringify(item, null, 2)}\n`);
}
console.log(`wrote ${workflows.length} workflows`);
