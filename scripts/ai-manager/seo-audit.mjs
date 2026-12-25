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
  const title = (html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [,""])[1].trim();
  const tag = (html.match(/<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/i) || [""])[0];
  const description = (tag.match(/\bcontent=["']([^"']*)["']/i) || [,""])[1];
  const canonical = (html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\bhref=["']([^"']+)["']/i) || [,""])[1];
  const h1 = (html.match(/<h1\b/gi) || []).length;
  const words = strip(html).split(/\s+/).filter(Boolean).length;
  pages.push({file,title,description,canonical,h1,words});
  if (!title) issues.push({severity:"high",file,issue:"Missing title"});
  else { if(title.length<30 || title.length>65) issues.push({severity:"medium",file,issue:"Title length "+title.length+"; target 30–65"}); const k=title.toLowerCase(); titles.set(k,[...(titles.get(k)||[]),file]); }
  if (!description) issues.push({severity:"high",file,issue:"Missing meta description"});
  else { if(description.length<120 || description.length>160) issues.push({severity:"medium",file,issue:"Description length "+description.length+"; target 120–160"}); const k=description.toLowerCase(); descriptions.set(k,[...(descriptions.get(k)||[]),file]); }
  if (!canonical) issues.push({severity:"medium",file,issue:"Missing canonical URL"});
  if (h1!==1) issues.push({severity:"medium",file,issue:"Expected one H1; found "+h1});
  if (words<350) issues.push({severity:"medium",file,issue:"Short page: approximately "+words+" visible words; editorial review required"});
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) if(!/\balt=["'][^"']*["']/i.test(m[0])) issues.push({severity:"low",file,issue:"Image missing alt attribute"});
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi)) {
    const href=m[1]; if(!href || /^(https?:|mailto:|tel:|#|javascript:)/i.test(href)) continue;
    const target=href.split("#")[0].split("?")[0]; if(!target) continue;
    const resolved=path.normalize(path.join(path.dirname(file),decodeURIComponent(target)));
    if(resolved.startsWith("..")) { issues.push({severity:"high",file,issue:"Link escapes site root: "+href}); continue; }
    try { await fs.access(path.join(root,resolved)); } catch { issues.push({severity:"high",file,issue:"Broken local link: "+href}); }
  }
}
for(const [v,g] of titles) if(g.length>1) issues.push({severity:"medium",file:g.join(", "),issue:"Duplicate page title"});
for(const [v,g] of descriptions) if(g.length>1) issues.push({severity:"medium",file:g.join(", "),issue:"Duplicate meta description"});
const sitemap=await fs.readFile("sitemap.xml","utf8").catch(()=> "");
const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1].trim());
const sitemapReview=urls.map(url=>{const u=new URL(url);const p=u.pathname.replace(/^\//,"");const expected=p?(p.endsWith(".html")?p:p+".html"):"index.html";return {url,expectedFile:expected,exists:files.includes(expected)};});
const report={generatedAt:new Date().toISOString(),pageCount:pages.length,issueCount:issues.length,high:issues.filter(x=>x.severity==="high").length,medium:issues.filter(x=>x.severity==="medium").length,low:issues.filter(x=>x.severity==="low").length,pages,issues,sitemap:sitemapReview};
await fs.mkdir("AI-MANAGER/audit-output",{recursive:true});
await fs.writeFile("AI-MANAGER/audit-output/seo-audit.json",JSON.stringify(report,null,2));
const lines=["# FUTURE AI GLOBE — SEO and Website Readiness Audit","", "Generated: "+report.generatedAt,"HTML pages scanned: "+report.pageCount,"Issues: "+report.issueCount+" (High "+report.high+" · Medium "+report.medium+" · Low "+report.low)","","## Findings","",...(issues.length?issues.map(x=>"- **"+x.severity.toUpperCase()+"** — "+x.file+": "+x.issue):["No static checks flagged issues."]),"","## Sitemap route review","","| Sitemap URL | Expected file | Static file exists |","|---|---|---|",...sitemapReview.map(x=>"| "+x.url+" | "+x.expectedFile+" | "+(x.exists?"Yes":"No — verify Worker routing")+" |"),"","## Limitations","","- Static repository audit only; not a live HTTP crawl or Search Console report.","- Extensionless sitemap routes must be checked against the deployed Worker before changing them.","- Word counts are approximate and do not assess originality, accuracy, usefulness or search performance."].join("\n");
await fs.writeFile("AI-MANAGER/audit-output/seo-audit.md",lines);
console.log(JSON.stringify({pageCount:report.pageCount,issueCount:report.issueCount,high:report.high,medium:report.medium,low:report.low,sitemapEntries:urls.length},null,2));
