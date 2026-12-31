'use client';
import { useInView } from 'framer-motion';
import { useRef, useState } from 'react';
import { ArrowRight, Sparkles, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { starter } from '../utils/plan';

const examples = [
  'Design a checkout for an online shop',
  'Build a three-tier web app',
];
export default function Proposal() {
  const panel = useRef<HTMLDivElement>(null);
  const visible = useInView(panel, { once: true, amount: 0.25 });
  const [choice, setChoice] = useState(0);
  const [run, replay] = useState(0);
  const plan = starter(examples[choice], { nodes: [], edges: [] })!;
  return (
    <section id="copilot" className="proposal" aria-label="Copilot example">
      <div>
        <div className="mono flex items-center gap-2">
          <Sparkles size={16} />
          Architecture Copilot
        </div>
        <h2>Start with a sentence.</h2>
        <p>
          Compare two offline drafts here. In the editor, choose a template or
          ask a configured model for a custom design. Review every connection
          before adding it.
        </p>
        <div className="flex gap-2">
          {['Online shop', 'Web app'].map((name, i) => (
            <button
              key={name}
              aria-pressed={choice === i}
              onClick={() => setChoice(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <Link href="/demo">
          Try Copilot in the sample <ArrowRight size={16} />
        </Link>
      </div>
      <div
        ref={panel}
        className={visible ? 'terminal visible-plan' : 'terminal'}
      >
        <div className="flex justify-between items-center">
          <span className="mono">Offline template</span>
          <button aria-label="Replay proposal" onClick={() => replay(run + 1)}>
            <RotateCcw size={15} />
          </button>
        </div>
        <div key={choice + '-' + run} className="sequence">
          <strong>{examples[choice]}</strong>
          <ul>
            {plan.components.map(({ name, technology }, i) => (
              <li key={name} style={{ animationDelay: 300 + i * 240 + 'ms' }}>
                {name}
                <small>{technology}</small>
              </li>
            ))}
          </ul>
          <p
            style={{
              animationDelay: 400 + plan.components.length * 240 + 'ms',
            }}
          >
            <b>{plan.links.length} connections</b> · {plan.risk}
          </p>
        </div>
      </div>
    </section>
  );
}
