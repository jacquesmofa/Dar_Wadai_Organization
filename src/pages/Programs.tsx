import { useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { programs, GROUPS, news, shownPrograms } from '../lib/content';
import Photo from '../components/Photo';
import Icon from '../components/Icon';
import Lightbox from '../components/Lightbox';
import { PageHero, ProgramCard, ContactStrip, ActBand, GROUP_TONE } from '../components/Bits';
import NotFound from './NotFound';

export function Programs() {
  const { t, tv, to } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.programs')} title={t('programs.title')} lead={t('programs.lead')} image={programs[0].photos[0]} crumbs={[{ to: to('/services'), label: t('nav.programs') }]} />
      <div className="wrap py-14 lg:py-20">
        {GROUPS.map((g) => (
          <section key={g} className="mb-16" aria-labelledby={`g-${g}`}>
            <h2 id={`g-${g}`} className="text-3xl sm:text-4xl">{t(`groups.${g}`)}</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {shownPrograms().filter((p) => p.group === g).map((p) => <li key={p.id}><ProgramCard p={p} /></li>)}
            </ul>
          </section>
        ))}
        <section className="rounded-[2rem] bg-white p-7 ring-1 ring-line sm:p-10">
          <h2 className="text-3xl">{t('programs.orientTitle')}</h2>
          <p className="mt-3 max-w-2xl text-muted">{t('programs.orientLead')}</p>
          <ul className="mt-6 flex flex-wrap gap-2">{tv<string[]>('programs.orient').map((o) => <li key={o} className="rounded-full bg-mist px-4 py-2 text-sm font-semibold ring-1 ring-line">{o}</li>)}</ul>
        </section>
      </div>
      <ActBand />
    </>
  );
}

type Block = { h?: string; p?: string[]; list?: string[]; chips?: string[]; cards?: { t: string; d: string }[]; links?: { label: string; url: string }[]; calendar?: { m: string; e: string }[] };

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-10">
      {blocks.map((b, i) => (
        <section key={i} data-reveal>
          {b.h && <h2 className="text-2xl sm:text-3xl">{b.h}</h2>}
          {b.p && !b.list && <div className="prose-w mt-4 text-[1.07rem] text-ink/85">{b.p.map((x) => <p key={x}>{x}</p>)}</div>}
          {b.p && b.list && <div className="prose-w mt-4 text-[1.07rem] text-ink/85"><p>{b.p[0]}</p></div>}
          {b.list && (
            <ul className={`mt-5 grid gap-2.5 ${b.list.length > 8 ? 'sm:grid-cols-2' : ''}`}>
              {b.list.map((x) => <li key={x} className="flex gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-line"><Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-leaf" /><span>{x}</span></li>)}
            </ul>
          )}
          {b.p && b.list && b.p.length > 1 && <div className="prose-w mt-5 text-[1.07rem] text-ink/85">{b.p.slice(1).map((x) => <p key={x}>{x}</p>)}</div>}
          {b.chips && <ul className="mt-5 flex flex-wrap gap-2">{b.chips.map((c) => <li key={c} className="rounded-full bg-lagoon-soft px-4 py-2 font-semibold">{c}</li>)}</ul>}
          {b.cards && (
            <ul className="mt-6 grid gap-4 sm:grid-cols-3">
              {b.cards.map((c) => <li key={c.t} className="rounded-2xl bg-leaf-soft p-5"><p className="font-bold">{c.t}</p><p className="mt-2 text-sm">{c.d}</p></li>)}
            </ul>
          )}
          {b.links && (
            <ul className="mt-5 grid gap-3">
              {b.links.map((l) => (
                <li key={l.url + l.label}><a href={l.url} target="_blank" rel="noopener" className="lift flex items-center justify-between gap-4 rounded-2xl bg-white p-5 font-semibold ring-1 ring-line"><span className="flex items-center gap-3"><Icon name="doc" className="h-6 w-6 shrink-0 text-lagoon-deep" />{l.label}</span><Icon name="arrowUp" className="flip h-5 w-5 shrink-0" /></a></li>
              ))}
            </ul>
          )}
          {b.calendar && (
            <ol className="mt-6 grid gap-3 sm:grid-cols-2">
              {b.calendar.map((c) => <li key={c.e} className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-line"><span className="grid h-14 min-w-14 place-items-center rounded-xl bg-ink px-2 text-center text-xs font-bold text-leaf">{c.m}</span><span className="font-semibold">{c.e}</span></li>)}
            </ol>
          )}
        </section>
      ))}
    </div>
  );
}

export function Program() {
  const { id } = useParams();
  const { t, tv, to } = useLang();
  const [view, setView] = useState<number | null>(null);
  const p = programs.find((x) => x.id === id);
  if (!p) return <NotFound />;
  const k = `programs.list.${p.id}`;
  const blocks = tv<Block[]>(`${k}.blocks`);
  const shots = p.photos.map((src) => ({ src, alt: t(`${k}.name`) }));
  return (
    <>
      <PageHero kicker={t(`groups.${p.group}`)} title={t(`${k}.name`)} lead={t(`${k}.lead`)} image={p.photos[0]}
        crumbs={[{ to: to('/services'), label: t('nav.programs') }, { to: to(`/services/${p.id}`), label: t(`${k}.name`) }]}>
        {!p.photos[0] && <span aria-hidden className={`mt-8 grid h-16 w-16 place-items-center rounded-2xl ${GROUP_TONE[p.group]}`}><Icon name={p.icon} className="h-8 w-8" /></span>}
      </PageHero>
      <div className="wrap grid gap-12 py-14 lg:grid-cols-12 lg:py-20">
        <article className="lg:col-span-8">
          {p.id === 'sponsorship' && (
            <div className="mb-10 flex gap-4 rounded-2xl bg-[#fbe9e1] p-5 ring-1 ring-leaf/30" role="note">
              <Icon name="news" className="mt-0.5 h-6 w-6 shrink-0 text-leaf-deep" />
              <div><p className="font-semibold">{t(`${k}.notice`)}</p><a href={news.ircc} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1.5 font-bold text-leaf-deep underline underline-offset-4">{t(`${k}.noticeLink`)}<Icon name="arrowUp" className="flip h-4 w-4" /></a></div>
            </div>
          )}
          {p.photos.length > 1 && (
            <ul className="mb-12 grid grid-cols-3 gap-2 sm:gap-3">
              {p.photos.slice(0, 3).map((src, i) => (
                <li key={src}><button type="button" onClick={() => setView(i)} className="group block w-full overflow-hidden rounded-2xl"><Photo src={src} alt={shots[i].alt} sizes="(min-width:1024px) 20vw, 33vw" className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-105" /></button></li>
              ))}
            </ul>
          )}
          <Blocks blocks={blocks} />
          {p.id !== 'ircc' && <ContactStrip />}
        </article>
        <aside className="lg:col-span-4">
          <nav aria-label={t('nav.programs')} className="sticky top-28 rounded-[1.75rem] bg-white p-3 ring-1 ring-line">
            <p className="px-3 pb-2 pt-3 text-sm font-bold uppercase tracking-wider text-muted">{t('nav.programs')}</p>
            <ul>
              {shownPrograms().map((x) => (
                <li key={x.id}><NavLink to={to(`/services/${x.id}`)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[.95rem] ${isActive ? 'bg-ink font-semibold text-white' : 'hover:bg-mist'}`}><Icon name={x.icon} className="h-5 w-5 shrink-0 opacity-70" />{t(`programs.list.${x.id}.name`)}</NavLink></li>
              ))}
            </ul>
            <Link to={to('/services')} className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-mist px-3 py-3 text-sm font-bold">{t('ui.allPrograms')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
          </nav>
        </aside>
      </div>
      {view !== null && <Lightbox shots={shots} index={view} onIndex={setView} onClose={() => setView(null)} />}
      <ActBand />
    </>
  );
}
