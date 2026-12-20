import { withBase } from '../lib/base';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LANGS, useLang, useSwitchLang, type Lang } from '../lib/i18n';
import { site, customPages, isHidden, shownPrograms } from '../lib/content';
import Icon from './Icon';

export function Logo({ size = 'h-14 w-14' }: { size?: string }) {
  return <img src={withBase('/media/brand/dar-wadai-logo-256.webp')} alt="Dar Wadai Organization" width={256} height={256} className={`${size} drop-shadow-[0_10px_18px_rgb(38_35_107/.22)]`} />;
}

/** EN · FR · ع : the three languages, always one tap away. */
export function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, t } = useLang();
  const go = useSwitchLang();
  return (
    <div role="group" aria-label={t('ui.chooseLanguage')} className={`flex items-center rounded-full bg-white/80 p-1 ring-1 ring-line ${className}`}>
      {LANGS.map((l) => (
        <button key={l.code} type="button" lang={l.code} onClick={() => go(l.code as Lang)} aria-current={l.code === lang ? 'true' : undefined} title={l.name}
          className={`grid h-8 min-w-9 place-items-center rounded-full px-2 text-sm font-bold transition-colors ${l.code === lang ? 'bg-ink text-white' : 'text-ink hover:bg-lav-2'}`}>
          {l.code === 'ar' ? 'ع' : l.code.toUpperCase()}
          <span className="sr-only">{l.name}</span>
        </button>
      ))}
    </div>
  );
}

function useNav() {
  const { t, to } = useLang();
  const left = [
    { to: '/about', label: t('nav.about') },
    { to: '/programs', label: t('nav.programs') },
    { to: '/get-involved', label: t('nav.involved') },
  ];
  const right = [
    { to: '/gallery', label: t('nav.gallery') },
    { to: '/news', label: t('nav.news') },
    { to: '/contact', label: t('nav.contact') },
  ];
  const custom = customPages.filter((c) => c.menu && c.menu !== 'footer').map((c) => ({ to: `/p/${c.slug}`, label: t(`pages.${c.id}.title`) }));
  const vis = (l: { to: string; label: string }[]) => l.filter((x) => !isHidden(x.to)).map((x) => ({ ...x, to: to(x.to) }));
  return { left: vis(left), right: vis([...custom, ...right]), t, to };
}

export function Header() {
  const { left, right, t, to } = useNav();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { const on = () => setScrolled(scrollY > 30); on(); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on); }, []);
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    document.documentElement.classList.toggle('overflow-hidden', menu);
    if (!menu) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [menu]);
  const link = ({ isActive }: { isActive: boolean }) => `relative whitespace-nowrap rounded-full px-3.5 py-2 text-[.97rem] font-medium transition-colors ${isActive ? 'text-ink after:absolute after:inset-x-4 after:-bottom-0.5 after:h-px after:bg-[image:var(--grad-gold)]' : 'text-ink/80 hover:text-ink'}`;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">{t('ui.skip')}</a>
      <header className={`sticky top-0 z-50 transition-all duration-500 ${scrolled || menu ? 'bg-white/92 shadow-[0_14px_40px_-26px_rgb(38_35_107/.5)] backdrop-blur-xl' : 'bg-transparent'}`}>
        <div className="wrap grid h-[5.25rem] grid-cols-[1fr_auto_1fr] items-center gap-4">
          <nav aria-label={t('nav.home')} className="hidden items-center gap-1 lg:flex">{left.map((l) => <NavLink key={l.to} to={l.to} className={link}>{l.label}</NavLink>)}</nav>
          <Link to={to('/')} className="col-start-1 flex items-center gap-3 justify-self-start lg:col-start-2 lg:flex-col lg:gap-0 lg:justify-self-center" aria-label="Dar Wadai Organization">
            <Logo size={`transition-all duration-500 ${scrolled ? 'h-12 w-12' : 'h-14 w-14 lg:h-[4.5rem] lg:w-[4.5rem] lg:translate-y-3'}`} />
            <span className="leading-tight lg:hidden"><span className="block font-[family-name:var(--font-display)] text-lg font-semibold">Dar Wadai</span><span className="block text-xs text-muted">Organization · منظمة دار وداي</span></span>
          </Link>
          <div className="col-start-3 flex items-center justify-end gap-2">
            <nav className="hidden items-center gap-1 lg:flex">{right.map((l) => <NavLink key={l.to} to={l.to} className={link}>{l.label}</NavLink>)}</nav>
            <LangSwitch className="hidden sm:flex" />
            <Link to={to('/donate')} className="btn btn-gold hidden !px-5 !py-2.5 sm:inline-flex"><Icon name="heart" className="h-4 w-4" />{t('nav.donate')}</Link>
            <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="menu-panel" aria-label={menu ? t('ui.close') : t('ui.menu')}
              className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white shadow-[0_10px_24px_-12px_rgb(38_35_107/.8)] lg:hidden"><Icon name={menu ? 'close' : 'menu'} /></button>
          </div>
        </div>
      </header>
      {/* Phone menu: a sibling of the header (never inside a blurred parent), solid background */}
      <div id="menu-panel" hidden={!menu} className="dawn !fixed inset-x-0 bottom-0 top-[5.25rem] z-40 !overflow-y-auto lg:hidden">
        <nav className="wrap py-6">
          <ul className="space-y-1">
            {[{ to: to('/'), label: t('nav.home') }, ...left, ...right].map((l, i) => (
              <li key={l.to} className="border-b border-line/70"><NavLink to={l.to} end className={({ isActive }) => `flex items-center justify-between py-4 font-[family-name:var(--font-display)] text-2xl ${isActive ? 'text-violet' : ''}`} style={{ animationDelay: `${i * 40}ms` }}>{l.label}<Icon name="arrow" className="flip h-5 w-5 text-gold" /></NavLink></li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <LangSwitch />
            <Link to={to('/donate')} className="btn btn-gold"><Icon name="heart" className="h-4 w-4" />{t('nav.donate')}</Link>
          </div>
          <a href={`tel:${site.phones[0].tel}`} className="mt-8 flex items-center gap-3 text-lg font-bold"><Icon name="phone" className="h-5 w-5 text-green-deep" /><span dir="ltr">{site.phones[0].display}</span></a>
        </nav>
      </div>
    </>
  );
}

export function Footer() {
  const { t, to, lang } = useLang();
  const go = useSwitchLang();
  const progs = shownPrograms();
  const office = site.offices[0];
  const cols = [
    { title: t('nav.about'), links: [['/about', t('nav.about')], ['/get-involved', t('nav.involved')], ['/donate', t('nav.donate')], ['/gallery', t('nav.gallery')], ['/news', t('nav.news')], ['/contact', t('nav.contact')], ...customPages.map((c) => [`/p/${c.slug}`, t(`pages.${c.id}.title`)])].filter(([p]) => !isHidden(p)) },
    { title: t('nav.programs'), links: progs.map((p) => [`/programs/${p.id}`, t(`programs.list.${p.id}.name`)]) },
  ];
  return (
    <footer className="court relative overflow-hidden border-t border-sand">
      <div aria-hidden className="watermark -bottom-10 start-1/2 -translate-x-1/2 text-[11rem] sm:text-[16rem] rtl:translate-x-1/2">منظمة دار وداي</div>
      <div className="wrap relative grid gap-12 py-16 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-4"><Logo size="h-20 w-20" /><div><p className="font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight">Dar Wadai Organization</p><p className="text-muted" lang="ar" dir="rtl">منظمة دار وداي</p></div></div>
          <p className="mt-6 max-w-sm text-muted">{t('home.vision')}</p>
          <ul className="mt-6 flex gap-2">
            {site.socials.map((s) => <li key={s.name}><a href={s.url} target="_blank" rel="noopener" aria-label={s.name} className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-violet"><Icon name={s.name} className="h-[1.1rem] w-[1.1rem]" /></a></li>)}
          </ul>
        </div>
        {cols.map((c) => (
          <div key={c.title} className={c.links.length > 4 && c.title === t('nav.about') ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <p className="kicker">{c.title}</p>
            <ul className="mt-5 space-y-2.5">{c.links.map(([p, l]) => <li key={p}><Link to={to(p)} className="text-ink/85 transition-colors hover:text-violet">{l}</Link></li>)}</ul>
          </div>
        ))}
        <div className="lg:col-span-3">
          <p className="kicker">{t('nav.contact')}</p>
          <address className="mt-5 space-y-3 not-italic text-ink/85">
            <a href={office.map} target="_blank" rel="noopener" className="flex gap-2.5 hover:text-violet"><Icon name="pin" className="mt-1 h-5 w-5 shrink-0 text-green-deep" /><span dir="ltr" className="text-start">{office.street}<br />{office.city}, {office.region} {office.postal}</span></a>
            {site.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`} className="flex items-center gap-2.5 hover:text-violet"><Icon name="phone" className="h-5 w-5 text-green-deep" /><span dir="ltr">{p.display}</span></a>)}
            <a href={`mailto:${site.email}`} className="flex items-center gap-2.5 break-all hover:text-violet"><Icon name="mail" className="h-5 w-5 shrink-0 text-green-deep" />{site.email}</a>
          </address>
        </div>
      </div>
      <div className="relative border-t border-sand">
        <div className="wrap flex flex-col gap-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Dar Wadai Organization. {t('ui.rights')}{site.charity ? ` · ${site.charity}` : ''}</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to={to('/privacy')} className="hover:text-ink">{t('ui.privacy')}</Link>
            <Link to={to('/accessibility')} className="hover:text-ink">{t('ui.accessibility')}</Link>
            <span className="flex gap-1">{LANGS.map((l) => <button key={l.code} type="button" lang={l.code} onClick={() => go(l.code as Lang)} className={`rounded-full px-2 py-0.5 ${l.code === lang ? 'bg-ink text-white' : 'hover:bg-lav-2'}`}>{l.name}</button>)}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
