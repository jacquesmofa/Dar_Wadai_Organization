import raw from '../content/site.json';
import { deepBase, BASE } from './base';

const data = deepBase(raw);

export const { site, programs, albums, people, awards, funders, partners, reports, news, needs, photos } = data;

/** Annual reports (none yet; the visual editor can add them when a reports page exists). */
export type Report = { id: string; year: number; pdf: string; cover?: string; pages?: number };
export const reportList = (): Report[] => [...((reports as { list: Report[] }).list ?? [])].sort((a, b) => b.year - a.year);
/** A year written in the reader's digits, without a thousands separator. */
export function yearText(y: number, locale: string) { try { return new Intl.NumberFormat(locale, { useGrouping: false }).format(y); } catch { return String(y); } }
/** Pages hidden with the editor (their address shows "page not found"; they disappear from menus and lists). */
export const isHidden = (path: string) => ((site as { hidden?: string[] }).hidden ?? []).some((h) => (BASE && h.startsWith(BASE + '/') ? h.slice(BASE.length) : h) === path);
export const shownPrograms = () => programs.filter((p) => !isHidden(`/programs/${p.id}`));
export const newestReport = (): Report | undefined => reportList()[0];

/** Sections added with the visual editor, per page (key = pageKey(path)), and pages created with it. */
export type SectionType = 'text' | 'split' | 'gallery' | 'list' | 'cta';
export type Section = { id: string; type: SectionType; image?: string; photos?: string[]; href?: string; flip?: boolean };
export type CustomPage = { id: string; slug: string; image?: string; menu?: 'about' | 'programs' | 'events' | 'footer' };
const extra = data as unknown as { sections?: Record<string, Section[]>; pages?: CustomPage[] };
export const sections: Record<string, Section[]> = (extra.sections ??= {});
export const customPages: CustomPage[] = (extra.pages ??= []);
/** "/" -> "home", "/programs/seniors" -> "programs-seniors", "/p/our-story" -> "p-our-story" */
export const pageKey = (path: string) => (path === '/' ? 'home' : path.replace(/^\//, '').replace(/\//g, '-'));
/** The raw content (the visual editor edits it in place). */
export const siteData = data as unknown as Record<string, unknown>;
export type Program = (typeof programs)[number];
export type Album = { id: string; cover: string; photos: string[] };
export const albumList = () => albums as unknown as Album[];

/**
 * Every page: English address + how to build its title and description from the language files
 * (keys are looked up in the visitor's language; English is the fallback).
 */
export type PageDef = { path: string; title: string; desc: string; image?: string; kind?: string };
const ORG = 'Dar Wadai Organization';
export const PAGES: PageDef[] = [
  { path: '/', title: 'home.title', desc: 'home.lead', image: site.slides[0].image },
  { path: '/about', title: 'about.title', desc: 'about.lead', image: photos.about },
  { path: '/programs', title: 'programs.title', desc: 'programs.lead', image: programs[0].photos[0] },
  ...programs.map((p) => ({ path: `/programs/${p.id}`, title: `programs.list.${p.id}.name`, desc: `programs.list.${p.id}.short`, image: p.photos[0], kind: 'program' })),
  { path: '/get-involved', title: 'involved.title', desc: 'involved.lead', image: photos.involved },
  { path: '/donate', title: 'donate.title', desc: 'donate.lead', image: photos.donate },
  { path: '/gallery', title: 'gallery.title', desc: 'gallery.lead' },
  ...albumList().map((a) => ({ path: `/gallery/${a.id}`, title: `gallery.albums.${a.id}.t`, desc: `gallery.albums.${a.id}.d`, image: a.cover, kind: 'album' })),
  { path: '/news', title: 'news.title', desc: 'news.lead', image: photos.news },
  { path: '/contact', title: 'contact.title', desc: 'contact.lead', image: photos.contact },
  { path: '/privacy', title: 'legal.privacyTitle', desc: 'legal.privacy.0' },
  { path: '/accessibility', title: 'legal.accessibilityTitle', desc: 'legal.accessibility.0' },
  ...customPages.map((c) => ({ path: `/p/${c.slug}`, title: `pages.${c.id}.title`, desc: `pages.${c.id}.lead`, image: c.image, kind: 'custom' })),
];
export const pageFor = (base: string): PageDef | undefined => {
  const p = PAGES.find((x) => x.path === base);
  if (p) return p;
  const c = customPages.find((x) => `/p/${x.slug}` === base); // pages created after the build (editor preview)
  return c && { path: base, title: `pages.${c.id}.title`, desc: `pages.${c.id}.lead`, image: c.image, kind: 'custom' };
};
export const titleOf = (t: (k: string) => string, p?: PageDef) => (p ? (p.path === '/' ? t(p.title) : `${t(p.title)} | ${ORG}`) : `404 | ${ORG}`);
export const descOf = (t: (k: string) => string, p?: PageDef) => {
  const d = p ? t(p.desc) : '';
  return d.length > 160 ? d.slice(0, 157).replace(/\s+\S*$/, '') + '…' : d;
};

export const money = (n: number, locale: string) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(n);
export const num = (n: number, locale: string) => new Intl.NumberFormat(locale).format(n);
