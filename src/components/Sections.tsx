import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { sections, pageKey, type Section } from '../lib/content';
import { edit } from '../editor/flag';
import Photo from './Photo';
import Icon from './Icon';
import Lightbox from './Lightbox';

/**
 * Sections added with the visual editor (text, text + photo, photo gallery, cards, call to action).
 * They appear at the end of the page they were added to, in the site's design, in every language.
 * Text lives in the language files under sections.<id>, so the robot translates it like everything else.
 */
export default function Sections({ path }: { path: string }) {
  const key = pageKey(path);
  const list = sections[key] ?? [];
  if (!list.length && !edit.active) return null;
  return (
    <div className="pb-6">
      {list.map((s, i) => <div key={s.id} data-section={s.id}><One s={s} page={key} index={i} count={list.length} /></div>)}
      {edit.active && (
        <div className="wrap py-8">
          <button type="button" data-editor-ui onClick={() => edit.onAddSection?.(key)}
            className="flex w-full items-center justify-center gap-2 rounded-[1.5rem] border-2 border-dashed border-lagoon-deep/40 bg-lagoon-soft/50 py-6 font-bold text-lagoon-deep transition-colors hover:border-lagoon-deep hover:bg-lagoon-soft">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-lagoon-deep text-xl text-white">+</span> Add a section to this page
          </button>
        </div>
      )}
    </div>
  );
}

function Tools({ page, index, count, s }: { page: string; index: number; count: number; s: Section }) {
  if (!edit.active) return null;
  const b = 'grid h-9 min-w-9 place-items-center rounded-full bg-white px-3 text-sm font-bold text-ink shadow ring-1 ring-line hover:bg-lagoon-soft disabled:opacity-40';
  return (
    <div data-editor-ui className="absolute end-4 top-4 z-20 flex flex-wrap gap-1.5">
      {(s.type === 'gallery') && <button type="button" className={b} onClick={() => edit.onSection?.(page, index, 'photos')}>+ Photos</button>}
      {(s.type === 'cta') && <button type="button" className={b} onClick={() => edit.onSection?.(page, index, 'link')}>Button link</button>}
      <button type="button" className={b} disabled={index === 0} onClick={() => edit.onSection?.(page, index, 'up')} aria-label="Move up">↑</button>
      <button type="button" className={b} disabled={index === count - 1} onClick={() => edit.onSection?.(page, index, 'down')} aria-label="Move down">↓</button>
      <button type="button" className={`${b} text-[#b3261e]`} onClick={() => edit.onSection?.(page, index, 'remove')}>Remove</button>
    </div>
  );
}

function One({ s, page, index, count }: { s: Section; page: string; index: number; count: number }) {
  const { t, tv, to } = useLang();
  const k = `sections.${s.id}`;
  const h = t(`${k}.h`);
  const paras = (tv<string[]>(`${k}.p`) ?? []).filter(Boolean);
  const [open, setOpen] = useState<number | null>(null);
  const outline = edit.active ? 'outline-dashed outline-2 outline-offset-4 outline-lagoon-deep/30' : '';

  if (s.type === 'cta') {
    const href = s.href || '/contact';
    const ext = /^https?:/.test(href);
    return (
      <section className={`wrap relative py-10 ${outline}`}>
        <Tools page={page} index={index} count={count} s={s} />
        <div className="court ring-1 ring-sand relative rounded-[2rem] px-7 py-12 sm:px-12">
          <div className="max-w-3xl">
            {h && <h2 className="text-3xl sm:text-4xl">{h}</h2>}
            {paras.map((p, i) => <p key={i} className="mt-4 text-lg text-muted">{p}</p>)}
            {ext
              ? <a href={href} target="_blank" rel="noopener" className="btn btn-gold mt-8">{t(`${k}.btn`)}<Icon name="arrowUp" className="flip h-4 w-4" /></a>
              : <Link to={to(href)} className="btn btn-gold mt-8">{t(`${k}.btn`)}<Icon name="arrow" className="flip h-4 w-4" /></Link>}
          </div>
        </div>
      </section>
    );
  }

  if (s.type === 'gallery') {
    const photos = s.photos ?? [];
    return (
      <section className={`wrap relative py-14 ${outline}`}>
        <Tools page={page} index={index} count={count} s={s} />
        {h && <h2 className="text-3xl sm:text-4xl">{h}</h2>}
        {paras.map((p, i) => <p key={i} className="mt-3 max-w-2xl text-lg text-muted">{p}</p>)}
        <div className="columns-gallery mt-8">
          {photos.map((src, i) => (
            <button key={src + i} type="button" onClick={() => !edit.active && setOpen(i)} className="mb-3 block w-full overflow-hidden rounded-2xl break-inside-avoid">
              <Photo src={src} alt={h || ''} sizes="(min-width:1024px) 25vw, 50vw" className="w-full transition-transform duration-700 hover:scale-105" />
            </button>
          ))}
        </div>
        {open !== null && <Lightbox shots={photos.map((src) => ({ src, alt: h }))} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />}
      </section>
    );
  }

  if (s.type === 'list') {
    const items = tv<{ t: string; d?: string }[]>(`${k}.items`) ?? [];
    return (
      <section className={`wrap relative py-14 ${outline}`}>
        <Tools page={page} index={index} count={count} s={s} />
        {h && <h2 className="text-3xl sm:text-4xl">{h}</h2>}
        {paras.map((p, i) => <p key={i} className="mt-3 max-w-2xl text-lg text-muted">{p}</p>)}
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <li key={i} className="rounded-[1.75rem] bg-white ring-1 ring-sand p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[image:var(--grad-brand)] font-bold text-ink">{i + 1}</span>
              <p className="mt-4 text-lg font-bold">{it.t}</p>
              {it.d && <p className="mt-2 text-muted">{it.d}</p>}
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (s.type === 'split') {
    return (
      <section className={`wrap relative grid items-center gap-10 py-14 lg:grid-cols-2 ${outline}`}>
        <Tools page={page} index={index} count={count} s={s} />
        <div className={s.flip ? 'lg:order-2' : ''}>
          {s.image && <div className="halo"><Photo src={s.image} alt={h || ''} sizes="(min-width:1024px) 45vw, 100vw" className="aspect-[4/3] w-full rounded-[2rem] object-cover" /></div>}
        </div>
        <div>
          {h && <h2 className="text-3xl sm:text-4xl">{h}</h2>}
          <div className="prose-w mt-5 text-lg text-muted">{paras.map((p, i) => <p key={i}>{p}</p>)}</div>
        </div>
      </section>
    );
  }

  // text
  return (
    <section className={`wrap relative py-14 ${outline}`}>
      <Tools page={page} index={index} count={count} s={s} />
      <div className="max-w-3xl">
        {h && <h2 className="text-3xl sm:text-4xl">{h}</h2>}
        <div className="prose-w mt-5 text-lg text-muted">{paras.map((p, i) => <p key={i}>{p}</p>)}</div>
      </div>
    </section>
  );
}
