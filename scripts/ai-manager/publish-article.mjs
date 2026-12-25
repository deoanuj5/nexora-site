import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { validatePublishableDraft } from "./publisher-policy.mjs";

const root = process.cwd();
const input = process.env.DRAFT_FILE || "";
if (!input || path.basename(input) !== input || !/^article-[a-z0-9-]+-\d+\.json$/.test(input)) {
  throw new Error("DRAFT_FILE must be a draft filename from AI-MANAGER/drafts/ (no paths).");
}
const draftPath = path.join(root, "AI-MANAGER", "drafts", input);
const raw = await fs.readFile(draftPath, "utf8");
const draft = JSON.parse(raw);
const approval = draft.publicationApproval;
const errors = validatePublishableDraft(draft);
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
