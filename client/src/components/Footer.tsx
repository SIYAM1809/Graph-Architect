import { Brand } from './Navbar';
export default function Footer() {
  const repo = 'https://github.com/SIYAM1809/Graph-Architect';
  return (
    <footer className="site-nav wrap">
      <Brand />
      <div className="flex gap-4">
        <a href={repo + '/issues'}>Feedback</a>
        <a href={repo}>GitHub</a>
      </div>
    </footer>
  );
}
