# FUTURE AI GLOBE — AI Editorial Manager

This manager currently runs in **draft-only mode** on the `ai-manager-foundation` branch.

## Current workflow

1. Selects a topic from `AI-MANAGER/topics.json` using the GitHub Actions run number.
2. Retrieves the HTTPS source pages listed for that topic.
3. Generates one article draft using the configured Gemini or OpenAI provider.
4. Runs an AI editorial review against retrieved excerpts.
5. Runs basic on-page SEO and structure checks.
6. Saves the structured JSON draft in `AI-MANAGER/drafts/`.
7. Generates an HTML article preview and a review queue in `AI-MANAGER/previews/`.
8. Commits the draft and preview files to this development branch only.

## How it runs

- Automatically after relevant pushes to `ai-manager-foundation`.
- Can also be started manually from GitHub → Actions → FUTURE AI GLOBE — Editorial Manager → Run workflow.
- **No scheduled/daily run is currently configured.**
- The workflow does not deploy or publish to the live Worker.

## Review process

Open `AI-MANAGER/previews/index.html` in the repository to browse the generated review queue. Open an article preview to inspect the rendered draft, source list, and verification checklist.

Every draft requires human verification of factual claims, source relevance, originality, and suitability. An AI editorial score is not proof of accuracy, legal compliance, originality, or search-engine quality. The preview is a review aid, not a publication page. There is deliberately no publish action.

## Required GitHub configuration

Repository Actions variables:
- `AI_PROVIDER`: `gemini` or `openai`
- Optional `GEMINI_MODEL` or `OPENAI_MODEL`

Repository Actions secrets:
- `GEMINI_API_KEY` when using Gemini
- `OPENAI_API_KEY` when using OpenAI

Never put API keys in repository files, commits, workflow YAML, or article drafts.

## Deliberate restrictions

- No writes to the production branch.
- No changes to the Cloudflare Worker or live website.
- No automatic article publishing.
- No changes to `index.html`, `app.js`, `sitemap.xml`, or production SEO files.
- No autonomous deletion, credential changes, billing changes, or deployment configuration changes.

## Next development milestones

1. Add deeper internal-link and technical SEO checks.
2. Add explicit human approval records and editorial audit history.
3. Add site-wide technical audits and monitoring reports.
4. Confirm the existing Cloudflare Worker deployment method.
5. Only after explicit approval, design a controlled publishing hand-off to that deployment process.
