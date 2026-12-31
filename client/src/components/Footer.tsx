import Link from 'next/link';
import { Brand } from './Navbar';
export default function Footer() {
  const repo = 'https://github.com/SIYAM1809/Graph-Architect';
  return (
    <footer className="site-end wrap">
      <div>
        <Brand />
        <p>Collaborative system design</p>
      </div>
      <div>
        <strong>Product</strong>
        <Link href="/demo">Try the sample</Link>
        <Link href="/workspace">Workspace</Link>
        <Link href="/#prototype">Prototype ZIP</Link>
      </div>
      <div>
        <strong>Learn</strong>
        <Link href="/guide">Getting started</Link>
        <Link href="/guide#data">Data & AI</Link>
        <Link href="/#faq">FAQ</Link>
      </div>
      <div>
        <strong>Support</strong>
        <Link href="/guide#help">Troubleshooting</Link>
        <a href={repo + '/issues'}>Report an issue ↗</a>
        <a href={repo}>GitHub ↗</a>
      </div>
    </footer>
  );
}
