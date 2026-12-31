import DiagramCanvas from '../../components/Canvas/DiagramCanvas';
import CanvasHeader from '../../components/Canvas/CanvasHeader';

export default function Demo() {
  return (
    <div className="w-full h-screen bg-[#020617] flex flex-col font-sans overflow-hidden">
      <CanvasHeader />
      <main className="min-h-0 flex-1 relative border-t border-slate-800">
        <DiagramCanvas />
      </main>
    </div>
  );
}
