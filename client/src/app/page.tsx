import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Proposal from '../components/Proposal';
import Blueprint from '../components/Blueprint';
import Handoff from '../components/Handoff';

const questions = [
  [
    'Do I need an account or an AI key?',
    'The shop, editor sample, offline templates and prototype download work without either. The sample resets when you reload, so export any changes you want to keep.',
  ],
  [
    'What does an outage tell me?',
    'The review traces connections back to callers and counts each service once. It cannot predict downtime, retries or failover. Use the paths to decide what to test.',
  ],
  [
    'Can I work with a team?',
    'On a connected workspace, sign in to create a private project and invite editors or viewers. Owners can review version history. The public sample is single-user.',
  ],
  [
    'Does my diagram go to a model?',
    'Offline templates run in the browser. Local mode uses your Ollama instance. Optional cloud fallback can send your prompt, component names, links and proposal to a configured provider.',
  ],
  [
    'Can I deploy the generated code?',
    'The ZIP is a local starting point for testing dependencies and SQLite reads and writes. Add your own business rules, authentication and deployment configuration before considering a public release.',
  ],
];
export default function Home() {
  return (
    <div className="site landing">
      <Navbar />
      <main>
        <Blueprint />
        <div className="wrap tour-content">
          <Proposal />
          <Handoff />
          <section id="faq" className="questions">
            <div>
              <div className="mono">04 / FAQ</div>
              <h2>
                Before you <em>build.</em>
              </h2>
              <Link href="/guide">Read the guide ↗</Link>
            </div>
            <div>
              {questions.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>
          <section className="closing">
            <h2>
              What breaks <em>first?</em>
            </h2>
            <p>
              Open the shop and choose Review impact. Try taking Inventory
              offline instead of Orders.
            </p>
            <Link href="/demo" className="action primary">
              Explore the sample <ArrowUpRight size={18} />
            </Link>
            <small>No sign-in or API key required</small>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
