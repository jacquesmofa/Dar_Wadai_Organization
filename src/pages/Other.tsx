import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { site, photos, albumList } from '../lib/content';
import Photo from '../components/Photo';
import Icon from '../components/Icon';
import Lightbox from '../components/Lightbox';
import { PageHero, JoinBand, SectionHead, Beads } from '../components/Bits';
import NotFound from './NotFound';

/**
 * Forms go to the organization's email through Web3Forms when a key is set (site.json → site.web3formsKey);
 * without a key the visitor's own email app opens with the message ready to send.
 */
function useSubmit(subject: string) {
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'error' | 'mail'>('idle');
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!site.web3formsKey) {
      const body = [...fd.entries()].filter(([k, v]) => k !== 'botcheck' && String(v).trim()).map(([k, v]) => `${k}: ${v}`).join('\n');
      location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setState('mail');
      return;
    }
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

function Sent({ state }: { state: string }) {
  const { t } = useLang();
  if (state === 'ok' || state === 'mail') return <p role="status" className="mt-6 rounded-2xl bg-green-soft p-6 text-lg">{t('ui.sent')}</p>;
  return null;
}

const label = 'text-sm font-semibold';

/* ---------- Get involved ---------- */
export function GetInvolved() {
  const { t, tv, to, info } = useLang();
  const { state, submit } = useSubmit(`Dar Wadai website: get involved (${info.name})`);
  const interests = tv<string[]>('involved.interests');
  const ways: [string, string, string][] = [['volunteer', 'users', '#get-form'], ['member', 'star', '#get-form'], ['partner', 'handshake', '#get-form'], ['donate', 'heart', '/donate']];
  return (
    <>
      <PageHero kicker={t('nav.involved')} title={t('involved.title')} lead={t('involved.lead')} image={photos.involved} crumbs={[{ to: to('/get-involved'), label: t('nav.involved') }]} />
      <section className="wrap py-20 lg:py-24">
        <SectionHead kicker={t('nav.involved')} title={t('involved.waysTitle')} />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ways.map(([k, ic, href], i) => {
            const inner = (<>
              <span className="grid h-14 w-14 place-items-center rounded-full bg-lav text-violet ring-1 ring-line transition-colors group-hover:bg-ink group-hover:text-white"><Icon name={ic} className="h-6 w-6" /></span>
              <h3 className="mt-6 text-2xl">{t(`involved.ways.${k}.t`)}</h3>
              <p className="mt-2 flex-1 leading-relaxed text-muted">{t(`involved.ways.${k}.d`)}</p>
              <Icon name="arrow" className="flip mt-6 h-5 w-5 text-gold-deep transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </>);
            const cls = 'lift group flex h-full flex-col rounded-[2rem] bg-white p-7 ring-1 ring-sand';
            return <div key={k} data-reveal style={{ ['--d' as string]: `${i * 80}ms` }}>{href.startsWith('#') ? <a href={href} className={cls}>{inner}</a> : <Link to={to(href)} className={cls}>{inner}</Link>}</div>;
          })}
        </div>
      </section>
      <section id="get-form" className="court py-20 lg:py-24">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHead kicker={t('nav.involved')} title={t('involved.formTitle')} lead={t('involved.formLead')} />
            <Beads n={9} className="mt-8" />
          </div>
          <div className="lg:col-span-7">
            <div className="rounded-[2rem] bg-white p-6 ring-1 ring-sand sm:p-10">
              {state === 'ok' || state === 'mail' ? <Sent state={state} /> : (
                <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                  <label className={label}>{t('involved.fName')} *<input required name="name" className="field" autoComplete="name" /></label>
                  <label className={label}>{t('involved.fEmail')} *<input required type="email" name="email" className="field" autoComplete="email" dir="ltr" /></label>
                  <label className={label}>{t('involved.fPhone')}<input type="tel" name="phone" className="field" autoComplete="tel" dir="ltr" /></label>
                  <label className={label}>{t('involved.fInterest')}
                    <select name="interest" className="field">{interests.map((x) => <option key={x}>{x}</option>)}</select>
                  </label>
                  <label className={`${label} sm:col-span-2`}>{t('involved.fMessage')}<textarea name="message" rows={5} className="field" /></label>
                  <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} aria-hidden />
                  {state === 'error' && <p role="alert" className="rounded-xl bg-[#fdecea] p-4 text-[#9f2219] sm:col-span-2">{t('ui.error')}</p>}
                  <div className="sm:col-span-2"><button type="submit" disabled={state === 'sending'} className="btn btn-ink disabled:opacity-60">{state === 'sending' ? t('ui.sending') : t('ui.send')}<Icon name="arrow" className="flip h-4 w-4" /></button></div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- Donate ---------- */
export function Donate() {
  const { t, tv, to } = useLang();
  const what = tv<{ t: string; d: string }[]>('donate.what');
  return (
    <>
      <PageHero kicker={t('nav.donate')} title={t('donate.title')} lead={t('donate.lead')} image={photos.donate} crumbs={[{ to: to('/donate'), label: t('nav.donate') }]} />
      <section className="wrap grid gap-12 py-20 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-7">
          {site.zeffy
            ? <iframe title={t('donate.title')} src={site.zeffy} className="h-[56rem] w-full rounded-[2rem] bg-white ring-1 ring-sand" allow="payment" loading="lazy" />
            : (
              <div className="court rounded-[2rem] p-8 ring-1 ring-sand sm:p-12" data-reveal>
                <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-gold-deep ring-1 ring-sand"><Icon name="heart" className="h-6 w-6" /></span>
                <h2 className="mt-6 text-3xl sm:text-4xl">{t('donate.soonTitle')}</h2>
                <p className="mt-4 text-lg leading-relaxed text-muted">{t('donate.soonText')}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <a href={`tel:${site.phones[0].tel}`} className="btn btn-ink"><Icon name="phone" className="h-4 w-4" /><span dir="ltr">{site.phones[0].display}</span></a>
                  <a href={`mailto:${site.email}?subject=Donation`} className="btn btn-gold"><Icon name="mail" className="h-4 w-4" />{t('ui.writeUs')}</a>
                </div>
              </div>
            )}
          <div className="mt-6 rounded-[2rem] bg-lav p-8 ring-1 ring-line" data-reveal>
            <h2 className="text-2xl">{t('donate.memberTitle')}</h2>
            <p className="mt-3 text-lg leading-relaxed text-muted">{t('donate.memberText')}</p>
            <Link to={to('/get-involved')} className="btn btn-ghost mt-6">{t('home.joinMember')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
          </div>
        </div>
        <aside className="lg:col-span-5">
          <p className="kicker">{t('donate.whatTitle')}</p>
          <ul className="mt-6 space-y-4">
            {what.map((w, i) => (
              <li key={i} className="flex gap-5 rounded-[1.5rem] bg-white p-6 ring-1 ring-sand" data-reveal style={{ ['--d' as string]: `${i * 70}ms` }}>
                <span className="font-[family-name:var(--font-light)] text-3xl font-light text-gold">0{i + 1}</span>
                <div><h3 className="text-xl">{w.t}</h3><p className="mt-1 text-muted">{w.d}</p></div>
              </li>
            ))}
          </ul>
        </aside>
      </section>
    </>
  );
}

/* ---------- Gallery (shown once Dar Wadai's own photo albums are added with the editor) ---------- */
export function Gallery() {
  const { t, to } = useLang();
  const albums = albumList();
  return (
    <>
      <PageHero kicker={t('nav.gallery')} title={t('gallery.title')} lead={t('gallery.lead')} crumbs={[{ to: to('/gallery'), label: t('nav.gallery') }]} />
      <section className="wrap py-20">
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((a, i) => (
            <li key={a.id} data-reveal style={{ ['--d' as string]: `${(i % 3) * 80}ms` }}>
              <Link to={to(`/gallery/${a.id}`)} className="group block">
                <div className="arch h-80"><Photo src={a.cover} alt="" sizes="(min-width:1024px) 30vw, 90vw" className="h-full w-full object-cover" /></div>
                <p className="mt-5 text-sm font-semibold text-gold-deep">{t(`gallery.albums.${a.id}.w`)} · {a.photos.length} {t('ui.photos')}</p>
                <h2 className="mt-1 text-2xl group-hover:text-violet">{t(`gallery.albums.${a.id}.t`)}</h2>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function AlbumPage() {
  const { id } = useParams();
  const { t, to } = useLang();
  const a = albumList().find((x) => x.id === id);
  const [open, setOpen] = useState<number | null>(null);
  if (!a) return <NotFound />;
  const k = `gallery.albums.${a.id}`;
  return (
    <>
      <PageHero kicker={t(`${k}.w`)} title={t(`${k}.t`)} lead={t(`${k}.d`)} image={a.cover} crumbs={[{ to: to('/gallery'), label: t('nav.gallery') }, { to: to(`/gallery/${a.id}`), label: t(`${k}.t`) }]} />
      <section className="wrap columns-2 gap-4 py-16 md:columns-3 lg:columns-4 [&>*]:mb-4">
        {a.photos.map((src, i) => (
          <button key={src} type="button" onClick={() => setOpen(i)} className="block w-full overflow-hidden rounded-[1.4rem]">
            <Photo src={src} alt="" sizes="(min-width:1024px) 22vw, 45vw" className="w-full transition-transform duration-700 hover:scale-105" />
          </button>
        ))}
      </section>
      {open !== null && <Lightbox shots={a.photos.map((src) => ({ src, alt: '' }))} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />}
    </>
  );
}

/* ---------- News ---------- */
export function News() {
  const { t, to } = useLang();
  return (
    <>
      <PageHero kicker={t('nav.news')} title={t('news.title')} lead={t('news.lead')} image={photos.news} crumbs={[{ to: to('/news'), label: t('nav.news') }]} />
      <section className="wrap py-20 lg:py-24">
        <div className="court rounded-[2.5rem] p-8 text-center ring-1 ring-sand sm:p-14" data-reveal>
          <p className="kicker center">{t('ui.followUs')}</p>
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl sm:text-4xl">{t('news.emptyTitle')}</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{t('news.emptyText')}</p>
          <ul className="mt-10 flex flex-wrap justify-center gap-3">
            {site.socials.map((s) => <li key={s.name}><a href={s.url} target="_blank" rel="noopener" className="btn btn-ghost"><Icon name={s.name} className="h-5 w-5" />{s.name}</a></li>)}
          </ul>
        </div>
      </section>
      <JoinBand />
    </>
  );
}

/* ---------- Contact ---------- */
export function Contact() {
  const { t, to, info } = useLang();
  const { state, submit } = useSubmit(`Dar Wadai website: contact (${info.name})`);
  const o = site.offices[0];
  return (
    <>
      <PageHero kicker={t('nav.contact')} title={t('contact.title')} lead={t('contact.lead')} image={photos.contact} crumbs={[{ to: to('/contact'), label: t('nav.contact') }]} />
      <section className="wrap grid gap-10 py-20 lg:grid-cols-12 lg:py-24">
        <div className="space-y-4 lg:col-span-5">
          <p className="kicker">{t('contact.infoTitle')}</p>
          <a href={o.map} target="_blank" rel="noopener" className="lift flex gap-4 rounded-[1.75rem] bg-white p-6 ring-1 ring-sand">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lav text-violet"><Icon name="pin" className="h-6 w-6" /></span>
            <span><span className="block text-sm font-bold uppercase tracking-wider text-gold-deep">{t('ui.visitUs')}</span><span dir="ltr" className="mt-1 block text-start text-lg">{o.street}<br />{o.city}, {o.region} {o.postal}</span><span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-violet">{t('ui.openMap')}<Icon name="arrowUp" className="flip h-4 w-4" /></span></span>
          </a>
          {site.phones.map((p) => (
            <a key={p.tel} href={`tel:${p.tel}`} className="lift flex gap-4 rounded-[1.75rem] bg-white p-6 ring-1 ring-sand">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lav text-violet"><Icon name="phone" className="h-6 w-6" /></span>
              <span><span className="block text-sm font-bold uppercase tracking-wider text-gold-deep">{t('ui.callUs')}</span><span dir="ltr" className="mt-1 block text-xl font-bold">{p.display}</span></span>
            </a>
          ))}
          <a href={`mailto:${site.email}`} className="lift flex gap-4 rounded-[1.75rem] bg-white p-6 ring-1 ring-sand">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lav text-violet"><Icon name="mail" className="h-6 w-6" /></span>
            <span className="min-w-0"><span className="block text-sm font-bold uppercase tracking-wider text-gold-deep">{t('ui.writeUs')}</span><span className="mt-1 block break-words text-base sm:text-lg [overflow-wrap:anywhere]">{site.email}</span></span>
          </a>
          <div className="flex gap-2 pt-2">{site.socials.map((s) => <a key={s.name} href={s.url} target="_blank" rel="noopener" aria-label={s.name} className="grid h-12 w-12 place-items-center rounded-full bg-white ring-1 ring-sand hover:ring-violet"><Icon name={s.name} className="h-5 w-5" /></a>)}</div>
        </div>
        <div className="lg:col-span-7">
          <div className="rounded-[2rem] bg-white p-6 ring-1 ring-sand sm:p-10">
            <h2 className="text-3xl">{t('contact.formTitle')}</h2>
            <p className="mt-2 text-muted">{t('contact.formLead')}</p>
            {state === 'ok' || state === 'mail' ? <Sent state={state} /> : (
              <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className={label}>{t('contact.fName')} *<input required name="name" className="field" autoComplete="name" /></label>
                <label className={label}>{t('contact.fEmail')} *<input required type="email" name="email" className="field" autoComplete="email" dir="ltr" /></label>
                <label className={label}>{t('contact.fPhone')}<input type="tel" name="phone" className="field" autoComplete="tel" dir="ltr" /></label>
                <label className={label}>{t('contact.fSubject')}<input name="topic" className="field" /></label>
                <label className={`${label} sm:col-span-2`}>{t('contact.fMessage')} *<textarea required name="message" rows={6} className="field" /></label>
                <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} aria-hidden />
                <p className="text-sm text-muted sm:col-span-2">{t('contact.consent')}</p>
                {state === 'error' && <p role="alert" className="rounded-xl bg-[#fdecea] p-4 text-[#9f2219] sm:col-span-2">{t('ui.error')}</p>}
                <div className="sm:col-span-2"><button type="submit" disabled={state === 'sending'} className="btn btn-ink disabled:opacity-60">{state === 'sending' ? t('ui.sending') : t('ui.send')}<Icon name="arrow" className="flip h-4 w-4" /></button></div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- Privacy, accessibility ---------- */
export function Legal({ k }: { k: 'privacy' | 'accessibility' }) {
  const { t, tv, to } = useLang();
  const paras = tv<string[]>(`legal.${k}`);
  return (
    <>
      <PageHero title={t(`legal.${k}Title`)} crumbs={[{ to: to(`/${k}`), label: t(`legal.${k}Title`) }]} />
      <section className="wrap max-w-3xl py-16">
        <div className="prose-w text-lg leading-relaxed">{paras.map((p, i) => <p key={i}>{p}</p>)}</div>
        <p className="mt-8"><a href={`mailto:${site.email}`} className="font-semibold text-violet underline underline-offset-4">{site.email}</a></p>
      </section>
    </>
  );
}
