import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const input = process.env.DRAFT_FILE || "";
if (!input || path.basename(input) !== input || !/^article-[a-z0-9-]+-\d+\.json$/.test(input)) {
  throw new Error("DRAFT_FILE must be a draft filename from AI-MANAGER/drafts/ (no paths).");
}
const draftPath = path.join(root, "AI-MANAGER", "drafts", input);
const raw = await fs.readFile(draftPath, "utf8");
const draft = JSON.parse(raw);
const approval = draft.publicationApproval;
const errors = [];

if (approval?.decision !== "ai-approved-routine-publication") errors.push("AI approval decision is not routine-publication eligible.");
if (approval?.policyVersion !== "1.0") errors.push("Unsupported or missing approval policy version.");
if (approval?.approvedBy !== "FUTURE AI GLOBE Editorial Bot" || !approval?.approvedAt || Number.isNaN(Date.parse(approval.approvedAt))) errors.push("AI approval identity or timestamp is missing.");
if ((approval?.reasons || []).length) errors.push("Approval record contains unresolved reasons.");
if (!["AI Tools", "Software", "Productivity", "Automation"].includes(draft.category)) errors.push("Category is not allowlisted.");
if (draft.qualityReview?.passed !== true || Number(draft.qualityReview?.score) < 90) errors.push("Editorial quality gate failed.");
if ((draft.qualityReview?.requiredEdits || []).length) errors.push("Editorial edits remain unresolved.");
if ((draft.qualityReview?.claimsToVerify || []).length) errors.push("Unresolved factual claims remain; source verification is required.");
if (draft.seoReview?.passed !== true || (draft.seoReview?.warnings || []).length || (draft.seoReview?.issues || []).length) errors.push("SEO gate did not pass cleanly.");
if (!Array.isArray(draft.sources) || draft.sources.length < 2) errors.push("At least two retrieved sources are required.");
if ((draft.sources || []).some(source => source.status !== 200)) errors.push("One or more sources did not return HTTP 200.");
if ((draft.sources || []).some(source => typeof source.excerpt !== "string" || source.excerpt.length < 300)) errors.push("One or more sources lack a retained readable evidence excerpt.");
if ((draft.sources || []).some(source => { try { const url = new URL(source.finalUrl); return url.protocol !== "https:" || ["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname); } catch { return true; } })) errors.push("A source URL is missing or is not a permitted HTTPS URL.");
if (new Set((draft.sources || []).map(source => source.finalUrl)).size !== (draft.sources || []).length) errors.push("Duplicate source URLs are not permitted.");
if (!/^article-[a-z0-9-]{8,90}$/.test(draft.slug || "")) errors.push("Article slug is invalid.");
if (!draft.title || !draft.description || !draft.lead || !Array.isArray(draft.sections) || draft.sections.length < 5) errors.push("Article structure is incomplete.");
if (errors.length) {
  console.error("PUBLISH BLOCKED:");
  for (const error of errors) console.error("- " + error);
  process.exit(1);
}

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));
const sectionHtml = draft.sections.map(section =>
  `<h2>${esc(section.heading)}</h2>\n${section.paragraphs.map(p => `<p>${esc(p)}</p>`).join("\n")}`
).join("\n");
const sources = draft.sources.map(source =>
  `<li><a href="${esc(source.finalUrl)}" rel="noopener noreferrer">${esc(source.title || source.finalUrl)}</a></li>`
).join("\n");
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(draft.title)} | FUTURE AI GLOBE</title>
<meta name="description" content="${esc(draft.description)}"><link rel="stylesheet" href="/styles.css"></head>
<body><div class="topline"></div><header><div class="wrap nav"><a class="brand" href="/index.html"><img class="brand-logo" src="/future-ai-globe-mark.png" alt=""><span class="brand-name">FUTURE AI GLOBE</span></a><nav class="navlinks"><a href="/index.html">Home</a><a href="/index.html#guides">AI Tools</a><a href="/about.html">About</a><a href="/contact.html">Contact</a></nav></div></header>
<main class="wrap page"><div class="article-label">${esc(draft.category)} · FUTURE AI GLOBE GUIDE</div><h1>${esc(draft.title)}</h1><p class="lead">${esc(draft.lead)}</p><article class="article-body">${sectionHtml}<div class="callout"><strong>Key takeaway</strong><p>${esc(draft.takeaway)}</p></div><p><em>${esc(draft.editorialNote || "Check current provider documentation and official guidance before acting.")}</em></p><h2>Sources</h2><ul>${sources}</ul></article><p><a href="/index.html#guides">← Back to all guides</a></p></main><footer class="footer"><div class="wrap footrow"><div>© 2026 FUTURE AI GLOBE. Independent technology guides for smarter work.</div><div class="footerlinks"><a href="/about.html">About</a><a href="/contact.html">Contact</a><a href="/privacy.html">Privacy</a></div></div></footer></body></html>`;

const outputDir = path.join(root, "AI-MANAGER", "publish-ready");
await fs.mkdir(outputDir, { recursive: true });
const outputPath = path.join(outputDir, `${draft.slug}.html`);
await fs.writeFile(outputPath, html, { flag: "wx" });
const manifest = {
  articleFile: `${draft.slug}.html`,
  draftFile: input,
  title: draft.title,
  category: draft.category,
  approvedBy: approval.approvedBy,
  approvedAt: approval.approvedAt,
  policyVersion: approval.policyVersion,
  createdAt: new Date().toISOString(),
  deploymentStatus: "PACKAGE_ONLY_NOT_DEPLOYED",
  allowedProductionPath: `/${draft.slug}.html`,
  forbiddenChanges: ["index.html", "app.js", "styles.css", "robots.txt", "sitemap.xml", "Worker code/configuration", "DNS", "secrets", "deployment settings"]
};
await fs.writeFile(path.join(outputDir, `${draft.slug}.manifest.json`), JSON.stringify(manifest, null, 2) + "\n", { flag: "wx" });
console.log(`Prepared article-only package: AI-MANAGER/publish-ready/${draft.slug}.html`);
console.log("Package only. No live site files, production branch, Cloudflare Worker, or infrastructure were changed.");
