import { useEffect, useRef, useState } from 'react';
import Photo from './Photo';

export type Slide = { image: string; alt: string };

/**
 * Full-bleed hero slideshow: crossfade + slow zoom, pauses on hover and when the tab is hidden,
 * swipe on touch, no autoplay for reduced-motion users. The first photo is loaded first; the next one is preloaded.
 */
export function useSlides(count: number, ms = 5500) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [motion, setMotion] = useState(true);
  useEffect(() => { setMotion(!window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  useEffect(() => {
    if (!motion || paused || count < 2) return;
    const id = setTimeout(() => { if (!document.hidden) setI((x) => (x + 1) % count); }, ms);
    return () => clearTimeout(id);
  }, [i, paused, motion, count, ms]);
  return { i, setI, paused, setPaused, motion, go: (d: number) => setI((x) => (x + d + count) % count) };
}

export default function Slideshow({ slides, index, className = '', onSwipe }: { slides: Slide[]; index: number; className?: string; onSwipe?: (d: number) => void }) {
  const start = useRef<number | null>(null);
  const [ready, setReady] = useState<Set<number>>(new Set([0]));
  // Mount the current and next slide images (keeps the first paint light)
  useEffect(() => { setReady((r) => new Set([...r, index, (index + 1) % slides.length])); }, [index, slides.length]);
  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`}
      onTouchStart={(e) => { start.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (start.current == null) return; const dx = e.changedTouches[0].clientX - start.current; if (Math.abs(dx) > 50) onSwipe?.(dx < 0 ? 1 : -1); start.current = null; }}>
      {slides.map((s, k) => (
        <div key={s.image} className={`slide ${k === index ? 'on' : ''}`} aria-hidden={k !== index}>
          {ready.has(k) && <Photo src={s.image} alt={k === index ? s.alt : ''} priority={k === 0} sizes="(orientation: portrait) 170vh, 100vw" className="h-full w-full object-cover" />}
        </div>
      ))}
    </div>
  );
}
