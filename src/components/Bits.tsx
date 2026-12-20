import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { pageFor, titleOf, descOf, site } from '../lib/content';
import Photo from './Photo';
import { edit } from '../editor/flag';
import Icon from './Icon';
import { Hills } from './Chrome';

/** Thin leaf-to-river line at the top of the screen showing how far down the page you are. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const set = () => { raf = 0; const h = document.documentElement.scrollHeight - innerHeight; ref.current?.style.setProperty('--p', String(h > 0 ? Math.min(1, scrollY / h) : 0)); };
    const on = () => { if (!raf) raf = requestAnimationFrame(set); };
    set(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} aria-hidden className="progress" />;
}

/** A number that counts up when it scrolls into view (shows the final number at once for reduced motion / no JS). */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1600;
      const step = (now: number) => { const k = Math.min(1, (now - t0) / dur); el.textContent = format(Math.round(value * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref}>{format(value)}</span>;
}

export function useReveal() {
  // Watches the whole page, including content that appears later (new page, new language, opened tabs),
  // so nothing can stay invisible.
  useEffect(() => {
    document.documentElement.classList.add('js');
    const show = (e: Element) => e.classList.add('is-in');
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-reveal]').forEach(show);
      return;
    }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    const scan = (root: ParentNode) => root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)').forEach((e) => io.observe(e));
    scan(document);
    const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
      if (!(n instanceof HTMLElement)) return;
      if (n.matches('[data-reveal]:not(.is-in)')) io.observe(n);
      scan(n);
    })));
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
}

/** Language, direction, title and description follow every page change. */
export function HeadSync() {
  const { lang, dir, base, t, info } = useLang();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const p = pageFor(base);
    document.documentElement.lang = info.locale;
    document.documentElement.dir = dir;
    document.title = titleOf(t, p);
    document.querySelector('meta[name="description"]')?.setAttribute('content', descOf(t, p));
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export function PageHero({ kicker, title, lead, image, crumbs, children }: { kicker?: string; title: string; lead?: string; image?: string; crumbs?: { to: string; label: string }[]; children?: React.ReactNode }) {
  const { t, to } = useLang();
  return (
    <section className="on-dark aurora text-white">
      {image && <Photo src={image} alt="" priority sizes="(orientation: portrait) 150vh, 100vw" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
      {image && <div className="hero-shade absolute inset-0 -z-10" />}
      {edit.active && image && (
        <button type="button" data-editor-ui onClick={(e) => edit.onPhoto?.(image, e.currentTarget)} className="keep-dark absolute end-4 top-4 z-10 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-lg ring-1 ring-line hover:bg-lagoon-soft">⟳ Change header photo</button>
      )}
      {!image && <div aria-hidden className="contours-light absolute inset-0 -z-10" />}
      <div className="wrap relative pb-4 pt-10 lg:pt-16">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="glass mb-8 flex w-fit max-w-full flex-wrap items-center gap-2 rounded-full px-4 py-1.5 text-sm text-white/75">
            <Link to={to('/')} className="hover:text-white">{t('nav.home')}</Link>
            {crumbs.map((c) => <span key={c.to} className="flex items-center gap-2"><Icon name="right" className="flip h-3.5 w-3.5 text-lagoon" /><Link to={c.to} className="hover:text-white">{c.label}</Link></span>)}
          </nav>
        )}
        {kicker && <p className="kicker">{kicker}</p>}
        <h1 className="mt-4 max-w-4xl text-4xl drop-shadow-[0_2px_24px_rgb(0_0_0/.25)] sm:text-5xl lg:text-[4.1rem]">{title}</h1>
        {lead && <p className={`mt-5 max-w-2xl text-lg text-white/85 ${image ? 'hero-lead' : ''}`}>{lead}</p>}
        {children}
      </div>
      <Hills tone="paper" className="relative mt-8" />
    </section>
  );
}

export function SwipeRow({ children, label, itemWidth = 'min(78vw, 20rem)' }: { children: React.ReactNode; label: string; itemWidth?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { t, isRtl } = useLang();
  const go = (d: number) => ref.current?.scrollBy({ left: (isRtl ? -d : d) * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let down = false, x = 0, left = 0, moved = false;
    const d = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; x = e.clientX; left = el.scrollLeft; el.style.scrollSnapType = 'none'; };
    const m = (e: PointerEvent) => { if (!down) return; const dx = e.clientX - x; if (Math.abs(dx) > 4) moved = true; el.scrollLeft = left - dx; };
    const u = () => { if (down) { down = false; el.style.scrollSnapType = ''; } };
    const c = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    el.addEventListener('pointerdown', d); window.addEventListener('pointermove', m); window.addEventListener('pointerup', u); el.addEventListener('click', c, true);
    return () => { el.removeEventListener('pointerdown', d); window.removeEventListener('pointermove', m); window.removeEventListener('pointerup', u); el.removeEventListener('click', c, true); };
  }, []);
  return (
    <div>
      <div ref={ref} className="snap-row cursor-grab active:cursor-grabbing" style={{ gridAutoColumns: itemWidth }} role="region" aria-label={label} tabIndex={0}>{children}</div>
      <div className="mt-5 flex items-center justify-between">
        <p className="text-sm text-muted md:invisible">{t('ui.swipe')}</p>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => go(-1)} aria-label={t('ui.prev')} className="grid h-12 w-12 place-items-center rounded-full bg-white ring-1 ring-line transition-all hover:bg-ink hover:text-white hover:ring-ink"><Icon name="left" className="flip h-5 w-5" /></button>
          <button type="button" onClick={() => go(1)} aria-label={t('ui.next')} className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white transition-all hover:bg-lagoon-deep"><Icon name="right" className="flip h-5 w-5" /></button>
        </div>
      </div>
    </div>
  );
}

/** Closing band: book, volunteer, donate. */
export function ActBand() {
  const { t, to } = useLang();
  const cards = [
    { href: site.booking, icon: 'calendar', title: t('home.consultTitle'), text: t('home.consultText'), btn: t('ui.book'), cls: 'bg-[linear-gradient(150deg,#8ad9d1,#5fc6c6_55%,#3fb0b3)] text-ink', b: 'bg-ink text-white' },
    { to: '/volunteer', icon: 'users', title: t('home.volunteerTitle'), text: t('home.volunteerText'), btn: t('nav.volunteer'), cls: 'bg-[linear-gradient(150deg,#d2e46a,#b9d531_30%,#84c443)] text-ink', b: 'bg-ink text-white' },
    { to: '/donate', icon: 'heart', title: t('home.donateTitle'), text: t('home.donateText'), btn: t('nav.donate'), cls: 'deep on-dark text-white', b: 'bg-give text-ink' },
  ];
  return (
    <section className="wrap py-16 lg:py-24">
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c, i) => {
          const inner = (<>
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/30 ring-1 ring-white/40 backdrop-blur"><Icon name={c.icon} className="h-7 w-7" /></span>
            <h2 className="mt-5 text-2xl">{c.title}</h2>
            <p className="mt-2 flex-1 opacity-90">{c.text}</p>
            <span className={`mt-6 inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${c.b}`}>{c.btn}<Icon name={c.href ? 'arrowUp' : 'arrow'} className="flip h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </>);
          const cls = `lift group relative flex min-h-[19rem] flex-col overflow-hidden rounded-[2rem] p-8 ${c.cls}`;
          return c.href
            ? <a key={i} href={c.href} target="_blank" rel="noopener" className={cls} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>{inner}</a>
            : <Link key={i} to={to(c.to!)} className={cls} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>{inner}</Link>;
        })}
      </div>
    </section>
  );
}

/** "Interested in this program?" phone + online booking. */
export function ContactStrip() {
  const { t } = useLang();
  return (
    <div className="deep on-dark mt-12 rounded-[1.75rem] p-7 text-white">
      <p className="text-lg font-bold">{t('ui.contactProgram')}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a href={`tel:${site.phones[1].tel}`} className="btn btn-leaf"><Icon name="phone" className="h-4 w-4" />{t('ui.phone')}: <span dir="ltr">{site.phones[1].display}</span></a>
        <a href={site.booking} target="_blank" rel="noopener" className="btn btn-glass"><Icon name="calendar" className="h-4 w-4" />{t('ui.bookOnline')}</a>
      </div>
    </div>
  );
}

export function Initials({ name }: { name: string }) {
  return <span className="grid h-full w-full place-items-center bg-leaf-soft text-3xl text-ink" style={{ fontFamily: 'var(--font-display)' }}>{name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>;
}

export const GROUP_TONE: Record<string, string> = { settle: 'bg-lagoon-soft text-ink', learn: 'bg-leaf-soft text-ink', work: 'bg-[#f1f7d2] text-ink', care: 'bg-[#dcefe9] text-ink' };
/** Strong colour per program family (dots, icons, tags on photos). */
export const GROUP_SOLID: Record<string, string> = { settle: 'bg-lagoon text-ink', learn: 'bg-leaf text-ink', work: 'bg-lime text-ink', care: 'bg-ink-3 text-white' };

/** A program card: its own photo when WORI has one, otherwise a colour tile with the program's icon. */
export function ProgramCard({ p }: { p: { id: string; group: string; icon: string; photos: string[] } }) {
  const { t, to } = useLang();
  return (
    <Link to={to(`/services/${p.id}`)} className="group lift edge flex h-full flex-col overflow-hidden">
      <div className="relative overflow-hidden">
        {p.photos[0]
          ? <Photo src={p.photos[0]} alt="" sizes="300px" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          : <div className={`grid aspect-[4/3] w-full place-items-center ${GROUP_TONE[p.group]}`}><Icon name={p.icon} className="h-16 w-16 opacity-80 transition-transform duration-700 group-hover:scale-110" /></div>}
        <span className={`absolute start-3 top-3 grid h-11 w-11 place-items-center rounded-2xl shadow-lg ${GROUP_SOLID[p.group]}`}><Icon name={p.icon} className="h-5 w-5" /></span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-lg font-bold leading-snug">{t(`programs.list.${p.id}.name`)}</p>
        <p className="mt-2 flex-1 text-sm text-muted">{t(`programs.list.${p.id}.short`)}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-lagoon-deep">{t('ui.learnMore')}<Icon name="arrow" className="flip h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" /></span>
      </div>
    </Link>
  );
}
