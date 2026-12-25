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
  entries.push({ title: draft.title || file, status, generatedAt: draft.generatedAt || "", previewName, file });
}

const cards = entries.map(entry => `<article class="card"><span class="tag">EDITORIAL REVIEW</span><h3>${escapeHtml(entry.title)}</h3><p>${escapeHtml(entry.status)}</p><div class="meta">${escapeHtml(entry.generatedAt)}</div><a class="read" href="${encodeURIComponent(entry.previewName)}">Open preview ↗</a><p class="meta"><a href="../drafts/${encodeURIComponent(entry.file)}">View source JSON ↗</a></p></article>`).join("\n");
const index = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Editorial Review Queue | FUTURE AI GLOBE</title><link rel="stylesheet" href="../../styles.css"><style>.queue-note{padding:16px;border:1px solid var(--line);border-radius:12px;background:#102640;margin:20px 0}.queue-note strong{color:var(--cyan)}</style></head><body><div class="topline"></div><header><div class="wrap nav"><a class="brand" href="../../index.html"><img class="brand-logo" src="../../future-ai-globe-mark.png" alt=""><span class="brand-name">FUTURE AI GLOBE</span></a><span class="reviewmeta">AI EDITORIAL MANAGER</span></div></header><main class="wrap page"><div class="article-label">Human approval workspace</div><h1>Editorial review queue</h1><p class="lead">Review AI-generated drafts before any publication decision.</p><div class="queue-note"><strong>AI EDITORIAL GATE ACTIVE</strong><p>Routine drafts may receive AI approval only after strict quality, SEO and source-retrieval checks. Sensitive or higher-impact subjects are held for human review. This queue does not deploy code or alter infrastructure.</p></div><div class="grid">${cards || '<div class="empty">No drafts are available yet.</div>'}</div></main><footer class="footer"><div class="wrap">FUTURE AI GLOBE · Development branch review materials.</div></footer></body></html>`;
await fs.writeFile(path.join(previewsDir, "index.html"), index);
console.log(`Generated ${entries.length} editorial preview(s) and the review queue.`);
