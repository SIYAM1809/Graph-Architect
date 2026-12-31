import { useRef, useState } from 'react';
import { account } from '../../utils/account';
import { Settings2 } from 'lucide-react';
type Project = {
  title: string;
  visibility: string;
  revision: number;
  pending: number;
  members: { name: string; user: string; role: string }[];
  versions: { id: string; title: string; revision: number; date: string }[];
};

export default function Manage({ id }: { id: string }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [project, setProject] = useState<Project>();
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  async function load(action = '', data = {}) {
    setBusy(true);
    setError('');
    try {
      if (action) {
        const result = await account<{ url?: string }>(
          'projects/' + id + '/' + action,
          data,
        );
        if (result.url) {
          setLink(result.url);
          setCopied(false);
        }
        if (action === 'revoke') setLink('');
      }
      setProject(await account<Project>('projects/' + id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        aria-label="Manage project"
        title="Manage project"
        onClick={() => {
          modal.current?.showModal();
          load();
        }}
      >
        <Settings2 size={17} />
      </button>
      <dialog
        className="management"
        ref={modal}
        aria-label="Project settings"
        onClose={() => setLink('')}
      >
        <div className="flex justify-between gap-2">
          <h2>Project settings</h2>
          <button onClick={() => modal.current?.close()}>Close ✕</button>
        </div>
        {busy && <p>Updating…</p>}
        {error && (
          <p role="alert">
            {error} <button onClick={() => load()}>Refresh</button>
          </p>
        )}
        {project && (
          <fieldset disabled={busy}>
            <h3>
              {project.title} · {project.visibility}
            </h3>
            <p>
              Public links let anyone view and export the diagram and all code.
              Private projects are limited to members.
            </p>
            <button
              onClick={() => {
                const pub = project.visibility === 'private';
                if (
                  !pub ||
                  confirm(
                    'Allow anyone with the link to view and export all code?',
                  )
                )
                  load('visibility', {
                    visibility: pub ? 'public' : 'private',
                  });
              }}
            >
              Make {project.visibility === 'private' ? 'public' : 'private'}
            </button>
            <h3>Invite people</h3>
            <p>
              One use per link. Expires in 24 hours. The first signed-in person
              to accept gets access.
            </p>
            {['viewer', 'editor'].map((role) => (
              <button key={role} onClick={() => load('invite', { role })}>
                Invite {role}
              </button>
            ))}
            {link && (
              <>
                <input
                  aria-label="Invitation link"
                  value={link}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      setCopied(true);
                    } catch {
                      setError('Select the link to copy it manually.');
                    }
                  }}
                >
                  {copied ? 'Copied' : 'Copy invitation'}
                </button>
              </>
            )}
            {project.pending > 0 && (
              <button onClick={() => load('revoke')}>
                Revoke pending links ({project.pending})
              </button>
            )}
            {project.members.map((m) => (
              <div key={m.user}>
                <p>
                  {m.name} · {m.user} · {m.role}
                </p>
                {['editor', 'viewer', 'remove']
                  .filter((r) => r !== m.role)
                  .map((role) => (
                    <button
                      key={role}
                      onClick={() => load('member', { user: m.user, role })}
                    >
                      {role === 'remove' ? 'Remove' : 'Make ' + role}
                    </button>
                  ))}
              </div>
            ))}
            <h3>Version history · revision {project.revision}</h3>
            <p>
              The last 10 checkpoints are kept. Restoring backs up the current
              design. Access settings stay unchanged.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                load('checkpoint', {
                  title: new FormData(e.currentTarget).get('title'),
                  revision: project.revision,
                });
                e.currentTarget.reset();
              }}
            >
              <input
                name="title"
                placeholder="Checkpoint name"
                aria-label="Checkpoint name"
                maxLength={80}
                required
              />
              <button>Save checkpoint</button>
            </form>
            {project.versions.map((v) => (
              <div key={v.id}>
                <p>
                  {v.title} · r{v.revision} ·{' '}
                  {new Date(v.date).toLocaleString()}
                </p>
                <button
                  onClick={() => {
                    if (confirm('Restore this version for all collaborators?'))
                      load('restore', {
                        version: v.id,
                        revision: project.revision,
                      });
                  }}
                >
                  Restore
                </button>
              </div>
            ))}
          </fieldset>
        )}
      </dialog>
    </>
  );
}
