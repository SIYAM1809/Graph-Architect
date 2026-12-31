'use client';
import { useState } from 'react';
import {
  Monitor,
  Database,
  Server,
  Braces,
  MousePointerClick,
  Activity,
} from 'lucide-react';
import { review } from '../utils/review';

const parts = [
  { id: 'Storefront', type: 'Client', icon: Monitor, x: 50, y: 16 },
  { id: 'Checkout', type: 'API', icon: Braces, x: 23, y: 50 },
  { id: 'Inventory', type: 'Server', icon: Server, x: 77, y: 50 },
  { id: 'Orders', type: 'Database', icon: Database, x: 50, y: 84 },
];
const edges = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
].map(([a, b]) => ({ source: parts[a].id, target: parts[b].id }));
export default function Blueprint() {
  const [failed, setFailed] = useState('Orders');
  const result = review(
    parts.map((p) => ({ id: p.id, data: { label: p.id } })),
    edges,
    failed,
  );
  const affected = parts
    .filter((p, i) => result.affected.includes(result.names.get(parts[i].id)!))
    .map((p) => p.id);
  return (
    <section className="blueprint" aria-label="Interactive outage example">
      <header>
        <span className="flex items-center gap-2">
          <Activity size={17} />
          Failure impact
        </span>
        <span className="mono">SHOP / 04 NODES</span>
      </header>
      <div className="paper">
        <svg
          aria-hidden
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {[
            'M50 16V29Q50 33 46 33H27Q23 33 23 37V50',
            'M50 16V29Q50 33 54 33H73Q77 33 77 37V50',
            'M23 50V63Q23 67 27 67H46Q50 67 50 71V84',
            'M77 50V63Q77 67 73 67H54Q50 67 50 71V84',
          ].map((d, i) => {
            const hot =
              edges[i].target === failed || affected.includes(edges[i].target);
            return (
              <g key={d} fill="none">
                <path
                  d={d}
                  stroke={hot ? '#9bb2ff' : '#c8d1de'}
                  strokeWidth=".45"
                />
                {hot && (
                  <path
                    d={d}
                    stroke="#314ef5"
                    strokeWidth=".56"
                    strokeDasharray="2.4 4.2"
                    className="signal"
                  />
                )}
              </g>
            );
          })}
        </svg>
        {parts.map(({ id, type, icon: Icon, x, y }) => (
          <button
            key={id}
            aria-pressed={failed === id}
            onClick={() => setFailed(id)}
            style={{ left: x + '%', top: y + '%' }}
            className={affected.includes(id) ? 'affected' : ''}
          >
            <Icon size={21} />
            <span>
              <small>{type}</small>
              {id}
            </span>
          </button>
        ))}
      </div>
      <div className="impact" aria-live="polite">
        <MousePointerClick size={19} />
        <div>
          <strong>
            {failed} offline · {affected.length} potentially affected
          </strong>
          <p>{affected.join(', ') || 'No upstream callers in this diagram'}</p>
        </div>
      </div>
    </section>
  );
}
