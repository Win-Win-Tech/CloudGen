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
      timeout: 120000,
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
];

for (const item of workflows) {
  writeFileSync(join(dir, `${item.id}.json`), `${JSON.stringify(item, null, 2)}\n`);
}
console.log(`wrote ${workflows.length} workflows`);
