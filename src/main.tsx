import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
// Fonts served from this site. Geologica (headings) and Noto cover Latin, Cyrillic (Ukrainian), Arabic script
// (Arabic, Persian, Dari, Pashto, Urdu), Hebrew and Ethiopic (Amharic, Tigrinya); the browser only downloads the
// scripts a page actually uses. Chinese and Indian scripts use the device's own fonts (see index.css).
import '@fontsource-variable/geologica';
import '@fontsource/noto-sans/latin-400.css';
import '@fontsource/noto-sans/latin-600.css';
import '@fontsource/noto-sans/latin-700.css';
import '@fontsource/noto-sans/latin-ext-400.css';
import '@fontsource/noto-sans/latin-ext-700.css';
import '@fontsource/noto-sans/cyrillic-400.css';
import '@fontsource/noto-sans/cyrillic-700.css';
import '@fontsource/noto-sans-arabic/arabic-400.css';
import '@fontsource/noto-sans-arabic/arabic-700.css';
import '@fontsource/noto-sans-hebrew/hebrew-400.css';
import '@fontsource/noto-sans-hebrew/hebrew-700.css';
import '@fontsource/noto-sans-ethiopic/ethiopic-400.css';
import '@fontsource/noto-sans-ethiopic/ethiopic-700.css';
import './index.css';
import App from './App';
import { langOf, loadLang } from './lib/i18n';
import { BASE } from './lib/base';

const root = document.getElementById('root')!;
const path = (BASE && window.location.pathname.startsWith(BASE) ? window.location.pathname.slice(BASE.length) : window.location.pathname).replace(/\/+$/, '') || '/';
// Load this page's language first, then take over the prerendered HTML.
loadLang(langOf(path))
  // Editor build (the private editing address): check whether an editor is signed in before showing the site.
  .then(() => (import.meta.env.VITE_EDITOR ? import('./editor/boot').then((m) => m.bootEditor(langOf(path))) : undefined))
  .then(() => {
    const app = <StrictMode><App /></StrictMode>;
    if (!import.meta.env.VITE_EDITOR && root.hasChildNodes() && root.dataset.path === path) hydrateRoot(root, app);
    else { root.replaceChildren(); createRoot(root).render(app); }
  });
