'use client';
import Link from 'next/link';
import { useRef } from 'react';
import { Menu, X } from 'lucide-react';
export default function Explore() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="open-menu"
        aria-label="Explore"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu size={17} />
        <span>Explore</span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Site navigation"
        className="directory"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="mono">Explore Graph Architect</span>
            <button
              aria-label="Close menu"
              onClick={() => dialog.current?.close()}
            >
              <X size={18} />
            </button>
          </div>
          {Object.entries({
            '/': 'Simulation',
            '/#walkthrough': 'Dependency review',
            '/#copilot': 'Architecture Copilot',
            '/#prototype': 'Budget & prototype',
            '/#faq': 'Questions',
            '/guide': 'Guide & support',
            '/demo': 'Try the sample',
            '/workspace': 'Workspace',
          }).map(([href, name]) => (
            <Link
              href={href}
              key={name}
              onClick={() => dialog.current?.close()}
            >
              {name}
              <span>↗</span>
            </Link>
          ))}
        </div>
      </dialog>
    </>
  );
}
