import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { programs, shownPrograms } from '../lib/content';
import Photo from '../components/Photo';
import Icon from '../components/Icon';
import Lightbox from '../components/Lightbox';
import { PageHero, ContactStrip, JoinBand, SectionHead } from '../components/Bits';
import NotFound from './NotFound';

export function Programs() {
  const { t, to } = useLang();
  const progs = shownPrograms();
  return (
    <>
      <PageHero kicker={t('nav.programs')} title={t('programs.title')} lead={t('programs.lead')} crumbs={[{ to: to('/programs'), label: t('nav.programs') }]} />
      <section className="wrap space-y-20 py-20 lg:space-y-28 lg:py-28">
        {progs.map((p, i) => (
          <article key={p.id} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
            <Link to={to(`/programs/${p.id}`)} className={`group lg:col-span-5 ${i % 2 ? 'lg:order-2' : ''}`} data-reveal="zoom">
              <div className="arch mx-auto h-[26rem] max-w-sm sm:h-[30rem]"><Photo src={p.photos[0]} alt="" sizes="(min-width:1024px) 24rem, 90vw" className="h-full w-full object-cover" /></div>
            </Link>
            <div className="lg:col-span-7" data-reveal>
              <span className="font-[family-name:var(--font-light)] text-6xl font-light text-lilac">0{i + 1}</span>
              <h2 className="mt-2 text-4xl sm:text-5xl">{t(`programs.list.${p.id}.name`)}</h2>
              <p className="mt-5 text-lg leading-relaxed text-muted">{t(`programs.list.${p.id}.lead`)}</p>
              <Link to={to(`/programs/${p.id}`)} className="btn btn-ink mt-8">{t('ui.learnMore')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
            </div>
          </article>
        ))}
      </section>
      <section className="wrap pb-6">
        <div className="parch rounded-[2rem] p-10 text-center ring-1 ring-sand" data-reveal>
          <h2 className="text-3xl sm:text-4xl">{t('programs.joinTitle')}</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{t('programs.joinText')}</p>
          <Link to={to('/contact')} className="btn btn-gold mt-8">{t('programs.joinCta')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
        </div>
      </section>
      <JoinBand />
    </>
  );
}

export function Program() {
  const { id } = useParams();
  const { t, tv, to } = useLang();
  const p = programs.find((x) => x.id === id);
  const [open, setOpen] = useState<number | null>(null);
  if (!p) return <NotFound />;
  const k = `programs.list.${p.id}`;
  const help = tv<string[]>(`${k}.help`);
  const note = t(`${k}.note`).replace(/[\u200b-\u2064]/g, '') ? t(`${k}.note`) : '';
  const others = shownPrograms().filter((x) => x.id !== p.id);
  return (
    <>
      <PageHero kicker={t('nav.programs')} title={t(`${k}.name`)} lead={t(`${k}.lead`)} image={p.photos[0]}
        crumbs={[{ to: to('/programs'), label: t('nav.programs') }, { to: to(`/programs/${p.id}`), label: t(`${k}.name`) }]} />
      <section className="wrap grid gap-14 py-20 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-7">
          <p className="text-xl leading-relaxed text-ink/90" data-reveal>{t(`${k}.intro`)}</p>
          <h2 className="mt-12 text-3xl" data-reveal>{t(`${k}.helpTitle`)}</h2>
          <ul className="mt-6 space-y-3">
            {help.map((h, i) => (
              <li key={i} className="flex gap-4 rounded-2xl bg-lav p-5 ring-1 ring-line" data-reveal style={{ ['--d' as string]: `${i * 60}ms` }}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-green-deep ring-1 ring-line"><Icon name="check" className="h-4 w-4" /></span>
                <span className="text-lg leading-relaxed">{h}</span>
              </li>
            ))}
          </ul>
          {note && <p className="mt-6 rounded-2xl bg-peach p-5 text-ink/90 ring-1 ring-sand">{note}</p>}
          <ContactStrip />
        </div>
        <aside className="space-y-6 lg:col-span-5">
          <div className="parch rounded-[2rem] p-7 ring-1 ring-sand" data-reveal>
            <p className="kicker">{t(`${k}.forTitle`)}</p>
            <p className="mt-4 text-lg leading-relaxed">{t(`${k}.for`)}</p>
          </div>
          <div className="grid grid-cols-2 gap-3" data-reveal>
            {p.photos.slice(1).map((src, i) => (
              <button key={src} type="button" onClick={() => setOpen(i + 1)} className={`overflow-hidden rounded-[1.4rem] ${i === 0 ? 'col-span-2' : ''}`}>
                <Photo src={src} alt="" sizes="(min-width:1024px) 20rem, 50vw" className={`w-full object-cover transition-transform duration-700 hover:scale-105 ${i === 0 ? 'aspect-[16/10]' : 'aspect-square'}`} />
              </button>
            ))}
          </div>
        </aside>
      </section>
      <section className="court py-20">
        <div className="wrap">
          <SectionHead kicker={t('ui.otherPrograms')} title={t('programs.title')} />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {others.map((o) => (
              <Link key={o.id} to={to(`/programs/${o.id}`)} className="lift group flex items-center gap-5 rounded-[2rem] bg-white p-4 ring-1 ring-sand">
                <div className="arch-sm h-28 w-24 shrink-0 overflow-hidden"><Photo src={o.photos[0]} alt="" sizes="120px" className="h-full w-full object-cover" /></div>
                <div><h3 className="text-xl group-hover:text-violet">{t(`programs.list.${o.id}.name`)}</h3><p className="mt-1 text-sm text-muted">{t(`programs.list.${o.id}.short`)}</p></div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      {open !== null && <Lightbox shots={p.photos.map((src) => ({ src, alt: '' }))} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />}
    </>
  );
}
