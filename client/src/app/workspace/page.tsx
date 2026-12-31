'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Plus, Layers, BookmarkMinus } from 'lucide-react';
import Navbar from '../../components/Navbar';
import {
  bookmarks,
  saveBookmarks,
  canvasPath,
  type Bookmark,
} from '../../utils/workspaces';
export default function Workspace() {
  const router = useRouter();
  const [items, setItems] = useState<Bookmark[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    const load = () => setItems(bookmarks());
    window.addEventListener('storage', load);
    window.addEventListener('pageshow', load);
    const timer = setTimeout(load, 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage', load);
      window.removeEventListener('pageshow', load);
    };
  }, []);
  return (
    <div className="site">
      <Navbar />
      <main className="wrap library">
        <p className="mono eyebrow">This browser</p>
        <h1>Workspace</h1>
        <p>
          Save canvas links here using Bookmark in the editor. Anyone with a
          link can edit that canvas.
        </p>
        <div className="flex flex-wrap gap-3 my-7">
          <button
            className="action primary"
            onClick={() => router.push('/canvas/' + crypto.randomUUID())}
          >
            <Plus size={17} />
            New canvas
          </button>
          <Link href="/demo" className="action">
            Open sample <ArrowUpRight size={15} />
          </Link>
        </div>
        <form
          className="flex gap-2 flex-wrap mb-12"
          onSubmit={(e) => {
            e.preventDefault();
            const path = canvasPath(
              String(new FormData(e.currentTarget).get('link')),
              location.origin,
            );
            if (path) {
              router.push(path);
              return;
            }
            setError('Use a canvas link from this Graph Architect instance.');
          }}
        >
          <input
            required
            className="action min-w-0 max-w-full w-96"
            name="link"
            placeholder="Paste a shared canvas link"
            aria-label="Canvas link"
          />
          <button className="action">Join canvas</button>
        </form>
        {error && <p role="alert">{error}</p>}
        <h2 className="font-semibold text-xl mb-4">
          Bookmarks · {items.length}
        </h2>
        {items.length === 0 && <p>No links saved yet.</p>}
        {items.map((b) => (
          <div className="bookmark" key={b.id}>
            <Link
              className="flex gap-3 min-w-0 items-center"
              href={'/canvas/' + b.id}
            >
              <Layers size={20} />
              <span className="truncate">{b.name}</span>
            </Link>
            <button
              aria-label={'Remove bookmark ' + b.name}
              onClick={() => {
                const next = bookmarks().filter((x) => x.id !== b.id);
                if (saveBookmarks(next)) setItems(next);
                else setError('Storage unavailable.');
              }}
            >
              <BookmarkMinus size={19} />
            </button>
          </div>
        ))}
      </main>
    </div>
  );
}
