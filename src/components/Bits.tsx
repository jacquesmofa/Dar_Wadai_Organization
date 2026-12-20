import { useEffect, useId, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { pageFor, titleOf, descOf, site, photos, isHidden } from '../lib/content';
import Photo from './Photo';
import { edit } from '../editor/flag';
import Icon from './Icon';

/** Thin indigo-to-green line at the top of the screen showing how far down the page you are. */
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

export function useReveal() {
  // Watches the whole page, including content that appears later (new page, new language), so nothing stays invisible.
  useEffect(() => {
    document.documentElement.classList.add('js');
    const show = (e: Element) => e.classList.add('is-in');
    if (!('IntersectionObserver' in window)) { document.querySelectorAll('[data-reveal]').forEach(show); return; }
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
    const p = isHidden(base) ? undefined : pageFor(base); // a hidden page shows "page not found"
    document.documentElement.lang = info.locale;
    document.documentElement.dir = dir;
    document.title = titleOf(t, p).replace(/[\u200b-\u2064]/g, '');
    document.querySelector('meta[name="description"]')?.setAttribute('content', descOf(t, p).replace(/[\u200b-\u2064]/g, ''));
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** A string of prayer beads (from the emblem), used as a divider. */
export function Beads({ n = 9, className = '' }: { n?: number; className?: string }) {
  return <span aria-hidden className={`beads ${className}`}>{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>;
}

/** The emblem's ring: the name in English, Arabic and French turning slowly around a photo. */
export function Ring({ text, children, className = '' }: { text: string; children: React.ReactNode; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className={`relative aspect-square ${className}`}>
      <div aria-hidden className="absolute inset-0 rounded-full border-[2.2rem] border-lilac/80 sm:border-[2.6rem]" />
      <svg aria-hidden viewBox="0 0 560 560" direction="ltr" className="ring-spin absolute inset-0 h-full w-full" style={{ direction: 'ltr' }}>
        <defs><path id={`r${id}`} d="M280,280 m-251,0 a251,251 0 1,1 502,0 a251,251 0 1,1 -502,0" /></defs>
        <text fontFamily="Readex Pro, Vazirmatn, sans-serif" fontSize="19" fill="#26236b" direction="ltr"><textPath href={`#r${id}`} textLength={Math.round(2 * Math.PI * 251) - 12} lengthAdjust="spacing">{text.replace(/[\u200b-\u2064]/g, '')}</textPath></text>
      </svg>
      <div className="absolute inset-[13%] overflow-hidden rounded-full shadow-[0_40px_80px_-30px_rgb(38_35_107/.5)]">{children}</div>
    </div>
  );
}

/** Top of every inner page: dawn light, the Arabic name as a watermark, a title, and a photo in an arch. */
export function PageHero({ kicker, title, lead, image, crumbs, children }: { kicker?: string; title: string; lead?: string; image?: string; crumbs?: { to: string; label: string }[]; children?: React.ReactNode }) {
  const { t, to } = useLang();
  return (
    <section className="dawn -mt-[5.25rem] pt-[5.25rem]">
      <div aria-hidden className="watermark -top-2 end-0 text-[9rem] sm:text-[14rem]">دار وداي</div>
      <div className={`wrap relative grid items-end gap-10 pb-14 pt-10 lg:pb-20 lg:pt-16 ${image ? 'lg:grid-cols-12' : ''}`}>
        <div className={image ? 'lg:col-span-7' : 'max-w-3xl'}>
          {crumbs && (
            <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-muted">
              <Link to={to('/')} className="hover:text-ink">{t('nav.home')}</Link>
              {crumbs.map((c) => <span key={c.to} className="flex items-center gap-2"><Icon name="right" className="flip h-3.5 w-3.5 text-gold" /><Link to={c.to} className="hover:text-ink">{c.label}</Link></span>)}
            </nav>
          )}
          {kicker && <p className="kicker" data-reveal>{kicker}</p>}
          <h1 className="mt-5 text-[2.6rem] sm:text-6xl lg:text-[4.4rem]" data-reveal style={{ ['--d' as string]: '80ms' }}>{title}</h1>
          {lead && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl" data-reveal style={{ ['--d' as string]: '160ms' }}>{lead}</p>}
          {children}
        </div>
        {image && (
          <div className="lg:col-span-5" data-reveal="zoom">
            <div className="arch mx-auto aspect-[4/5] w-full max-w-[15rem] sm:max-w-[22rem] lg:ms-auto lg:me-2">
              <Photo src={image} alt="" priority sizes="(min-width:1024px) 22rem, 80vw" className="h-full w-full object-cover" />
              {edit.active && <button type="button" data-editor-ui onClick={(e) => edit.onPhoto?.(image, e.currentTarget)} className="absolute bottom-4 start-1/2 z-10 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-lg ring-1 ring-line">⟳ Change photo</button>}
            </div>
          </div>
        )}
      </div>
      <div className="gold-rule" />
    </section>
  );
}

/** Section heading: gold kicker, display title, optional lead. */
export function SectionHead({ kicker, title, lead, center = false, className = '' }: { kicker?: string; title: string; lead?: string; center?: boolean; className?: string }) {
  return (
    <div className={`${center ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'} ${className}`} data-reveal>
      {kicker && <p className={`kicker ${center ? 'center' : ''}`}>{kicker}</p>}
      <h2 className="mt-4 text-4xl sm:text-5xl">{title}</h2>
      {lead && <p className="mt-5 text-lg leading-relaxed text-muted">{lead}</p>}
    </div>
  );
}

/** "Join hands" band shown near the end of pages. */
export function JoinBand() {
  const { t, to } = useLang();
  const pics = photos.join;
  return (
    <section className="wrap py-20 lg:py-28">
      <div className="court relative overflow-hidden rounded-[2.5rem] px-6 py-14 ring-1 ring-sand sm:px-12 lg:px-16" data-reveal>
        <div aria-hidden className="watermark -bottom-6 end-4 text-[7rem] sm:text-[11rem]">أهلاً وسهلاً</div>
        <div className="relative grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="kicker">{t('home.joinKicker')}</p>
            <h2 className="mt-4 text-4xl sm:text-5xl">{t('home.joinTitle')}</h2>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{t('home.joinText')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={to('/get-involved')} className="btn btn-ink">{t('home.joinVolunteer')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
              <Link to={to('/donate')} className="btn btn-gold"><Icon name="heart" className="h-4 w-4" />{t('nav.donate')}</Link>
              <Link to={to('/get-involved')} className="btn btn-ghost">{t('home.joinMember')}</Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="flex items-end justify-center gap-3 sm:gap-4">
              {pics.map((p, i) => (
                <div key={p} className={`arch-sm relative overflow-hidden ${i === 1 ? 'h-64 w-36 sm:h-80 sm:w-44' : 'h-48 w-28 sm:h-60 sm:w-36'}`}>
                  <Photo src={p} alt="" sizes="180px" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Interested in this program?" call + email + contact page. */
export function ContactStrip() {
  const { t, to } = useLang();
  return (
    <div className="parch mt-12 rounded-[1.75rem] p-7 ring-1 ring-sand">
      <p className="font-[family-name:var(--font-display)] text-xl font-semibold">{t('ui.contactProgram')}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a href={`tel:${site.phones[0].tel}`} className="btn btn-ink"><Icon name="phone" className="h-4 w-4" /><span dir="ltr">{site.phones[0].display}</span></a>
        <a href={`mailto:${site.email}`} className="btn btn-ghost"><Icon name="mail" className="h-4 w-4" />{t('ui.writeUs')}</a>
        <Link to={to('/contact')} className="btn btn-ghost">{t('nav.contact')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
      </div>
    </div>
  );
}

export function Initials({ name }: { name: string }) {
  return <span className="grid h-full w-full place-items-center bg-lav-2 text-3xl text-ink" style={{ fontFamily: 'var(--font-display)' }}>{name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>;
}
