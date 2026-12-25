import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const files = (await fs.readdir(root)).filter(name => name.endsWith(".html") && !name.startsWith("."));
const issues = [];
const pages = [];
const titles = new Map();
const descriptions = new Map();
const strip = s => s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

for (const file of files) {
  const html = await fs.readFile(path.join(root, file), "utf8");
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : "";
  const descTagMatch = html.match(/<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/i);
  const descTag = descTagMatch ? descTagMatch[0] : "";
  const descMatch = descTag.match(/\bcontent=["']([^"']*)["']/i);
  const description = descMatch ? descMatch[1] : "";
  const canonicalMatch = html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\bhref=["']([^"']+)["']/i);
  const canonical = canonicalMatch ? canonicalMatch[1] : "";
  const h1 = (html.match(/<h1\b/gi) || []).length;
  const words = strip(html).split(/\s+/).filter(Boolean).length;
  pages.push({ file, title, description, canonical, h1, words });
  if (!title) issues.push({ severity: "high", file, issue: "Missing title" });
  else {
    if (title.length < 30 || title.length > 65) issues.push({ severity: "medium", file, issue: "Title length " + title.length + "; target 30–65" });
    const key = title.toLowerCase();
    titles.set(key, [...(titles.get(key) || []), file]);
  }
  if (!description) issues.push({ severity: "high", file, issue: "Missing meta description" });
  else {
    if (description.length < 120 || description.length > 160) issues.push({ severity: "medium", file, issue: "Description length " + description.length + "; target 120–160" });
    const key = description.toLowerCase();
    descriptions.set(key, [...(descriptions.get(key) || []), file]);
  }
  if (!canonical) issues.push({ severity: "medium", file, issue: "Missing canonical URL" });
  if (h1 !== 1) issues.push({ severity: "medium", file, issue: "Expected one H1; found " + h1 });
  if (words < 350) issues.push({ severity: "medium", file, issue: "Short page: approximately " + words + " visible words; editorial review required" });
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt=["'][^"']*["']/i.test(match[0])) issues.push({ severity: "low", file, issue: "Image missing alt attribute" });
  }
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi)) {
    const href = match[1];
    if (!href || /^(https?:|mailto:|tel:|#|javascript:)/i.test(href)) continue;
    const target = href.split("#")[0].split("?")[0];
    if (!target) continue;
    const resolved = path.normalize(path.join(path.dirname(file), decodeURIComponent(target)));
    if (resolved.startsWith("..")) {
      issues.push({ severity: "high", file, issue: "Link escapes site root: " + href });
      continue;
    }
    try { await fs.access(path.join(root, resolved)); }
    catch { issues.push({ severity: "high", file, issue: "Broken local link: " + href }); }
  }
}
for (const group of titles.values()) {
  if (group.length > 1) issues.push({ severity: "medium", file: group.join(", "), issue: "Duplicate page title" });
}
for (const group of descriptions.values()) {
  if (group.length > 1) issues.push({ severity: "medium", file: group.join(", "), issue: "Duplicate meta description" });
}
const sitemap = await fs.readFile("sitemap.xml", "utf8").catch(() => "");
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1].trim());
const sitemapReview = urls.map(url => {
  const pathname = new URL(url).pathname.replace(/^\//, "");
  const expectedFile = pathname ? (pathname.endsWith(".html") ? pathname : pathname + ".html") : "index.html";
  return { url, expectedFile, exists: files.includes(expectedFile) };
});
const report = {
  generatedAt: new Date().toISOString(),
  pageCount: pages.length,
  issueCount: issues.length,
  high: issues.filter(item => item.severity === "high").length,
  medium: issues.filter(item => item.severity === "medium").length,
  low: issues.filter(item => item.severity === "low").length,
  pages, issues, sitemap: sitemapReview
};
await fs.mkdir("AI-MANAGER/audit-output", { recursive: true });
await fs.writeFile("AI-MANAGER/audit-output/seo-audit.json", JSON.stringify(report, null, 2));
const lines = [
  "# FUTURE AI GLOBE — SEO and Website Readiness Audit",
  "",
  "Generated: " + report.generatedAt,
  "HTML pages scanned: " + report.pageCount,
  "Issues: " + report.issueCount + " (High " + report.high + " · Medium " + report.medium + " · Low " + report.low + ")",
  "",
  "## Findings",
  ""
];
if (issues.length) {
  for (const item of issues) lines.push("- **" + item.severity.toUpperCase() + "** — " + item.file + ": " + item.issue);
} else {
  lines.push("No static checks flagged issues.");
}
lines.push("", "## Sitemap route review", "", "| Sitemap URL | Expected file | Static file exists |", "|---|---|---|");
for (const item of sitemapReview) lines.push("| " + item.url + " | " + item.expectedFile + " | " + (item.exists ? "Yes" : "No — verify Worker routing") + " |");
lines.push("", "## Limitations", "", "- Static repository audit only; not a live HTTP crawl or Search Console report.", "- Extensionless sitemap routes must be checked against the deployed Cloudflare Worker before changing them.", "- Word counts are approximate and do not assess originality, accuracy, usefulness or search performance.");
await fs.writeFile("AI-MANAGER/audit-output/seo-audit.md", lines.join("\n"));
console.log(JSON.stringify({ pageCount: report.pageCount, issueCount: report.issueCount, high: report.high, medium: report.medium, low: report.low, sitemapEntries: urls.length }, null, 2));
