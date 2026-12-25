const ALLOWED_CATEGORIES = new Set(["AI Tools", "Software", "Productivity", "Automation"]);

export function validatePublishableDraft(draft) {
  const approval = draft?.publicationApproval;
  const errors = [];
  if (approval?.decision !== "ai-approved-routine-publication") errors.push("AI approval decision is not routine-publication eligible.");
  if (approval?.policyVersion !== "1.0") errors.push("Unsupported or missing approval policy version.");
  if (approval?.approvedBy !== "FUTURE AI GLOBE Editorial Bot" || !approval?.approvedAt || Number.isNaN(Date.parse(approval.approvedAt))) errors.push("AI approval identity or timestamp is missing.");
  if ((approval?.reasons || []).length) errors.push("Approval record contains unresolved reasons.");
  if (!ALLOWED_CATEGORIES.has(draft?.category)) errors.push("Category is not allowlisted.");
  if (draft?.qualityReview?.passed !== true || Number(draft?.qualityReview?.score) < 90) errors.push("Editorial quality gate failed.");
  if ((draft?.qualityReview?.requiredEdits || []).length) errors.push("Editorial edits remain unresolved.");
  if ((draft?.qualityReview?.claimsToVerify || []).length) errors.push("Unresolved factual claims remain; source verification is required.");
  if (draft?.seoReview?.passed !== true || (draft?.seoReview?.warnings || []).length || (draft?.seoReview?.issues || []).length) errors.push("SEO gate did not pass cleanly.");
  if (!Array.isArray(draft?.sources) || draft.sources.length < 2) errors.push("At least two retrieved sources are required.");
  if ((draft?.sources || []).some(source => source.status !== 200)) errors.push("One or more sources did not return HTTP 200.");
  if ((draft?.sources || []).some(source => typeof source.excerpt !== "string" || source.excerpt.length < 300)) errors.push("One or more sources lack a retained readable evidence excerpt.");
  if ((draft?.sources || []).some(source => { try { const url = new URL(source.finalUrl); return url.protocol !== "https:" || ["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname); } catch { return true; } })) errors.push("A source URL is missing or is not a permitted HTTPS URL.");
  if (new Set((draft?.sources || []).map(source => source.finalUrl)).size !== (draft?.sources || []).length) errors.push("Duplicate source URLs are not permitted.");
  if (!/^article-[a-z0-9-]{8,90}$/.test(draft?.slug || "")) errors.push("Article slug is invalid.");
  if (!draft?.title || !draft?.description || !draft?.lead || !Array.isArray(draft?.sections) || draft.sections.length < 5) errors.push("Article structure is incomplete.");
  return errors;
}
