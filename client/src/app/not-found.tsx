import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
export default function NotFound() {
  return (
    <div className="site manual">
      <Navbar />
      <main className="wrap missing">
        <div className="mono">404 / Missing page</div>
        <h1>This link goes nowhere.</h1>
        <p>Check the address or open a project from your workspace.</p>
        <div className="flex flex-wrap gap-3">
          <Link className="action primary" href="/">
            Back home
          </Link>
          <Link className="action" href="/workspace">
            Workspace
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
