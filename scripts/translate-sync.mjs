#!/usr/bin/env node
/**
 * Translation robot: keeps every language file in step with the English master.
 *
 *   src/content/i18n/en.json          English master (what editors change)
 *   src/content/i18n/<code>.json      one file per language in src/content/languages.json
 *   translations/memory.json          what the robot last did, per language and text (short fingerprints only)
 *
 * For every text in English, in every language:
 *   - missing, or the English changed since it was last translated  -> translated again
 *   - a person corrected the translation (in the editor) and the English did not change -> kept as is
 * Texts removed from English are removed from every language.
 *
 * Translation service, first one available:
 *   AZURE_TRANSLATOR_KEY (+ AZURE_TRANSLATOR_REGION, e.g. canadacentral)   Microsoft Translator (best; free 2M chars/month, needs an Azure account)
 *   GOOGLE_TRANSLATE_KEY                                                   Google Cloud Translation (needs a Google Cloud account)
 *   otherwise MyMemory (mymemory.translated.net): no account, no card, no key; 50,000 characters a day
 *   with a contact email (MYMEMORY_EMAIL, default Dar Wadai's public email). Enough for everyday edits;
 *   a whole new language (~50,000 characters) may take two days (the robot continues the next run).
 *   TRANSLATE_OFF=1 turns translation off (the robot then only lists what is waiting).
 *
 *   node scripts/translate-sync.mjs            sync all languages
 *   node scripts/translate-sync.mjs --check    only report (exit 1 if something waits)
 *   node scripts/translate-sync.mjs --init     record the current files as approved (first run, no translation)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, 'src/content/i18n');
const args = new Set(process.argv.slice(2));
const read = (p, fallback) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback);

const LANG_LIST = read(resolve(root, 'src/content/languages.json'), { languages: [] }).languages;
const langs = LANG_LIST.map((l) => l.code).filter((c) => c !== 'en');
// Code the translation service knows the language by (e.g. Dari "prs" -> "fa-AF"), from "mt" in languages.json.
const svc = (code) => LANG_LIST.find((l) => l.code === code)?.mt || code;
const en = read(resolve(dir, 'en.json'));
const memPath = resolve(root, 'translations/memory.json');
const memory = read(memPath, {});

// ---- flatten / unflatten nested texts: "home.hero.title" -> "…" (lists keep their index: "about.p.0")
const flat = (o, p = '', out = {}) => {
  if (typeof o === 'string') out[p] = o;
  else if (Array.isArray(o)) o.forEach((v, i) => flat(v, p ? `${p}.${i}` : String(i), out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) flat(v, p ? `${p}.${k}` : k, out);
  return out;
};
const shape = (master, values, p = '') => {
  if (typeof master === 'string') return values[p] ?? master;
  if (Array.isArray(master)) return master.map((v, i) => shape(v, values, p ? `${p}.${i}` : String(i)));
  if (master && typeof master === 'object') return Object.fromEntries(Object.entries(master).map(([k, v]) => [k, shape(v, values, p ? `${p}.${k}` : k)]));
  return master;
};
const enFlat = flat(en);
const fp = (s) => createHash('sha1').update(s).digest('base64url').slice(0, 10); // fingerprint: tells if a text changed

// Texts that must not be translated: addresses, emails, phone numbers, codes.
const untranslatable = (s) => !/[A-Za-z]{2}/.test(s) || /^(https?:|mailto:|tel:|\/|#)/.test(s) || /^[\w.+-]+@[\w-]+\.[\w.]+$/.test(s);
// Parts inside a sentence that must survive translation untouched: {placeholders}, links, emails, numbers with signs.
const PROTECT = /\{[^}]+\}|https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.]+|\b\d[\d\s,.:/–-]*\d\b/g;
const mask = (s) => { const kept = []; const text = s.replace(PROTECT, (m) => { kept.push(m); return `[[${kept.length - 1}]]`; }); return { text, kept }; };
const unmask = (s, kept) => s.replace(/\[\[\s*(\d+)\s*\]\]/g, (_, i) => kept[+i] ?? '');

const EMAIL = process.env.MYMEMORY_EMAIL || 'info@darwadaiorganization.ca';
// MyMemory takes up to ~500 bytes per request: long paragraphs go sentence by sentence.
const pieces = (s) => {
  if (Buffer.byteLength(s) <= 480) return [s];
  const parts = s.match(/[^.!?]+[.!?]*\s*/g) || [s];
  const out = []; let cur = '';
  for (const p of parts) { if (cur && Buffer.byteLength(cur + p) > 480) { out.push(cur); cur = ''; } cur += p; }
  if (cur) out.push(cur);
  return out;
};
async function myMemory(text, to) {
  const out = [];
  for (const piece of pieces(text)) {
    const lead = piece.match(/^\s*/)[0], tail = piece.match(/\s*$/)[0];
    const r = await fetch(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q: piece.trim(), langpair: `en|${to}`, de: EMAIL, mt: '1' })}`);
    const j = r.ok ? await r.json() : null;
    const t = j?.responseData?.translatedText;
    if (!j || +j.responseStatus !== 200 || !t || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE/i.test(t)) throw new Error(`MyMemory (${to}): ${j?.responseDetails || t || r.status}`);
    out.push(lead + t + tail);
    await new Promise((ok) => setTimeout(ok, 150)); // be gentle with the free service
  }
  return out.join('');
}

const keepSpaces = (src, t) => src.match(/^\s*/)[0] + t.trim() + src.match(/\s*$/)[0];
async function translate(texts, to) { return (await translateRaw(texts, to)).map((t, i) => keepSpaces(texts[i], t)); }
async function translateRaw(texts, to) {
  const azure = process.env.AZURE_TRANSLATOR_KEY, google = process.env.GOOGLE_TRANSLATE_KEY;
  if (!azure && !google) {
    const out = [];
    for (const t of texts) { const m = mask(t); out.push(unmask(await myMemory(m.text, to), m.kept)); }
    return out;
  }
  const out = [];
  for (let i = 0; i < texts.length; i += 50) {
    const batch = texts.slice(i, i + 50).map(mask);
    let res;
    if (azure) {
      const r = await fetch(`https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=en&to=${to}&textType=plain`, {
        method: 'POST',
        headers: { 'Ocp-Apim-Subscription-Key': azure, 'Ocp-Apim-Subscription-Region': process.env.AZURE_TRANSLATOR_REGION || 'global', 'Content-Type': 'application/json' },
        body: JSON.stringify(batch.map((b) => ({ Text: b.text }))),
      });
      if (!r.ok) throw new Error(`Microsoft Translator (${to}): ${r.status} ${await r.text()}`);
      res = (await r.json()).map((x) => x.translations[0].text);
    } else {
      const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${google}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: batch.map((b) => b.text), source: 'en', target: to, format: 'text' }),
      });
      if (!r.ok) throw new Error(`Google Translate (${to}): ${r.status} ${await r.text()}`);
      res = (await r.json()).data.translations.map((x) => x.translatedText);
    }
    res.forEach((t, k) => out.push(unmask(t, batch[k].kept)));
  }
  return out;
}

const hasKey = !process.env.TRANSLATE_OFF;

if (args.has('--sample')) { // test the service: one sentence into every language, nothing saved
  for (const code of (process.env.SAMPLE_CODES ? process.env.SAMPLE_CODES.split(',') : langs.map(svc))) { try { console.log(code, (await translate(['Welcome! Our team helps newcomers find housing and work in Toronto.'], code))[0]); } catch (e) { console.log(code, 'FAILED', e.message.slice(0, 160)); } }
  process.exit(0);
}
let waiting = 0, done = 0, failed = [];
for (const code of langs) {
  const path = resolve(dir, `${code}.json`);
  const cur = flat(read(path, {}));
  const mem = (memory[code] ||= {});
  const values = {};
  const todo = [];
  for (const [key, src] of Object.entries(enFlat)) {
    const have = cur[key];
    const m = mem[key];
    // --init: record the current translations as approved (an English copy is not a translation: it stays waiting)
    if (args.has('--init')) { if (have !== undefined) { values[key] = have; if (have !== src || untranslatable(src)) mem[key] = [fp(src), fp(have)]; else delete mem[key]; } continue; }
    const englishChanged = !m || m[0] !== fp(src);
    if (have !== undefined && !englishChanged) { values[key] = have; if (fp(have) !== m[1]) m[2] = 'h'; continue; } // up to date, or corrected by a person (kept)
    if (untranslatable(src)) { values[key] = src; mem[key] = [fp(src), fp(src)]; continue; } // numbers, links: copied as is
    todo.push(key);
  }
  for (const key of Object.keys(mem)) if (!(key in enFlat)) delete mem[key];
  waiting += todo.length;
  if (todo.length && hasKey && !args.has('--check') && !args.has('--init')) {
    // In small batches, so whatever was translated is kept if the service stops (daily limit): the rest waits for the next run.
    for (let i = 0; i < todo.length; i += 10) {
      const batch = todo.slice(i, i + 10);
      try {
        const res = await translate(batch.map((k) => enFlat[k]), svc(code));
        batch.forEach((k, j) => { values[k] = res[j]; mem[k] = [fp(enFlat[k]), fp(res[j]), 'm']; });
        done += batch.length;
      } catch (e) {
        failed.push(`${code}: ${e.message.slice(0, 200)}`);
        todo.slice(i).forEach((k) => { if (cur[k] !== undefined) values[k] = cur[k]; });
        break;
      }
    }
  } else {
    todo.forEach((k) => { if (cur[k] !== undefined) values[k] = cur[k]; }); // keep the old text until it can be translated (English shows if none)
    if (todo.length) console.log(`${code}: ${todo.length} text(s) waiting for translation, e.g. ${todo.slice(0, 3).join(', ')}`);
  }
  if (!args.has('--check')) writeFileSync(path, JSON.stringify(shape(en, values)));
}
if (!args.has('--check')) { mkdirSync(dirname(memPath), { recursive: true }); writeFileSync(memPath, JSON.stringify(memory) + '\n'); }
if (failed.length) console.error('Translation failed for:\n' + failed.join('\n'));
console.log(args.has('--init') ? `Recorded ${langs.length} languages as approved.` : `Translated ${done} text(s); ${waiting - done} waiting${hasKey ? '' : ' (translation turned off)'}.`);
if (args.has('--check') && waiting) process.exit(1);
