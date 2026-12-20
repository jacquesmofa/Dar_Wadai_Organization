import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { site, shownPrograms, needs, photos } from '../lib/content';
import { withBase } from '../lib/base';
import Photo from '../components/Photo';
import Icon from '../components/Icon';
import { Ring, Beads, SectionHead, JoinBand } from '../components/Bits';
import { edit } from '../editor/flag';

/** Photos inside the ring change every few seconds (paused for reduced motion). */
function useCycle(n: number, ms = 5500) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (n < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(id);
  }, [n, ms]);
  return i;
}

export default function Home() {
  const { t, to } = useLang();
  const slides = site.slides;
  const cur = useCycle(slides.length);
  const progs = shownPrograms();
  return (
    <>
      {/* HERO: dawn light, the Arabic name as a watermark, the emblem's ring turning around photos */}
      <section className="dawn -mt-[5.25rem] pt-[5.25rem]">
        <div aria-hidden className="watermark start-[-2rem] top-24 text-[10rem] sm:text-[15rem] lg:text-[19rem]">منظمة دار وداي</div>
        <div className="wrap relative grid items-center gap-12 pb-20 pt-10 lg:grid-cols-12 lg:pb-28 lg:pt-20">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-2 text-sm font-medium ring-1 ring-line" data-reveal><span className="h-2 w-2 rounded-full bg-green" />{t('home.kicker')}</p>
            <h1 className="mt-7 text-[3rem] leading-[1.02] sm:text-7xl lg:text-[4.3rem] xl:text-[5.3rem]" data-reveal style={{ ['--d' as string]: '80ms' }}>
              {t('home.h1a')} <span className="text-hope">{t('home.h1b')}</span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl" data-reveal style={{ ['--d' as string]: '160ms' }}>{t('home.lead')}</p>
            <div className="mt-9 flex flex-wrap gap-3" data-reveal style={{ ['--d' as string]: '240ms' }}>
              <Link to={to('/programs')} className="btn btn-ink">{t('home.ctaPrograms')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
              <Link to={to('/get-involved')} className="btn btn-ghost">{t('home.ctaInvolved')}</Link>
            </div>
            <Beads n={13} className="mt-12" />
          </div>
          <div className="relative lg:col-span-5" data-reveal="zoom">
            <Ring text={t('home.ring')} className="mx-auto w-full max-w-[34rem]">
              {slides.map((s, i) => (
                <div key={s.id} className={`slide ${i === cur ? 'on' : ''}`} aria-hidden={i !== cur}>
                  <Photo src={s.image} alt={i === cur ? t(`home.slides.${s.id}`) : ''} priority={i === 0} sizes="(min-width:1024px) 30rem, 80vw" className="h-full w-full object-cover" />
                </div>
              ))}
            </Ring>
            {edit.active && <button type="button" data-editor-ui onClick={() => edit.onOpen?.('slides')} className="absolute start-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-lg ring-1 ring-line">🖼 Banner photos</button>}
            <div className="absolute -start-2 bottom-8 hidden rounded-2xl bg-white/95 px-5 py-3.5 shadow-[0_24px_50px_-24px_rgb(38_35_107/.45)] ring-1 ring-line sm:block">
              <p className="font-[family-name:var(--font-display)] text-lg font-semibold">{t('home.chipOrigin')}</p><p className="text-sm text-muted">{t('home.chipOriginText')}</p>
            </div>
            <div className="absolute -end-2 top-6 hidden rounded-2xl bg-white/95 px-5 py-3.5 shadow-[0_24px_50px_-24px_rgb(38_35_107/.45)] ring-1 ring-line sm:block">
              <p className="font-[family-name:var(--font-display)] text-lg font-semibold">{t('home.chipLangs')}</p><p className="text-sm text-muted">{t('home.chipLangsText')}</p>
            </div>
          </div>
        </div>
        <div className="gold-rule" />
      </section>

      {/* WELCOME: who we are, vision and mission */}
      <section className="wrap grid gap-14 py-20 lg:grid-cols-12 lg:items-center lg:py-28">
        <div className="relative order-2 lg:order-1 lg:col-span-5" data-reveal="zoom">
          <div className="flex items-end gap-4">
            <div className="arch h-[24rem] w-3/5 sm:h-[30rem]"><Photo src={photos.welcome} alt="" sizes="(min-width:1024px) 20rem, 60vw" className="h-full w-full object-cover" /></div>
            <div className="arch-sm mb-10 h-60 w-2/5 overflow-hidden sm:h-72"><Photo src={photos.welcome2} alt="" sizes="(min-width:1024px) 14rem, 40vw" className="h-full w-full object-cover" /></div>
          </div>
        </div>
        <div className="order-1 lg:order-2 lg:col-span-7">
          <SectionHead kicker={t('home.welcomeKicker')} title={t('home.welcomeTitle')} />
          <div className="prose-w mt-6 text-lg leading-relaxed text-ink/85" data-reveal>
            <p>{t('home.welcomeText')}</p>
            <p>{t('home.welcomeText2')}</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {[['visionTitle', 'vision', 'star'], ['missionTitle', 'mission', 'compass']].map(([h, p, ic], i) => (
              <div key={h} className="rounded-[1.75rem] bg-lav p-6 ring-1 ring-line" data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-violet ring-1 ring-line"><Icon name={ic} className="h-5 w-5" /></span>
                <h3 className="mt-4 text-2xl">{t(`home.${h}`)}</h3>
                <p className="mt-2 leading-relaxed text-muted">{t(`home.${p}`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* THE NECESSITIES OF LIFE */}
      <section className="parch relative overflow-hidden py-20 lg:py-28">
        <div className="wrap">
          <SectionHead kicker={t('home.needsKicker')} title={t('home.needsTitle')} lead={t('home.needsLead')} center />
          <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {needs.map((n, i) => (
              <li key={n.id} className="group relative flex flex-col items-center rounded-[2rem] bg-white px-5 pb-7 pt-5 text-center ring-1 ring-sand lift" data-reveal style={{ ['--d' as string]: `${i * 80}ms` }}>
                <div className="arch-sm h-40 w-full overflow-hidden"><Photo src={n.image} alt="" sizes="(min-width:1024px) 14rem, 45vw" className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" /></div>
                <span className="-mt-6 grid h-12 w-12 place-items-center rounded-full bg-ink text-white ring-4 ring-white"><Icon name={n.icon} className="h-5 w-5" /></span>
                <span className="mt-3 font-[family-name:var(--font-light)] text-sm font-light text-gold-deep">0{i + 1}</span>
                <h3 className="mt-1 text-xl">{t(`home.needs.${n.id}.t`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t(`home.needs.${n.id}.d`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* PROGRAMS: three tall arches */}
      <section className="court py-20 lg:py-28">
        <div className="wrap">
          <SectionHead kicker={t('home.programsKicker')} title={t('home.programsTitle')} lead={t('home.programsLead')} center />
          <ul className="mt-16 grid items-end gap-10 md:grid-cols-3 md:gap-7">
            {progs.map((p, i) => (
              <li key={p.id} data-reveal style={{ ['--d' as string]: `${i * 110}ms` }}>
                <Link to={to(`/programs/${p.id}`)} className="group block">
                  <div className={`arch ${i === 1 ? 'h-[28rem] md:h-[32rem]' : 'h-[24rem] md:h-[27rem]'}`}>
                    <Photo src={p.photos[0]} alt="" sizes="(min-width:768px) 30vw, 90vw" className="h-full w-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(38_35_107/.78)] via-[rgb(38_35_107/.25)] to-transparent p-6 pt-24 text-white">
                      <span className="font-[family-name:var(--font-light)] text-5xl font-light text-white/80">0{i + 1}</span>
                    </div>
                  </div>
                  <h3 className="mt-7 text-2xl transition-colors group-hover:text-violet">{t(`programs.list.${p.id}.name`)}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{t(`programs.list.${p.id}.short`)}</p>
                  <span className="mt-4 inline-flex items-center gap-2 font-bold text-violet">{t('ui.learnMore')}<Icon name="arrow" className="flip h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* THE EMBLEM */}
      <section className="wrap grid items-center gap-14 py-20 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-5" data-reveal="zoom">
          <div className="relative mx-auto aspect-square max-w-md">
            <div aria-hidden className="absolute inset-0 rounded-full bg-[radial-gradient(circle,#fdeadb_0%,#f4f3fd_55%,transparent_70%)]" />
            <img src={withBase('/media/brand/dar-wadai-logo-512.webp')} alt="Dar Wadai Organization emblem" width={512} height={512} className="relative mx-auto w-4/5 drop-shadow-[0_30px_50px_rgb(38_35_107/.3)]" loading="lazy" />
          </div>
        </div>
        <div className="lg:col-span-7">
          <SectionHead kicker={t('home.emblemKicker')} title={t('home.emblemTitle')} />
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/85" data-reveal>{t('home.emblemText')}</p>
          <Beads n={11} className="mt-8" />
          <div className="mt-10 overflow-hidden rounded-[2rem] ring-1 ring-line" data-reveal>
            <Photo src={photos.emblem} alt="" sizes="(min-width:1024px) 40rem, 100vw" className="aspect-[16/8] w-full object-cover object-[50%_42%]" />
          </div>
        </div>
      </section>

      {/* VALUES */}
      <section className="parch py-20 lg:py-24">
        <div className="wrap">
          <SectionHead kicker={t('home.valuesKicker')} title={t('home.valuesTitle')} center />
          <div className="mt-12 grid border-y border-sand sm:grid-cols-3">
            {[0, 5, 6].map((k, i) => (
              <div key={k} className={`px-6 py-10 text-center ${i ? 'border-t border-sand sm:border-s sm:border-t-0' : ''}`} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
                <p className="font-[family-name:var(--font-display)] text-3xl font-semibold">{t(`about.values.${k}.t`)}</p>
                <p className="mx-auto mt-3 max-w-xs leading-relaxed text-muted">{t(`about.values.${k}.d`)}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center"><Link to={to('/about')} className="btn btn-ghost">{t('home.valuesCta')}<Icon name="arrow" className="flip h-4 w-4" /></Link></div>
        </div>
      </section>

      {/* OUR JOURNEY: the land of Wadai at dawn */}
      <section className="relative isolate overflow-hidden">
        <Photo src={photos.dunes} alt="" sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(251_247_239/.88)_0%,rgb(251_247_239/.62)_45%,rgb(251_247_239/.1)_80%)] rtl:bg-[linear-gradient(270deg,rgb(251_247_239/.88)_0%,rgb(251_247_239/.62)_45%,rgb(251_247_239/.1)_80%)]" />
        <div className="wrap py-24 lg:py-36">
          <div className="max-w-2xl">
            <p className="kicker" data-reveal>{t('home.journeyKicker')}</p>
            <h2 className="mt-4 text-4xl sm:text-5xl" data-reveal>{t('home.journeyTitle')}</h2>
            <p className="mt-6 text-lg leading-relaxed text-ink/90" data-reveal>{t('home.journeyText')}</p>
          </div>
        </div>
      </section>

      <JoinBand />

      {/* VISIT */}
      <section className="wrap pb-24">
        <div className="grid items-center gap-8 rounded-[2.5rem] bg-lav p-8 ring-1 ring-line sm:p-12 lg:grid-cols-12" data-reveal>
          <div className="lg:col-span-7">
            <p className="kicker">{t('home.visitKicker')}</p>
            <h2 className="mt-4 text-3xl sm:text-4xl">{t('home.visitTitle')}</h2>
            <p className="mt-4 text-lg text-muted">{t('home.visitText')}</p>
          </div>
          <div className="flex flex-col gap-3 lg:col-span-5">
            <a href={site.offices[0].map} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-line hover:ring-violet"><Icon name="pin" className="h-6 w-6 shrink-0 text-green-deep" /><span dir="ltr" className="text-start">{site.offices[0].street}, {site.offices[0].city}, {site.offices[0].region} {site.offices[0].postal}</span></a>
            <a href={`tel:${site.phones[0].tel}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-line hover:ring-violet"><Icon name="phone" className="h-6 w-6 text-green-deep" /><span dir="ltr">{site.phones[0].display}</span></a>
            <a href={`mailto:${site.email}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-line hover:ring-violet"><Icon name="mail" className="h-6 w-6 text-green-deep" /><span className="break-all">{site.email}</span></a>
          </div>
        </div>
      </section>
    </>
  );
}
