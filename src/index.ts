
import * as core from '@actions/core';
import * as github from '@actions/github';

// Types
type FileChange = { filename: string; patch?: string };

async function getPrDiff(octokit: any, pr: any, maxKb: number): Promise<FileChange[]> {
  const files = await octokit.rest.pulls.listFiles({
    owner: pr.base.repo.owner.login,
    repo: pr.base.repo.name,
    pull_number: pr.number,
    per_page: 100
  });
  const filtered: FileChange[] = [];
  let total = 0;
  for (const f of files.data) {
    const patch = f.patch || '';
    total += Buffer.byteLength(patch, 'utf8');
    if (total / 1024 > maxKb) break;
    filtered.push({ filename: f.filename, patch });
  }
  return filtered;
}

async function reviewWithAzureOpenAI(prompt: string, model: string): Promise<string> {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT as string;
  const apiKey = process.env.AZURE_OPENAI_API_KEY as string;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-02-15-preview';
  const url = `${endpoint}/openai/deployments/${model}/responses?api-version=${apiVersion}`;

  const body = {
    input: [
      { role: 'system', content: 'You are a senior staff engineer. Provide concise, actionable PR feedback grouped by file with severity.' },
      { role: 'user', content: prompt }
    ]
  } as any;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`AOAI error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = (data as any)?.output_text ?? (data as any)?.output?.[0]?.content?.[0]?.text ?? '';
  return text;
}

function buildPrompt(pr: any, changes: FileChange[], policyYaml: string | undefined): string {
  const policySection = policyYaml ? `\n\nPolicy:\n${policyYaml}\n\n` : '\n';
  const diffBlock = changes.map(c => `### ${c.filename}
\`\`\`diff
${c.patch}
\`\`\``).join('\n\n');
  return `PR #${pr.number}: ${pr.title}
Base: ${pr.base.ref}   Head: ${pr.head.ref}${policySection}
Please review the following file diffs and produce:
- A summary (3-5 bullets)
- Findings grouped by file with {severity: info/warn/blocker, rationale, fix hint}
${diffBlock}`;
}

async function run() {
  try {
    const token = core.getInput('github-token') || (process.env.GITHUB_TOKEN as string);
    const provider = core.getInput('provider');
    const model = core.getInput('model', { required: true });
    const maxDiffKb = parseInt(core.getInput('max_diff_kb') || '256', 10);

    const octokit = github.getOctokit(token);
    const ctx = github.context;

    if (ctx.eventName !== 'pull_request') {
      core.setFailed('This action only runs on pull_request events.');
      return;
    }
    const pr = ctx.payload.pull_request as any;

    // optional: load .github/sentinelpr.yml
    let policyYaml: string | undefined;
    try {
      const file = await octokit.rest.repos.getContent({
        owner: ctx.repo.owner,
        repo: ctx.repo.repo,
        path: core.getInput('policy_path')
      });
      if ('content' in file.data) {
        // @ts-ignore
        policyYaml = Buffer.from(file.data.content, 'base64').toString('utf8');
      }
    } catch {}

    const changes = await getPrDiff(octokit, pr, maxDiffKb);
    const prompt = buildPrompt(pr, changes, policyYaml);

    let review = '';
    if (provider === 'azure-openai') {
      review = await reviewWithAzureOpenAI(prompt, model);
    } else {
      throw new Error('Only azure-openai implemented in this starter.');
    }

    await octokit.rest.issues.createComment({
      owner: ctx.repo.owner,
      repo: ctx.repo.repo,
      issue_number: pr.number,
      body: review
    });

    core.setOutput('summary', review.split('\n').slice(0, 5).join('\n'));
  } catch (err: any) {
    core.setFailed(err.message);
  }
}

run();
