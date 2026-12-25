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
- The topic and article title do not contain the policy's sensitive-topic terms.
- Editorial review passes with a score of at least 90/100.
- The reviewer has no required edits and no unresolved factual claims to verify.
- SEO checks pass with no warnings.
- At least two source pages return HTTP 200 and each yields at least 300 characters of readable text.

All other drafts receive `human-review-required` with reasons. Sensitive or higher-impact topics—including cybersecurity, privacy, legal, regulatory, finance, health, and safety topics—are held for human review.

Automated review is probabilistic and is not a guarantee of factual accuracy, legal compliance, originality, or suitability. Retrieval status and readable text do not prove that a source substantiates every claim. The approval record is a controlled editorial decision, not a legal or factual certification.

## Publication and infrastructure authority

- The routine approval decision is currently recorded in draft JSON and shown in the preview.
- The repository's only tracked deployment workflow is `.github/workflows/pages.yml`: it deploys the entire repository root to GitHub Pages when `main` changes. It is not a Cloudflare Worker deployment workflow.
- No `wrangler.toml`, `wrangler.json`, Cloudflare deploy workflow, or Worker configuration is present in the inspected repository.
- The production URL is a Cloudflare Worker URL, but its current deployment mechanism cannot be established from this repository. It may be managed outside GitHub; that must be confirmed in the Cloudflare dashboard.
- Added `scripts/ai-manager/publish-article.mjs` and a manually triggered package workflow. They validate an AI-approved draft and create an article HTML file plus manifest in a short-lived GitHub Actions artifact. The workflow has read-only repository permission and does not deploy.
- The package builder blocks drafts with unresolved factual claims, failed source retrieval, SEO warnings, or missing AI approval.
- **No article is automatically published to the live website yet.** Cloudflare deployment integration is deliberately not configured until the Worker’s actual asset/deployment setup is verified.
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

1. Verify the approval and package workflow with eligible and ineligible drafts.
2. Confirm whether the Worker uses static assets, an assets binding, or bundled Worker code, and identify its current deployment source.
3. After owner approval, connect the article-only package to the verified deployment method with path allowlisting and no Worker/config writes.
4. Add sitemap and homepage listing changes only as a separate, owner-approved content-index update.
5. Add site-wide technical audits, internal-link checks, monitoring, and reporting.
