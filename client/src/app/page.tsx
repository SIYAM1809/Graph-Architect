import Link from 'next/link';
import { ArrowRight, Layers } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Blueprint from '../components/Blueprint';

export default function Home() {
  return (
    <div className="site">
      <Navbar />
      <main className="wrap hero">
        <div className="pitch">
          <div className="mono eyebrow">
            <span /> Collaborative system design
          </div>
          <h1>
            Design systems.
            <br />
            <em>See what breaks.</em>
          </h1>
          <p>
            Map dependencies with your team, simulate an outage and turn the
            diagram into a working prototype.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link className="action primary" href="/demo">
              Try the sample <ArrowRight size={18} />
            </Link>
            <Link className="action" href="/workspace">
              <Layers size={17} /> New project
            </Link>
          </div>
          <small>Explore the sample without an account or API key.</small>
        </div>
        <Blueprint />
      </main>
      <Footer />
    </div>
  );
}
