import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LANGS, useLang, useSwitchLang, type Lang } from '../lib/i18n';
import { yearText, site, programs, albums, awards, people, reports, funders, partners, num, GROUPS, egyptImage, sudanImage, news, shownPrograms } from '../lib/content';
import Photo from '../components/Photo';
import { edit } from '../editor/flag';
import Icon from '../components/Icon';
import Slideshow, { useSlides } from '../components/Slideshow';
import { ActBand, SwipeRow, GROUP_SOLID, CountUp } from '../components/Bits';
import { Hills } from '../components/Chrome';

const SLIDE_MS = 6500;

/** One row of languages that travels across the screen; the second copy makes the loop seamless. */
function LangRow({ list, reverse = false, speed }: { list: typeof LANGS; reverse?: boolean; speed: string }) {
  const { lang } = useLang();
  const go = useSwitchLang();
  const chip = (l: (typeof LANGS)[number], hidden: boolean) => (
    <li key={l.code + (hidden ? '-2' : '')}>
      <button type="button" tabIndex={hidden ? -1 : undefined} lang={l.code} dir={l.dir} onClick={() => go(l.code as Lang)} aria-current={l.code === lang ? 'true' : undefined}
        className={`group flex items-baseline gap-3 whitespace-nowrap rounded-full px-5 py-3 transition-all duration-300 ${l.code === lang ? 'bg-ink text-white shadow-lg' : 'bg-white ring-1 ring-line hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgb(6_48_59/.5)] hover:ring-lagoon'}`}>
        <span className="text-lg font-bold">{l.welcome}</span>
        <span className={`text-sm ${l.code === lang ? 'text-lime' : 'text-muted group-hover:text-lagoon-deep'}`}>{l.name}</span>
      </button>
    </li>
  );
  return (
    <div className={`marquee ${reverse ? 'marquee--rev' : ''}`} style={{ ['--speed' as string]: speed }}>
      <ul className="marquee__track">{list.map((l) => chip(l, false))}</ul>
      <ul className="marquee__track" aria-hidden>{list.map((l) => chip(l, true))}</ul>
    </div>
  );
}

export default function Home() {
  const { t, to, lang, info } = useLang();
  // The welcome word cycles through all the languages (starts with the visitor's own)
  const [w, setW] = useState(LANGS.findIndex((l) => l.code === lang));
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setW((i) => (i + 1) % LANGS.length), 2400);
    return () => clearInterval(id);
  }, []);
  const word = LANGS[w];
  const slides = site.slides.map((s) => ({ image: s.image, alt: t(`home.slides.${s.id}`) }));
  const sh = useSlides(slides.length, SLIDE_MS);
  const cur = site.slides[sh.i];
  const s25 = reports.stats; // the numbers of the most recent report that has them
  const year = yearText(s25.year, info.locale);
  const featured = ['strong', 'sankofa', 'gov', 'unhcr'].map((id) => awards.find((a) => a.id === id)!);
  const albumCards = albums.filter((a) => a.id !== 'canada26').slice(0, 8);
  const n = (v: number) => num(v, info.locale);
  const half = Math.ceil(LANGS.length / 2);
  const logos = [...funders.map((f) => ({ ...f, href: '/about/funders' })), ...partners.map((p) => ({ ...p, href: '/about/partners' }))];
  const stats: [number, (v: number) => string, string, string][] = [
    [s25.since2020, (v) => `${n(v)}+`, t('home.s1'), 'from-[#2f7d35] to-[#4d9a3c]'],
    [s25.served, (v) => n(v), t('home.s2', { year }), 'from-lagoon-deep to-[#13858b]'],
    [s25.pantry, (v) => `~${n(v)}`, t('home.s3'), 'from-leaf-deep to-[#5f8f17]'],
    [s25.languages, (v) => `${n(v)}+`, t('home.s4'), 'from-ink-3 to-lagoon-deep'],
  ];

  return (
    <>
      {/* HERO: WORI's own photos, the welcome word in every language, the logo's landscape at the bottom */}
      <section className="on-dark relative isolate overflow-hidden bg-mist text-white" onMouseEnter={() => sh.setPaused(true)} onMouseLeave={() => sh.setPaused(false)} aria-roledescription="carousel" aria-label={t('home.galleryTitle')}>
        <Slideshow slides={slides} index={sh.i} onSwipe={sh.go} className="-z-10" />
        <div aria-hidden className="hero-shade absolute inset-0 -z-10" />
        {edit.active && <button type="button" data-editor-ui onClick={() => edit.onOpen?.('slides')} className="absolute end-4 top-4 z-10 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-lg ring-1 ring-line hover:bg-lagoon-soft">🖼 Banner photos</button>}
        <div aria-hidden className="pointer-events-none absolute -start-40 top-1/4 -z-10 h-[34rem] w-[34rem] rounded-full bg-lagoon/25 blur-[110px]" />
        <div className="wrap flex min-h-[calc(100svh-7.5rem)] flex-col justify-end pb-24 pt-16 md:justify-center md:pb-36 lg:min-h-[44rem]">
          <p className="glass inline-flex w-fit items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold text-white/90"><Icon name="pin" className="h-4 w-4 text-lime" />{t('home.kicker')}</p>
          <p className="mt-7 h-[1.3em] text-4xl font-bold sm:text-6xl" aria-live="off" lang={word.code} dir={word.dir} style={{ fontFamily: word.dir === 'rtl' || ['am', 'ti', 'zh', 'hi', 'pa', 'bn', 'ta'].includes(word.code) ? undefined : 'var(--font-display)' }}>
            <span key={w} className="word-in hero-word text-brand inline-block pb-1">{word.welcome}</span>
          </p>
          <h1 className="mt-3 max-w-3xl text-[2.4rem] drop-shadow-[0_2px_24px_rgb(0_0_0/.3)] sm:text-6xl lg:text-[4.5rem]">{t('home.title')}</h1>
          <p className="hero-lead mt-6 max-w-xl text-lg text-white/90 sm:text-xl">{t('home.lead')}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to={to('/services')} className="btn btn-lagoon">{t('home.ctaPrograms')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
            <a href={site.booking} target="_blank" rel="noopener" className="btn btn-glass"><Icon name="calendar" className="h-4 w-4" />{t('ui.book')}</a>
            <Link to={to('/donate')} className="btn btn-give"><Icon name="heart" className="h-4 w-4" />{t('nav.donate')}</Link>
          </div>
          {/* Caption + controls */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
            <Link to={to(`/events/${cur.album}`)} className="glass flex max-w-md items-center gap-3 rounded-full py-2 pe-4 ps-2 text-sm font-semibold transition-colors hover:bg-white/15">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-give text-ink"><Icon name="expand" className="h-4 w-4" /></span>
              <span className="line-clamp-2">{t(`home.slides.${cur.id}`)}</span>
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5" role="tablist">
                {slides.map((s, k) => (
                  <button key={s.image} type="button" role="tab" aria-selected={k === sh.i} aria-label={`${k + 1} / ${slides.length}`} onClick={() => sh.setI(k)} className="group py-3">
                    <span className="block h-1 w-6 overflow-hidden rounded-full bg-white/30 sm:w-9">
                      {k === sh.i && <span key={sh.i + (sh.paused ? 'p' : '')} className={`block h-full w-full bg-[image:var(--grad-brand)] ${sh.motion && !sh.paused ? 'bar-run' : ''}`} style={{ ['--dur' as string]: `${SLIDE_MS}ms` }} />}
                      {k < sh.i && <span className="block h-full w-full bg-white/80" />}
                    </span>
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => sh.go(-1)} aria-label={t('ui.prev')} className="glass grid h-11 w-11 place-items-center rounded-full hover:bg-white/20"><Icon name="left" className="flip h-5 w-5" /></button>
              <button type="button" onClick={() => sh.go(1)} aria-label={t('ui.next')} className="glass grid h-11 w-11 place-items-center rounded-full hover:bg-white/20"><Icon name="right" className="flip h-5 w-5" /></button>
            </div>
          </div>
        </div>
        <Hills tone="paper" className="absolute inset-x-0 bottom-0" />
      </section>

      {/* IMPACT (2025 Annual Report): a card floating over the river */}
      <section className="wrap relative z-10 -mt-4 sm:-mt-8">
        <div className="rounded-[2rem] bg-white p-2 shadow-[0_40px_80px_-40px_rgb(6_48_59/.45)] ring-1 ring-line sm:p-3">
          <dl className="grid grid-cols-2 lg:grid-cols-4">
            {stats.map(([v, f, l, g], i) => (
              <div key={i} className={`flex flex-col-reverse justify-end gap-2 p-5 sm:p-7 ${i % 2 ? 'border-s border-line' : ''} ${i > 1 ? 'border-t border-line lg:border-t-0' : ''} ${i === 2 ? 'lg:border-s' : ''}`} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
                <dt className="text-sm font-medium leading-snug text-muted">{l}</dt>
                <dd className={`bg-gradient-to-r bg-clip-text pb-1 text-4xl font-bold text-transparent sm:text-[3.3rem] ${g}`} style={{ fontFamily: 'var(--font-display)', lineHeight: 1.05 }} dir="ltr"><CountUp value={v} format={f} /></dd>
              </div>
            ))}
          </dl>
          <Link to={to('/about/annual-reports')} className="flex items-center justify-between gap-3 rounded-[1.4rem] bg-mist px-5 py-3 text-sm font-bold text-ink transition-colors hover:bg-lagoon-soft">
            <span className="flex items-center gap-2"><Icon name="news" className="h-4 w-4 text-lagoon-deep" />{t('home.statsSource', { year })}</span><Icon name="arrow" className="flip h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* LANGUAGES: every language travelling across the screen (signature) */}
      <section className="overflow-hidden py-20 lg:py-28">
        <div className="wrap grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="kicker">{t('ui.language')}</p>
            <h2 className="mt-4 text-4xl sm:text-5xl lg:text-6xl">{t('ui.inYourLanguage')}</h2>
          </div>
          <div className="flex items-end gap-5 lg:col-span-5 lg:justify-end">
            <span className="text-brand text-[5.5rem] font-bold leading-[.9] sm:text-[7rem]" style={{ fontFamily: 'var(--font-display)' }} dir="ltr">{n(LANGS.length)}</span>
            <p className="max-w-xs pb-1 text-muted">{t('ui.languagesNote', { count: n(LANGS.length) })}</p>
          </div>
        </div>
        <div className="mt-12 space-y-3">
          <LangRow list={LANGS.slice(0, half)} speed="55s" />
          <LangRow list={LANGS.slice(half)} reverse speed="62s" />
        </div>
      </section>

      {/* PROGRAMS by family */}
      <section className="contours relative bg-white py-20 lg:py-28">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="kicker">{t('home.programsKicker')}</p>
              <h2 className="mt-4 max-w-3xl text-4xl sm:text-5xl">{t('home.programsTitle')}</h2>
              <p className="mt-4 max-w-2xl text-lg text-muted">{t('home.programsLead')}</p>
            </div>
            <Link to={to('/services')} className="btn btn-ink">{t('ui.allPrograms')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {GROUPS.map((g, gi) => {
              const list = shownPrograms().filter((p) => p.group === g);
              const cover = (g === 'care' ? list.find((p) => p.id === 'seniors')! : list.find((p) => p.photos[0])!).photos[0];
              return (
                <div key={g} className="edge group/card flex flex-col shadow-[0_24px_50px_-36px_rgb(6_48_59/.5)]" data-reveal style={{ ['--d' as string]: `${gi * 90}ms` }}>
                  <div className="relative overflow-hidden rounded-t-[1.75rem]">
                    <Photo src={cover} alt="" sizes="(min-width:1280px) 22vw, (min-width:768px) 45vw, 100vw" className="aspect-[16/11] w-full object-cover transition-transform duration-[1.2s] ease-out group-hover/card:scale-[1.06]" />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
                    <span className="absolute bottom-0 start-0 m-4 flex items-center gap-2 text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                      <span className={`h-3 w-3 shrink-0 rounded-full ring-2 ring-white/70 ${GROUP_SOLID[g].split(' ')[0]}`} />{t(`groups.${g}`)}
                    </span>
                  </div>
                  <ul className="flex-1 p-2">
                    {list.map((p) => (
                      <li key={p.id}>
                        <Link to={to(`/services/${p.id}`)} className="group flex gap-3 rounded-2xl p-3 transition-colors hover:bg-mist">
                          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${GROUP_SOLID[g]}`}><Icon name={p.icon} className="h-5 w-5" /></span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-1 font-bold leading-snug transition-colors group-hover:text-lagoon-deep">{t(`programs.list.${p.id}.name`)}</span>
                            <span className="mt-0.5 block text-sm text-muted">{t(`programs.list.${p.id}.short`)}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHO WE ARE */}
      <section className="wrap grid gap-14 py-20 lg:grid-cols-12 lg:items-center lg:py-28">
        <div className="relative lg:col-span-6" data-reveal="zoom">
          <div className="halo">
            <Photo src={site.officePhoto} alt="10 Milner Business Court, Scarborough" sizes="(min-width:1024px) 45vw, 100vw" className="aspect-[4/3] w-full rounded-[2rem] object-cover" />
          </div>
          <div className="deep on-dark absolute -bottom-7 end-4 max-w-xs rounded-2xl p-5 text-white shadow-2xl sm:end-8">
            <p className="flex items-center gap-2 text-sm text-white/70"><Icon name="pin" className="h-4 w-4 text-lime" />{t('ui.office')}</p>
            <p className="mt-1 font-semibold" dir="ltr">{site.offices[0].street}<br />{site.offices[0].city}, {site.offices[0].region} {site.offices[0].postal}</p>
          </div>
        </div>
        <div className="lg:col-span-6">
          <p className="kicker">{t('home.whoKicker')}</p>
          <h2 className="mt-4 text-4xl sm:text-5xl">{t('home.whoTitle')}</h2>
          <div className="prose-w mt-6 text-lg text-muted"><p>{t('about.p1')}</p><p>{t('about.p2')}</p></div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="edge p-5"><p className="flex items-center gap-2 font-bold"><span className="h-2.5 w-2.5 rounded-full bg-leaf" />{t('about.missionTitle')}</p><p className="mt-2 text-sm text-muted">{t('about.mission')}</p></div>
            <div className="edge p-5"><p className="flex items-center gap-2 font-bold"><span className="h-2.5 w-2.5 rounded-full bg-lagoon" />{t('about.visionTitle')}</p><p className="mt-2 text-sm text-muted">{t('about.vision')}</p></div>
          </div>
          <Link to={to('/about')} className="btn btn-ink mt-8">{t('nav.aboutWori')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
        </div>
      </section>

      {/* LEADERSHIP & AWARDS */}
      <section className="on-dark text-white">
        <Hills tone="dark" flip />
        <div className="aurora -mt-px py-20 lg:py-28">
          <div aria-hidden className="contours-light pointer-events-none absolute inset-0 -z-10" />
          <div className="wrap grid gap-14 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="halo mx-auto max-w-sm lg:mx-0" data-reveal="zoom">
                <Photo src={people.ed.photo} alt={people.ed.name} sizes="400px" className="aspect-[4/5] w-full rounded-[2rem] object-cover object-top" />
                <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-ink/85 p-4 ring-1 ring-white/15 backdrop-blur">
                  <p className="font-bold">{people.ed.name}</p>
                  <p className="text-sm text-white/80">{t('ed.role')}</p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-7">
              <p className="kicker">{t('home.awardsKicker')}</p>
              <h2 className="mt-4 text-4xl sm:text-5xl">{t('home.awardsTitle')}</h2>
              <p className="mt-5 max-w-2xl text-lg text-white/80">{t('home.awardsLead')}</p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {featured.map((a, i) => (
                  <li key={a.id} className="glass flex items-center gap-4 rounded-2xl p-3 transition-colors hover:bg-white/10" data-reveal style={{ ['--d' as string]: `${i * 80}ms` }}>
                    <Photo src={a.image} alt="" sizes="96px" className="h-16 w-16 shrink-0 rounded-xl bg-white object-cover" />
                    <span><span className="block font-bold leading-snug">{t(`awards.items.${a.id}.t`)}</span><span className="text-sm text-white/70">{t(`awards.items.${a.id}.o`)}</span></span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to={to('/about/awards')} className="btn btn-give"><Icon name="award" className="h-4 w-4" />{t('home.awardsCta')}</Link>
                <Link to={to('/about/executive-director')} className="btn btn-glass">{t('nav.ed')}</Link>
              </div>
            </div>
          </div>
        </div>
        <div className="-mt-px bg-[#edf7e0]"><Hills tone="paper" /></div>
      </section>

      {/* NEWS */}
      <section className="wrap py-20 lg:py-24">
        <p className="kicker">{t('home.newsKicker')}</p>
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          <a href={news.ircc} target="_blank" rel="noopener" className="lift deep on-dark flex flex-col rounded-[1.75rem] p-8 text-white" data-reveal>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-give text-ink"><Icon name="news" className="h-6 w-6" /></span>
            <h3 className="mt-6 text-2xl">{t('news.irccTitle')}</h3>
            <p className="mt-3 flex-1 text-white/80">{t('news.irccText')}</p>
            <span className="mt-6 inline-flex items-center gap-2 font-bold text-lime">{t('news.irccLink')}<Icon name="arrowUp" className="flip h-4 w-4" /></span>
          </a>
          {[{ k: 'sudan', img: sudanImage }, { k: 'egypt', img: egyptImage }].map((nw, i) => (
            <Link key={nw.k} to={to(`/news#${nw.k}`)} className="lift edge group" data-reveal style={{ ['--d' as string]: `${(i + 1) * 90}ms` }}>
              <div className="overflow-hidden rounded-t-[1.75rem]"><Photo src={nw.img} alt="" sizes="(min-width:1024px) 30vw, 100vw" className="aspect-[16/9] w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105" /></div>
              <div className="p-6"><h3 className="text-2xl transition-colors group-hover:text-lagoon-deep">{t(`news.${nw.k}Title`)}</h3><p className="mt-2 line-clamp-3 text-muted">{t(`news.${nw.k}Text`)}</p></div>
            </Link>
          ))}
        </div>
      </section>

      {/* GALLERY: albums */}
      <section className="contours bg-white py-20 lg:py-28">
        <div className="wrap flex flex-wrap items-end justify-between gap-6">
          <div><p className="kicker">{t('home.galleryKicker')}</p><h2 className="mt-4 text-4xl sm:text-5xl">{t('home.galleryTitle')}</h2><p className="mt-3 max-w-xl text-muted">{t('home.galleryLead')}</p></div>
          <Link to={to('/events')} className="btn btn-ink">{t('ui.seeAll')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
        </div>
        <div className="wrap mt-10">
          <SwipeRow label={t('home.galleryTitle')} itemWidth="min(72vw, 18rem)">
            {albumCards.map((a) => (
              <Link key={a.id} to={to(`/events/${a.id}`)} className="group relative block overflow-hidden rounded-[1.5rem] shadow-[0_24px_40px_-30px_rgb(6_48_59/.6)]">
                <Photo src={a.cover} alt="" sizes="288px" className="aspect-[4/5] w-full object-cover transition-transform duration-[1.2s] group-hover:scale-110" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/95 via-ink/55 to-transparent p-5 pt-16 text-white">
                  <span className="inline-block rounded-full bg-give px-2.5 py-0.5 text-xs font-bold text-ink">{t(`events.albums.${a.id}.w`)}</span>
                  <span className="mt-2 block font-bold leading-snug">{t(`events.albums.${a.id}.t`)}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-white/80"><Icon name="expand" className="h-3.5 w-3.5" />{a.photos.length} {t('ui.photos')}</span>
                </span>
              </Link>
            ))}
          </SwipeRow>
        </div>
      </section>

      {/* FUNDERS & PARTNERS: logos travelling slowly */}
      <section className="border-y border-line bg-mist py-14">
        <div className="wrap"><p className="kicker">{t('home.funderKicker')}</p></div>
        <div className="marquee mt-7" style={{ ['--speed' as string]: '70s', ['--gap' as string]: '1rem' }}>
          {[0, 1].map((copy) => (
            <ul key={copy} className="marquee__track" aria-hidden={copy ? true : undefined}>
              {logos.map((p) => (
                <li key={p.name + copy}>
                  <Link to={to(p.href)} tabIndex={copy ? -1 : undefined} title={p.name} className="grid h-24 w-44 place-items-center rounded-2xl bg-white p-3 ring-1 ring-line transition-all hover:-translate-y-1 hover:shadow-[0_18px_30px_-20px_rgb(6_48_59/.45)] hover:ring-lagoon">
                    <img src={p.logo.replace(/\.webp$/, '-sm.webp')} alt={copy ? '' : p.name} loading="lazy" className="max-h-16 w-auto max-w-full object-contain" />
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      <ActBand />
    </>
  );
}
