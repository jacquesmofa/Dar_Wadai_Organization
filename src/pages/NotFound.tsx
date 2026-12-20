import { Link } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { programs, shownPrograms } from '../lib/content';
import Icon from '../components/Icon';

export default function NotFound() {
  const { t, to } = useLang();
  return (
    <section className="wrap py-24 lg:py-32">
      <p className="text-8xl text-leaf" style={{ fontFamily: 'var(--font-display)' }}>404</p>
      <h1 className="mt-4 text-4xl">{t('notFound.title')}</h1>
      <p className="mt-3 text-lg text-muted">{t('notFound.text')}</p>
      <Link to={to('/')} className="btn btn-ink mt-8">{t('notFound.home')}<Icon name="arrow" className="flip h-4 w-4" /></Link>
      <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shownPrograms().map((s) => <li key={s.id}><Link to={to(`/services/${s.id}`)} className="block rounded-2xl bg-white p-5 font-bold ring-1 ring-line hover:ring-ink">{t(`programs.list.${s.id}.name`)}</Link></li>)}</ul>
    </section>
  );
}
