import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LANGS, useLang } from '../lib/i18n';
import { site, albums, programs, news, egyptImage, sudanImage, num, shownPrograms } from '../lib/content';
import Photo from '../components/Photo';
import Icon from '../components/Icon';
import Lightbox from '../components/Lightbox';
import { PageHero, ActBand } from '../components/Bits';
import NotFound from './NotFound';

function useSubmit(subject: string) {
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle');
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.append('access_key', site.web3formsKey);
    fd.append('subject', subject);
    setState('sending');
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      const j = await r.json();
      setState(j.success ? 'ok' : 'error');
    } catch { setState('error'); }
  };
  return { state, submit };
}

/* ---------- Events & gallery ---------- */
export function Events() {
  const { t, tv, to } = useLang();
  const cal = tv<{ blocks: { calendar?: { m: string; e: string }[] }[] }>('programs.list.events').blocks.find((b) => b.calendar)!.calendar!;
  return (
    <>
      <PageHero kicker={t('nav.events')} title={t('events.title')} lead={t('events.lead')} image={site.slides[3].image} crumbs={[{ to: to('/events'), label: t('nav.events') }]} />
      <section className="wrap py-14 lg:py-20">
        <h2 className="text-3xl sm:text-4xl">{t('events.albumsTitle')}</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((a, i) => (
            <li key={a.id} data-reveal style={{ ['--d' as string]: `${(i % 3) * 70}ms` }}>
              <Link to={to(`/events/${a.id}`)} className="lift group block h-full overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-line">
                <div className="relative overflow-hidden">
                  <Photo src={a.cover} alt="" sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw" className="aspect-[3/2] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute end-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-xs font-bold text-white backdrop-blur">{a.photos.length} {t('ui.photos')}</span>
                </div>
                <div className="p-6">
                  <p className="text-sm font-semibold text-lagoon-deep">{t(`events.albums.${a.id}.w`)}</p>
                  <h3 className="mt-1 text-xl leading-snug">{t(`events.albums.${a.id}.t`)}</h3>
                  <p className="mt-2 text-sm text-muted">{t(`events.albums.${a.id}.d`)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="bg-white py-14 lg:py-20">
        <div className="wrap">
          <h2 className="text-3xl sm:text-4xl">{t('programs.list.events.blocks.0.h')}</h2>
          <p className="mt-3 text-muted">{t('programs.list.events.lead')}</p>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cal.map((c) => <li key={c.e} className="rounded-2xl bg-mist p-5 ring-1 ring-line"><p className="text-sm font-bold uppercase tracking-wider text-lagoon-deep">{c.m}</p><p className="mt-1 text-lg font-semibold">{c.e}</p></li>)}
          </ol>
        </div>
      </section>
      <ActBand />
    </>
  );
}

export function AlbumPage() {
  const { id } = useParams();
  const { t, to } = useLang();
  const [view, setView] = useState<number | null>(null);
  const [more, setMore] = useState(60);
  const a = albums.find((x) => x.id === id);
  if (!a) return <NotFound />;
  const title = t(`events.albums.${a.id}.t`);
  const shots = a.photos.map((src, i) => ({ src, alt: `${title} (${i + 1}/${a.photos.length})` }));
  const others = albums.filter((x) => x.id !== a.id).slice(0, 4);
  return (
    <>
      <PageHero kicker={t(`events.albums.${a.id}.w`)} title={title} lead={t(`events.albums.${a.id}.d`)} image={a.cover}
        crumbs={[{ to: to('/events'), label: t('nav.events') }, { to: to(`/events/${a.id}`), label: title }]}>
        <p className="mt-4 text-sm font-semibold text-white/75">{a.photos.length} {t('ui.photos')}</p>
      </PageHero>
      <section className="wrap py-12 lg:py-16">
        <ul className="columns-gallery">
          {shots.slice(0, more).map((s, i) => (
            <li key={s.src} className="mb-[.6rem] break-inside-avoid md:mb-[.9rem]">
              <button type="button" onClick={() => setView(i)} className="group block w-full overflow-hidden rounded-2xl"><Photo src={s.src} alt={s.alt} sizes="(min-width:1200px) 25vw, (min-width:768px) 33vw, 50vw" className="w-full transition-transform duration-700 group-hover:scale-105" /></button>
            </li>
          ))}
        </ul>
        {more < shots.length && <div className="mt-8 text-center"><button type="button" onClick={() => setMore((m) => m + 60)} className="btn btn-ink">{t('ui.seeAll')} ({shots.length - more})</button></div>}
      </section>
      <section className="wrap pb-16">
        <h2 className="text-2xl">{t('events.albumsTitle')}</h2>
        <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {others.map((o) => (
            <li key={o.id}><Link to={to(`/events/${o.id}`)} className="group block overflow-hidden rounded-2xl bg-white ring-1 ring-line"><Photo src={o.cover} alt="" sizes="25vw" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105" /><span className="block p-3 text-sm font-bold leading-snug">{t(`events.albums.${o.id}.t`)}</span></Link></li>
          ))}
        </ul>
      </section>
      {view !== null && <Lightbox shots={shots} index={view} onIndex={setView} onClose={() => setView(null)} />}
    </>
  );
}

/* ---------- News ---------- */
export function News() {
  const { t, to } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.news')} title={t('news.title')} lead={t('news.lead')} crumbs={[{ to: to('/news'), label: t('nav.news') }]} />
      <div className="wrap space-y-8 py-14 lg:py-20">
        <article id="ircc" className="scroll-mt-32 rounded-[2rem] bg-foam p-7 ring-1 ring-line sm:p-10">
          <p className="kicker">IRCC</p>
          <h2 className="mt-3 text-3xl">{t('news.irccTitle')}</h2>
          <p className="mt-4 max-w-3xl text-lg">{t('news.irccText')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={news.ircc} target="_blank" rel="noopener" className="btn btn-ink">{t('news.irccLink')}<Icon name="arrowUp" className="flip h-4 w-4" /></a>
            <Link to={to('/services/sponsorship')} className="btn btn-line">{t('programs.list.sponsorship.name')}</Link>
          </div>
        </article>
        <article id="sudan" className="grid scroll-mt-32 overflow-hidden rounded-[2rem] bg-white ring-1 ring-line lg:grid-cols-2">
          <Photo src={sudanImage} alt={t('news.sudanTitle')} sizes="(min-width:1024px) 40vw, 100vw" className="h-full max-h-[28rem] w-full bg-foam object-contain" />
          <div className="p-7 sm:p-10">
            <h2 className="text-3xl">{t('news.sudanTitle')}</h2>
            <p className="mt-4 text-lg text-muted">{t('news.sudanText')}</p>
            <p className="mt-6 font-bold">{t('news.sudanLinks')}</p>
            <ul className="mt-3 grid gap-2" dir="ltr">
              {news.sudanLinks.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noopener" className="flex items-center justify-between gap-3 rounded-xl bg-mist px-4 py-3 font-semibold hover:bg-lagoon-soft">{l.label}<Icon name="arrowUp" className="h-4 w-4" /></a></li>)}
            </ul>
            <Link to={to('/donate')} className="btn btn-give mt-6"><Icon name="heart" className="h-4 w-4" />{t('news.donateSudan')}</Link>
          </div>
        </article>
        <article id="egypt" className="grid scroll-mt-32 overflow-hidden rounded-[2rem] bg-white ring-1 ring-line lg:grid-cols-2">
          <Photo src={egyptImage} alt={t('news.egyptTitle')} sizes="(min-width:1024px) 40vw, 100vw" className="h-full max-h-[28rem] w-full object-cover" />
          <div className="p-7 sm:p-10">
            <h2 className="text-3xl">{t('news.egyptTitle')}</h2>
            <p className="mt-4 text-lg text-muted">{t('news.egyptText')}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={news.egypt} target="_blank" rel="noopener" className="btn btn-ink">{t('news.egyptLink')}<Icon name="arrowUp" className="flip h-4 w-4" /></a>
              <Link to={to('/donate')} className="btn btn-give"><Icon name="heart" className="h-4 w-4" />{t('nav.donate')}</Link>
            </div>
          </div>
        </article>
      </div>
      <ActBand />
    </>
  );
}

/* ---------- Donate (Zeffy form embedded, as on the official site) ---------- */
export function Donate() {
  const { t, to } = useLang();
  return (
    <>
      <PageHero kicker={t('donate.lead')} title={t('donate.title')} image={site.slides[6].image} crumbs={[{ to: to('/donate'), label: t('nav.donate') }]} />
      <section className="wrap grid gap-10 py-14 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-5">
          <div className="prose-w text-lg text-ink/85"><p className="text-2xl leading-snug text-ink" style={{ fontFamily: 'var(--font-display)' }}>{t('donate.p1')}</p><p>{t('donate.p2')}</p><p>{t('donate.p3')}</p></div>
          <p className="mt-6 flex items-center gap-3 rounded-2xl bg-leaf-soft p-5 font-bold"><Icon name="file" className="h-6 w-6 shrink-0" />{t('donate.receipt')}</p>
          <p className="mt-4 text-lg font-semibold">{t('donate.thanks')}</p>
          <p className="mt-6 text-sm text-muted">{t('ui.charity')} <span dir="ltr">{site.charity}</span></p>
        </div>
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-[2rem] bg-white ring-1 ring-line">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
              <h2 className="text-2xl">{t('donate.formTitle')}</h2>
              <a href={site.zeffyPage} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm font-bold text-lagoon-deep">{t('donate.open')}<Icon name="arrowUp" className="flip h-4 w-4" /></a>
            </div>
            <iframe title={t('donate.formTitle')} src={site.zeffy} loading="lazy" allow="payment" className="block h-[1100px] w-full border-0" />
          </div>
          <p className="mt-3 text-sm text-muted">{t('donate.formNote')}</p>
        </div>
      </section>
    </>
  );
}

/* ---------- Book a consultation ---------- */
export function Booking() {
  const { t, to, info } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.contact')} title={t('booking.title')} lead={t('booking.lead')} crumbs={[{ to: to('/booking'), label: t('booking.title') }]}>
        <a href={site.booking} target="_blank" rel="noopener" className="btn btn-leaf mt-8"><Icon name="calendar" className="h-4 w-4" />{t('booking.button')}<Icon name="arrowUp" className="flip h-4 w-4" /></a>
      </PageHero>
      <section className="wrap grid gap-5 py-14 md:grid-cols-2 lg:py-20">
        <div className="rounded-[1.75rem] bg-white p-7 ring-1 ring-line">
          <p className="text-muted">{t('booking.note')}</p>
          <p className="mt-6 font-bold">{t('booking.orCall')}</p>
          {site.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`} className="mt-3 flex items-center gap-3 text-xl font-bold hover:text-lagoon-deep"><Icon name="phone" className="h-5 w-5 text-leaf" /><span dir="ltr">{p.display}</span></a>)}
          <a href={`mailto:${site.email}`} className="mt-3 flex items-center gap-3 break-all hover:text-lagoon-deep"><Icon name="mail" className="h-5 w-5 shrink-0 text-leaf" />{site.email}</a>
        </div>
        <div className="rounded-[1.75rem] deep p-7 text-white on-dark">
          <p className="kicker">{t('ui.inYourLanguage')}</p>
          <p className="mt-4 text-lg text-white/85">{t('ui.languagesNote', { count: num(LANGS.length, info.locale) })}</p>
          <ul className="mt-5 flex flex-wrap gap-2">{LANGS.map((l) => <li key={l.code} lang={l.code} className="rounded-full bg-white/10 px-3 py-1 text-sm">{l.name}</li>)}</ul>
        </div>
      </section>
    </>
  );
}

/* ---------- Contact ---------- */
export function Contact() {
  const { t, to, info } = useLang();
  const { state, submit } = useSubmit(`WORI website: contact (${info.name})`);
  return (
    <>
      <PageHero kicker={t('nav.contact')} title={t('contact.title')} lead={t('contact.lead')} image={site.officePhoto} crumbs={[{ to: to('/contact'), label: t('nav.contact') }]} />
      <section className="wrap grid gap-10 py-14 lg:grid-cols-12 lg:py-20">
        <div className="space-y-4 lg:col-span-5">
          {site.offices.map((o) => (
            <div key={o.id} className="rounded-[1.75rem] bg-white p-7 ring-1 ring-line">
              <p className="kicker">{t(`contact.${o.id}`)}</p>
              <p className="mt-4 flex gap-3 text-lg"><Icon name="pin" className="mt-1 h-5 w-5 shrink-0 text-leaf" /><span dir="ltr" className="text-start">{o.street}<br />{o.city}, {o.region} {o.postal}</span></p>
              <a href={`tel:${o.phone.tel}`} className="mt-3 flex items-center gap-3 text-lg font-bold hover:text-lagoon-deep"><Icon name="phone" className="h-5 w-5 text-leaf" /><span dir="ltr">{o.phone.display}</span></a>
              <a href={o.map} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-2 font-semibold underline underline-offset-4">{t('ui.map')}<Icon name="arrowUp" className="flip h-4 w-4" /></a>
            </div>
          ))}
          <div className="rounded-[1.75rem] bg-white p-7 ring-1 ring-line">
            <a href={`tel:${site.phones[1].tel}`} className="flex items-center gap-3 text-lg font-bold hover:text-lagoon-deep"><Icon name="phone" className="h-5 w-5 text-leaf" /><span>{t('contact.programsPhone')}: <span dir="ltr">{site.phones[1].display}</span></span></a>
            <a href={`mailto:${site.email}`} className="mt-3 flex items-center gap-3 break-all hover:text-lagoon-deep"><Icon name="mail" className="h-5 w-5 shrink-0 text-leaf" />{site.email}</a>
          </div>
          <a href={site.booking} target="_blank" rel="noopener" className="btn btn-leaf w-full"><Icon name="calendar" className="h-4 w-4" />{t('ui.book')}</a>
        </div>
        <div className="lg:col-span-7">
          <div className="rounded-[2rem] bg-white p-6 ring-1 ring-line sm:p-10">
            <h2 className="text-3xl">{t('contact.formTitle')}</h2>
            {state === 'ok' ? <p role="status" className="mt-6 rounded-2xl bg-leaf-soft p-6 text-lg">{t('contact.sent')}</p> : (
              <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">{t('contact.name')} *<input required name="name" className="field" autoComplete="name" /></label>
                <label className="text-sm font-semibold">{t('contact.emailField')} *<input required type="email" name="email" className="field" autoComplete="email" dir="ltr" /></label>
                <label className="text-sm font-semibold">{t('contact.phoneField')}<input type="tel" name="phone" className="field" autoComplete="tel" dir="ltr" /></label>
                <label className="text-sm font-semibold">{t('contact.language')}
                  <select name="preferred_language" className="field" defaultValue={info.name}>{LANGS.map((l) => <option key={l.code} value={l.name}>{l.name}</option>)}</select>
                </label>
                <label className="text-sm font-semibold sm:col-span-2">{t('contact.service')}
                  <select name="service" className="field" defaultValue=""><option value="">{t('contact.selectService')}</option>{shownPrograms().map((s) => <option key={s.id} value={s.id}>{t(`programs.list.${s.id}.name`)}</option>)}</select>
                </label>
                <label className="text-sm font-semibold sm:col-span-2">{t('contact.message')} *<textarea required name="message" rows={5} className="field" /></label>
                <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} aria-hidden />
                {state === 'error' && <p role="alert" className="rounded-xl bg-[#fdecea] p-4 text-[#9f2219] sm:col-span-2">{t('contact.error')}</p>}
                <div className="sm:col-span-2"><button type="submit" disabled={state === 'sending'} className="btn btn-ink disabled:opacity-60">{state === 'sending' ? t('contact.sending') : t('contact.send')}<Icon name="arrow" className="flip h-4 w-4" /></button></div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- Volunteer application (fields from the official form) ---------- */
const PROVINCES = ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon'];
export function Volunteer() {
  const { t, tv, to, info } = useLang();
  const { state, submit } = useSubmit(`WORI website: volunteer application (${info.name})`);
  const F = ({ k, name, type = 'text', req = false, ac, ltr = false, span = false }: { k: string; name: string; type?: string; req?: boolean; ac?: string; ltr?: boolean; span?: boolean }) => (
    <label className={`text-sm font-semibold ${span ? 'sm:col-span-2' : ''}`}>{t(k)}{req && ' *'}<input name={name} type={type} required={req} autoComplete={ac} dir={ltr ? 'ltr' : undefined} className="field" /></label>
  );
  return (
    <>
      <PageHero kicker={t('nav.volunteer')} title={t('volunteer.title')} lead={t('volunteer.lead')} image={site.slides[7].image} crumbs={[{ to: to('/volunteer'), label: t('nav.volunteer') }]} />
      <section className="wrap py-14 lg:py-20">
        <div className="mx-auto max-w-3xl rounded-[2rem] bg-white p-6 ring-1 ring-line sm:p-10">
          {state === 'ok' ? <p role="status" className="rounded-2xl bg-leaf-soft p-6 text-lg">{t('volunteer.sent')}</p> : (
            <form onSubmit={submit} className="space-y-10">
              <fieldset className="grid gap-4 sm:grid-cols-2">
                <legend className="mb-4 text-2xl" style={{ fontFamily: 'var(--font-display)' }}>{t('volunteer.s1')}</legend>
                <F k="volunteer.first" name="first_name" req ac="given-name" />
                <F k="volunteer.last" name="last_name" req ac="family-name" />
                <F k="volunteer.address" name="address" ac="street-address" span />
                <F k="volunteer.city" name="city" ac="address-level2" />
                <label className="text-sm font-semibold">{t('volunteer.province')}<select name="province" className="field" defaultValue="Ontario" dir="ltr">{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></label>
                <F k="volunteer.postal" name="postal_code" ac="postal-code" ltr />
                <F k="volunteer.phone" name="phone" type="tel" req ac="tel" ltr />
                <F k="volunteer.email" name="email" type="email" req ac="email" ltr span />
              </fieldset>
              <fieldset>
                <legend className="mb-4 text-2xl" style={{ fontFamily: 'var(--font-display)' }}>{t('volunteer.s2')}</legend>
                <p className="text-sm font-semibold">{t('volunteer.hoursQ')}</p>
                <div className="mt-3 flex flex-wrap gap-2">{tv<string[]>('volunteer.hours').map((h) => <label key={h} className="flex cursor-pointer items-center gap-2 rounded-full bg-mist px-4 py-2 ring-1 ring-line has-[:checked]:bg-leaf-soft has-[:checked]:ring-leaf"><input type="checkbox" name="availability[]" value={h} className="accent-[#06303b]" />{h}</label>)}</div>
                <p className="mt-6 text-sm font-semibold">{t('volunteer.areasQ')}</p>
                <div className="mt-3 flex flex-wrap gap-2">{tv<string[]>('volunteer.areas').map((h) => <label key={h} className="flex cursor-pointer items-center gap-2 rounded-full bg-mist px-4 py-2 ring-1 ring-line has-[:checked]:bg-leaf-soft has-[:checked]:ring-leaf"><input type="checkbox" name="interests[]" value={h} className="accent-[#06303b]" />{h}</label>)}</div>
                <div className="mt-6 grid gap-4">
                  <F k="volunteer.languages" name="languages" />
                  <label className="text-sm font-semibold">{t('volunteer.skills')}<span className="block font-normal text-muted">{t('volunteer.skillsHint')}</span><textarea name="skills" rows={3} className="field" /></label>
                  <label className="text-sm font-semibold">{t('volunteer.experience')}<textarea name="experience" rows={3} className="field" /></label>
                </div>
              </fieldset>
              <fieldset className="grid gap-4 sm:grid-cols-3">
                <legend className="mb-4 text-2xl" style={{ fontFamily: 'var(--font-display)' }}>{t('volunteer.s3')}</legend>
                <F k="volunteer.emName" name="emergency_name" />
                <F k="volunteer.emRelation" name="emergency_relationship" />
                <F k="volunteer.emPhone" name="emergency_phone" type="tel" ltr />
              </fieldset>
              <fieldset>
                <legend className="mb-4 text-2xl" style={{ fontFamily: 'var(--font-display)' }}>{t('volunteer.s4')}</legend>
                <label className="flex gap-3 rounded-2xl bg-mist p-4 ring-1 ring-line"><input type="checkbox" required name="agreement" value="yes" className="mt-1 h-5 w-5 shrink-0 accent-[#06303b]" /><span>{t('volunteer.agree')}</span></label>
                <p className="mt-4 text-sm text-muted">{t('volunteer.policy')}</p>
              </fieldset>
              <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} aria-hidden />
              {state === 'error' && <p role="alert" className="rounded-xl bg-[#fdecea] p-4 text-[#9f2219]">{t('volunteer.error')}</p>}
              <button type="submit" disabled={state === 'sending'} className="btn btn-ink disabled:opacity-60">{state === 'sending' ? t('contact.sending') : t('volunteer.submit')}<Icon name="arrow" className="flip h-4 w-4" /></button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

/* ---------- Help now ---------- */
export function Help() {
  const { t, to } = useLang();
  const lines = [
    { n: '911', k: 'help.emergency', tel: '911', strong: true },
    { n: '988', k: 'help.suicide', tel: '988' },
    { n: '211', k: 'help.n211', tel: '211', url: 'https://211ontario.ca/' },
    { n: '1-800-668-6868', k: 'help.kids', tel: '18006686868' },
    { n: '1-866-863-0511', k: 'help.women', tel: '18668630511' },
    { n: site.phones[0].display, k: 'help.wori', tel: site.phones[0].tel },
  ];
  return (
    <>
      <PageHero kicker={t('nav.help')} title={t('help.title')} lead={t('help.lead')} crumbs={[{ to: to('/help'), label: t('help.title') }]} />
      <section className="wrap py-14 lg:py-20">
        <ul className="grid gap-4 md:grid-cols-2">
          {lines.map((l) => (
            <li key={l.n}><a href={`tel:${l.tel}`} className={`lift flex items-center gap-5 rounded-[1.5rem] p-6 ring-1 ${l.strong ? 'bg-[#b3261e] text-white ring-[#b3261e] shadow-[0_20px_40px_-20px_rgb(179_38_30/.7)]' : 'bg-white ring-line'}`}>
              <Icon name="phone" className="h-7 w-7 shrink-0" />
              <span><span className="block text-3xl font-bold" dir="ltr">{l.n}</span><span className={l.strong ? 'text-white/90' : 'text-muted'}>{t(l.k)}</span></span>
            </a></li>
          ))}
        </ul>
        <p className="mt-8 rounded-2xl bg-foam p-5 font-semibold">{t('help.notEmergency')}</p>
      </section>
    </>
  );
}

/* ---------- Privacy, accessibility, terms ---------- */
export function Legal({ k }: { k: 'accessibility' | 'privacy' | 'terms' }) {
  const { t, tv, to } = useLang();
  return (
    <>
      <PageHero title={t(`legal.${k}Title`)} crumbs={[{ to: to(`/${k}`), label: t(`legal.${k}Title`) }]} />
      <section className="wrap py-14 lg:py-20">
        <div className="prose-w max-w-3xl text-lg">{tv<string[]>(`legal.${k}`).map((p) => <p key={p}>{p}</p>)}</div>
      </section>
    </>
  );
}

