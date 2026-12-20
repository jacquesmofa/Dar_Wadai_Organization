import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { yearText, reportList, site, people, reports, awards, funders, partners, money, num } from '../lib/content';
import Photo from '../components/Photo';
import Icon from '../components/Icon';
import Lightbox from '../components/Lightbox';
import { PageHero, ActBand, Initials } from '../components/Bits';
import { edit, useEditVersion } from '../editor/flag';

const crumbAbout = (t: (k: string) => string, to: (p: string) => string, p: string, k: string) => [{ to: to('/about'), label: t('nav.about') }, ...(p === '/about' ? [] : [{ to: to(p), label: t(k) }])];

/** Small "About" sub-navigation shown under each About page. */
function AboutNav() {
  const { t, to, base } = useLang();
  const items = [['/about', 'nav.aboutWori'], ['/about/mission', 'nav.mission'], ['/about/executive-director', 'nav.ed'], ['/about/board', 'nav.board'], ['/about/team', 'nav.team'], ['/about/annual-reports', 'nav.reports'], ['/about/awards', 'nav.awards'], ['/about/funders', 'nav.funders'], ['/about/partners', 'nav.partners']];
  return (
    <nav aria-label={t('nav.about')} className="border-b border-line bg-white">
      <ul className="wrap snap-row py-3" style={{ gridAutoColumns: 'max-content' }}>
        {items.map(([p, k]) => <li key={p}><Link to={to(p)} aria-current={base === p ? 'page' : undefined} className={`block whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${base === p ? 'bg-ink text-white' : 'hover:bg-mist'}`}>{t(k)}</Link></li>)}
      </ul>
    </nav>
  );
}

export function About() {
  const { t, tv, to } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('about.title')} lead={t('about.lead')} image={site.slides[7].image} crumbs={crumbAbout(t, to, '/about', 'nav.aboutWori')} />
      <AboutNav />
      <section className="wrap grid gap-12 py-16 lg:grid-cols-12 lg:py-24">
        <div className="prose-w text-lg text-ink/85 lg:col-span-7">
          <p className="text-2xl leading-snug text-ink" style={{ fontFamily: 'var(--font-display)' }}>{t('about.p1')}</p>
          <p>{t('about.p2')}</p>
          <p>{t('about.p3')}</p>
          <p className="!mt-8 inline-block rounded-2xl bg-leaf-soft px-5 py-3 font-bold">{t('about.taglineLabel')}: “{t('about.tagline')}”</p>
        </div>
        <div className="space-y-4 lg:col-span-5">
          <Photo src={site.officePhoto} alt="10 Milner Business Court, Scarborough" sizes="(min-width:1024px) 38vw, 100vw" className="aspect-[4/3] w-full rounded-[2rem] object-cover" />
          <div className="rounded-[1.5rem] bg-white p-6 ring-1 ring-line">
            <p className="flex items-center gap-2 font-bold"><Icon name="pin" className="h-5 w-5 text-lagoon-deep" />{t('about.regionsTitle')}</p>
            <p className="mt-2 text-muted">{t('about.regions')}</p>
            <p className="mt-4 text-sm text-muted">{t('ui.charity')} <span dir="ltr">{site.charity}</span></p>
          </div>
        </div>
      </section>
      <section className="bg-white py-16 lg:py-24">
        <div className="wrap">
          <h2 className="text-3xl sm:text-4xl">{t('about.clustersTitle')}</h2>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tv<string[]>('about.clusters').map((c, i) => <li key={c} className="rounded-2xl bg-mist p-5 ring-1 ring-line" data-reveal style={{ ['--d' as string]: `${i * 60}ms` }}><span className="text-3xl text-lagoon-deep" style={{ fontFamily: 'var(--font-display)' }}>{i + 1}</span><p className="mt-2 font-semibold">{c}</p></li>)}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to={to('/about/mission')} className="btn btn-ink">{t('nav.mission')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
            <Link to={to('/services')} className="btn btn-line">{t('ui.allPrograms')}</Link>
          </div>
        </div>
      </section>
      <ActBand />
    </>
  );
}

export function Mission() {
  const { t, tv, to } = useLang();
  const values = tv<{ n: string; t: string }[]>('about.values');
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('nav.mission')} lead={t('about.tagline')} crumbs={crumbAbout(t, to, '/about/mission', 'nav.mission')} />
      <AboutNav />
      <section className="wrap grid gap-5 py-16 md:grid-cols-2 lg:py-20">
        <div className="rounded-[2rem] bg-leaf-soft p-8 sm:p-10" data-reveal><p className="kicker">{t('about.missionTitle')}</p><p className="mt-5 text-2xl leading-snug sm:text-3xl" style={{ fontFamily: 'var(--font-display)' }}>{t('about.mission')}</p></div>
        <div className="rounded-[2rem] bg-lagoon-soft p-8 sm:p-10" data-reveal style={{ ['--d' as string]: '90ms' }}><p className="kicker">{t('about.visionTitle')}</p><p className="mt-5 text-2xl leading-snug sm:text-3xl" style={{ fontFamily: 'var(--font-display)' }}>{t('about.vision')}</p></div>
      </section>
      <section className="wrap pb-16 lg:pb-24">
        <h2 className="text-3xl sm:text-4xl">{t('about.valuesTitle')}</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {values.map((v, i) => (
            <li key={v.n} className="rounded-2xl bg-white p-6 ring-1 ring-line" data-reveal style={{ ['--d' as string]: `${(i % 3) * 70}ms` }}>
              <p className="flex items-center gap-3 text-xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-sm text-leaf">{i + 1}</span>{v.n}</p>
              <p className="mt-3 text-muted">{v.t}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 rounded-2xl bg-foam p-6 text-lg font-semibold">{t('about.guided')}</p>
      </section>
      <ActBand />
    </>
  );
}

export function Director() {
  const { t, to } = useLang();
  const orgs = ['UNHCR', 'UNESCO', 'ICRC', 'WFP', 'Overseas Processing Entity', 'Australian High Commission', 'Joint Voluntary Agency', 'US Refugee Program', 'Church World Service', 'YMCA of Greater Toronto', 'Catholic Crosscultural Services'];
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('ed.title')} crumbs={crumbAbout(t, to, '/about/executive-director', 'nav.ed')} />
      <AboutNav />
      <section className="wrap grid gap-12 py-16 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-4">
          <div className="sticky top-28">
            <Photo src={people.ed.photo} alt={people.ed.name} priority sizes="(min-width:1024px) 30vw, 100vw" className="aspect-[4/5] w-full rounded-[2rem] object-cover object-top" />
            <p className="mt-5 text-2xl" style={{ fontFamily: 'var(--font-display)' }}>{people.ed.name}</p>
            <p className="text-muted">{t('ed.role')}</p>
            <a href={people.ed.linkedin} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-2 font-bold text-lagoon-deep"><Icon name="LinkedIn" className="h-4 w-4" />{t('ed.linkedin')}</a>
          </div>
        </div>
        <div className="lg:col-span-8">
          <div className="prose-w text-lg text-ink/85"><p className="text-2xl leading-snug text-ink" style={{ fontFamily: 'var(--font-display)' }}>{t('ed.p1')}</p><p>{t('ed.p2')}</p><p>{t('ed.p3')}</p></div>
          <h2 className="mt-12 text-2xl">{t('ed.worked')}</h2>
          <ul className="mt-5 flex flex-wrap gap-2" dir="ltr">{orgs.map((o) => <li key={o} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line">{o}</li>)}</ul>
          <Link to={to('/about/awards')} className="btn btn-ink mt-10"><Icon name="award" className="h-4 w-4" />{t('ed.awardsCta')}</Link>
        </div>
      </section>
      <ActBand />
    </>
  );
}

function Person({ name, role, photo, phone }: { name: string; role: string; photo?: string; phone?: string }) {
  return (
    <li className="overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-line" data-reveal>
      <div className="aspect-[4/5] overflow-hidden bg-leaf-soft">{photo ? <Photo src={photo} alt={name} sizes="(min-width:1024px) 22vw, 50vw" className="h-full w-full object-cover object-top" /> : <Initials name={name} />}</div>
      <div className="p-5">
        <p className="text-sm font-semibold text-lagoon-deep">{role}</p>
        <p className="mt-1 text-lg font-bold leading-snug">{name}</p>
        {phone && <a href={`tel:+1${phone.replace(/\D/g, '')}`} className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink" dir="ltr"><Icon name="phone" className="h-4 w-4" />{phone}</a>}
      </div>
    </li>
  );
}

export function Board() {
  const { t, tv, to } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('board.title')} lead={t('board.lead')} crumbs={crumbAbout(t, to, '/about/board', 'nav.board')} />
      <AboutNav />
      <section className="wrap py-16 lg:py-20">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {people.board.map((b) => <Person key={b.name} name={b.name} role={t(`board.roles.${b.role}`)} photo={b.photo} />)}
        </ul>
        <div className="mt-14 rounded-[2rem] bg-white p-7 ring-1 ring-line sm:p-10">
          <h2 className="text-2xl sm:text-3xl">{t('board.dutiesTitle')}</h2>
          <ol className="mt-6 grid gap-2.5 sm:grid-cols-2">{tv<string[]>('board.duties').map((d, i) => <li key={d} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-leaf-soft text-sm font-bold">{i + 1}</span>{d}</li>)}</ol>
          <p className="mt-5 text-sm text-muted">{t('board.dutiesSource')}</p>
        </div>
      </section>
      <ActBand />
    </>
  );
}

export function Team() {
  const { t, to } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('team.title')} lead={t('team.lead')} crumbs={crumbAbout(t, to, '/about/team', 'nav.team')} />
      <AboutNav />
      <section className="wrap py-16 lg:py-20">
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {people.team.map((m) => <Person key={m.name} name={m.name} role={t(`team.roles.${m.role}`)} photo={m.photo} phone={m.phone} />)}
        </ul>
        <div className="mt-16 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-3xl sm:text-4xl">{t('team.volunteersTitle')}</h2>
            <p className="mt-3 text-lg text-muted">{t('team.volunteersLead')}</p>
            <div className="mt-8 rounded-[1.75rem] bg-leaf p-7 text-ink">
              <p className="text-xl font-bold">{t('team.joinTitle')}</p>
              <p className="mt-2">{t('team.joinText')}</p>
              <Link to={to('/volunteer')} className="btn btn-ink mt-5">{t('nav.volunteer')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
            </div>
          </div>
          <ul className="grid content-start gap-3 sm:grid-cols-2 lg:col-span-7" dir="ltr">
            {people.volunteers.map((v) => <li key={v} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line"><span className="h-11 w-11 shrink-0 overflow-hidden rounded-full"><Initials name={v} /></span><span className="font-semibold">{v}</span></li>)}
          </ul>
        </div>
      </section>
      <ActBand />
    </>
  );
}

export function Reports() {
  const { t, to, info } = useLang();
  const s = reports.stats;
  const year = yearText(s.year, info.locale), prev = yearText(s.year - 1, info.locale);
  const docs = reportList();
  useEditVersion();
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('reports.title')} lead={t('reports.lead')} crumbs={crumbAbout(t, to, '/about/annual-reports', 'nav.reports')} />
      <AboutNav />
      <section className="wrap py-16 lg:py-20">
        <ul className="grid gap-5 md:grid-cols-3">
          {docs.map((r, i) => (
            <li key={r.id} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }} className="relative">
              <a href={r.pdf} target="_blank" rel="noopener" className="lift group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-line">
                <div className="overflow-hidden bg-foam p-6">
                  {r.cover
                    ? <img src={r.cover} alt="" loading="lazy" className="mx-auto aspect-[17/22] w-3/4 rounded-md object-cover shadow-xl transition-transform duration-700 group-hover:-rotate-2 group-hover:scale-105" />
                    : <div aria-hidden className="mx-auto grid aspect-[17/22] w-3/4 place-items-center rounded-md bg-[image:var(--grad-brand)] text-5xl font-bold text-ink shadow-xl" style={{ fontFamily: 'var(--font-display)' }} dir="ltr">{r.year}</div>}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  {i === 0 && <span className="mb-2 self-start rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf-deep">{t('reports.latest')}</span>}
                  <h2 className="text-2xl">{t(`reports.${r.id}`)}</h2>
                  <p className="mt-2 flex-1 text-muted">{t(`reports.${r.id}Text`)}</p>
                  <span className="mt-5 inline-flex items-center gap-2 font-bold text-lagoon-deep"><Icon name="download" className="h-5 w-5" />{t('ui.openPdf')}{r.pages ? ` · ${r.pages} ${t('reports.pages')}` : ''}</span>
                </div>
              </a>
              {edit.active && <ReportTools id={r.id} />}
            </li>
          ))}
        </ul>
      </section>

      <section className="on-dark soft py-16 text-white lg:py-24">
        <div className="wrap">
          <h2 className="text-3xl sm:text-4xl">{t('reports.highlightsTitle', { year })}</h2>
          <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[[num(s.served, info.locale), 'h1'], [`${num(s.since2020, info.locale)}+`, 'h2'], ...(s.growth ? [[`+${s.growth}%`, 'h3']] : []), [String(s.clusters), 'h4']].map(([v, k]) => (
              <div key={k} className="rounded-[1.5rem] bg-white/5 p-6 ring-1 ring-white/10"><dd className="text-4xl text-leaf sm:text-5xl" style={{ fontFamily: 'var(--font-display)' }} dir="ltr">{v}</dd><dt className="mt-2 text-sm text-white/75">{t(`reports.${k}`, { prev })}</dt></div>
            ))}
          </dl>
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            {['chair', 'ceo'].map((k) => (
              <figure key={k} className="rounded-[1.75rem] bg-white/5 p-7 ring-1 ring-white/10">
                <p className="kicker">{t(`reports.${k}Title`)}</p>
                <blockquote className="mt-4 text-lg leading-relaxed text-white/90">“{t(`reports.${k}Quote`)}”</blockquote>
                <figcaption className="mt-4 font-bold">{t(`reports.${k}Name`)}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap grid gap-12 py-16 lg:grid-cols-12 lg:py-24">
        {s.rows?.length ? <div className="lg:col-span-7">
          <h2 className="text-2xl sm:text-3xl">{t('reports.tableTitle', { year })}</h2>
          <div className="mt-6 overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-line">
            <table className="w-full text-start">
              <thead className="bg-foam text-sm"><tr><th className="p-4 text-start">{t('reports.colProgram')}</th><th className="p-4 text-end">{t('reports.colClients')}</th></tr></thead>
              <tbody>
                {s.rows.map(([k, n]) => (
                  <tr key={k as string} className="border-t border-line">
                    <td className="p-4">{t(`reports.rows.${k}`)}<span aria-hidden className="mt-2 block h-1.5 rounded-full bg-leaf" style={{ width: `${Math.max(4, ((n as number) / 501) * 100)}%` }} /></td>
                    <td className="p-4 text-end text-lg font-bold" dir="ltr">{num(n as number, info.locale)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-ink bg-mist"><td className="p-4 font-bold">{t('reports.rows.total')}</td><td className="p-4 text-end text-lg font-bold" dir="ltr">{num(s.served, info.locale)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-muted">{t('home.statsSource', { year })}</p>
        </div> : null}
        <div className="lg:col-span-5">
          <h2 className="text-2xl sm:text-3xl">{t('reports.money2020')}</h2>
          <ul className="mt-6 space-y-4">
            {reports.years.map((y) => (
              <li key={y.year} className="rounded-[1.5rem] bg-white p-5 ring-1 ring-line">
                <p className="text-2xl" style={{ fontFamily: 'var(--font-display)' }}>{y.year}</p>
                {[['revenue', y.revenue, 'bg-lagoon'], ['expenses', y.expenses, 'bg-leaf'], ['refugeeSupport', y.refugee, 'bg-give']].map(([k, v, c]) => (
                  <div key={k as string} className="mt-3">
                    <div className="flex justify-between text-sm"><span>{t(`reports.${k}`)}</span><span className="font-bold" dir="ltr">{money(v as number, info.locale)}</span></div>
                    <span aria-hidden className={`mt-1 block h-2 rounded-full ${c}`} style={{ width: `${((v as number) / 554135) * 100}%` }} />
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <ActBand />
    </>
  );
}

export function Awards() {
  const { t, to } = useLang();
  const [view, setView] = useState<number | null>(null);
  const shots = awards.map((a) => ({ src: a.image, alt: t(`awards.items.${a.id}.t`) }));
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('awards.title')} lead={t('awards.lead')} crumbs={crumbAbout(t, to, '/about/awards', 'nav.awards')} />
      <AboutNav />
      <section className="wrap py-16 lg:py-20">
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {awards.map((a, i) => (
            <li key={a.id} className="flex flex-col overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-line" data-reveal style={{ ['--d' as string]: `${(i % 3) * 70}ms` }}>
              <button type="button" onClick={() => setView(i)} className="group relative block overflow-hidden bg-foam" aria-label={shots[i].alt}>
                <Photo src={a.image} alt={shots[i].alt} sizes="(min-width:1024px) 30vw, (min-width:768px) 45vw, 100vw" className="aspect-[4/3] w-full object-contain p-3 transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow"><Icon name="expand" className="h-4 w-4" /></span>
              </button>
              <div className="flex-1 p-6">
                <p className="text-sm font-semibold text-lagoon-deep">{t(`awards.items.${a.id}.o`)}</p>
                <h2 className="mt-2 text-xl leading-snug">{t(`awards.items.${a.id}.t`)}</h2>
                <p className="mt-3 text-muted">{t(`awards.items.${a.id}.d`)}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-14 rounded-[2rem] deep p-8 text-white on-dark sm:p-12">
          <h2 className="text-3xl sm:text-4xl">{t('awards.closingTitle')}</h2>
          <p className="mt-4 max-w-2xl text-lg text-white/80">{t('awards.closing')}</p>
          <Link to={to('/about/executive-director')} className="btn btn-leaf mt-7">{t('nav.ed')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
        </div>
      </section>
      {view !== null && <Lightbox shots={shots} index={view} onIndex={setView} onClose={() => setView(null)} />}
    </>
  );
}

export function Funders() {
  const { t, to } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('funders.title')} crumbs={crumbAbout(t, to, '/about/funders', 'nav.funders')} />
      <AboutNav />
      <section className="wrap py-16 lg:py-20">
        <p className="max-w-3xl text-xl leading-relaxed">{t('funders.lead')}</p>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {funders.map((f) => (
            <li key={f.id}>
              <a href={f.url} target="_blank" rel="noopener" className="lift flex h-full flex-col rounded-[1.75rem] bg-white p-7 ring-1 ring-line">
                <img src={f.logo} alt={f.name} loading="lazy" className="h-24 w-auto max-w-full self-start object-contain" />
                <p className="mt-6 text-xl font-bold">{f.name}</p>
                <p className="mt-1 text-muted">{t(`funders.${f.id}`)}</p>
                {f.id === 'sbcci' && <p className="mt-3 text-sm text-muted">{t('funders.sbcciText')}</p>}
                <Icon name="arrowUp" className="flip mt-5 h-5 w-5 text-lagoon-deep" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-10 max-w-3xl rounded-2xl bg-foam p-6">{t('funders.also')}</p>
      </section>
      <ActBand />
    </>
  );
}

export function Partners() {
  const { t, to } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('partners.title')} lead={t('partners.lead')} crumbs={crumbAbout(t, to, '/about/partners', 'nav.partners')} />
      <AboutNav />
      <section className="wrap py-16 lg:py-20">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {partners.map((p) => {
            const inner = (<><span className="grid h-28 place-items-center rounded-xl bg-white p-3"><img src={p.logo} alt="" loading="lazy" className="max-h-24 w-auto max-w-full object-contain" /></span><span className="mt-4 block font-semibold leading-snug">{p.name}</span></>);
            return <li key={p.name}>{p.url ? <a href={p.url} target="_blank" rel="noopener" className="lift block h-full rounded-[1.5rem] bg-mist p-4 ring-1 ring-line">{inner}</a> : <div className="block h-full rounded-[1.5rem] bg-mist p-4 ring-1 ring-line">{inner}</div>}</li>;
          })}
        </ul>
      </section>
      <ActBand />
    </>
  );
}

/** Editor only: replace the PDF of a report, or remove the report. */
function ReportTools({ id }: { id: string }) {
  const b = 'rounded-full bg-white/95 px-3 py-1.5 text-sm font-bold text-ink shadow ring-1 ring-line hover:bg-lagoon-soft';
  return (
    <div data-editor-ui className="absolute end-3 top-3 flex gap-1.5">
      <button type="button" className={b} onClick={() => edit.onReport?.(id, 'pdf')}>Replace PDF</button>
      <button type="button" className={`${b} text-[#9f2219]`} onClick={() => edit.onReport?.(id, 'remove')}>Remove</button>
    </div>
  );
}
