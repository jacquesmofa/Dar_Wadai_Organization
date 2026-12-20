import raw from '../content/site.json';
import { deepBase } from './base';

const data = deepBase(raw);

export const { site, programs, albums, people, awards, funders, partners, reports, news } = data;

/** Annual reports: add one (PDF + title) and it appears first automatically; the cover and page count are made by the website robot. */
export type Report = { id: string; year: number; pdf: string; cover?: string; pages?: number };
export const reportList = (): Report[] => [...((reports as { list: Report[] }).list ?? [])].sort((a, b) => b.year - a.year);
/** A year written in the reader's digits, without a thousands separator. */
export function yearText(y: number, locale: string) { try { return new Intl.NumberFormat(numLocale(locale), { useGrouping: false }).format(y); } catch { return String(y); } }
/** Pages hidden with the editor (their address shows "page not found"; they disappear from menus and lists). */
export const isHidden = (path: string) => ((site as { hidden?: string[] }).hidden ?? []).includes(path);
export const shownPrograms = () => programs.filter((p) => !isHidden(`/services/${p.id}`));
export const newestReport = (): Report | undefined => reportList()[0];

/** Sections added with the visual editor, per page (key = pageKey(path)), and pages created with it. */
export type SectionType = 'text' | 'split' | 'gallery' | 'list' | 'cta';
export type Section = { id: string; type: SectionType; image?: string; photos?: string[]; href?: string; flip?: boolean };
export type CustomPage = { id: string; slug: string; image?: string; menu?: 'about' | 'programs' | 'events' | 'footer' };
const extra = data as unknown as { sections?: Record<string, Section[]>; pages?: CustomPage[] };
export const sections: Record<string, Section[]> = (extra.sections ??= {});
export const customPages: CustomPage[] = (extra.pages ??= []);
/** "/" -> "home", "/about/team" -> "about-team", "/p/our-story" -> "p-our-story" */
export const pageKey = (path: string) => (path === '/' ? 'home' : path.replace(/^\//, '').replace(/\//g, '-'));
/** The raw content (the visual editor edits it in place). */
export const siteData = data as unknown as Record<string, unknown>;
export const egyptImage = data.egypt;
export const sudanImage = data.sudan;
export type Program = (typeof programs)[number];
export type Album = (typeof albums)[number];
export const albumOf = (id: string) => albums.find((a) => a.id === id)!;
export const GROUPS = ['settle', 'learn', 'work', 'care'] as const;

/**
 * Every page: English address + how to build its title and description from the language files
 * (keys are looked up in the visitor's language; English is the fallback).
 */
export type PageDef = { path: string; title: string; desc: string; image?: string; kind?: string };
const ORG = 'WORI';
export const PAGES: PageDef[] = [
  { path: '/', title: 'home.title', desc: 'home.lead', image: site.slides[0].image },
  { path: '/about', title: 'about.title', desc: 'about.p1' },
  { path: '/about/mission', title: 'nav.mission', desc: 'about.mission' },
  { path: '/about/executive-director', title: 'ed.title', desc: 'ed.p1', image: people.ed.photo },
  { path: '/about/board', title: 'board.title', desc: 'board.lead' },
  { path: '/about/team', title: 'team.title', desc: 'team.lead' },
  { path: '/about/annual-reports', title: 'reports.title', desc: 'reports.lead', image: newestReport()?.cover },
  { path: '/about/awards', title: 'awards.title', desc: 'awards.lead', image: awards[2].image },
  { path: '/about/funders', title: 'funders.title', desc: 'funders.lead' },
  { path: '/about/partners', title: 'partners.title', desc: 'partners.lead' },
  { path: '/services', title: 'programs.title', desc: 'programs.lead' },
  ...programs.map((p) => ({ path: `/services/${p.id}`, title: `programs.list.${p.id}.name`, desc: `programs.list.${p.id}.lead`, image: p.photos[0], kind: 'service' })),
  { path: '/events', title: 'events.title', desc: 'events.lead', image: site.slides[0].image },
  ...albums.map((a) => ({ path: `/events/${a.id}`, title: `events.albums.${a.id}.t`, desc: `events.albums.${a.id}.d`, image: a.cover, kind: 'album' })),
  { path: '/news', title: 'news.title', desc: 'news.irccText' },
  { path: '/donate', title: 'donate.title', desc: 'donate.p2' },
  { path: '/volunteer', title: 'volunteer.title', desc: 'volunteer.lead' },
  { path: '/booking', title: 'booking.title', desc: 'booking.lead' },
  { path: '/contact', title: 'contact.title', desc: 'contact.lead', image: site.officePhoto },
  { path: '/help', title: 'help.title', desc: 'help.lead' },
  { path: '/accessibility', title: 'legal.accessibilityTitle', desc: 'legal.accessibility.0' },
  { path: '/privacy', title: 'legal.privacyTitle', desc: 'legal.privacy.0' },
  { path: '/terms', title: 'legal.termsTitle', desc: 'legal.terms.0' },
  ...customPages.map((c) => ({ path: `/p/${c.slug}`, title: `pages.${c.id}.title`, desc: `pages.${c.id}.lead`, image: c.image, kind: 'custom' })),
];
export const pageFor = (base: string): PageDef | undefined => {
  const p = PAGES.find((x) => x.path === base);
  if (p) return p;
  const c = customPages.find((x) => `/p/${x.slug}` === base); // pages created after the build (editor preview)
  return c && { path: base, title: `pages.${c.id}.title`, desc: `pages.${c.id}.lead`, image: c.image, kind: 'custom' };
};
export const titleOf = (t: (k: string) => string, p?: PageDef) => (p ? (p.path === '/' ? `${ORG} | ${t(p.title)}` : `${t(p.title)} | ${ORG}`) : `404 | ${ORG}`);
export const descOf = (t: (k: string) => string, p?: PageDef) => {
  const d = p ? t(p.desc) : '';
  return d.length > 160 ? d.slice(0, 157).replace(/\s+\S*$/, '') + '…' : d;
};

/** Browsers without Pashto number data would print 4,000 where the prerendered page says ۴٬۰۰۰: use Dari/Persian (same digits). */
const numLocale = (l: string) => (l.startsWith('ps') ? 'fa-AF' : l);
export const money = (n: number, locale: string) => new Intl.NumberFormat(numLocale(locale), { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(n);
export const num = (n: number, locale: string) => new Intl.NumberFormat(numLocale(locale)).format(n);
