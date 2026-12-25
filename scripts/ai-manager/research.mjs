import { URL } from "node:url";

const MAX_BYTES = 1_000_000;
const MAX_TEXT = 14_000;

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function htmlToText(html) {
  const title = decodeEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const body = html
    .replace(/<(script|style|noscript|svg|nav|footer|header)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/section|\/article)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const text = decodeEntities(body).replace(/[ \t\r\f]+/g, " ").replace(/\n\s+/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return { title, text: text.slice(0, MAX_TEXT) };
}

function isPublicHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return false;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h)) {
    const p = h.split(".").map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0 || p[0] === 169 && p[1] === 254 ||
        p[0] === 172 && p[1] >= 16 && p[1] <= 31 || p[0] === 192 && p[1] === 168) return false;
  }
  return true;
}

export async function researchSources(urls) {
  const results = [];
  for (const value of urls) {
    const url = new URL(value);
    if (url.protocol !== "https:" || !isPublicHost(url.hostname)) {
      throw new Error(`Blocked non-public or non-HTTPS source URL: ${value}`);
    }
    const response = await fetch(url, {
      headers: { "User-Agent": "FutureAIGlobeResearchBot/1.0 (editorial research; contact: deoanuj5@gmail.com)", "Accept": "text/html,text/plain,application/xhtml+xml" },
      signal: AbortSignal.timeout(15000),
      redirect: "follow"
    });
    if (!response.ok) {
      results.push({ url: value, status: response.status, title: "", text: "", note: "Source could not be retrieved; verify manually." });
      continue;
    }
    const finalUrl = new URL(response.url);
    if (finalUrl.protocol !== "https:" || !isPublicHost(finalUrl.hostname)) {
      throw new Error(`Source redirected to a blocked destination: ${value}`);
    }
    const reader = response.body?.getReader();
    let bytes = 0;
    const chunks = [];
    if (reader) {
      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        bytes += chunk.byteLength;
        if (bytes > MAX_BYTES) {
          await reader.cancel();
          break;
        }
        chunks.push(chunk);
      }
    }
    const html = new TextDecoder().decode(Buffer.concat(chunks));
    const parsed = htmlToText(html);
    results.push({
      url: value,
      finalUrl: response.url,
      status: response.status,
      title: parsed.title,
      text: parsed.text,
      note: parsed.text.length ? "Retrieved page text; still verify important claims against the original source." : "No readable page text extracted; verify manually."
    });
  }
  return results;
}
