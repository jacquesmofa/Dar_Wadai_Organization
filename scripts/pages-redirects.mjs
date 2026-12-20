#!/usr/bin/env node
/**
 * The old WordPress site's addresses keep working on GitHub Pages: each old address gets a tiny page that
 * forwards to the new one (e.g. /about-us/ -> /about). Usage: node scripts/pages-redirects.mjs dist [/base]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [out = 'dist', base = ''] = process.argv.slice(2);
const MAP = { 'about-us': '/about', 'contact-us': '/contact', blog: '/news', shop: '/', cart: '/', checkout: '/', 'my-account': '/', 'sample-page': '/' };
for (const [from, to] of Object.entries(MAP)) {
  const target = base + (to === '/' ? '/' : to);
  const html = `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Dar Wadai Organization</title><link rel="canonical" href="${target}"><meta http-equiv="refresh" content="0; url=${target}"><a href="${target}">${target}</a>`;
  mkdirSync(resolve(out, from), { recursive: true });
  writeFileSync(resolve(out, from, 'index.html'), html);
}
console.log(`Old addresses forwarded: ${Object.keys(MAP).length}`);
