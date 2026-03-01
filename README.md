
# SentinelPR – AI Pull Request Reviewer

**Enterprise‑grade AI reviews for every pull request. Less noise, more signal.**

## Quick Start
```yaml
name: AI PR Review
on:
  pull_request:
    types: [opened, synchronize, reopened]
permissions:
  contents: read
  pull-requests: write
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: zero-nonsense-dev/sentinelpr-action@v1
        with:
          provider: azure-openai
          model: my-aoai-deployment
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          AZURE_OPENAI_ENDPOINT: ${{ secrets.AZURE_OPENAI_ENDPOINT }}
          AZURE_OPENAI_API_KEY: ${{ secrets.AZURE_OPENAI_API_KEY }}
          AZURE_OPENAI_API_VERSION: '2024-02-15-preview'
```

## Inputs
- `provider`: `azure-openai|openai` (default: `azure-openai`)
- `model`: required; Azure deployment name (or model id if you add openai support)
- `policy_path`: optional; default `.github/sentinelpr.yml`
- `max_diff_kb`: optional; default `256`

## Outputs
- `summary`: first lines of the review

## Permissions
This action posts comments on PRs → needs `pull-requests: write` and `contents: read`.

## Security
Provide your model API key via repository/organization **secrets**. Never hard‑code secrets.

## License
MIT
