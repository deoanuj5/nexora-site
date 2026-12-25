# FUTURE AI GLOBE — Autonomous Editorial Manager

This is a provider-independent foundation. It is intentionally isolated from the live site.

## Current safety state
- Runs only when manually dispatched.
- Does not publish to `main`.
- Does not change Cloudflare settings, branding, layout, navigation, privacy pages, or infrastructure.
- Requires an explicitly configured model provider secret.
- Generated articles are drafts until reviewed and merged.

## Provider selection
Set `AI_PROVIDER` to `openai` or `gemini`.
- For OpenAI, add repository secret `OPENAI_API_KEY`.
- For Gemini, add repository secret `GEMINI_API_KEY`.

The same editorial pipeline calls a common `generateArticle()` interface. A future provider can be added in `scripts/provider.mjs` without changing the editorial workflow.

## Draft input
Edit `AI-MANAGER/topics.json` and provide:
- `topic`: a specific article subject
- `category`: one of the site's existing categories
- `sourceUrls`: reputable URLs the writer must use as evidence

Do not use unsupported claims. If sources do not establish a detail, the model must omit it or label the uncertainty.

## Local test
Requires Node.js 20+ and one provider API key:
```bash
AI_PROVIDER=openai node scripts/ai-manager/run.mjs
``

The first version creates a draft in `AI-MANAGER/drafts/`; it does not edit the website catalogue or sitemap.

## Next release gates
1. Add a source-retrieval/search adapter and source-content extraction.
2. Test multiple draft runs and editorial validation.
3. Add a controlled publishing step that updates article HTML, `app.js`, and `sitemap.xml` on a test branch.
4. Verify Cloudflare preview deployment.
5. Only then consider routine automatic production publishing.
