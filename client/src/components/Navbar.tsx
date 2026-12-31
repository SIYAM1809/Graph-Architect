import Explore from './Explore';
import ThemeSwitch from './ThemeSwitch';
import Link from 'next/link';
import { ArrowUpRight, LayoutGrid } from 'lucide-react';
export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Graph Architect home">
      <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden>
        <rect width="40" height="40" rx="11" fill="#314ef5" />
        <path
          d="M8 15 20 8l12 7-12 7zM8 22l12 7 12-7"
          stroke="white"
          strokeWidth="3.3"
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      Graph Architect
    </Link>
  );
}
export default function Navbar() {
  return (
    <nav className="site-nav wrap">
      <Brand />
      <div className="flex gap-6 items-center">
        <Link className="quick-demo" href="/design">
          Start designing <ArrowUpRight size={15} />
        </Link>
        <Explore />
        <ThemeSwitch />
        <Link href="/workspace" aria-label="Workspace" className="action">
          <LayoutGrid size={16} /> <span>Workspace</span>
        </Link>
      </div>
    </nav>
  );
}
