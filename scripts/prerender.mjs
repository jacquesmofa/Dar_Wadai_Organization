#!/usr/bin/env node
/**
 * Prerendering: every page in every language (English, French, Arabic) becomes real HTML (dist/about.html, dist/fr/about.html, dist/ar/about.html...),
 * with its title, description, language/direction, links to every other language (hreflang), share preview and Google data.
 * Also writes 404.html, sitemap.xml and robots.txt. Titles come from the language files (src/content/i18n).
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const out = resolve(root, 'dist');
const ssr = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href);
const { render, tFor, PAGES: ALL, titleOf, descOf, site, LANGS, localize, BASE, isHidden } = ssr;
const PAGES = ALL.filter((p) => !isHidden(p.path)); // hidden pages: not published, not in the sitemap
const SITE = (process.env.SITE_URL || site.url).replace(/\/+$/, '');
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const url = (p) => SITE + (p === '/' ? '/' : p);
const abs = (u) => (/^https?:/.test(u) ? u : SITE + (BASE && u.startsWith(BASE + '/') ? u.slice(BASE.length) : u));

const template = readFileSync(resolve(out, 'index.html'), 'utf8');
const [before, rest] = template.split('<!--seo:start-->');
const after = rest.split('<!--seo:end-->')[1];
const assets = readdirSync(resolve(out, 'assets'));
const fonts = assets.filter((f) => /^(el-messiri-latin-600|vazirmatn-latin-400)-normal.*\.woff2$/.test(f)).map((f) => `${BASE}/assets/${f}`);
const org = {
  '@context': 'https://schema.org', '@type': 'NGO', '@id': `${SITE}/#org`,
  name: site.name, alternateName: ['DWO', 'منظمة دار وداي'], url: `${SITE}/`, logo: `${SITE}/media/brand/dar-wadai-logo-512.png`, image: abs(site.slides[0].image),
  email: site.email, telephone: site.phones[0].tel, nonprofitStatus: 'Nonprofit501c3',
  address: site.offices.map((o) => ({ '@type': 'PostalAddress', streetAddress: o.street, addressLocality: o.city, addressRegion: o.region, postalCode: o.postal, addressCountry: 'CA' })),
  areaServed: ['Scarborough', 'Toronto', 'Ontario'], knowsLanguage: LANGS.map((l) => l.code),
  sameAs: site.socials.map((s) => s.url),
};
delete org.nonprofitStatus; // Canadian charity: no US status
const pages = [];
for (const L of LANGS) {
  const t = tFor(L.code);
  for (const page of PAGES) {
    const path = localize(page.path, L.code);
    const title = titleOf(t, page), description = descOf(t, page);
    const ld = [];
    if (page.path === '/') ld.push({ ...org, description: t('home.welcomeText') });
    else {
      const crumbs = [{ name: t('nav.home'), item: url(localize('/', L.code)) }];
      if (page.kind === 'album') crumbs.push({ name: t('nav.gallery'), item: url(localize('/gallery', L.code)) });
      if (page.kind === 'program') crumbs.push({ name: t('nav.programs'), item: url(localize('/programs', L.code)) });
      crumbs.push({ name: title.split(' | ')[0], item: url(path) });
      ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })) });
    }
    if (page.kind === 'program') ld.push({ '@context': 'https://schema.org', '@type': 'Service', name: title.split(' | ')[0], description, provider: { '@id': `${SITE}/#org`, '@type': 'NGO', name: site.name }, areaServed: 'Ontario, Canada', availableLanguage: LANGS.map((l) => l.code) });
    const head = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(description)}" />`,
      `<link rel="canonical" href="${url(path)}" />`,
      ...LANGS.map((o) => `<link rel="alternate" hreflang="${o.code}" href="${url(localize(page.path, o.code))}" />`),
      `<link rel="alternate" hreflang="x-default" href="${url(page.path)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="Dar Wadai Organization" />`,
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(description)}" />`,
      `<meta property="og:url" content="${url(path)}" />`,
      `<meta property="og:image" content="${esc(abs(page.image || site.slides[0].image))}" />`,
      `<meta property="og:locale" content="${L.locale.replace('-', '_')}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      ...fonts.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin />`),
      ...ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
    ].map((l) => `    ${l}`).join('\n');
    const html = before.replace('<html lang="en-CA" dir="ltr">', `<html lang="${L.locale}" dir="${L.dir}">`) + head.trimStart() + after.replace('<div id="root"></div>', `<div id="root" data-path="${esc(path)}">${render(path)}</div>`);
    const file = resolve(out, path === '/' ? 'index.html' : `${path.slice(1)}.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
    pages.push({ path, base: page.path });
  }
}
const t = tFor('en');
writeFileSync(resolve(out, '404.html'), before + `<title>404 | Dar Wadai Organization</title>\n    <meta name="robots" content="noindex" />` + after.replace('<div id="root"></div>', `<div id="root">${render('/404-not-found')}</div>`));
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.map((p) => `  <url><loc>${url(p.path)}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o.code}" href="${url(localize(p.base, o.code))}"/>`).join('')}</url>`).join('\n')}\n</urlset>\n`;
writeFileSync(resolve(out, 'sitemap.xml'), sitemap);
writeFileSync(resolve(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
rmSync(resolve(root, 'dist-ssr'), { recursive: true, force: true });
console.log(`Prerendered ${pages.length} pages in ${LANGS.length} languages + 404 for ${SITE} (${t('home.title')})`);
