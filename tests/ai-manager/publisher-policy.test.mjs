import test from "node:test";
import assert from "node:assert/strict";
import { validatePublishableDraft } from "../../scripts/ai-manager/publisher-policy.mjs";

const source = (url, title) => ({ status: 200, finalUrl: url, title, excerpt: "Verified source excerpt. ".repeat(20) });
const eligibleDraft = () => ({
  title: "Practical AI tools for small teams",
  description: "A practical guide to evaluating AI tools for small teams, including workflow fit, costs, data handling and implementation considerations.",
  lead: "Small teams should evaluate AI tools against real workflows and measurable needs before adoption.",
  slug: "article-practical-ai-tools-small-teams",
  category: "AI Tools",
  sections: Array.from({ length: 5 }, (_, i) => ({ heading: `Section ${i + 1}`, paragraphs: ["Useful explanatory content."] })),
  qualityReview: { passed: true, score: 96, requiredEdits: [], claimsToVerify: [] },
  seoReview: { passed: true, warnings: [], issues: [] },
  sources: [
    source("https://www.nist.gov/example", "NIST guidance"),
    source("https://www.ftc.gov/example", "FTC guidance")
  ],
  publicationApproval: {
    decision: "ai-approved-routine-publication",
    policyVersion: "1.0",
    approvedBy: "FUTURE AI GLOBE Editorial Bot",
    approvedAt: "2026-12-25T18:00:00.000Z",
    reasons: []
  }
});

test("accepts a fully eligible routine article", () => {
  assert.deepEqual(validatePublishableDraft(eligibleDraft()), []);
});

test("blocks drafts with unresolved factual claims", () => {
  const draft = eligibleDraft();
  draft.qualityReview.claimsToVerify = ["Verify vendor adoption statistic"];
  assert.ok(validatePublishableDraft(draft).some(x => x.includes("Unresolved factual claims")));
});

test("blocks drafts without the bot approval record", () => {
  const draft = eligibleDraft();
  draft.publicationApproval.decision = "human-review-required";
  assert.ok(validatePublishableDraft(draft).some(x => x.includes("not routine-publication eligible")));
});

test("blocks weak quality or SEO warnings", () => {
  const draft = eligibleDraft();
  draft.qualityReview.score = 89;
  draft.seoReview.warnings = ["Description too short"];
  const errors = validatePublishableDraft(draft);
  assert.ok(errors.some(x => x.includes("quality gate")));
  assert.ok(errors.some(x => x.includes("SEO gate")));
});

test("blocks non-HTTPS and duplicate sources", () => {
  const draft = eligibleDraft();
  draft.sources[0].finalUrl = "http://example.com/source";
  draft.sources[1].finalUrl = "http://example.com/source";
  const errors = validatePublishableDraft(draft);
  assert.ok(errors.some(x => x.includes("permitted HTTPS")));
  assert.ok(errors.some(x => x.includes("Duplicate source URLs")));
});

test("blocks malformed slug and insufficient article structure", () => {
  const draft = eligibleDraft();
  draft.slug = "../index";
  draft.sections = [];
  const errors = validatePublishableDraft(draft);
  assert.ok(errors.some(x => x.includes("slug")));
  assert.ok(errors.some(x => x.includes("structure")));
});
