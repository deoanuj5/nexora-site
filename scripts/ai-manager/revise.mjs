import { generateArticle } from "./provider.mjs";

export async function reviseArticle(article, { qualityReview, factCheck, seoReview, sources }) {
  const prompt = `
You are the revision editor for FUTURE AI GLOBE.
Revise the article using the review findings below. Preserve accurate, evidence-supported information.
Do not add facts, numbers, quotations, product features, legal conclusions, or citations that are not directly supported by the supplied source excerpts.
Where evidence is insufficient, remove the claim or qualify it clearly and add a verification checklist item.
Address SEO issues and warnings without keyword stuffing or filler. Aim for at least 350 useful words, but never pad the article.
Return only one JSON object with exactly these fields:
{"title":"...","description":"120-160 characters","lead":"...","sections":[{"heading":"...","paragraphs":["..."]}],"takeaway":"...","editorialNote":"...","verificationChecklist":["..."]}
Keep 5 to 8 substantive sections, each with 1 to 3 paragraphs.
ARTICLE: ${JSON.stringify(article)}
QUALITY REVIEW: ${JSON.stringify(qualityReview)}
FACT CHECK: ${JSON.stringify(factCheck)}
SEO REVIEW: ${JSON.stringify(seoReview)}
SOURCE EXCERPTS: ${JSON.stringify(sources)}
`;
  const raw = await generateArticle(prompt);
  const text = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first < 0 || last <= first) throw new Error("Revision agent returned no JSON object.");
  const revised = JSON.parse(text.slice(first, last + 1));
  if (!revised || typeof revised.title !== "string" || typeof revised.description !== "string" ||
      typeof revised.lead !== "string" || !Array.isArray(revised.sections) ||
      revised.sections.length < 5 || typeof revised.takeaway !== "string" ||
      !Array.isArray(revised.verificationChecklist)) {
    throw new Error("Revision agent returned an incomplete article structure.");
  }
  return revised;
}
