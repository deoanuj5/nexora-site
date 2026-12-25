# FUTURE AI GLOBE — AI Editorial Manager

This manager currently runs in **draft-only mode** on the `ai-manager-foundation` branch.

## Current workflow

1. Selects the next topic from `AI-MANAGER/topics.json` using the GitHub Actions run number.
2. Retrieves the HTTPS source pages listed for that topic.
3. Generates one article draft using the configured Gemini or OpenAI provider.
4. Runs an independent AI editorial review against the retrieved excerpts.
5. Saves the structured JSON draft in `AI-MANAGER/drafts/`.
6. Commits the draft to this development branch only.

## Schedule

- Daily at 03:30 UTC (09:00 India Standard Time).
- Can also be started manually from GitHub → Actions → FUTURE AI GLOBE — Scheduled Draft Mode → Run workflow.
- Draft-only workflow; it does not deploy or publish to the live Worker.

## Required GitHub configuration

Repository Actions variables:
- `AI_PROVIDER`: `gemini` or `openai`
- Optional `GEMINI_MODEL` or `OPENAI_MODEL`

Repository Actions secrets:
- `GEMINI_API_KEY` when using Gemini
- `OPENAI_API_KEY` when using OpenAI

Never put API keys in repository files, commits, workflow YAML, or article drafts.

## Review status

A draft can receive `ai-editorial-review-passed-awaiting-human-source-verification`. This means it passed automated structural and editorial checks only. It is not proof of factual accuracy, legal compliance, originality, or search-engine quality. A human must verify source claims before publication.

## Deliberate restrictions

- No writes to the production branch.
- No changes to the Cloudflare Worker or live website.
- No automatic article publishing.
- No changes to `index.html`, `app.js`, `sitemap.xml`, or production SEO files.
- No autonomous deletion, credential changes, billing changes, or deployment configuration changes.

## Next development milestones

1. Add article-level SEO and internal-link checks.
2. Add a human review queue and approval record.
3. Generate a preview HTML file in the development branch.
4. Add site-wide technical audits and monitoring reports.
5. Only after explicit approval, design a controlled publishing hand-off to the existing Worker deployment process.
