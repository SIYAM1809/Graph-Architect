'use client';
import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import {
  Download,
  Play,
  Share2,
  Bookmark,
  PanelLeft,
  Sun,
  Moon,
  Plus,
  LayoutGrid,
  Workflow,
  ShoppingBag,
} from 'lucide-react';
import { Brand } from '../Navbar';
import Manage from './Manage';
import Review from './Review';
import Copilot from './Copilot';
import DiagramCanvas from './DiagramCanvas';
import { parts, createNode } from './palette';
import useCanvasStore from '../../store/useCanvasStore';
import { generateProjectZip } from '../../utils/exportProject';
import { bookmarks, saveBookmarks } from '../../utils/workspaces';

export default function CanvasHeader({ canvasId }: { canvasId?: string }) {
  const { nodes, edges, status, role, title } = useCanvasStore();
  const waiting =
    !!canvasId && !['Connected', 'Conflict · recheck edits'].includes(status);
  const paused = waiting || role === 'viewer';
  const [compact, toggle] = useState(false);
  const [light, setLight] = useState(false);
  const [message, setMessage] = useState('');
  const [starter, setStarter] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const copilot = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setLight(localStorage.getItem('ga.theme') === 'light');
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  function template(request: string) {
    setStarter(request);
    copilot.current?.click();
  }
  function bookmark() {
    if (!canvasId || !input.current) return;
    setMessage('');
    input.current.value =
      bookmarks().find((b) => b.id === canvasId)?.name ||
      'Design ' + canvasId.slice(0, 7);
    dialog.current?.showModal();
    input.current.select();
  }
  return (
    <div
      className={'studio ' + (light ? 'day ' : '') + (compact ? 'compact' : '')}
    >
      <header className="topbar">
        <div className="bar-section">
          <button
            title="Toggle components"
            aria-label="Toggle components"
            onClick={() => toggle(!compact)}
          >
            <PanelLeft size={18} />
          </button>
          <Brand />
          <Link href="/workspace" aria-label="Workspace" title="Workspace">
            <LayoutGrid size={17} />
          </Link>
          <span role="status" className="connection">
            {title && title + ' · '}
            {role && role + ' · '}
            {status}
          </span>
        </div>
        <div className="bar-section actions">
          <button
            aria-label={light ? 'Dark mode' : 'Light mode'}
            onClick={() => {
              setLight(!light);
              try {
                localStorage.setItem('ga.theme', light ? 'dark' : 'light');
              } catch {}
            }}
          >
            {light ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          {canvasId && (
            <>
              {role === 'owner' && <Manage id={canvasId} />}
              <button aria-label="Bookmark" title="Bookmark" onClick={bookmark}>
                <Bookmark size={16} />
              </button>
              <button
                title="Copy project link"
                aria-label="Share"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href);
                    setMessage('Link copied. Permissions still apply.');
                  } catch {
                    setMessage('Copy the URL from the address bar.');
                  }
                }}
              >
                <Share2 size={16} />
              </button>
            </>
          )}
          <button
            disabled={paused}
            title="Simulate flow"
            aria-label="Simulate Flow"
            onClick={() => window.dispatchEvent(new Event('play-simulation'))}
          >
            <Play size={15} />
            <span>Simulate</span>
          </button>
          <button
            disabled={waiting}
            title="Export"
            aria-label="Export"
            onClick={() => generateProjectZip(nodes, edges)}
          >
            <Download size={16} />
            <span>Export</span>
          </button>
          {!waiting && <Review />}
          <Copilot
            paused={paused}
            trigger={copilot}
            starter={starter}
            clear={() => setStarter('')}
          />
        </div>
      </header>
      <div className="workarea">
        <aside className="palette">
          <h2>Components</h2>
          <p>Drag to place or click to add.</p>
          <div className="tools">
            {parts.map(({ type, Icon }) => (
              <button
                key={type}
                disabled={paused}
                draggable={!paused}
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/graph-part', type);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => {
                  const node = createNode(type, {
                    x: 50 + (nodes.length % 3) * 350,
                    y: 70 + Math.floor(nodes.length / 3) * 200,
                  });
                  window.dispatchEvent(
                    new CustomEvent('add-node', { detail: node }),
                  );
                  window.dispatchEvent(new Event('frame-design'));
                }}
              >
                <Icon size={17} className={'kind-' + type} />
                {type}
                <Plus size={14} />
              </button>
            ))}
          </div>
          <div className="templates">
            <h2>Templates</h2>
            <p>Preview with Copilot.</p>
            <button
              disabled={paused}
              onClick={() => template('Three-tier web app')}
            >
              <Workflow size={17} />
              Web application
            </button>
            <button
              disabled={paused}
              onClick={() => template('Online shop with live order tracking')}
            >
              <ShoppingBag size={17} />
              Online shop
            </button>
          </div>
          <div className="hint">
            <h2>Canvas tips</h2>
            <p>
              Connect a bottom port to a top port. Double-click a component to
              edit its code.
            </p>
          </div>
        </aside>
        <main className="surface">
          <DiagramCanvas canvasId={canvasId} />
          {!nodes.length && !paused && (
            <div className="empty">
              <h2>Start your diagram</h2>
              <p>Add a component or draft a design with Copilot.</p>
            </div>
          )}
          <div className="counter">
            {nodes.length} nodes · {edges.length} links
          </div>
          {message && (
            <button className="notice" onClick={() => setMessage('')}>
              {message} ×
            </button>
          )}
        </main>
      </div>
      <dialog
        className="bookmark-dialog"
        aria-label="Bookmark canvas"
        ref={dialog}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = input.current?.value.trim();
            if (!canvasId || !name) return;
            const next = [
              { id: canvasId, name },
              ...bookmarks().filter((b) => b.id !== canvasId),
            ];
            setMessage(
              next.length > 50
                ? 'Remove a bookmark first.'
                : saveBookmarks(next)
                  ? 'Saved to this browser.'
                  : 'Browser storage unavailable.',
            );
            dialog.current?.close();
          }}
        >
          <h2>Bookmark canvas</h2>
          <p>This link will be visible in this browser profile.</p>
          <input
            ref={input}
            required
            pattern={'.*\\S.*'}
            maxLength={64}
            aria-label="Bookmark name"
          />
          <button type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button className="action primary">Save bookmark</button>
        </form>
      </dialog>
    </div>
  );
}
