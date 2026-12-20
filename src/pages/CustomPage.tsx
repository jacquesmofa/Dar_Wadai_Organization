import { useParams } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { customPages } from '../lib/content';
import { PageHero } from '../components/Bits';
import NotFound from './NotFound';

/** A page created with the visual editor: a header (title, introduction, optional photo); its sections follow. */
export default function CustomPage() {
  const { slug } = useParams();
  const { t } = useLang();
  const c = customPages.find((p) => p.slug === slug);
  if (!c) return <NotFound />;
  return <PageHero title={t(`pages.${c.id}.title`)} lead={t(`pages.${c.id}.lead`)} image={c.image} />;
}
