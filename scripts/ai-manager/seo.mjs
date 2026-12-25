const words = value => (String(value || "").match(/[A-Za-z0-9][A-Za-z0-9'-]*/g) || []).length;

export function auditArticleSeo(article, slug) {
  const title = article.title.trim();
  const description = article.description.trim();
  const headings = article.sections.map(section => section.heading.trim());
  const normalized = headings.map(value => value.toLowerCase());
  const fullText = [
    article.title, article.description, article.lead,
    ...article.sections.flatMap(section => [section.heading, ...section.paragraphs]),
    article.takeaway
  ].join(" ");
  const wordCount = words(fullText);
  const issues = [];
  const warnings = [];

  if (title.length < 30 || title.length > 70) warnings.push("Title length is outside the recommended 30–70 character editorial range.");
  if (description.length < 120 || description.length > 160) issues.push("Meta description must be 120–160 characters.");
  if (headings.length < 5 || headings.length > 9) issues.push("Use 5–9 descriptive section headings.");
  if (new Set(normalized).size !== normalized.length) issues.push("Section headings must be unique.");
  if (wordCount < 350) issues.push("Draft is too short for this editorial format; expand with useful, evidence-based detail.");
  if (wordCount > 2200) warnings.push("Draft is long; check for repetition and unnecessary detail.");
  if (!slug.startsWith("article-") || !/^[a-z0-9-]+$/.test(slug)) issues.push("Slug must be lowercase, hyphenated, and start with article-.");
  if (!Array.isArray(article.verificationChecklist) || article.verificationChecklist.length < 2) {
    issues.push("Include at least two specific source-verification tasks.");
  }
  const hasUsefulHeadings = headings.every(heading => heading.length >= 8 && !/^(introduction|conclusion|overview)$/i.test(heading));
  if (!hasUsefulHeadings) warnings.push("Replace generic headings with specific, descriptive headings.");

  return {
    passed: issues.length === 0,
    wordCount,
    titleLength: title.length,
    descriptionLength: description.length,
    sectionCount: headings.length,
    issues,
    warnings
  };
}
