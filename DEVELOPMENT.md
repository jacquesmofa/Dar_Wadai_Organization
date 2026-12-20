# Dar Wadai Organization website: development notes

## Stack
Vite + React 19 + TypeScript + Tailwind 4 + React Router 7, prerendered (every page in English, French and Arabic is real HTML).
Engine shared with jacquesmofa/WORI (languages, prerender, visual editor, translation robot); design is Dar Wadai's own
(see brand-dna.md).

- `npm run build` → dist/ (vite build, SSR build, scripts/prerender.mjs). `npm run type-check`.
- Texts: `src/content/i18n/en.json` (English master), `fr.json`, `ar.json` (written by hand, recorded in
  translations/memory.json so the robot keeps them). A changed English text is re-translated by the robot
  (.github/workflows/website-robot.yml); corrections made directly in French or Arabic are kept.
- Facts and photos: `src/content/site.json` (contact, socials, hero photos, programs, needs, page photos, hidden pages).
- Photos: `public/media/photos/<name>.webp` (1600 px) + `<name>-sm.webp` (560 px), sizes in src/lib/photo-sizes.json.
  Editor uploads go to public/media/uploads/.
- Pages: / · /about · /programs (+ /programs/settlement, /sponsorship, /seniors) · /get-involved · /donate · /gallery (hidden
  until real albums exist) · /news · /contact · /privacy · /accessibility. French under /fr, Arabic under /ar.
- Old WordPress addresses (/about-us, /contact-us, /blog, /shop…) forward to the new pages (scripts/pages-redirects.mjs).

## Publishing
- Preview: GitHub Pages, https://jacquesmofa.github.io/Dar_Wadai_Organization/ (noindex). `.github/workflows/github-pages.yml`.
- Going live on darwadaiorganization.ca: point DNS to GitHub Pages (A records 185.199.108-111.153, www CNAME
  jacquesmofa.github.io) and add `public/CNAME` containing `darwadaiorganization.ca`.

## Visual editor
Same as WORI: `npm run build:editor`, Cloudflare Worker `dwo-editor` (`worker/editor.ts`, `wrangler.editor.jsonc`),
secrets GITHUB_TOKEN (fine-grained, this repo, Contents read/write) and ADMIN_KEY; editors invited at /edit/admin.
Options for awards, funders, partners and reports appear only when those pages exist.
