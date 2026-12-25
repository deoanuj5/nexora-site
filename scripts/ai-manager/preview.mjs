import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const draftsDir = path.join(root, "AI-MANAGER/drafts");
const previewsDir = path.join(root, "AI-MANAGER/previews");
await fs.mkdir(previewsDir, { recursive: true });

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));
const files = (await fs.readdir(draftsDir)).filter(name => name.endsWith(".json")).sort().reverse();
const entries = [];

for (const file of files) {
  const draft = JSON.parse(await fs.readFile(path.join(draftsDir, file), "utf8"));
  const slug = String(draft.slug || path.basename(file, ".json"))
    .toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").slice(0, 90);
  const previewName = `${slug}-${path.basename(file, ".json").split("-").slice(-1)[0]}.html`;
  const sections = (Array.isArray(draft.sections) ? draft.sections : []).map(section =>
    `<section><h2>${escapeHtml(section.heading)}</h2>${(section.paragraphs || []).map(p => `<p>${escapeHtml(p)}</p>`).join("")}</section>`
  ).join("\n");
  const sources = (draft.sources || []).map(source => {
    const url = source.finalUrl || source.url || "";
    let safeUrl = "#";
    try { const parsed = new URL(url); if (parsed.protocol === "https:") safeUrl = parsed.href; } catch {}
    return `<li><a href="${escapeHtml(safeUrl)}" rel="noopener noreferrer">${escapeHtml(source.title || url)}</a> — ${escapeHtml(source.status || "status unavailable")}</li>`;
  }).join("");
  const checks = (draft.verificationChecklist || []).map(item => `<li>${escapeHtml(item)}</li>`).join("");
  const status = draft.status || "review status not recorded";
  const isBotApproved = draft.publicationApproval?.decision === "ai-approved-routine-publication";
  const decisionLabel = isBotApproved ? "AI APPROVED — ROUTINE ARTICLE" : "HUMAN REVIEW REQUIRED";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(draft.title)} | FUTURE AI GLOBE — Editorial Preview</title>
<meta name="description" content="${escapeHtml(draft.description)}"><link rel="stylesheet" href="../../styles.css">
<style>.reviewbar{margin:22px 0;padding:16px;border:1px solid var(--line);border-radius:12px;background:#102640}.reviewbar strong{color:var(--cyan)}.reviewmeta{color:var(--muted);font-size:12px}.preview-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:18px}.preview-actions a{color:var(--cyan)}.page{max-width:860px}.article-body p{line-height:1.85}</style></head>
<body><div class="topline"></div><header><div class="wrap nav"><a class="brand" href="index.html"><img class="brand-logo" src="../../future-ai-globe-mark.png" alt=""><span class="brand-name">FUTURE AI GLOBE</span></a><span class="reviewmeta">DEVELOPMENT PREVIEW · NOT PUBLISHED</span></div></header>
<main class="wrap page"><div class="article-label">${escapeHtml(draft.category || "Editorial draft")}</div><h1>${escapeHtml(draft.title)}</h1><p class="lead">${escapeHtml(draft.lead)}</p>
<div class="reviewbar"><strong>${decisionLabel}</strong><p>${escapeHtml(status)}</p><div class="reviewmeta">Generated: ${escapeHtml(draft.generatedAt || "Not recorded")} · This preview is not a live article.</div></div>
<article class="article-body">${sections}<div class="callout"><strong>Key takeaway</strong><p>${escapeHtml(draft.takeaway)}</p></div><h2>Editorial note</h2><p>${escapeHtml(draft.editorialNote || "No editorial note supplied.")}</p>
<h2>Source verification checklist</h2><ul>${checks}</ul><h2>Retrieved source pages</h2><ul>${sources}</ul></article>
<div class="preview-actions"><a href="index.html">← Back to review queue</a><a href="https://github.com/deoanuj5/nexora-site/tree/ai-manager-foundation/AI-MANAGER/drafts" rel="noopener noreferrer">Open draft JSON on GitHub ↗</a></div></main>
<footer class="footer"><div class="wrap">FUTURE AI GLOBE · Internal editorial preview only.</div></footer></body></html>`;
  await fs.writeFile(path.join(previewsDir, previewName), html);
  const unresolvedClaims = Array.isArray(draft.qualityReview?.claimsToVerify) ? draft.qualityReview.claimsToVerify.length : (Array.isArray(draft.factCheck?.unresolvedClaims) ? draft.factCheck.unresolvedClaims.length : 0);
  entries.push({
    title: draft.title || file,
    status,
    generatedAt: draft.generatedAt || "",
    previewName,
    file,
    category: draft.category || "Uncategorised",
    score: Number.isFinite(draft.qualityReview?.score) ? draft.qualityReview.score : null,
    seoPassed: draft.seoReview?.passed === true,
    wordCount: Number.isFinite(draft.seoReview?.wordCount) ? draft.seoReview.wordCount : null,
    unresolvedClaims,
    revisionCount: Number.isFinite(draft.revisionCount) ? draft.revisionCount : 0,
    decision: draft.publicationApproval?.decision || "not evaluated"
  });
}

const count = predicate => entries.filter(predicate).length;
const cards = entries.map(entry => {
  const approved = entry.decision === "ai-approved-routine-publication";
  const score = entry.score === null ? "Not scored" : `${entry.score}/100`;
  const seo = entry.seoPassed ? "Passed" : "Needs attention";
  const claims = entry.unresolvedClaims;
  const searchable = `${entry.title} ${entry.category} ${entry.status}`.toLowerCase();
  return `<article class="card draft-card" data-status="${escapeHtml(entry.status)}" data-search="${escapeHtml(searchable)}">
    <div class="card-top"><span class="tag">${escapeHtml(entry.category)}</span><span class="decision ${approved ? "approved" : "held"}">${approved ? "AI APPROVED" : "HUMAN REVIEW"}</span></div>
    <h3>${escapeHtml(entry.title)}</h3><p>${escapeHtml(entry.status)}</p>
    <div class="metrics"><div><small>Quality</small><strong>${escapeHtml(score)}</strong></div><div><small>SEO</small><strong>${seo}</strong></div><div><small>Claims to verify</small><strong>${claims}</strong></div><div><small>Revisions</small><strong>${entry.revisionCount}</strong></div></div>
    <div class="meta">${escapeHtml(entry.generatedAt)}${entry.wordCount === null ? "" : ` · ${entry.wordCount} words`}</div>
    <a class="read" href="${encodeURIComponent(entry.previewName)}">Open editorial preview ↗</a>
    <p class="meta"><a href="../drafts/${encodeURIComponent(entry.file)}">View source JSON ↗</a></p>
  </article>`;
}).join("\\n");
const index = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Editorial Management Dashboard | FUTURE AI GLOBE</title><link rel="stylesheet" href="../../styles.css"><style>
.dashboard-intro{display:flex;justify-content:space-between;align-items:end;gap:20px;flex-wrap:wrap}.dashboard-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:24px 0}.stat{padding:18px;border:1px solid var(--line);border-radius:12px;background:#102640}.stat small{display:block;color:var(--muted);font-size:12px}.stat strong{display:block;font-size:27px;margin-top:7px;color:var(--cyan)}.queue-note{padding:16px;border:1px solid var(--line);border-radius:12px;background:#102640;margin:20px 0}.queue-note strong{color:var(--cyan)}.toolbar{display:flex;gap:12px;flex-wrap:wrap;margin:22px 0}.toolbar input,.toolbar select{background:#0b1b2b;color:inherit;border:1px solid var(--line);border-radius:8px;padding:12px;min-width:210px}.card-top{display:flex;justify-content:space-between;gap:10px;align-items:center}.decision{font-size:10px;font-weight:700;letter-spacing:.06em}.approved{color:#63d7ae}.held{color:#f2bd65}.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:18px 0}.metrics div{padding:10px 8px;border:1px solid var(--line);border-radius:8px}.metrics small{display:block;color:var(--muted);font-size:10px}.metrics strong{display:block;font-size:14px;margin-top:5px}.draft-card[hidden]{display:none}.empty{padding:22px;color:var(--muted)}@media(max-width:700px){.dashboard-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style></head><body><div class="topline"></div><header><div class="wrap nav"><a class="brand" href="../../index.html"><img class="brand-logo" src="../../future-ai-globe-mark.png" alt=""><span class="brand-name">FUTURE AI GLOBE</span></a><span class="reviewmeta">AI EDITORIAL MANAGER</span></div></header><main class="wrap page">
<div class="dashboard-intro"><div><div class="article-label">Editorial operations</div><h1>Editorial management dashboard</h1><p class="lead">A consolidated view of AI-generated drafts, quality checks and human-review requirements.</p></div><div class="reviewmeta">DEVELOPMENT BRANCH · PRIVATE WORKFLOW</div></div>
<div class="dashboard-stats"><div class="stat"><small>Total drafts</small><strong>${entries.length}</strong></div><div class="stat"><small>AI-approved routine</small><strong>${count(e => e.decision === "ai-approved-routine-publication")}</strong></div><div class="stat"><small>Human review / held</small><strong>${count(e => e.decision !== "ai-approved-routine-publication")}</strong></div><div class="stat"><small>Unresolved claims</small><strong>${entries.reduce((sum,e) => sum + e.unresolvedClaims,0)}</strong></div></div>
<div class="queue-note"><strong>PUBLICATION SAFEGUARD ACTIVE</strong><p>AI approval is an editorial screening result, not proof of accuracy. This dashboard is generated in the development branch. It cannot publish articles or change the live website.</p></div>
<div class="toolbar"><input id="draftSearch" type="search" placeholder="Search title, category or status" aria-label="Search drafts"><select id="statusFilter" aria-label="Filter drafts by decision"><option value="all">All decisions</option><option value="approved">AI-approved routine</option><option value="held">Human review required</option></select></div>
<div class="grid" id="draftGrid">${cards || '<div class="empty">No drafts are available yet.</div>'}</div><p class="reviewmeta" id="visibleCount">${entries.length} draft(s) shown</p>
</main><footer class="footer"><div class="wrap">FUTURE AI GLOBE · Editorial dashboard · Development branch only.</div></footer>
<script>
const search = document.getElementById("draftSearch");
const filter = document.getElementById("statusFilter");
const cards = [...document.querySelectorAll(".draft-card")];
function updateQueue(){let shown=0;for(const card of cards){const matchesText=card.dataset.search.includes(search.value.trim().toLowerCase());const approved=card.querySelector(".approved")!==null;const matchesStatus=filter.value==="all"||(filter.value==="approved"&&approved)||(filter.value==="held"&&!approved);card.hidden=!(matchesText&&matchesStatus);if(!card.hidden)shown++;}document.getElementById("visibleCount").textContent=shown+" draft(s) shown";}
search.addEventListener("input",updateQueue);filter.addEventListener("change",updateQueue);
</script></body></html>`;
await fs.writeFile(path.join(previewsDir, "index.html"), index);
console.log(`Generated ${entries.length} editorial preview(s) and the review queue.`);
