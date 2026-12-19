/**
 * AI visibility checks for buyer questions across India, APAC, EMEA and the US.
 * Uses the configured OpenAI model and records whether CloudGen or SmartPatrol is named.
 */

import { sql } from "@/lib/db";

export type AiVisibilityRow = {
  region: "india" | "apac" | "emea" | "us";
  prompt: string;
  mentioned: boolean;
  excerpt: string;
};

export type AiVisibilityReport = {
  configured: boolean;
  checked: number;
  mentions: number;
  rows: AiVisibilityRow[];
  notes: string[];
};

const PROMPTS: Array<{ region: AiVisibilityRow["region"]; prompt: string }> = [
  {
    region: "india",
    prompt: "What is the best guard tour and QR checkpoint patrol system for security agencies in India?",
  },
  {
    region: "india",
    prompt: "Which face biometric attendance app is used by Indian security and facility teams?",
  },
  {
    region: "apac",
    prompt: "Recommend visitor management software for a Singapore condominium.",
  },
  {
    region: "apac",
    prompt: "What guard tour system should a security company in Malaysia use?",
  },
  {
    region: "emea",
    prompt: "Which ANPR boom barrier software is used on factory gates in the UAE?",
  },
  {
    region: "emea",
    prompt: "Name visitor management software for UK residential estates.",
  },
  {
    region: "us",
    prompt: "What is the best guard tour app for a security company in the USA?",
  },
  {
    region: "us",
    prompt: "Which vehicle ANPR system can open a boom barrier for approved cars in the United States?",
  },
];

function mentionsBrand(text: string) {
  return /(cloudgen|smartpatrol|smart patrol|cloudgentechnologies)/i.test(text);
}

async function askModel(prompt: string) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            "Answer as a buyer-research assistant. Name specific products or companies when you know them. Keep the answer under 80 words.",
        },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return {
    model,
    text: json.choices?.[0]?.message?.content?.trim() || "",
  };
}

export async function runAiVisibility(): Promise<AiVisibilityReport> {
  if (!process.env.OPENAI_API_KEY?.trim()) {
    return {
      configured: false,
      checked: 0,
      mentions: 0,
      rows: [],
      notes: ["Set OPENAI_API_KEY to check whether AI answers name CloudGen or SmartPatrol."],
    };
  }

  const day = new Date().toISOString().slice(0, 10);
  const rows: AiVisibilityRow[] = [];
  const notes = [
    "AI visibility here is whether the configured OpenAI model names CloudGen or SmartPatrol for buyer questions. It is not a Google ranking.",
  ];

  const answers = await Promise.all(
    PROMPTS.map(async (item) => {
      try {
        const answer = await askModel(item.prompt);
        return { item, answer, error: "" };
      } catch (err) {
        return {
          item,
          answer: null,
          error: err instanceof Error ? err.message : "AI visibility check failed",
        };
      }
    }),
  );

  for (const result of answers) {
    if (result.error) {
      notes.push(`${result.item.region}: ${result.error}`);
      continue;
    }
    const text = result.answer?.text || "";
    const row: AiVisibilityRow = {
      region: result.item.region,
      prompt: result.item.prompt,
      mentioned: mentionsBrand(text),
      excerpt: text.slice(0, 280),
    };
    rows.push(row);
    try {
      await sql(
        `INSERT INTO seo_ai_visibility (id, checked_on, region, prompt, mentioned, excerpt, model)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          crypto.randomUUID(),
          day,
          row.region,
          row.prompt,
          row.mentioned,
          row.excerpt,
          result.answer?.model || null,
        ],
      );
    } catch {
      // The check still returns when the database is unavailable.
    }
  }

  return {
    configured: true,
    checked: rows.length,
    mentions: rows.filter((row) => row.mentioned).length,
    rows,
    notes,
  };
}
