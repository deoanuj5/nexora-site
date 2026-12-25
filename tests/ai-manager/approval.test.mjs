import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePublicationEligibility } from "../../scripts/ai-manager/approval.mjs";

const base = {
  article: { title: "Practical AI automation evaluation" },
  topic: { topic: "How to evaluate AI automation tools", category: "AI Tools" },
  qualityReview: { passed: true, score: 96, requiredEdits: [], claimsToVerify: [] },
  seoReview: { passed: true, warnings: [], issues: [] },
  sources: [
    { status: 200, finalUrl: "https://www.nist.gov/ai", text: "Evidence ".repeat(50) },
    { status: 200, finalUrl: "https://www.ftc.gov/guidance", text: "Guidance ".repeat(50) }
  ]
};

test("routine content can pass only when all gates are clean", () => {
  const result = evaluatePublicationEligibility(base);
  assert.equal(result.decision, "ai-approved-routine-publication");
  assert.equal(result.reasons.length, 0);
});

test("unresolved factual claims force human review", () => {
  const result = evaluatePublicationEligibility({
    ...base, qualityReview: { ...base.qualityReview, claimsToVerify: ["Verify a factual claim"] }
  });
  assert.equal(result.decision, "human-review-required");
});

test("sensitive categories force human review", () => {
  const result = evaluatePublicationEligibility({
    ...base, topic: { ...base.topic, category: "Cybersecurity" }
  });
  assert.equal(result.decision, "human-review-required");
});

test("non-HTTPS or unreadable sources force human review", () => {
  const result = evaluatePublicationEligibility({
    ...base, sources: [{ status: 200, finalUrl: "http://example.com", text: "Evidence ".repeat(50) }, base.sources[1]]
  });
  assert.equal(result.decision, "human-review-required");
});

test("SEO warnings force human review", () => {
  const result = evaluatePublicationEligibility({
    ...base, seoReview: { ...base.seoReview, warnings: ["Title needs review"] }
  });
  assert.equal(result.decision, "human-review-required");
});
