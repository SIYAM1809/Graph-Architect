'use client';
import { useRef, useState } from 'react';
import {
  PanelsTopLeft,
  CodeXml,
  Boxes,
  Database,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Unplug,
  ArrowRight,
} from 'lucide-react';
import ScrollStage from './ScrollStage';
import Link from 'next/link';
import { review } from '../utils/review';

import { services as parts, routes, sampleGraph } from '../utils/shop';
const icons = [PanelsTopLeft, CodeXml, Boxes, Database];
const positions = [
  [175, 175],
  [175, 465],
  [465, 175],
  [465, 465],
];
const { nodes, edges } = sampleGraph();

export default function Blueprint() {
  const [expanded, expand] = useState(false);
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
      block: 'start',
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
      <div ref={diagram} tabIndex={-1}>
        <ScrollStage>
          <div className="drawing" role="group" aria-label="Shop dependencies">
            <div
              className={'viewport' + (expanded ? ' expanded' : '')}
              onPointerMove={(e) => {
                if (paused || e.pointerType !== 'mouse') return;
                const rect = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty(
                  '--yaw',
                  ((e.clientX - rect.left) / rect.width - 0.5) * 10 + 'deg',
                );
                e.currentTarget.style.setProperty(
                  '--tilt',
                  ((e.clientY - rect.top) / rect.height - 0.5) * 8 + 'deg',
                );
              }}
              onPointerLeave={(e) => {
                e.currentTarget.style.removeProperty('--yaw');
                e.currentTarget.style.removeProperty('--tilt');
              }}
            >
              <div className="plane" aria-hidden>
                <svg viewBox="0 0 640 640" fill="none" className="traces">
                  <defs>
                    <pattern
                      id="pins"
                      width="32"
                      height="32"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M32 0H0V32"
                        stroke="var(--grid)"
                        strokeWidth="1"
                      />
                      <circle r="2" fill="var(--grid)" />
                    </pattern>
                  </defs>
                  <rect
                    x="-250"
                    y="-250"
                    width="1140"
                    height="1140"
                    fill="url(#pins)"
                  />
                  {positions.map(([x, y], i) => (
                    <g
                      key={i}
                      transform={`translate(${x} ${y}) scale(${x < 320 ? -1 : 1} ${y < 320 ? -1 : 1})`}
                      stroke="var(--etch)"
                      strokeWidth="1.4"
                    >
                      {[0, 1, 2, 3].map((j) => (
                        <g key={j} transform={`translate(${j * 10} ${j * 9})`}>
                          <path d="M-70 0V80L-40 110V155M0 -70H80L110 -40H155M40 30V78L75 113H137" />
                          <circle cx="-40" cy="155" r="3" />
                          <circle cx="155" cy="-40" r="3" />
                          <circle cx="137" cy="113" r="3" />
                        </g>
                      ))}
                    </g>
                  ))}
                  {routes.map(([a, b]) => {
                    const hot =
                      parts[b] === failed || affected.includes(parts[b]);
                    const start = positions[hot ? b : a],
                      end = positions[hot ? a : b];
                    const d = 'M' + start.join(' ') + 'L' + end.join(' ');
                    return (
                      <g
                        key={d}
                        stroke={hot ? 'var(--fault)' : 'var(--beam)'}
                        strokeLinecap="round"
                      >
                        <path d={d} strokeWidth="18" opacity=".12" />
                        <path d={d} strokeWidth="4" />
                        {(hot || parts[a] !== failed) && (
                          <path
                            d={d}
                            key={failed}
                            pathLength="100"
                            strokeDasharray="9 91"
                            strokeWidth="7"
                            className={
                              'packet' +
                              ((hot ? parts[b] !== failed : a !== 0)
                                ? ' delayed'
                                : '')
                            }
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
                {parts.map((id, i) => {
                  const Icon = icons[i];
                  return (
                    <div
                      key={id}
                      className={
                        'module m' +
                        i +
                        (failed === id
                          ? ' down'
                          : affected.includes(id)
                            ? ' warning'
                            : '')
                      }
                      style={{
                        left: positions[i][0] / 6.4 + '%',
                        top: positions[i][1] / 6.4 + '%',
                        animationDelay: i * 120 + 'ms',
                      }}
                    >
                      <div className="socket" />
                      <div className="wafer lower" />
                      <div className="wafer middle" />
                      <div className="wafer lid">
                        <Icon strokeWidth={1.65} />
                      </div>
                    </div>
                  );
                })}
              </div>
              {parts.map((id, i) => (
                <button
                  key={id}
                  className={
                    'part p' + i + (affected.includes(id) ? ' warning' : '')
                  }
                  aria-label={'Simulate ' + id + ' outage'}
                  aria-pressed={failed === id}
                  onClick={() => select(id)}
                >
                  <span>{id}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="switches">
            <button aria-pressed={expanded} onClick={() => expand(!expanded)}>
              <Layers size={15} />
              {expanded ? 'Assemble' : 'Explode'}
            </button>
            <button
              className="motion"
              aria-label={paused ? 'Resume animation' : 'Pause animation'}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          </div>
          <div className="readout" data-failed={!!failed}>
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
        </ScrollStage>
      </div>
      <div className="tour-intro wrap" id="walkthrough">
        <div className="mono">01 / Dependency review</div>
        <h2>
          One database.
          <br />
          <em>Three services at risk.</em>
        </h2>
        <p>
          Follow a purchase through the sample shop. Take the Orders database
          offline to see which services depend on it, then test the same design
          on your machine.
        </p>
      </div>
      <div className="walk wrap">
        <div>
          <span className="mono">A / Baseline</span>
          <h2>Follow a request</h2>
          <p>Storefront calls Checkout and Inventory. Both rely on Orders.</p>
          <button onClick={() => demonstrate('')}>
            Show normal flow <ArrowRight />
          </button>
        </div>
        <div>
          <span className="mono">B / Outage</span>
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
          <span className="mono">C / Prototype</span>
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
