const ROUTINE_CATEGORIES = new Set(["AI Tools", "Software", "Productivity", "Automation"]);
const HOLD_TERMS = /\b(security|cybersecurity|privacy|personal data|data breach|legal|law|regulation|compliance|finance|financial|investment|medical|health|safety|encryption|vulnerability|incident response)\b/i;

function isSafeHttps(value) { try { const url = new URL(value); return url.protocol === "https:" && !["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname); } catch { return false; } }

export function evaluatePublicationEligibility({ article, topic, qualityReview, seoReview, sources }) {
  const reasons = [];
  const category = topic.category || article.category || "";
  const topicAndTitle = `${topic.topic || ""} ${article.title || ""}`;

  if (!ROUTINE_CATEGORIES.has(category)) reasons.push(`Category "${category}" is not on the routine auto-approval allowlist.`);
  if (HOLD_TERMS.test(topicAndTitle)) reasons.push("Topic contains a sensitive or higher-impact subject that requires human review.");
  if (!qualityReview?.passed || Number(qualityReview.score) < 90) reasons.push("Editorial review did not meet the 90/100 auto-approval threshold.");
  if ((qualityReview?.requiredEdits || []).length > 0) reasons.push("Editorial reviewer requested changes.");
  if ((qualityReview?.claimsToVerify || []).length > 0) reasons.push("Unresolved factual claims remain for source verification.");
  if (!seoReview?.passed || (seoReview?.warnings || []).length > 0) reasons.push("SEO audit did not pass cleanly.");
  if (!Array.isArray(sources) || sources.length < 2) reasons.push("At least two source pages are required.");
  const unusable = (sources || []).filter(source => source.status !== 200 || (source.text || source.excerpt || "").length < 300 || !isSafeHttps(source.finalUrl));
  if (unusable.length) reasons.push("One or more source pages failed retrieval or yielded insufficient text.");

  const approved = reasons.length === 0;
  return {
    policyVersion: "1.0",
    decision: approved ? "ai-approved-routine-publication" : "human-review-required",
    approvedBy: approved ? "FUTURE AI GLOBE Editorial Bot" : null,
    approvedAt: approved ? new Date().toISOString() : null,
    reasons,
    safeguards: [
      "This decision is limited to routine editorial content.",
      "It does not authorize infrastructure, code, credential, billing, deployment, or site-wide changes.",
      "Automated approval is not a guarantee of factual accuracy."
    ]
  };
}
