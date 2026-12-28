import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

function step(id, name, x, body) {
  return {
    parameters: {
      method: "POST",
      url: "__CLOUDGEN_SITE_URL__/api/cron/blog-daily",
      sendHeaders: true,
      headerParameters: {
        parameters: [{ name: "Authorization", value: "Bearer __CLOUDGEN_CRON_SECRET__" }],
      },
      sendBody: true,
      specifyBody: "json",
      jsonBody: `={{ JSON.stringify(${body}) }}`,
      options: { timeout: 300000 },
    },
    id,
    name,
    type: "n8n-nodes-base.httpRequest",
    typeVersion: 4.2,
    position: [x, 0],
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
  };
}

function code(id, name, x, jsCode) {
  return {
    parameters: { jsCode },
    id,
    name,
    type: "n8n-nodes-base.code",
    typeVersion: 2,
    position: [x, 0],
  };
}

const count = "Number('__DAILY_BLOG_COUNT__')";

const aiCode = `const key = "__OPENAI_API_KEY__";
const model = "__OPENAI_MODEL__";
const input = $input.first().json;
const drafts = [];
for (const draft of input.drafts || []) {
  const { aiPrompt, ...rest } = draft;
  if (key && aiPrompt) {
    try {
      const res = await this.helpers.httpRequest({
        method: "POST",
        url: "https://api.openai.com/v1/chat/completions",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: {
          model,
          temperature: 0.8,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: aiPrompt.system },
            { role: "user", content: aiPrompt.user },
          ],
        },
        json: true,
        timeout: 90000,
      });
      const content = res && res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content;
      if (content) rest.aiResponse = content;
    } catch (err) {
      rest.aiError = String(err && err.message ? err.message : err).slice(0, 200);
    }
  }
  drafts.push(rest);
}
return [{ json: { dateKey: input.dateKey, drafts } }];`;

const checkCode = `const result = $input.first().json;
const published = $('Publish posts').first().json;
if (!published.posts || !published.posts.length) {
  throw new Error("No blog posts were published for " + published.dateKey);
}
if (!result.ok) {
  const failed = (result.results || []).filter((r) => !r.ok).map((r) => r.slug + " page=" + r.pageStatus + " image=" + r.imageStatus);
  throw new Error("Blog verification failed: " + failed.join("; "));
}
return [{ json: { dateKey: published.dateKey, created: published.created, posts: published.posts, coverage: published.coverage } }];`;

const nodes = [
  {
    parameters: { rule: { interval: [{ field: "cronExpression", expression: "30 6 * * *" }] } },
    id: "b1",
    name: "Every day at 6:30 IST",
    type: "n8n-nodes-base.scheduleTrigger",
    typeVersion: 1.2,
    position: [0, 0],
  },
  {
    parameters: {},
    id: "b0",
    name: "When clicking Execute workflow",
    type: "n8n-nodes-base.manualTrigger",
    typeVersion: 1,
    position: [0, 200],
  },
  step("b2", "Plan solutions and countries", 260, `{ step: 'plan', count: ${count} }`),
  step(
    "b3",
    "Draft distinct articles",
    520,
    `{ step: 'draft', count: ${count}, slots: $json.slots, includePrompt: __OPENAI_ENABLED__ }`,
  ),
  code("b4", "AI editorial rewrite (optional)", 780, aiCode),
  step("b5", "Publish posts", 1040, `{ step: 'publish', count: ${count}, drafts: $json.drafts, source: 'n8n' }`),
  step("b6", "Verify pages and images", 1300, `{ step: 'verify' }`),
  code("b7", "Check results", 1560, checkCode),
  step("b8", "Notify search engines and email report", 1820, `{ step: 'report', created: $json.created }`),
];

const chain = nodes.slice(2).map((n) => n.name);
const link = (node) => ({ main: [[{ node, type: "main", index: 0 }]] });
const connections = {
  [nodes[0].name]: link(chain[0]),
  [nodes[1].name]: link(chain[0]),
};
chain.slice(0, -1).forEach((name, i) => {
  connections[name] = link(chain[i + 1]);
});

const workflow = {
  id: "cgDailyBlog",
  name: "CloudGen daily blog pipeline",
  active: true,
  nodes,
  connections,
  settings: { executionOrder: "v1", timezone: "Asia/Kolkata", saveManualExecutions: true },
};

writeFileSync(join(here, "cgDailyBlog.json"), `${JSON.stringify(workflow, null, 2)}\n`);
console.log("Wrote cgDailyBlog.json");
