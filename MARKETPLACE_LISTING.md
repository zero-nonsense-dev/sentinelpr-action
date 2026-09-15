
# Marketplace Listing – SentinelPR (AI PR Reviewer)

**Elevator pitch**  
AI-powered, policy‑aware PR reviews that catch architecture anti‑patterns, security issues, and maintainability risks, before merge.

**Why teams use it**
- High-signal comments (grouped by severity & file)
- Security‑aware prompts + least‑privilege token usage
- Config-as-code via `.github/sentinelpr.yml`
- Works with Azure OpenAI (bring your own key)

**Inputs**: `provider`, `model`, `policy_path`, `max_diff_kb`, `github-token`

**Permissions**: `pull-requests: write`, `contents: read`

**Pricing**
- Community (free) – core findings
- Pro – advanced policies, SARIF export, inline “fix hints” (via GitHub App plan)
