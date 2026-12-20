import { withBase } from '../lib/base';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LANGS, useLang, useSwitchLang, type Lang } from '../lib/i18n';
import { programs, site, num, customPages, isHidden, shownPrograms } from '../lib/content';
import Icon from './Icon';

/** The language sheet: all the languages, each in its own script, always one tap away. */
export function LangSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang, t, info } = useLang();
  const go = useSwitchLang();
  const first = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (!open) return;
    setQ('');
    if (matchMedia('(min-width: 640px)').matches) first.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    document.documentElement.classList.add('overflow-hidden');
    return () => { document.removeEventListener('keydown', k); document.documentElement.classList.remove('overflow-hidden'); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={t('ui.chooseLanguage')} className="fixed inset-0 z-[90] grid place-items-end bg-ink/65 backdrop-blur-md sm:place-items-center" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex max-h-[88svh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[2rem] bg-mist shadow-2xl sm:rounded-[2rem]">
        <div className="aurora on-dark shrink-0 p-5 text-white sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="kicker">{num(LANGS.length, info.locale)} · {t('ui.language')}</p>
              <h2 className="mt-2 text-2xl sm:text-3xl">{t('ui.chooseLanguage')}</h2>
            </div>
            <button type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 hover:bg-white/20"><Icon name="close" /><span className="sr-only">{t('ui.close')}</span></button>
          </div>
          <label className="relative mt-5 block">
            <span className="sr-only">{t('ui.chooseLanguage')}</span>
            <Icon name="globe" className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/60" />
            <input ref={first} value={q} onChange={(e) => setQ(e.target.value)} type="search" dir="auto" placeholder="English, Español, 中文, العربية…"
              className="w-full rounded-full bg-white/10 py-3 pe-4 ps-12 text-white ring-1 ring-white/20 placeholder:text-white/50 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-lime" />
          </label>
        </div>
        <ul className="grid grid-cols-2 gap-2 overflow-y-auto overscroll-contain p-4 sm:grid-cols-3 sm:p-6 lg:grid-cols-4">
          {LANGS.filter((l) => !q.trim() || `${l.name} ${l.code} ${l.welcome} ${l.locale}`.toLowerCase().includes(q.trim().toLowerCase())).map((l) => (
            <li key={l.code}>
              <button type="button" lang={l.code} dir={l.dir} aria-current={l.code === lang ? 'true' : undefined}
                onClick={async () => { await go(l.code as Lang); onClose(); }}
                className={`group flex h-full w-full flex-col items-start rounded-2xl px-4 py-3 text-start transition-all duration-300 ${l.code === lang ? 'bg-ink text-white shadow-lg' : 'bg-white ring-1 ring-line hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-18px_rgb(6_48_59/.45)] hover:ring-lagoon'}`}>
                <span className="text-lg font-bold leading-snug">{l.name}</span>
                <span className={`text-sm ${l.code === lang ? 'text-lime' : 'text-muted group-hover:text-lagoon-deep'}`}>{l.welcome}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="shrink-0 border-t border-line px-5 py-3 text-sm text-muted sm:px-7">{t('ui.languagesNote', { count: num(LANGS.length, info.locale) })}</p>
      </div>
    </div>
  );
}

export function LangButton({ dark = false, onOpen }: { dark?: boolean; onOpen: () => void }) {
  const { info, t } = useLang();
  return (
    <button type="button" onClick={onOpen} aria-haspopup="dialog" aria-label={`${t('ui.language')}: ${info.name}`}
      className={`flex h-11 items-center gap-2 rounded-full px-3.5 text-sm font-bold transition-all ${dark ? 'bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20' : 'bg-white/80 ring-1 ring-line hover:ring-lagoon hover:shadow-[0_10px_24px_-14px_rgb(10_122_128/.6)]'}`}>
      <Icon name="globe" className={`h-5 w-5 ${dark ? 'text-lagoon' : 'text-lagoon-deep'}`} />
      <span className="max-w-[7rem] truncate">{info.name}</span>
      <span aria-hidden className="rounded-full bg-give px-1.5 py-0.5 text-[.65rem] font-bold text-ink">{LANGS.length}</span>
    </button>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return <img src={withBase(light ? '/media/brand/wori-logo-light.webp' : '/media/brand/wori-logo.webp')} alt="WORI" width={498} height={278} className="h-11 w-auto lg:h-12" />;
}

function Drop({ label, items, active }: { label: string; items: { to: string; label: string }[]; active: boolean }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`nav-link flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-[.95rem] font-semibold ${active ? 'is-active text-lagoon-deep' : 'hover:text-lagoon-deep'}`}>
        {label}<Icon name="down" className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`absolute start-0 top-full pt-2 transition-all ${open ? 'visible opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
        <ul className={`${items.length > 9 ? 'grid w-[38rem] grid-cols-2' : 'w-80'} relative overflow-hidden rounded-2xl bg-white/95 p-2 pt-3 shadow-[0_30px_70px_-28px_rgb(6_48_59/.5)] ring-1 ring-line backdrop-blur-xl before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[image:var(--grad-brand)]`}>
          {items.map((i) => <li key={i.to}><NavLink to={i.to} end className={({ isActive }) => `block rounded-xl px-3.5 py-2.5 text-[.93rem] transition-colors ${isActive ? 'bg-lagoon-soft font-semibold text-ink' : 'hover:bg-mist hover:text-lagoon-deep'}`}>{i.label}</NavLink></li>)}
        </ul>
      </div>
    </div>
  );
}

export function Header() {
  const { t, to, base, lang } = useLang();
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { const on = () => setScrolled(scrollY > 40); on(); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on); }, []);
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => { document.documentElement.classList.toggle('overflow-hidden', menu); }, [menu]);
  // First visit with a browser in one of our languages: show the language sheet once.
  useEffect(() => {
    try {
      if (lang !== 'en' || localStorage.getItem('wori-lang')) return;
      const nav = (navigator.language || '').slice(0, 2);
      if (nav !== 'en' && LANGS.some((l) => l.code === nav)) setSheet(true);
      localStorage.setItem('wori-lang', 'seen');
    } catch { /* */ }
  }, [lang]);

  const about = [
    ['/about', 'nav.aboutWori'], ['/about/mission', 'nav.mission'], ['/about/executive-director', 'nav.ed'], ['/about/board', 'nav.board'],
    ['/about/team', 'nav.team'], ['/about/annual-reports', 'nav.reports'], ['/about/awards', 'nav.awards'], ['/about/funders', 'nav.funders'], ['/about/partners', 'nav.partners'],
  ].filter(([p]) => !isHidden(p)).map(([p, k]) => ({ to: to(p), label: t(k) }));
  const progs = [{ to: to('/services'), label: t('ui.allPrograms') }, ...shownPrograms().map((s) => ({ to: to(`/services/${s.id}`), label: t(`programs.list.${s.id}.name`) })),
    ...customPages.filter((c) => c.menu === 'programs').map((c) => ({ to: to(`/p/${c.slug}`), label: t(`pages.${c.id}.title`) }))];
  about.push(...customPages.filter((c) => c.menu === 'about').map((c) => ({ to: to(`/p/${c.slug}`), label: t(`pages.${c.id}.title`) })));
  const simple = [
    { to: to('/events'), label: t('nav.events') }, { to: to('/news'), label: t('nav.news') },
    { to: to('/volunteer'), label: t('nav.volunteer') }, { to: to('/contact'), label: t('nav.contact') },
  ].filter((l) => !isHidden(l.to.replace(/^\/[a-z]{2,3}(?=\/)/, '')));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-leaf focus:px-4 focus:py-2">{t('ui.skip')}</a>
      <div className="on-dark border-b border-line bg-[linear-gradient(90deg,#e1f3ef,#edf7e0)] text-[.82rem] text-white/85">
        <div className="wrap flex h-10 items-center justify-between gap-4">
          <Link to={to('/help')} className="flex items-center gap-2 font-semibold text-white hover:text-leaf">
            <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-70 motion-reduce:hidden" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lime" /></span>
            {t('ui.getHelp')}
          </Link>
          <div className="flex items-center gap-5">
            {site.phones.map((ph, i) => <a key={ph.tel} href={`tel:${ph.tel}`} className={`${i ? 'hidden md:flex' : 'flex'} items-center gap-1.5 hover:text-white`} dir="ltr"><Icon name="phone" className="h-4 w-4 text-lagoon" />{ph.display}</a>)}
            <a href={site.booking} target="_blank" rel="noopener" className="hidden items-center gap-1.5 font-semibold text-white hover:text-leaf lg:flex"><Icon name="calendar" className="h-4 w-4 text-lagoon" />{t('ui.book')}</a>
          </div>
        </div>
      </div>
      <header className={`sticky top-0 z-50 border-b transition-[background-color,box-shadow,border-color] duration-500 ${scrolled ? 'border-line/80 bg-white/85 shadow-[0_12px_40px_-24px_rgb(6_48_59/.35)] backdrop-blur-xl backdrop-saturate-150' : 'border-transparent bg-mist/95'}`}>
        <div className="wrap flex h-[4.5rem] items-center gap-3 lg:h-20">
          <Link to={to('/')} aria-label="WORI" className="me-auto shrink-0"><Logo /></Link>
          <nav aria-label="WORI" className="hidden items-center gap-0.5 xl:flex">
            <Drop label={t('nav.about')} items={about} active={base.startsWith('/about')} />
            <Drop label={t('nav.programs')} items={progs} active={base.startsWith('/services')} />
            {simple.map((s) => <NavLink key={s.to} to={s.to} className={({ isActive }) => `nav-link whitespace-nowrap rounded-full px-3 py-2 text-[.95rem] font-semibold ${isActive ? 'is-active text-lagoon-deep' : 'hover:text-lagoon-deep'}`}>{s.label}</NavLink>)}
          </nav>
          <LangButton onOpen={() => setSheet(true)} />
          <Link to={to('/donate')} className="btn btn-give hidden !py-3 text-sm sm:inline-flex"><Icon name="heart" className="h-4 w-4" />{t('nav.donate')}</Link>
          <button type="button" onClick={() => setMenu(true)} aria-expanded={menu} className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white shadow-[0_10px_24px_-12px_rgb(6_48_59/.8)] xl:hidden"><Icon name="menu" /><span className="sr-only">{t('ui.menu')}</span></button>
        </div>
      </header>

      <div role="dialog" aria-modal="true" aria-label={t('ui.menu')} hidden={!menu} className="on-dark aurora fixed inset-0 z-[70] overflow-y-auto text-white xl:hidden" style={{ position: 'fixed' }}>
        <div className="wrap flex h-[4.5rem] items-center justify-between">
          <Logo />
          <button type="button" onClick={() => setMenu(false)} className="grid h-11 w-11 place-items-center rounded-full bg-white/10"><Icon name="close" /><span className="sr-only">{t('ui.close')}</span></button>
        </div>
        <div className="wrap pb-16">
          <div className="flex items-center justify-between rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
            <span className="text-sm text-white/70">{t('ui.language')}</span><LangButton dark onOpen={() => setSheet(true)} />
          </div>
          <ul className="mt-6 space-y-1 text-xl">
            {[{ to: to('/'), label: t('nav.home') }, ...simple].map((l) => <li key={l.to}><NavLink to={l.to} end className={({ isActive }) => `block py-2 font-semibold ${isActive ? 'text-lime' : 'hover:text-lagoon'}`} style={{ fontFamily: 'var(--font-display)' }}>{l.label}</NavLink></li>)}
          </ul>
          <p className="kicker mt-8">{t('nav.about')}</p>
          <ul className="mt-3 grid gap-2 text-white/85 sm:grid-cols-2">{about.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}</ul>
          <p className="kicker mt-8">{t('nav.programs')}</p>
          <ul className="mt-3 grid gap-2 text-white/85 sm:grid-cols-2">{progs.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}</ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={to('/donate')} className="btn btn-give"><Icon name="heart" className="h-4 w-4" />{t('nav.donate')}</Link>
            <a href={site.booking} target="_blank" rel="noopener" className="btn btn-lagoon"><Icon name="calendar" className="h-4 w-4" />{t('ui.book')}</a>
            <Link to={to('/help')} className="btn btn-glass">{t('ui.getHelp')}</Link>
          </div>
        </div>
      </div>
      <LangSheet open={sheet} onClose={() => setSheet(false)} />
    </>
  );
}

export function Footer() {
  const { t, to } = useLang();
  const go = useSwitchLang();
  return (
    <footer className="on-dark text-white">
      <Hills tone="dark" flip />
      <div className="aurora">
      <div aria-hidden className="contours-light pointer-events-none absolute inset-0 -z-10 opacity-70" />
      <div className="wrap py-14">
        <div className="border-b border-white/10 pb-10">
          <p className="kicker">{t('ui.chooseLanguage')}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {LANGS.map((l) => <li key={l.code}><button type="button" lang={l.code} onClick={() => go(l.code as Lang)} className="rounded-full bg-white/5 px-3.5 py-1.5 text-sm ring-1 ring-white/15 hover:bg-lime hover:text-ink transition-colors">{l.name}</button></li>)}
          </ul>
        </div>
        <div className="grid gap-10 pt-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo />
            <p className="mt-5 max-w-sm text-white/75">{t('footer.about')}</p>
            <p className="mt-4 text-sm text-white/60">{t('ui.charity')} <span dir="ltr">{site.charity}</span></p>
            <p className="kicker mt-6">{t('ui.followUs')}</p>
            <ul className="mt-3 flex flex-wrap gap-2">{site.socials.map((s) => <li key={s.name}><a href={s.url} target="_blank" rel="noopener" aria-label={s.name} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-lime hover:text-ink transition-colors"><Icon name={s.name} className="h-4 w-4" /></a></li>)}</ul>
          </div>
          <div className="lg:col-span-2">
            <h2 className="kicker">{t('footer.org')}</h2>
            <ul className="mt-4 space-y-2 text-white/80">
              {[['/about', 'nav.aboutWori'], ['/about/mission', 'nav.mission'], ['/about/board', 'nav.board'], ['/about/team', 'nav.team'], ['/about/annual-reports', 'nav.reports'], ['/about/awards', 'nav.awards'], ['/about/funders', 'nav.funders'], ['/about/partners', 'nav.partners'], ['/events', 'nav.events'], ['/news', 'nav.news'], ...customPages.filter((c) => c.menu).map((c) => [`/p/${c.slug}`, `pages.${c.id}.title`])].filter(([p]) => !isHidden(p)).map(([p, k]) => <li key={p}><Link to={to(p)} className="transition-colors hover:text-lime">{t(k)}</Link></li>)}
            </ul>
          </div>
          <div className="lg:col-span-3">
            <h2 className="kicker">{t('footer.programs')}</h2>
            <ul className="mt-4 grid gap-2 text-white/80">{shownPrograms().map((s) => <li key={s.id}><Link to={to(`/services/${s.id}`)} className="transition-colors hover:text-lime">{t(`programs.list.${s.id}.name`)}</Link></li>)}</ul>
          </div>
          <div className="lg:col-span-3">
            <h2 className="kicker">{t('nav.contact')}</h2>
            <address className="mt-4 space-y-4 not-italic text-white/80">
              {site.offices.map((o) => (
                <p key={o.id} className="flex gap-3"><Icon name="pin" className="mt-1 h-5 w-5 shrink-0 text-lagoon" /><span><span className="block font-semibold text-white">{t(`contact.${o.id}`)}</span><span dir="ltr" className="block text-start">{o.street}<br />{o.city}, {o.region} {o.postal}</span></span></p>
              ))}
              {site.phones.map((p) => <p key={p.tel}><a href={`tel:${p.tel}`} className="flex gap-3 hover:text-white"><Icon name="phone" className="h-5 w-5 text-lagoon" /><span dir="ltr">{p.display}</span></a></p>)}
              <p><a href={`mailto:${site.email}`} className="flex gap-3 break-all hover:text-white"><Icon name="mail" className="h-5 w-5 shrink-0 text-lagoon" />{site.email}</a></p>
            </address>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-wrap justify-between gap-3 py-6 text-sm text-white/60">
          <p>© {new Date().getFullYear()} {site.name}. {t('footer.rights')}</p>
          <p className="flex flex-wrap gap-4"><Link to={to('/privacy')} className="hover:text-white">{t('nav.privacy')}</Link><Link to={to('/terms')} className="hover:text-white">{t('nav.terms')}</Link><Link to={to('/accessibility')} className="hover:text-white">{t('nav.accessibility')}</Link><Link to={to('/help')} className="hover:text-white">{t('nav.help')}</Link></p>
        </div>
      </div>
      </div>
    </footer>
  );
}

/** The logo's landscape as the edge of a section (signature): two green hills, the light-marine river with a
 *  ribbon of light flowing along it, then the next section's colour. `to` = colour of the section below. */
export function Hills({ tone = 'light', flip = false, className = '' }: { tone?: 'light' | 'dark' | 'paper'; flip?: boolean; className?: string }) {
  const id = tone + (flip ? 'f' : '');
  const below = tone === 'dark' ? '#f1faf8' : tone === 'paper' ? '#f4faf8' : '#ffffff';
  return (
    <svg viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden className={`block h-[72px] w-full sm:h-[120px] ${className}`} style={{ background: flip ? 'var(--color-mist)' : 'transparent' }}>
      <defs>
        <linearGradient id={`h1${id}`} x1="0" x2="1"><stop offset="0" stopColor="#3c8f3f" /><stop offset=".55" stopColor="#84c443" /><stop offset="1" stopColor="#b9d531" /></linearGradient>
        <linearGradient id={`h2${id}`} x1="0" x2="1"><stop offset="0" stopColor="#b9d531" /><stop offset=".5" stopColor="#84c443" /><stop offset="1" stopColor="#4fa346" /></linearGradient>
        <linearGradient id={`r${id}`} x1="0" x2="1"><stop offset="0" stopColor="#6bc9ce" /><stop offset=".6" stopColor="#67c1bb" /><stop offset="1" stopColor="#60b095" /></linearGradient>
      </defs>
      <g className="hill-drift"><path d="M-40 92 C 120 18 300 8 470 58 C 620 102 760 40 920 34 C 1090 28 1250 70 1480 54 L1480 140 L-40 140Z" fill={`url(#h1${id})`} opacity={0.9} /></g>
      <g className="hill-sway"><path d="M-40 104 C 160 66 330 60 520 84 C 720 110 900 58 1100 62 C 1260 66 1380 92 1480 86 L1480 140 L-40 140Z" fill={`url(#h2${id})`} opacity={0.75} /></g>
      <path d="M-40 112 C 220 88 420 96 620 108 C 820 120 1000 90 1180 96 C 1320 100 1410 112 1480 110 L1480 126 C 1400 128 1300 118 1170 114 C 990 108 820 134 620 124 C 420 114 220 104 -40 126Z" fill={`url(#r${id})`} />
      <path className="river-flow" d="M-40 118 C 220 96 420 104 620 116 C 820 127 1000 99 1180 105 C 1320 109 1410 119 1480 118" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M-40 124 C 220 104 420 112 620 122 C 820 132 1000 106 1180 112 C 1320 116 1410 124 1480 122 L1480 141 L-40 141Z" fill={below} />
    </svg>
  );
}
