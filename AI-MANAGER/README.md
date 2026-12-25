# FUTURE AI GLOBE — AI Editorial Manager

The manager is developed on `ai-manager-foundation`. It creates drafts, previews, and machine-readable editorial decisions. Production publishing is not yet connected.

## Editorial workflow

1. Select a topic from `AI-MANAGER/topics.json`.
2. Retrieve the HTTPS source pages listed for that topic.
3. Generate an article draft using the configured Gemini or OpenAI provider.
4. Run an independent AI editorial review against retrieved excerpts.
5. Run basic on-page SEO and structure checks.
6. Apply the routine-publication approval policy in `scripts/ai-manager/approval.mjs`.
7. Generate an HTML preview and review queue.
8. Commit draft and review materials to this development branch only.

## AI routine-article approval policy

The AI may mark an article `ai-approved-routine-publication` only when all of these conditions pass:

- Category is on the routine allowlist: AI Tools, Software, Productivity, or Automation.
- Title and lead do not contain the policy's sensitive-topic terms.
- Editorial review passes with a score of at least 90/100.
- The reviewer has no required edits.
- SEO checks pass with no warnings.
- At least two source pages return HTTP 200 and each yields at least 300 characters of readable text.

All other drafts receive `human-review-required` with reasons. Sensitive or higher-impact topics—including cybersecurity, privacy, legal, regulatory, finance, health, and safety topics—are held for human review.

Automated review is probabilistic and is not a guarantee of factual accuracy, legal compliance, originality, or suitability. Retrieval status and readable text do not prove that a source substantiates every claim. The approval record is a controlled editorial decision, not a legal or factual certification.

## Publication and infrastructure authority

- The routine approval decision is currently recorded in draft JSON and shown in the preview.
- **No article is automatically published to the live website yet.** The Cloudflare Worker deployment path must be confirmed and a narrowly scoped article-only publisher tested before enabling routine publishing.
- Infrastructure changes, Worker code/configuration, deployment credentials, secrets, billing, domain/DNS, site-wide navigation, templates, and other major site changes remain blocked pending explicit owner approval.
- The AI editorial bot cannot approve or perform infrastructure changes.

## How it runs

- Automatically after relevant pushes to `ai-manager-foundation`.
- Can also be started manually from GitHub → Actions → FUTURE AI GLOBE — Editorial Manager → Run workflow.
- No scheduled/daily run is currently configured.
- The workflow does not deploy or publish to the live Worker.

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
- No automatic publishing until the article-only publisher is verified and enabled.
- No autonomous deletion, credential changes, billing changes, DNS changes, or deployment configuration changes.

## Next milestones

1. Verify the new AI approval gate across both an auto-eligible and a human-review draft.
2. Confirm the current Cloudflare Worker deployment method without changing it.
3. Build a constrained article-only publishing hand-off, initially test-only.
4. Add site-wide technical audits, internal-link checks, monitoring, and reporting.
