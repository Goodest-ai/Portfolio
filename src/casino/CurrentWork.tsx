import { useEffect, useRef, useState } from 'react';
import { fetchPublicRepositories, formatPushDate, GITHUB_CACHE_TTL, GITHUB_PROFILE_URL, GITHUB_USERNAME, GitHubRequestError, readGitHubSnapshot, saveGitHubSnapshot, type GitHubFailure, type GitHubSnapshot, type PublicRepository } from './github';
import './current-work.css';

type WorkState = {
  repositories: PublicRepository[];
  checkedAt: number | null;
  status: 'loading' | 'ready' | 'error' | 'offline';
  source: 'github' | 'cache' | null;
  refreshing: boolean;
  failure: GitHubFailure | null;
};

const initialState: WorkState = { repositories: [], checkedAt: null, status: 'loading', source: null, refreshing: false, failure: null };

function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" strokeWidth="1.4" /></svg>;
}

function checkedTime(value: number): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(value);
}

export default function CurrentWork() {
  const [state, setState] = useState<WorkState>(initialState);
  const [attempt, setAttempt] = useState(0);
  const latestSnapshot = useRef<GitHubSnapshot | null>(null);

  useEffect(() => {
    const refresh = () => setAttempt((value) => value + 1);
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    return () => { window.removeEventListener('online', refresh); window.removeEventListener('offline', refresh); };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let expiryTimer: number | undefined;
    const snapshot = readGitHubSnapshot() ?? latestSnapshot.current;
    latestSnapshot.current = snapshot;
    const offline = !navigator.onLine;
    const fresh = snapshot !== null && Date.now() - snapshot.checkedAt < GITHUB_CACHE_TTL;
    const needsFetch = !offline && (!fresh || attempt > 0);
    setState({
      repositories: snapshot?.repositories ?? [],
      checkedAt: snapshot?.checkedAt ?? null,
      status: offline ? 'offline' : snapshot ? 'ready' : 'loading',
      source: snapshot ? 'cache' : null,
      refreshing: needsFetch && snapshot !== null,
      failure: null,
    });

    if (needsFetch) {
      void fetchPublicRepositories(controller.signal).then((next) => {
        if (controller.signal.aborted) return;
        latestSnapshot.current = next;
        saveGitHubSnapshot(next);
        setState({ repositories: next.repositories, checkedAt: next.checkedAt, status: 'ready', source: 'github', refreshing: false, failure: null });
        expiryTimer = window.setTimeout(() => setAttempt((value) => value + 1), GITHUB_CACHE_TTL);
      }).catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({ ...previous, status: navigator.onLine ? 'error' : 'offline', refreshing: false, failure: error instanceof GitHubRequestError ? error.reason : 'unavailable' }));
      });
    } else if (fresh && !offline) {
      expiryTimer = window.setTimeout(() => setAttempt((value) => value + 1), Math.max(1, GITHUB_CACHE_TTL - (Date.now() - snapshot.checkedAt)));
    }
    return () => { controller.abort(); window.clearTimeout(expiryTimer); };
  }, [attempt]);

  const unavailable = state.status === 'error' || state.status === 'offline';
  const hasRows = state.repositories.length > 0;
  const loading = state.status === 'loading';
  const statusText = loading ? 'Reading public GitHub repositories…'
    : state.refreshing ? 'Checking GitHub. Showing a saved snapshot.'
    : state.status === 'offline' ? hasRows ? 'Offline. Showing a saved snapshot.' : 'You appear to be offline. GitHub is still a click away.'
    : state.status === 'error' ? state.failure === 'rate-limit' ? hasRows ? 'GitHub’s public request limit was reached. Showing a saved snapshot.' : 'GitHub’s public request limit was reached. You can visit the profile directly.'
      : hasRows ? 'GitHub is unavailable. Showing a saved snapshot.' : state.failure === 'timeout' ? 'GitHub took too long to respond. Try again or visit the profile.' : 'GitHub is unavailable right now. You can visit the profile directly.'
    : hasRows ? state.source === 'cache' ? 'Saved GitHub snapshot. Refreshed at most every 15 minutes.' : 'Public repositories, ordered by last push.'
      : 'No public repositories to list.';

  return (
    <section className="current-work" id="now" aria-labelledby="current-work-title">
      <div className="current-work-inner">
        <div className="current-work-heading">
          <div><p className="current-work-eyebrow"><span aria-hidden="true">↗</span> THE PUBLIC WORKBENCH</p><h2 id="current-work-title">Recent public <br /><em>work.</em></h2></div>
          <div className="current-work-context"><p>Code, experiments, and things <br />I’ve put into the world.</p><a href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">@{GITHUB_USERNAME}<Arrow /></a></div>
        </div>

        <div className="current-work-register"><span>RECENT PUBLIC GITHUB WORK</span><span>ORDERED BY LAST PUSH</span></div>
        <div className="current-work-entries" aria-busy={loading || state.refreshing}>
          {loading ? <div className="current-work-loading" aria-hidden="true">{[1, 2, 3].map((index) => <div className="current-work-placeholder" key={index}><span>0{index}</span><div><i /><i /></div><i /></div>)}</div>
            : hasRows ? state.repositories.map((repository, index) => (
              <a className="current-work-entry" href={repository.url} key={repository.id} target="_blank" rel="noopener noreferrer" aria-label={`View ${repository.name} on GitHub`}>
                <span className="current-work-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div className="current-work-project"><h3>{repository.name}</h3>{repository.description && <p>{repository.description}</p>}</div>
                <div className="current-work-metadata"><span>{repository.language ?? 'Language not listed'}</span><time dateTime={repository.pushedAt}><span>LAST PUSH</span>{formatPushDate(repository.pushedAt)}</time></div>
                <span className="current-work-source"><span>SOURCE</span><Arrow /></span>
              </a>
            )) : <div className="current-work-empty"><span aria-hidden="true">↗</span><p>{unavailable ? 'The work is still there.' : 'Nothing to list just yet.'}<small>{unavailable ? 'Open the public profile to explore it directly.' : 'The public profile is the place to check back.'}</small></p><a href={`${GITHUB_PROFILE_URL}?tab=repositories`} target="_blank" rel="noopener noreferrer">Browse GitHub<Arrow /></a></div>}
        </div>

        <div className={`current-work-footnote${unavailable ? ' is-unavailable' : ''}`}>
          <div><p className="current-work-status" role="status" aria-live="polite"><span aria-hidden="true" />{statusText}</p>{state.checkedAt && <p className="current-work-checked">{state.source === 'cache' ? 'Snapshot checked' : 'Checked'} <time dateTime={new Date(state.checkedAt).toISOString()}>{checkedTime(state.checkedAt)}</time></p>}</div>
          <div className="current-work-actions"><button type="button" onClick={() => setAttempt((value) => value + 1)} disabled={loading || state.refreshing}>{loading || state.refreshing ? 'Checking…' : unavailable ? 'Try again' : 'Refresh'}<span aria-hidden="true">↻</span></button><a href={`${GITHUB_PROFILE_URL}?tab=repositories`} target="_blank" rel="noopener noreferrer">All public repositories<Arrow /></a></div>
        </div>
      </div>
    </section>
  );
}
