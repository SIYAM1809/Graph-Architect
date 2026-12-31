import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Proposal from '../components/Proposal';
import Blueprint from '../components/Blueprint';

export default function Home() {
  return (
    <div className="site landing">
      <Navbar />
      <main>
        <Blueprint />
        <div className="wrap">
          <Proposal />
        </div>
      </main>
      <Footer />
    </div>
  );
}
