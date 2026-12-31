export default function Footer() {
  const repo = 'https://github.com/SIYAM1809/Graph-Architect';
  return (
    <footer className="relative flex flex-wrap justify-center gap-6 border-t border-slate-800 py-9 text-sm text-slate-400">
      <strong className="text-slate-200">Graph Architect</strong>
      <a href={repo + '#readme'}>Guide</a>
      <a href={repo + '/issues'}>Report a problem</a>
      <a href={repo}>Source code</a>
    </footer>
  );
}
