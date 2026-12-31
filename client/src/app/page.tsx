'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Blocks, Download, Users, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Blueprint from '../components/Blueprint';

export default function Home() {
  const router = useRouter();
  return (
    <div className="site">
      <Navbar />
      <main>
        <div className="wrap hero">
          <div>
            <div className="mono eyebrow">
              <span /> Collaborative architecture editor
            </div>
            <h1>
              Design systems.
              <br />
              <em>See what breaks.</em>
            </h1>
            <p>
              Map services with your team and trace the impact of a failure
              before you ship. Select a component in the sample to try it.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className="action primary" href="/demo">
                Try sample design <ArrowRight size={18} />
              </Link>
              <button
                className="action"
                onClick={() => router.push('/canvas/' + crypto.randomUUID())}
              >
                Start new canvas
              </button>
            </div>
            <small>
              Anyone with a shared canvas link can view and edit it.
            </small>
          </div>
          <Blueprint />
        </div>
        <div className="wrap benefits">
          {[
            [
              Blocks,
              'Map dependencies',
              'Connect services and attach code to each component.',
            ],
            [
              Sparkles,
              'Draft with Copilot',
              'Describe a change and review the proposal before adding it.',
            ],
            [
              Users,
              'Work together',
              'Open a shared link to edit the same design in real time.',
            ],
            [
              Download,
              'Hand off the design',
              'Export the graph, code snippets and review in one ZIP.',
            ],
          ].map(([Icon, name, text]) => (
            <article key={String(name)}>
              <Icon size={22} />
              <h2>{String(name)}</h2>
              <p>{String(text)}</p>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
