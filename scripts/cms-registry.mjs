/**
 * Which content files appear in the website editor (Pages CMS, https://app.pagescms.org),
 * in which order, with friendly labels. Field TYPES are worked out from the JSON itself
 * by scripts/cms-config.mjs. After changing this file or adding a field: "npm run cms:config", commit all.
 *
 * The language files are listed from src/content/languages.json, so a new language appears
 * in the editor automatically (after "npm run cms:config").
 */
import { readFileSync } from 'node:fs';

const languages = JSON.parse(readFileSync(new URL('../src/content/languages.json', import.meta.url), 'utf8')).languages;

export const ENTRIES = [
  { name: 'english', label: '1. Website text: English (translated automatically)', file: 'src/content/i18n/en.json', textOnly: true,
    description: 'All the words on the website, in English. Change them here: within about 5 minutes the translation robot updates the same text in every other language, then the website is published again. Keep the {curly words} as they are: they are filled in by the website.' },
  { name: 'site', label: '2. Advanced (administrator only): photos, lists, contact details', file: 'src/content/site.json',
    description: 'For the website administrator only. Photos here show no preview and a wrong change can break a page: to change photos, albums, sections or reports, use the visual editor instead (you see the page while you edit it). Addresses and phone numbers can be changed here safely.' },
  { name: 'languages', label: '3. Languages offered on the website', file: 'src/content/languages.json',
    description: 'To add a language: add a line with its code (2 letters, e.g. ti, ln, rw), its name written in that language, the word "Welcome" in it, and the direction (rtl only for Arabic-script and Hebrew-script languages). The robot then translates the whole website into it.' },
  ...languages
    .filter((l) => l.code !== 'en')
    .map((l, i) => ({
      name: `lang-${l.code}`,
      label: `4.${String(i + 1).padStart(2, '0')} Fix a translation: ${l.name}`,
      file: `src/content/i18n/${l.code}.json`,
      textOnly: true,
      description: `The ${l.name} text, written by the translation robot. Correct any word here: your correction is kept, until the same sentence changes in English.`,
    })),
];

export const FIELD_HINTS = {
  // short keys used across the text files
  t: { label: 'Title' },
  d: { label: 'Description', type: 'text' },
  w: { label: 'When (date as shown)' },
  o: { label: 'Given by · year' },
  h: { label: 'Heading' },
  p: { label: 'Paragraphs', type: 'text', itemName: 'paragraph' },
  n: { label: 'Name' },
  m: { label: 'Date' },
  e: { label: 'Event' },
  list: { label: 'Bullet points' },
  blocks: { label: 'Sections of the page' },
  kicker: { label: 'Small label above the title' },
  title: { label: 'Title' },
  lead: { label: 'Introduction', type: 'text' },
  short: { label: 'Short summary (on the cards)', type: 'text' },
  name: { label: 'Name' },
  slides: { label: 'Home page slideshow captions' },
  ui: { label: 'Buttons and small words (whole site)' },
  nav: { label: 'Menu' },

  // site.json
  id: { label: 'Code', description: 'Short code, lower case, no spaces (e.g. canada27). The same code is used in "1. Website text" for the title and description.' },
  photos: { label: 'Photos', description: 'Upload photos (JPG is fine, they are compressed automatically). The first photo is shown first.' },
  cover: { label: 'Cover photo', type: 'image' },
  image: { label: 'Photo', type: 'image' },
  photo: { label: 'Photo', type: 'image' },
  logo: { label: 'Logo', type: 'image' },
  pdf: { label: 'PDF file', type: 'file' },
  pages: { label: 'Pages' },
  url: { label: 'Address (https://…)' },
  linkedin: { label: 'LinkedIn address (https://…)' },
  role: { label: 'Role code', description: 'One of the codes under "1. Website text" → Board → Roles (or Team → Roles), e.g. chair, treasurer, member.' },
  group: { label: 'Program family code', hidden: true },
  icon: { label: 'Icon', hidden: true },
  email: { label: 'Email' },
  phone: { label: 'Phone' },
  charity: { label: 'Charity registration number' },

  // languages.json
  code: { label: 'Language code (2 letters)', description: 'ISO code, e.g. fr, ar, ti, ln. Once added, do not change it.' },
  dir: { label: 'Writing direction', description: 'ltr (left to right) or rtl (right to left: Arabic, Persian, Urdu, Hebrew, Pashto…)' },
  welcome: { label: 'The word "Welcome" in this language' },
  locale: { label: 'Date format code', description: 'Usually the same as the language code (e.g. fr-CA for Canadian French).' },
};
