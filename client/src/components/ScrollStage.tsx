'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

function Dial() {
  return (
    <svg
      className="dial"
      viewBox="-500 -500 1000 1000"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      <circle r="462" strokeDasharray="1 6" />
      <circle r="393" opacity=".38" />
      <circle r="335" strokeDasharray="4 12" opacity=".65" />
      {Array.from({ length: 120 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 3 + ')'}
          d={i % 10 ? 'M0 438v6' : 'M0 427v17'}
        />
      ))}
      {[0, 90, 180, 270].map((angle) => (
        <g key={angle} transform={'rotate(' + angle + ')'}>
          <path d="M0 405V381m-12 12h24" />
          <circle cy="462" r="3" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

export default function ScrollStage({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = track.current!,
      front = scene.current!,
      back = copy.current!;
    const media = matchMedia(
      '(prefers-reduced-motion: reduce), (max-height: 540px)',
    );
    // Use the actual sticky travel so scrolling back or restoring a tab reverses the same transition.
    let frame = 0;
    let previous = -1;
    let lastFade = -1;
    function paint() {
      frame = 0;
      const distance = root.offsetHeight - front.offsetHeight;
      const fraction = media.matches
        ? 0
        : Math.min(
            1,
            Math.max(
              0,
              (-root.getBoundingClientRect().top / Math.max(1, distance)) *
                1.32,
            ),
          );
      // Let the diagram settle into a still watermark as the reading sections enter.
      const fade = media.matches
        ? 0
        : Math.min(
            1,
            Math.max(
              0,
              (-root.getBoundingClientRect().top - distance) /
                front.offsetHeight,
            ),
          );
      if (fade !== lastFade) {
        front.style.setProperty('--fade', String(fade));
        lastFade = fade;
      }
      const progress = fraction * fraction * (3 - 2 * fraction);
      if (
        progress === previous &&
        back.inert === (!media.matches && progress < 0.48)
      )
        return;
      previous = progress;
      root.style.setProperty('--depth', String(progress));
      const leavingScene = front.contains(document.activeElement);
      const leavingCopy = back.contains(document.activeElement);
      front.inert = progress >= 0.48;
      back.inert = !media.matches && progress < 0.48;
      if (front.inert && leavingScene) back.focus({ preventScroll: true });
      if (back.inert && leavingCopy) front.focus({ preventScroll: true });
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    media.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      media.removeEventListener('change', schedule);
    };
  }, []);
  function reveal(showText: boolean) {
    const root = track.current!;
    const distance = root.offsetHeight - scene.current!.offsetHeight;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = window.scrollY + root.getBoundingClientRect().top;
    const offset = showText
      ? getComputedStyle(scene.current!).position === 'fixed'
        ? distance * 0.82
        : scene.current!.offsetHeight
      : 0;
    window.scrollTo({
      top: top + offset,
      behavior: reduced ? 'instant' : 'smooth',
    });
  }
  return (
    <div className="track" ref={track}>
      <div className="machine" ref={scene} tabIndex={-1}>
        <div className="field" aria-hidden>
          <Dial />
        </div>
        <div className="figure-index mono">
          <b>Fig. 01</b> / Shop architecture
        </div>
        {children}
        <button className="scroll-cue" onClick={() => reveal(true)}>
          Scroll to explore <ArrowDown size={18} />
        </button>
      </div>
      <div className="stage">
        <div className="pitch" ref={copy} tabIndex={-1}>
          <div className="mono">Collaborative system design</div>
          <h1>
            Design systems.
            <br />
            <em>
              See what breaks.
              <span className="trace" aria-hidden="true" />
            </em>
          </h1>
          <p>
            Map dependencies with your team, simulate an outage and turn your
            diagram into a working prototype.
          </p>
          <div className="pitch-links">
            <Link className="action primary" href="/design">
              Describe your idea <ArrowUpRight size={19} />
            </Link>
            <Link className="action" href="/demo">
              Try the sample
            </Link>
          </div>
          <button className="scroll-cue" onClick={() => reveal(false)}>
            <ArrowUp size={16} />
            Back to simulation
          </button>
        </div>
      </div>
    </div>
  );
}
