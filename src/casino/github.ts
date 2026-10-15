export const GITHUB_USERNAME = 'Goodest-ai';
export const GITHUB_PROFILE_URL = `https://github.com/${GITHUB_USERNAME}`;
export const GITHUB_CACHE_TTL = 15 * 60 * 1000;
export const GITHUB_CACHE_KEY = 'portfolio.public-repositories.v1';
const MAX_SNAPSHOT_AGE = 7 * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT = 8_000;

export type PublicRepository = {
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  pushedAt: string;
  url: string;
};

export type GitHubSnapshot = { repositories: PublicRepository[]; checkedAt: number };
export type GitHubFailure = 'timeout' | 'rate-limit' | 'unavailable';

export class GitHubRequestError extends Error {
  constructor(public reason: GitHubFailure) {
    super(reason);
    this.name = 'GitHubRequestError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalText(value: unknown, limit: number): string | null {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, limit) : null;
}

function validName(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9_.-]{1,100}$/.test(value);
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
}

function orderAndLimit(repositories: PublicRepository[]): PublicRepository[] {
  const seen = new Set<number>();
  return repositories
    .sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt) || a.name.localeCompare(b.name))
    .filter((repository) => {
      if (seen.has(repository.id)) return false;
      seen.add(repository.id);
      return true;
    })
    .slice(0, 3);
}

/** Only public, original, active repositories belonging to this account. */
export function parsePublicRepositories(value: unknown): PublicRepository[] {
  if (!Array.isArray(value)) throw new GitHubRequestError('unavailable');
  const repositories: PublicRepository[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || !isRecord(entry.owner)) continue;
    if (entry.owner.login !== GITHUB_USERNAME || entry.private !== false || entry.fork !== false || entry.archived !== false) continue;
    if (entry.visibility !== undefined && entry.visibility !== 'public') continue;
    if (!Number.isSafeInteger(entry.id) || (entry.id as number) <= 0 || !validName(entry.name) || !validDate(entry.pushed_at)) continue;
    repositories.push({
      id: entry.id as number,
      name: entry.name,
      description: optionalText(entry.description, 300),
      language: optionalText(entry.language, 60),
      pushedAt: new Date(entry.pushed_at).toISOString(),
      // Construct canonical source links rather than trusting URLs in cached data.
      url: `${GITHUB_PROFILE_URL}/${encodeURIComponent(entry.name)}`,
    });
  }
  return orderAndLimit(repositories);
}

export function parseGitHubSnapshot(value: unknown, now = Date.now()): GitHubSnapshot | null {
  if (!isRecord(value) || !Array.isArray(value.repositories) || typeof value.checkedAt !== 'number') return null;
  if (!Number.isFinite(value.checkedAt) || value.checkedAt > now + 60_000 || now - value.checkedAt > MAX_SNAPSHOT_AGE) return null;
  const repositories: PublicRepository[] = [];
  for (const entry of value.repositories) {
    if (!isRecord(entry) || !Number.isSafeInteger(entry.id) || (entry.id as number) <= 0 || !validName(entry.name) || !validDate(entry.pushedAt)) return null;
    repositories.push({ id: entry.id as number, name: entry.name, description: optionalText(entry.description, 300), language: optionalText(entry.language, 60), pushedAt: new Date(entry.pushedAt).toISOString(), url: `${GITHUB_PROFILE_URL}/${encodeURIComponent(entry.name)}` });
  }
  return { checkedAt: value.checkedAt, repositories: orderAndLimit(repositories) };
}

export function readGitHubSnapshot(): GitHubSnapshot | null {
  try {
    const cached = localStorage.getItem(GITHUB_CACHE_KEY);
    return cached ? parseGitHubSnapshot(JSON.parse(cached)) : null;
  } catch { return null; }
}

export function saveGitHubSnapshot(snapshot: GitHubSnapshot): void {
  try { localStorage.setItem(GITHUB_CACHE_KEY, JSON.stringify(snapshot)); } catch { /* Storage is optional. */ }
}

export async function fetchPublicRepositories(signal: AbortSignal): Promise<GitHubSnapshot> {
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  signal.addEventListener('abort', cancel, { once: true });
  if (signal.aborted) cancel();
  const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, REQUEST_TIMEOUT);
  try {
    const response = await fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=pushed&direction=desc&per_page=100&type=owner`, {
      signal: controller.signal,
      credentials: 'omit',
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new GitHubRequestError(response.status === 403 || response.status === 429 ? 'rate-limit' : 'unavailable');
    const repositories = parsePublicRepositories(await response.json());
    return { repositories, checkedAt: Date.now() };
  } catch (error) {
    if (signal.aborted) throw error;
    if (timedOut) throw new GitHubRequestError('timeout');
    if (error instanceof GitHubRequestError) throw error;
    throw new GitHubRequestError('unavailable');
  } finally {
    window.clearTimeout(timeout);
    signal.removeEventListener('abort', cancel);
  }
}

export function formatPushDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(isoDate));
}
