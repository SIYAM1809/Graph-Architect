'use client';
import { useState, useEffect } from 'react';
import { Boxes, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { account } from '../utils/account';

type Profile = {
  user: null | { id: string; name: string };
  providers: string[];
};
type Project = { id: string; title: string; role: string; visibility: string };
export default function Projects() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>();
  const [list, setList] = useState<Project[]>([]);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const shown = list.filter(
    (item) =>
      (!role || item.role === role) &&
      item.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const [invite, setInvite] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    async function init() {
      const token = location.hash.match(/^#invite=([\w-]{43})$/)?.[1];
      try {
        if (token) {
          sessionStorage.setItem('ga.invitation', token);
          history.replaceState(null, '', '/workspace');
        }
        setInvite(token || sessionStorage.getItem('ga.invitation') || '');
      } catch {
        setInvite(token || '');
      }
      if (location.search.includes('login=failed'))
        setError('Sign-in did not finish. Please try again.');
      try {
        const me = await account<Profile>('me');
        if (!live) return;
        setProfile(me);
        if (me.user) {
          const items = await account<Project[]>('projects');
          if (live) setList(items);
        }
      } catch {
        if (live)
          setError(
            'Account server unavailable. You can still open the sample.',
          );
      }
    }
    init();
    return () => {
      live = false;
    };
  }, []);
  function forget() {
    setInvite('');
    try {
      sessionStorage.removeItem('ga.invitation');
    } catch {}
    history.replaceState(null, '', '/workspace');
  }
  async function run(action: string, data: object) {
    setBusy(true);
    setError('');
    try {
      const result = await account<{ id: string }>(action, data);
      if (action === 'logout') {
        forget();
        location.reload();
        return;
      }
      if (action === 'projects/accept') forget();
      router.push('/canvas/' + result.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please retry.');
      setBusy(false);
    }
  }
  return (
    <section className="projects">
      {error && <p role="alert">{error}</p>}
      {!profile && error && (
        <div className="flex flex-wrap items-center gap-4">
          <button className="action" onClick={() => window.location.reload()}>
            Retry connection
          </button>
          <Link href="/guide#teams">Workspace setup ↗</Link>
        </div>
      )}
      {invite && (
        <div className="invite">
          <strong>Project invitation</strong>
          <p>
            {profile?.user
              ? 'Accept with the account below.'
              : 'Sign in on this tab to accept your invitation.'}
          </p>
          {profile?.user && (
            <button
              className="action primary"
              disabled={busy}
              onClick={() => run('projects/accept', { token: invite })}
            >
              Accept invitation
            </button>
          )}
          <button onClick={forget}>Dismiss</button>
        </div>
      )}
      {!profile && !error && <p>Loading account…</p>}
      {profile && !profile.user && (
        <>
          <h2>Sign in to save your designs</h2>
          <p>
            New projects start private. Invite editors and viewers when you’re
            ready.
          </p>
          <div className="flex gap-3 flex-wrap">
            {profile.providers.map((provider) => (
              <a
                className="action"
                key={provider}
                href={'/account/' + provider + '/login'}
              >
                Continue with {provider === 'google' ? 'Google' : 'GitHub'}
              </a>
            ))}
            {!profile.providers.length && (
              <p>Sign-in providers are not configured on this server.</p>
            )}
          </div>
        </>
      )}
      {profile?.user && (
        <>
          <div className="flex items-center justify-between gap-4">
            <strong>
              {profile.user.name} · {profile.user.id.split(':')[0]}
            </strong>
            <button disabled={busy} onClick={() => run('logout', {})}>
              Sign out
            </button>
          </div>
          <form
            className="flex gap-2 flex-wrap"
            onSubmit={(e) => {
              e.preventDefault();
              run('projects', {
                title: new FormData(e.currentTarget).get('title'),
              });
            }}
          >
            <input
              className="action min-w-0 flex-1"
              name="title"
              aria-label="Project name"
              placeholder="Project name"
              required
              maxLength={80}
            />
            <button className="action primary" disabled={busy}>
              Create private project
            </button>
          </form>
          <h2>My projects · {list.length}</h2>
          {list.length > 0 && (
            <div className="filters">
              <input
                className="action"
                type="search"
                placeholder="Search projects"
                aria-label="Search projects"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                className="action"
                aria-label="Project role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="">All roles</option>
                <option value="owner">Owner</option>
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
          )}
          {!shown.length && !error && (
            <p role="status">
              {list.length
                ? 'No matching projects. Try another title or role.'
                : 'Create your first project above or open the sample.'}
            </p>
          )}
          <div className="project-grid">
            {shown.map((p) => (
              <Link
                className="project-tile"
                href={'/canvas/' + p.id}
                key={p.id}
              >
                <div className="flex justify-between">
                  <Boxes />
                  <ArrowUpRight size={18} />
                </div>
                <strong className="truncate">{p.title}</strong>
                <span className="whitespace-nowrap">
                  {p.role} · {p.visibility}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
