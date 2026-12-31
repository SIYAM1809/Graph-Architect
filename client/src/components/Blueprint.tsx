'use client';
import { useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Unplug, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { review } from '../utils/review';

const parts = ['Storefront', 'Checkout', 'Inventory', 'Orders'];
const positions = [
  [320, 120],
  [130, 226],
  [510, 226],
  [320, 332],
];
const routes = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
];
const nodes = parts.map((id) => ({ id, data: { label: id } }));
const edges = routes.map(([source, target]) => ({
  source: parts[source],
  target: parts[target],
}));

function Machine({ index }: { index: number }) {
  return (
    <>
      <path d="M-81 12 0 -33 81 12 0 57Z" fill="url(#hatch)" stroke="none" />
      <path d="M-73 0v10L0 51l73-41V0" fill="var(--shade)" />
      <path d="M0 40v11l73-41V0" fill="currentColor" />
      <path d="M-73 0 0 -41 73 0 0 41Z" fill="white" />
      <g className="hardware">
        {index === 3 ? (
          [-12, -31, -50].map((y) => (
            <g key={y} transform={'translate(0 ' + y + ')'}>
              <path d="M-43 0v14a43 21 0 0 0 86 0V0" fill="currentColor" />
              <ellipse rx="43" ry="21" fill="var(--shade)" />
              <path d="M-36 14l7 5m5 2 7 2" stroke="white" strokeWidth="3" />
              <circle cx="24" cy="19" r="2" fill="white" stroke="none" />
            </g>
          ))
        ) : index === 0 ? (
          <g transform="matrix(1 .55 0 1 -47 -99)">
            <rect
              x="6"
              y="-4"
              width="94"
              height="73"
              rx="5"
              fill="currentColor"
            />
            <rect width="94" height="73" rx="5" fill="white" />
            <path d="M0 15H94M10 8h3m4 0h3m4 0h3" strokeWidth="3" />
            <path d="M10 24h74v20H10zm0 27h33v13H10z" fill="currentColor" />
            <path d="M50 54H82M50 61h20" strokeWidth="3" />
          </g>
        ) : (
          [0, -23, -46].map((y) => (
            <g key={y} transform={'translate(0 ' + y + ')'}>
              <path d="M-52 -13V4L0 33 52 4V-13" fill="var(--shade)" />
              <path d="M0 16V33L52 4V-13" fill="currentColor" />
              <path d="M-52 -13 0 -42 52 -13 0 16Z" fill="white" />
              <path d="M-44 0l17 9m4 2 5 3" strokeWidth="3" />
              <path d="M11 19l4 -2m6 -3 4 -2" stroke="white" strokeWidth="3" />
              {y === -46 && (
                <text
                  transform="matrix(1 .55 -1 .55 0 -7)"
                  textAnchor="middle"
                  fontSize="19"
                  fontWeight="700"
                  stroke="none"
                  fill="currentColor"
                >
                  {index === 1 ? 'API' : 'INV'}
                </text>
              )}
            </g>
          ))
        )}
      </g>
    </>
  );
}

export default function Blueprint() {
  const [failed, setFailed] = useState('');
  const [paused, setPaused] = useState(false);
  const result = review(nodes, edges, failed);
  const affected = parts.filter((id) =>
    result.affected.includes(result.names.get(id)!),
  );
  const diagram = useRef<HTMLDivElement>(null);
  function demonstrate(id: string) {
    setFailed(id);
    diagram.current?.focus({ preventScroll: true });
    diagram.current?.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  const select = (id: string) => setFailed(failed === id ? '' : id);
  return (
    <section
      className={'rig' + (paused ? ' still' : '')}
      aria-label="Interactive outage example"
    >
      <div
        className="drawing"
        ref={diagram}
        tabIndex={-1}
        role="group"
        aria-label="Shop dependencies"
      >
        <svg
          viewBox="0 0 640 438"
          width="100%"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        >
          <defs>
            <pattern
              id="hatch"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <path d="M0 5L5 0" stroke="#98aff7" strokeWidth="1" />
            </pattern>
          </defs>
          <g stroke="#b2c0df" strokeWidth="1" strokeDasharray="5 5">
            {positions.map(([x, y]) => (
              <path
                key={x + '-' + y}
                d={`M${x - 185} ${y - 103}l370 206m-370 0l370 -206`}
              />
            ))}
          </g>
          {routes.map(([a, b]) => {
            const [x, y] = positions[a],
              [u, v] = positions[b];
            const hot = parts[b] === failed || affected.includes(parts[b]);
            const d = hot ? `M${u} ${v}L${x} ${y}` : `M${x} ${y}L${u} ${v}`;
            const secondHop = hot ? parts[b] !== failed : a !== 0;
            return (
              <g key={d} stroke={hot ? '#d13a19' : '#294cf4'}>
                <path d={d} strokeWidth="9" opacity=".13" />
                <path d={d} strokeWidth="2" />
                {(hot || parts[a] !== failed) && (
                  <path
                    key={failed}
                    d={d}
                    pathLength="100"
                    className={secondHop ? 'packet delayed' : 'packet'}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray="5 95"
                  />
                )}
              </g>
            );
          })}
          {positions.map(([x, y], i) => (
            <g
              key={parts[i]}
              transform={`translate(${x} ${y})`}
              className={
                'unit ' +
                (parts[i] === failed
                  ? 'down'
                  : affected.includes(parts[i])
                    ? 'warning'
                    : '')
              }
            >
              {parts[i] === failed && (
                <path className="shock" d="M-76 5 0 -37 76 5 0 47Z" />
              )}
              <Machine index={i} />
            </g>
          ))}
        </svg>
        {parts.map((id, i) => (
          <button
            key={id}
            className={'part ' + (affected.includes(id) ? 'warning' : '')}
            aria-label={'Simulate ' + id + ' outage'}
            aria-pressed={failed === id}
            onClick={() => select(id)}
            style={{
              left: positions[i][0] / 6.4 + '%',
              top: positions[i][1] / 4.38 + '%',
            }}
          >
            <span>{id}</span>
          </button>
        ))}
        <button
          className="motion"
          aria-label={paused ? 'Resume animation' : 'Pause animation'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      </div>
      <div className="readout">
        <div aria-live="polite">
          <strong>
            {failed
              ? failed +
                ' offline · ' +
                affected.length +
                ' potentially affected'
              : 'Shop online · 4 services'}
          </strong>
          <p>
            {failed
              ? affected.join(', ') || 'No upstream callers'
              : 'Select any component to simulate an outage.'}
          </p>
        </div>
        <button onClick={() => setFailed(failed ? '' : 'Orders')}>
          {failed ? <RotateCcw size={16} /> : <Unplug size={16} />}
          {failed ? 'Restore' : 'Cut Orders'}
        </button>
      </div>
      <div className="walk" id="walkthrough">
        <div>
          <span className="mono">01 / Baseline</span>
          <h2>Follow a request</h2>
          <p>Storefront calls Checkout and Inventory. Both rely on Orders.</p>
          <button onClick={() => demonstrate('')}>
            Show normal flow <ArrowRight />
          </button>
        </div>
        <div>
          <span className="mono">02 / Outage</span>
          <h2>Take Orders offline</h2>
          <p>
            Watch the signal reverse. Two direct callers and one upstream
            service are at risk.
          </p>
          <button onClick={() => demonstrate('Orders')}>
            Run outage <ArrowRight />
          </button>
        </div>
        <div>
          <span className="mono">03 / Prototype</span>
          <h2>Run it locally</h2>
          <p>
            In the sample, choose Review impact → Build to download a Node.js
            and SQLite prototype.
          </p>
          <Link href="/demo">
            Open sample <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}
