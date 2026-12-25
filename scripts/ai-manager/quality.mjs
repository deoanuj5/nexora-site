import { generateArticle } from "./provider.mjs";

export async function reviewDraft(article, sources) {
  const prompt = `
You are the independent editorial quality-control reviewer for FUTURE AI GLOBE.
Review the proposed article against the retrieved source excerpts supplied below.
This is an editorial consistency review, NOT a guarantee of factual correctness.
Do not assume a source supports a claim unless the supplied excerpt actually supports it.
Check: relevance to topic, clarity, usefulness, repetition/filler, unsupported factual claims,
misleading certainty, practical limitations, and whether verification tasks are explicit.
Return ONLY valid JSON:
{
  "passed": true,
  "score": 0,
  "summary": "Short reason",
  "issues": ["..."],
  "requiredEdits": ["..."],
  "claimsToVerify": ["..."]
}
Rules:
- score is an integer from 0 to 100.
- passed must be false if there is a serious unsupported claim, invented statistic/quotation,
  misleading claim, missing major limitation, or article is materially thin/off-topic.
- passed may be true only if score is at least 80 and no critical issue remains.
- Do not claim you independently verified facts on the live web.
ARTICLE:
${JSON.stringify(article)}
RETRIEVED SOURCE EXCERPTS:
${JSON.stringify(sources)}
`;
  const raw = (await generateArticle(prompt, {
    type: "OBJECT",
    properties: {
      passed: { type: "BOOLEAN" },
      score: { type: "INTEGER" },
      summary: { type: "STRING" },
      issues: { type: "ARRAY", items: { type: "STRING" } },
      requiredEdits: { type: "ARRAY", items: { type: "STRING" } },
      claimsToVerify: { type: "ARRAY", items: { type: "STRING" } }
    },
    required: ["passed", "score", "summary", "issues", "requiredEdits", "claimsToVerify"]
  })).trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let review;
  try {
    review = JSON.parse(raw);
  } catch {
    const first = raw.indexOf("{");
    const last = raw.lastIndexOf("}");
    if (first < 0 || last <= first) throw new Error("Quality reviewer returned no JSON object.");
    review = JSON.parse(raw.slice(first, last + 1));
  }
  if (typeof review.passed !== "boolean" || !Number.isInteger(review.score) ||
      review.score < 0 || review.score > 100 || !Array.isArray(review.issues) ||
      !Array.isArray(review.requiredEdits) || !Array.isArray(review.claimsToVerify)) {
    throw new Error("Quality reviewer response failed schema validation.");
  }
  if (review.score < 80) review.passed = false;
  return review;
}
