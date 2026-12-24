import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const PR_PATTERN = /^[1-9]\d*$/;
const SHA_PATTERN = /^[0-9a-f]{40}$/i;
const ARTIFACT_NAME_PATTERN =
  /^[A-Za-z0-9](?:[A-Za-z0-9 ._'-]{0,229}[A-Za-z0-9])?$/;
const MAX_ERROR_STDOUT_CHARS = 500;

/**
 * @param {string} repo
 * @param {string | number} pr
 */
export function assertSafeRepoAndPr(repo, pr) {
  if (!REPO_PATTERN.test(repo)) {
    throw new Error(`Invalid repository identifier: ${repo}`);
  }
  if (!PR_PATTERN.test(String(pr))) {
    throw new Error(`Invalid pull request number: ${pr}`);
  }
}

/**
 * @param {string} sha
 * @param {string} label
 */
export function assertSha(sha, label) {
  if (!SHA_PATTERN.test(sha)) {
    throw new Error(`Invalid ${label} SHA: ${sha}`);
  }
}

/**
 * @param {string} name
 */
export function assertArtifactName(name) {
  if (!ARTIFACT_NAME_PATTERN.test(name) || /^\d+$/.test(name)) {
    throw new Error(`Invalid artifact name: ${name}`);
  }
}

/**
 * Guard publisher inputs without contacting GitHub.
 * @param {object} pull
 * @param {{ baseSha: string, headSha: string }} expected
 */
export function validatePullRequestForPublish(pull, expected) {
  if (!pull || typeof pull !== 'object') {
    throw new Error('Pull request payload is missing.');
  }
  if (pull.state !== 'open') {
    throw new Error(
      `Refusing to publish: pull request state is '${pull.state}', expected 'open'.`,
    );
  }

  const headRepo = pull.head?.repo?.full_name;
  const baseRepo = pull.base?.repo?.full_name;
  if (!headRepo || !baseRepo || headRepo !== baseRepo) {
    throw new Error(
      'Refusing to publish: fork pull requests are not allowed for artifact publishing.',
    );
  }

  const liveBase = pull.base?.sha;
  const liveHead = pull.head?.sha;
  if (liveBase !== expected.baseSha || liveHead !== expected.headSha) {
    throw new Error(
      `Refusing to publish stale artifacts: live SHAs ${liveBase}...${liveHead} do not match generated SHAs ${expected.baseSha}...${expected.headSha}.`,
    );
  }
}

/**
 * Keep CLI/HTTP status and stderr visible without dumping echoed HTML bodies.
 * @param {string | null | undefined} stdout
 * @param {number} [limit]
 */
export function truncateGhStdout(stdout, limit = MAX_ERROR_STDOUT_CHARS) {
  const text = (stdout ?? '').trim();
  if (text.length <= limit) {
    return text;
  }
  return `${text.slice(0, limit)}\n...[truncated ${text.length - limit} chars of gh stdout]`;
}

/**
 * @param {{ status: number | null, stderr?: string | null, stdout?: string | null }} result
 * @param {string[]} args
 */
export function formatGhApiError(result, args) {
  const stderr = (result.stderr ?? '').trim();
  const stdout = truncateGhStdout(result.stdout);
  const status =
    result.status === null || result.status === undefined
      ? 'unknown'
      : String(result.status);
  const detail = [stderr, stdout].filter(Boolean).join('\n');
  return detail
    ? `gh api ${args.join(' ')} failed with status ${status}\n${detail}`
    : `gh api ${args.join(' ')} failed with status ${status}`;
}

/**
 * @param {string} repo
 * @param {string | number} pr
 * @param {string} name
 */
export function artifactPutEndpoint(repo, pr, name) {
  return `repos/${repo}/pulls/${pr}/artifacts/${encodeURIComponent(name)}`;
}

/**
 * @param {string[]} args
 * @param {string} [input]
 */
function ghApi(args, input) {
  const result = spawnSync('gh', ['api', ...args], {
    encoding: 'utf8',
    input,
    stdio: ['pipe', 'pipe', 'pipe'],
    // Visual-diff artifacts embed story screenshots and can exceed Node's
    // default 1 MiB spawnSync maxBuffer when GitHub echoes the uploaded body.
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(formatGhApiError(result, args));
  }
  return result.stdout ?? '';
}

/**
 * @param {{ repo?: string, pr?: string }} options
 */
export function resolvePublishTarget(options) {
  let repo = options.repo || process.env.GITHUB_REPOSITORY;
  let pr = options.pr;

  if (!pr && process.env.GITHUB_EVENT_PATH) {
    try {
      const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
      pr = event?.pull_request?.number ? String(event.pull_request.number) : pr;
      repo = repo || event?.repository?.full_name;
    } catch {
      // Ignore unreadable event payloads and fall through to gh.
    }
  }

  if (!repo || !pr) {
    const viewArgs = ['pr', 'view', '--json', 'number,url'];
    if (repo) {
      viewArgs.push('--repo', repo);
    }
    const result = spawnSync('gh', viewArgs, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (result.status !== 0) {
      throw new Error(
        'Unable to detect the pull request. Pass --repo owner/repo and --pr <number>.',
      );
    }
    const parsed = JSON.parse(result.stdout);
    pr = pr || String(parsed.number);
    if (!repo && typeof parsed.url === 'string') {
      const match = parsed.url.match(/github\.com\/([^/]+\/[^/]+)\/pull\//);
      repo = match?.[1];
    }
  }

  if (!repo || !pr) {
    throw new Error('Unable to detect --repo and --pr for publishing.');
  }

  assertSafeRepoAndPr(repo, pr);
  return { repo, pr: String(pr) };
}

function explainPublishError(error) {
  const message = error instanceof Error ? error.message : String(error);
  if (
    /404|Not Found|preview|feature/i.test(message) &&
    /artifact/i.test(message)
  ) {
    return `${message}\nPull Request Artifacts are a GitHub Feature Preview. Enable "Pull Request Artifacts" in GitHub Feature Preview, then retry.`;
  }
  if (/404|Not Found/i.test(message)) {
    return `${message}\nIf this repository does not have Pull Request Artifacts enabled, turn on the "Pull Request Artifacts" GitHub Feature Preview and retry.`;
  }
  return message;
}

/**
 * @param {object} params
 * @param {string} params.repo
 * @param {string} params.pr
 * @param {string} params.name
 * @param {'generic' | 'embedded_html'} params.type
 * @param {string} params.body
 * @param {string} params.baseSha
 * @param {string} params.headSha
 */
export function publishPrArtifact({
  repo,
  pr,
  name,
  type,
  body,
  baseSha,
  headSha,
}) {
  assertSafeRepoAndPr(repo, pr);
  assertArtifactName(name);
  assertSha(baseSha, 'base');
  assertSha(headSha, 'head');

  const endpoint = `repos/${repo}/pulls/${pr}`;
  let pull;
  try {
    pull = JSON.parse(ghApi([endpoint]));
  } catch (error) {
    throw new Error(explainPublishError(error), { cause: error });
  }

  validatePullRequestForPublish(pull, { baseSha, headSha });

  const payload = JSON.stringify({
    type,
    body,
    commit_oid: headSha,
  });

  try {
    ghApi(
      [
        '--method',
        'PUT',
        '-H',
        'Accept: application/vnd.github+json',
        '-H',
        'X-GitHub-Api-Version: 2022-11-28',
        artifactPutEndpoint(repo, pr, name),
        '--input',
        '-',
      ],
      payload,
    );
  } catch (error) {
    throw new Error(explainPublishError(error), { cause: error });
  }

  console.log(`Published ${name} to ${repo}#${pr} at ${headSha.slice(0, 7)}.`);
}
