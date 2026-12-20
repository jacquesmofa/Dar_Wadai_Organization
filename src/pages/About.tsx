import { useLang } from '../lib/i18n';
import { photos } from '../lib/content';
import Photo from '../components/Photo';
import Icon from '../components/Icon';
import { PageHero, SectionHead, Beads, JoinBand } from '../components/Bits';

export function About() {
  const { t, tv, to } = useLang();
  const values = tv<{ t: string; d: string }[]>('about.values');
  const guided = tv<string[]>('about.guided');
  return (
    <>
      <PageHero kicker={t('nav.about')} title={t('about.title')} lead={t('about.lead')} image={photos.about} crumbs={[{ to: to('/about'), label: t('nav.about') }]} />

      {/* Story */}
      <section className="wrap grid gap-14 py-20 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-7">
          <SectionHead kicker={t('about.storyKicker')} title={t('about.storyTitle')} />
          <div className="prose-w mt-6 text-lg leading-relaxed text-ink/85" data-reveal>
            <p>{t('about.story')}</p>
            <p>{t('about.story2')}</p>
          </div>
          <blockquote className="mt-10 border-s-2 border-gold ps-6 font-[family-name:var(--font-display)] text-2xl leading-snug sm:text-3xl" data-reveal>“{t('about.quote')}”</blockquote>
        </div>
        <div className="lg:col-span-5" data-reveal="zoom">
          <div className="arch mx-auto h-[30rem] max-w-sm"><Photo src={photos.story} alt="" sizes="(min-width:1024px) 24rem, 90vw" className="h-full w-full object-cover" /></div>
        </div>
      </section>

      {/* Purpose, vision, mission */}
      <section className="court py-20 lg:py-24">
        <div className="wrap grid gap-5 lg:grid-cols-3">
          {[['purposeTitle', 'about.purpose', 'heart'], ['visionTitle', 'home.vision', 'star'], ['missionTitle', 'home.mission', 'compass']].map(([h, p, ic], i) => (
            <article key={h} className="flex flex-col rounded-[2rem] bg-white p-8 ring-1 ring-sand" data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
              <span className="grid h-12 w-12 place-items-center rounded-full bg-lav text-violet ring-1 ring-line"><Icon name={ic} className="h-6 w-6" /></span>
              <h2 className="mt-5 text-3xl">{t(`about.${h}`)}</h2>
              <p className="mt-3 flex-1 text-lg leading-relaxed text-muted">{t(p)}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="wrap py-20 lg:py-28">
        <SectionHead kicker={t('about.valuesKicker')} title={t('about.valuesTitle')} lead={t('about.valuesLead')} />
        <ol className="mt-14 grid gap-x-10 gap-y-2 md:grid-cols-2">
          {values.map((v, i) => (
            <li key={i} className="flex gap-6 border-t border-line py-7" data-reveal style={{ ['--d' as string]: `${(i % 2) * 80}ms` }}>
              <span className="w-12 shrink-0 font-[family-name:var(--font-light)] text-4xl font-light text-gold">{String(i + 1).padStart(2, '0')}</span>
              <div><h3 className="text-2xl">{v.t}</h3><p className="mt-2 leading-relaxed text-muted">{v.d}</p></div>
            </li>
          ))}
        </ol>
        <div className="parch mt-14 flex flex-col items-center gap-6 rounded-[2rem] p-10 text-center ring-1 ring-sand" data-reveal>
          <p className="kicker center">{t('about.guidedTitle')}</p>
          <ul className="flex flex-wrap justify-center gap-3">{guided.map((g) => <li key={g} className="rounded-full bg-white px-6 py-3 font-[family-name:var(--font-display)] text-xl font-semibold ring-1 ring-sand">{g}</li>)}</ul>
          <Beads n={9} />
        </div>
      </section>

      <section className="relative isolate overflow-hidden">
        <Photo src={photos.purpose} alt="" sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(244_243_253/.94),rgb(244_243_253/.45))]" />
        <div className="wrap py-28 text-center lg:py-36">
          <p className="mx-auto max-w-3xl font-[family-name:var(--font-display)] text-3xl leading-snug sm:text-5xl" data-reveal>{t('home.vision')}</p>
        </div>
      </section>

      <JoinBand />
    </>
  );
}
