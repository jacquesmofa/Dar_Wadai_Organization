import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n';
import Icon from './Icon';

export type Shot = { src: string; alt: string };

/** Full-screen photo viewer: swipe, arrow keys, Escape, counter and caption. */
export default function Lightbox({ shots, index, onClose, onIndex }: { shots: Shot[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const { t, isRtl } = useLang();
  const shot = shots[index];
  const startX = useRef<number | null>(null);
  const [dx, setDx] = useState(0);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const go = (d: number) => onIndex((index + d + shots.length) % shots.length);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    document.documentElement.classList.add('overflow-hidden');
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(isRtl ? -1 : 1);
      if (e.key === 'ArrowLeft') go(isRtl ? 1 : -1);
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); document.documentElement.classList.remove('overflow-hidden'); prev?.focus(); };
  }); // re-bind with the current index

  // Preload neighbours so swiping feels instant
  useEffect(() => {
    [1, -1].forEach((d) => { const s = shots[(index + d + shots.length) % shots.length]; if (s) { const i = new Image(); i.src = s.src; } });
  }, [index, shots]);

  if (!shot) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={shot.alt} className="fixed inset-0 z-[80] flex flex-col bg-[#060f1a]/95 text-white backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <p className="text-sm tabular-nums text-white/70">{t('ui.photo')} {index + 1} {t('ui.of')} {shots.length}</p>
        <button ref={closeBtn} type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label={t('ui.close')}><Icon name="close" /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16"
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
        onTouchMove={(e) => { if (startX.current != null) setDx(e.touches[0].clientX - startX.current); }}
        onTouchEnd={() => { if (Math.abs(dx) > 50) go((dx < 0) !== isRtl ? 1 : -1); startX.current = null; setDx(0); }}>
        <img key={shot.src} src={shot.src} alt={shot.alt} className="max-h-full max-w-full select-none rounded-lg object-contain shadow-2xl"
          style={{ transform: `translateX(${dx}px)`, transition: dx ? 'none' : 'transform .25s ease-out' }} draggable={false} />
        <button type="button" onClick={() => go(-1)} className="absolute start-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/25 sm:grid" aria-label={t('ui.prev')}><Icon name="left" className="flip" /></button>
        <button type="button" onClick={() => go(1)} className="absolute end-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/25 sm:grid" aria-label={t('ui.next')}><Icon name="right" className="flip" /></button>
      </div>
      <p className="px-6 pb-3 pt-3 text-center text-[.95rem] text-white/85">{shot.alt}</p>
      <div className="flex justify-center gap-1.5 overflow-x-auto px-4 pb-5">
        {shots.map((s, i) => Math.abs(i - index) > 12 ? null : (
          <button key={s.src} type="button" onClick={() => onIndex(i)} aria-label={`${t('ui.photo')} ${i + 1}`} aria-current={i === index}
            className={`h-12 w-12 shrink-0 overflow-hidden rounded-md ring-2 transition ${i === index ? 'ring-white' : 'ring-transparent opacity-50 hover:opacity-90'}`}>
            <img src={s.src.replace(/\.webp$/, '-sm.webp')} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
