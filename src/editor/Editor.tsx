/**
 * Visual editor: edit the real website in place.
 *   Edit mode: click any text to change it; hover a photo to replace it; "+ Add a section" at the end of every page.
 *   Browse mode: the site works normally (follow links to reach the page you want to edit).
 *   Publish sends all changes in one go; the site and the other languages update within minutes.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { edit, keysIn } from './flag';
import { store, apply, applyMany, undo, publish, refresh, addUpload, pathsOf, keyToPath, read, fileObj, SITE, langFile } from './store';
import { getAt, type Op, type Path } from './ops';
import Details from './Details';
import { pageFor } from '../lib/content';
import { useLang, LANGS, localize, langOf } from '../lib/i18n';
import { albums, programs, customPages, sections, pageKey, site, reports, awards, funders, partners, type Report, type SectionType } from '../lib/content';

const useStore = () => useSyncExternalStore((l) => { store.listeners.add(l); return () => store.listeners.delete(l); }, () => store.entries.length + store.uploads.length * 1000);

const slugify = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'page';
const uid = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const friendly = (key: string) => key.split('.').filter((s) => !/^\d+$/.test(s)).map((s) => s.replace(/([a-z])([A-Z])/g, '$1 $2')).join(' › ');

// ---------- photos: shrink in the browser before upload ----------
async function toWebp(file: File, max: number, q = 0.82): Promise<{ b64: string; url: string; w: number; h: number }> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/webp', q);
  return { b64: url.split(',')[1], url, w: c.width, h: c.height };
}
/** Store a chosen photo (big + small size) and return its site address. */
async function addPhoto(file: File, hint: string): Promise<string> {
  const name = `${slugify(hint || file.name.replace(/\.\w+$/, ''))}-${Date.now().toString(36)}`;
  const big = await toWebp(file, 1600);
  const small = await toWebp(file, 560, 0.76);
  const path = `/media/uploads/${name}.webp`;
  addUpload(path, big.b64, big.url);
  addUpload(`/media/uploads/${name}-sm.webp`, small.b64);
  return path;
}
function pickFiles(multiple: boolean, accept = 'image/*'): Promise<File[]> {
  return new Promise((ok) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept; i.multiple = multiple;
    i.onchange = () => ok(Array.from(i.files ?? []));
    i.click();
  });
}

/** Store a report PDF as it is and return its site address. */
const PDF_MAX = 30 * 1024 * 1024;
async function addPdf(file: File, year: number): Promise<string> {
  if (file.size > PDF_MAX) throw new Error('This PDF is larger than 30 MB. Please export a smaller version (for example "Reduce file size" or "Smallest size" when saving).');
  const b64: string = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(file); });
  const path = `/media/reports/dwo-annual-report-${year}-${Date.now().toString(36)}.pdf`;
  addUpload(path, b64, URL.createObjectURL(file));
  return path;
}

/** Which tab of "Lists & details" fits the page being edited. */
const detailsTab = (p: string) => (/\/about\/board/.test(p) ? 'board' : /\/about\/team/.test(p) ? 'team' : /\/about\/funders/.test(p) ? 'funders' : /\/about\/partners/.test(p) ? 'partners'
  : /executive-director/.test(p) ? 'ed' : /\/news/.test(p) ? 'news' : 'contact');

// ---------- shared bits ----------
const btn = 'inline-flex shrink-0 whitespace-nowrap items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold sm:px-3.5 transition-colors disabled:opacity-40';
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return (
    <div data-editor-ui className="fixed inset-0 z-[200] grid place-items-end bg-ink/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-6" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="max-h-[90svh] w-full max-w-lg overflow-y-auto rounded-t-[1.75rem] bg-white p-6 text-ink shadow-2xl sm:rounded-[1.75rem]" dir="ltr" lang="en">
        <div className="flex items-start justify-between gap-4"><h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>{title}</h2><button type="button" onClick={onClose} className="text-2xl leading-none text-muted">×</button></div>
        <div className="mt-4 space-y-4">{children}</div>
      </div>
    </div>
  );
}
const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <label className="block text-sm font-bold">{label}{children}{hint && <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>}</label>
);

// ---------- the editor ----------
export default function Editor() {
  useStore();
  const { lang, base, t } = useLang();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'edit' | 'browse'>('edit');
  const [sel, setSel] = useState<{ key: string; file: string; rect: DOMRect } | null>(null);
  const [photo, setPhoto] = useState<{ src: string; rect: DOMRect } | null>(null);
  const [modal, setModal] = useState<null | 'publish' | 'page' | 'album' | 'section' | 'menu' | 'report' | 'slides' | 'award' | 'funder' | 'partner' | 'details' | 'hidden'>(null);
  const [sectionPage, setSectionPage] = useState('');
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState('');
  const count = store.entries.length;
  const file = langFile(lang);

  // keep the current language file up to date with GitHub
  useEffect(() => { refresh([file]).catch(() => {}); }, [file]);
  // warn before leaving with unpublished changes
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (store.entries.length) { e.preventDefault(); e.returnValue = ''; } };
    addEventListener('beforeunload', h); return () => removeEventListener('beforeunload', h);
  }, []);
  useEffect(() => { document.documentElement.classList.toggle('ed-on', mode === 'edit'); return () => document.documentElement.classList.remove('ed-on'); }, [mode]);
  useEffect(() => { setSel(null); setPhoto(null); }, [pathname]);
  useEffect(() => { const h = () => setPhoto(null); addEventListener('scroll', h, { passive: true }); return () => removeEventListener('scroll', h); }, []);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 5000); return () => clearTimeout(id); }, [toast]);

  // click on text = edit it
  useEffect(() => {
    if (mode !== 'edit') return;
    const keyAt = (e: MouseEvent): string | null => {
      const t = e.target as HTMLElement;
      if (!t || t.closest('[data-editor-ui]')) return null;
      let node: Node | null = null;
      const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null };
      if (d.caretPositionFromPoint) node = d.caretPositionFromPoint(e.clientX, e.clientY)?.offsetNode ?? null;
      else if (document.caretRangeFromPoint) node = document.caretRangeFromPoint(e.clientX, e.clientY)?.startContainer ?? null;
      const fromNode = node && node.nodeType === 3 ? keysIn((node as Text).data) : [];
      if (fromNode.length) return fromNode[0];
      const el = t.closest('h1,h2,h3,h4,p,li,a,button,span,dt,dd,label,figcaption,td,th,strong') as HTMLElement | null;
      const ks = keysIn((el ?? t).textContent ?? '');
      return ks[0] ?? null;
    };
    const over = (e: MouseEvent) => {
      document.querySelectorAll('[data-ed-hover]').forEach((x) => x.removeAttribute('data-ed-hover'));
      const t = e.target as HTMLElement;
      if (t.closest('[data-editor-ui]')) return;
      if (t.tagName === 'IMG') {
        // photos and logos of the site (any picture under /media/, whether or not it uses the Photo component)
        const raw = t.dataset.src || new URL((t as HTMLImageElement).currentSrc || (t as HTMLImageElement).src, location.href).pathname;
        const src = raw.replace(/-sm\.webp$/, '.webp');
        if (src.startsWith('/media/') && !src.startsWith('/media/brand/')) { setPhoto({ src: pathsOf(src).length ? src : raw, rect: t.getBoundingClientRect() }); return; }
      }
      const k = keysIn(t.textContent ?? '');
      if (k.length && (t.textContent ?? '').length < 600) t.setAttribute('data-ed-hover', '');
    };
    const click = (e: MouseEvent) => {
      const k = keyAt(e);
      if (!k) return;
      e.preventDefault(); e.stopPropagation();
      const el = (e.target as HTMLElement).closest('h1,h2,h3,p,li,a,button,span,div') as HTMLElement;
      setSel({ key: k, file, rect: (el ?? (e.target as HTMLElement)).getBoundingClientRect() });
    };
    document.addEventListener('mouseover', over, true);
    document.addEventListener('click', click, true);
    return () => { document.removeEventListener('mouseover', over, true); document.removeEventListener('click', click, true); };
  }, [mode, file]);

  // keyboard: Ctrl/Cmd+Z = undo (outside text boxes), E = switch edit/browse
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo(); setSel(null); }
      if (e.key === 'Escape') { setSel(null); setPhoto(null); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);

  // section tools (called from the site's Sections component)
  useEffect(() => {
    edit.onAddSection = (page) => { setSectionPage(page); setModal('section'); };
    edit.onSection = async (page, index, action) => {
      const list = sections[page] ?? [];
      const s = list[index];
      if (!s) return;
      if (action === 'up' || action === 'down') apply({ file: SITE, op: 'move', path: ['sections', page], from: index, to: index + (action === 'up' ? -1 : 1) });
      if (action === 'remove' && confirm('Remove this section from the page?')) {
        applyMany([{ file: SITE, op: 'remove', path: ['sections', page], index }, { file: langFile('en'), op: 'delete', path: ['sections', s.id] }]);
      }
      if (action === 'photos') {
        const files = await pickFiles(true);
        if (!files.length) return;
        setBusy('Preparing photos…');
        const ops: Op[] = [];
        for (const f of files) ops.push({ file: SITE, op: 'insert', path: ['sections', page, index, 'photos'], index: 9999, value: await addPhoto(f, 'gallery') });
        setBusy(''); applyMany(ops);
      }
      if (action === 'link') {
        const v = prompt('Where should the button go? A page of this site (e.g. /donate, /contact, /programs) or a full web address (https://…)', s.href || '/contact');
        if (v) apply({ file: SITE, op: 'set', path: ['sections', page, index, 'href'], value: v.trim() });
      }
    };
    edit.onReport = async (id, action) => {
      const list = (reports as { list: Report[] }).list;
      const index = list.findIndex((r) => r.id === id);
      if (index < 0) return;
      if (action === 'remove') {
        if (!confirm('Remove this report from the website?')) return;
        applyMany([{ file: SITE, op: 'remove', path: ['reports', 'list'], index }, { file: langFile('en'), op: 'delete', path: ['reports', id] }, { file: langFile('en'), op: 'delete', path: ['reports', `${id}Text`] }]);
      }
      if (action === 'pdf') {
        const [f] = await pickFiles(false, 'application/pdf');
        if (!f) return;
        try {
          const pdf = await addPdf(f, list[index].year);
          applyMany([{ file: SITE, op: 'set', path: ['reports', 'list', index, 'pdf'], value: pdf }, { file: SITE, op: 'delete', path: ['reports', 'list', index, 'cover'] }, { file: SITE, op: 'delete', path: ['reports', 'list', index, 'pages'] }]);
          setToast('PDF replaced. The cover picture is made again automatically after you publish.');
        } catch (e) { alert((e as Error).message); }
      }
    };
    edit.onPhoto = (src, el) => setPhoto({ src, rect: el.getBoundingClientRect() });
    edit.onOpen = (name) => { if (name === 'slides') setModal('slides'); else if (name === 'details') setModal('details'); };
    return () => { edit.onAddSection = null; edit.onSection = null; edit.onReport = null; edit.onPhoto = null; edit.onOpen = null; };
  }, []);

  // page context: what can be added here
  const albumIdx = base.startsWith('/gallery/') ? albums.findIndex((a) => `/gallery/${a.id}` === base) : -1;
  const programIdx = base.startsWith('/programs/') ? programs.findIndex((p) => `/programs/${p.id}` === base) : -1;
  const custom = customPages.find((c) => `/p/${c.slug}` === base);
  const photoList: Path | null = albumIdx >= 0 ? ['albums', albumIdx, 'photos'] : programIdx >= 0 ? ['programs', programIdx, 'photos'] : null;

  const addPhotosHere = async () => {
    if (!photoList) return;
    const files = await pickFiles(true);
    if (!files.length) return;
    setBusy(`Preparing ${files.length} photo${files.length > 1 ? 's' : ''}…`);
    const ops: Op[] = [];
    for (const f of files) ops.push({ file: SITE, op: 'insert', path: photoList, index: 9999, value: await addPhoto(f, base.split('/').pop() || 'photo') });
    setBusy('');
    applyMany(ops);
    setToast('Photos added. Publish when you are ready.');
  };

  const deletePage = () => {
    if (!custom || !confirm('Delete this page? (You can undo until you publish.)')) return;
    const idx = customPages.indexOf(custom);
    const ops: Op[] = [{ file: SITE, op: 'remove', path: ['pages'], index: idx }, { file: langFile('en'), op: 'delete', path: ['pages', custom.id] }];
    if (sections[pageKey(base)]) ops.push({ file: SITE, op: 'delete', path: ['sections', pageKey(base)] });
    applyMany(ops);
    navigate(localize('/', lang));
  };

  const langName = LANGS.find((l) => l.code === lang)?.name ?? lang;

  return (
    <div data-editor-ui dir="ltr" lang="en">
      {/* toolbar */}
      <div className="fixed inset-x-0 bottom-3 z-[150] flex justify-center px-2">
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full bg-ink/95 p-1.5 text-white shadow-[0_20px_50px_-15px_rgb(0_0_0/.6)] ring-1 ring-white/10 backdrop-blur">
          <span className="hidden items-center gap-2 ps-3 pe-1 text-sm font-bold sm:flex"><span className="h-2.5 w-2.5 rounded-full bg-lime" />Editor</span>
          <div className="flex rounded-full bg-white/10 p-0.5">
            <button type="button" onClick={() => setMode('edit')} className={`${btn} ${mode === 'edit' ? 'bg-lime text-ink' : 'text-white/80'}`}>✎ Edit</button>
            <button type="button" onClick={() => { setMode('browse'); setSel(null); }} className={`${btn} ${mode === 'browse' ? 'bg-lime text-ink' : 'text-white/80'}`}>Browse</button>
          </div>
          <span className="hidden whitespace-nowrap px-2 text-xs text-white/70 md:inline" title="Change the language with the site's language button">{lang === 'en' ? 'English (all languages follow)' : `${langName} (translation)`}</span>
          <button type="button" onClick={() => setModal('menu')} className={`${btn} bg-white/10 hover:bg-white/20`}>+ Add</button>
          <button type="button" disabled={!count} onClick={() => { undo(); setSel(null); }} className={`${btn} bg-white/10 hover:bg-white/20`} aria-label="Undo"><span className="sm:hidden">↶</span><span className="hidden sm:inline">Undo</span></button>
          <button type="button" disabled={!count} onClick={() => setModal('publish')} className={`${btn} bg-[image:var(--grad-hills)] text-ink`}>Publish{count ? ` (${count})` : ''}</button>
        </div>
      </div>

      {busy && <div className="fixed left-1/2 top-24 z-[210] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-bold text-white shadow-xl">{busy}</div>}
      {toast && <div className="fixed left-1/2 top-24 z-[210] max-w-[92vw] -translate-x-1/2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-xl">{toast}</div>}

      {mode === 'edit' && photo && !sel && <PhotoTools key={photo.src} src={photo.src} rect={photo.rect} onDone={(m) => { setPhoto(null); if (m) setToast(m); }} setBusy={setBusy} />}
      {mode === 'edit' && sel && <TextCard key={sel.key + sel.file} sel={sel} lang={lang} onClose={() => setSel(null)} />}

      {modal === 'menu' && (
        <Modal title="Add to the website" onClose={() => setModal(null)}>
          <div className="grid gap-2">
            <Choice icon="▤" title="A section on this page" text="Text, text with photo, photo gallery, cards or a call to action — at the end of this page." onClick={() => { setSectionPage(pageKey(base)); setModal('section'); }} />
            {photoList && <Choice icon="▦" title="Photos to this page" text={albumIdx >= 0 ? 'Add photos to this album.' : 'Add photos to this program page.'} onClick={() => { setModal(null); addPhotosHere(); }} />}
            <Choice icon="❐" title="A new page" text="A new page with its own address, shown in the menu you choose." onClick={() => setModal('page')} />
            <Choice icon="◫" title="A new photo album" text="A new album in the Gallery." onClick={() => setModal('album')} />
            {pageFor('/about/annual-reports') && <Choice icon="▥" title="A new annual report" text="Upload the PDF: it appears first in Annual reports, with its cover made automatically." onClick={() => setModal('report')} />}
            {pageFor('/about/awards') && <Choice icon="🏅" title="A new award or certificate" text="With a photo of the certificate: it appears first in Awards & recognition." onClick={() => setModal('award')} />}
            {pageFor('/about/funders') && <Choice icon="♥" title="A new funder or donor" text="Logo, name and website, on the Funders page and in the logo band." onClick={() => setModal('funder')} />}
            {pageFor('/about/partners') && <Choice icon="🤝" title="A new partner or sponsor" text="Logo, name and website, on the Partners page and in the logo band." onClick={() => setModal('partner')} />}
            <Choice icon="🖼" title="Home page banner photos" text="Change, add, reorder or remove the big photos at the top of the home page." onClick={() => setModal('slides')} />
            <Choice icon="☰" title="Lists & details" text="Phones, office address, email, social media, donation link, and lists such as people, funders and partners." onClick={() => setModal('details')} />
            <Choice icon="◌" title="Hide or show pages" text="Hide a page from the menus and from visitors, or show a hidden page again. Nothing is deleted." onClick={() => setModal('hidden')} />
            {custom && <Choice icon="✕" title="Delete this page" text="Removes this page you created." onClick={() => { setModal(null); deletePage(); }} />}
          </div>
          <p className="text-xs text-muted">Tip: click any text on the page to change it, hover a photo to replace it. Use “Browse” to move around the site.</p>
        </Modal>
      )}
      {modal === 'section' && <AddSection page={sectionPage} onClose={() => setModal(null)} setBusy={setBusy} />}
      {modal === 'page' && <NewPage onClose={() => setModal(null)} onDone={(slug) => { setModal(null); navigate(localize(`/p/${slug}`, lang)); setToast('Page created. Click its texts to write them, then “+ Add” → a section.'); }} setBusy={setBusy} />}
      {modal === 'album' && <NewAlbum onClose={() => setModal(null)} onDone={(id) => { setModal(null); navigate(localize(`/gallery/${id}`, lang)); }} setBusy={setBusy} />}
      {modal === 'report' && <NewReport onClose={() => setModal(null)} onDone={() => { setModal(null); navigate(localize('/about/annual-reports', lang)); setToast('Report added at the top of Annual reports. Publish when ready: its cover picture is made automatically.'); }} />}
      {(modal === 'details' || modal === 'hidden') && <Details start={modal === 'hidden' ? 'hidden' : detailsTab(base)} path={base} onClose={() => setModal(null)} setBusy={setBusy} addPhoto={addPhoto} pickFiles={pickFiles} Modal={Modal}
        pageLabel={(p) => { const d = pageFor(p); return d ? String(t(d.title)).replace(/[\u200b-\u2064]/g, '') : p; }} />}
      {modal === 'slides' && <Slides onClose={() => setModal(null)} setBusy={setBusy} />}
      {(modal === 'award' || modal === 'funder' || modal === 'partner') && <NewItem kind={modal} onClose={() => setModal(null)} setBusy={setBusy} onDone={(path, msg) => { setModal(null); navigate(localize(path, lang)); setToast(msg); }} />}
      {modal === 'publish' && <Publish onClose={() => setModal(null)} onDone={(m) => { setModal(null); setToast(m); }} />}
    </div>
  );
}

function Choice({ icon, title, text, onClick }: { icon: string; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-start gap-3 rounded-2xl p-3 text-start ring-1 ring-line transition-all hover:bg-lagoon-soft hover:ring-lagoon">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[image:var(--grad-brand)] text-lg text-ink">{icon}</span>
      <span><span className="block font-bold">{title}</span><span className="text-sm text-muted">{text}</span></span>
    </button>
  );
}

// ---------- editing a text ----------
function TextCard({ sel, lang, onClose }: { sel: { key: string; file: string; rect: DOMRect }; lang: string; onClose: () => void }) {
  const obj = fileObj(sel.file);
  const enObj = fileObj(langFile('en'));
  const path = keyToPath(lang === 'en' ? obj : enObj, sel.key);
  const own = read(obj, path);
  const english = read(enObj, path);
  const [value, setValue] = useState(typeof own === 'string' ? own : typeof english === 'string' ? english : '');
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { ta.current?.focus(); ta.current?.select(); }, []);
  const long = value.length > 70 || value.includes('\n');
  const isEn = lang === 'en';
  // list item? (the closest numbered step in the path)
  const li = [...path].map((p, i) => (typeof p === 'number' ? i : -1)).filter((i) => i >= 0).pop();
  const listPath = li !== undefined ? path.slice(0, li) : null;
  const index = li !== undefined ? (path[li] as number) : -1;
  const list = listPath ? (getAt(enObj, listPath) as unknown[]) : null;
  const blank = (v: unknown): unknown => (typeof v === 'string' ? 'New text' : Array.isArray(v) ? v.map(blank) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)])) : v);
  const listOp = (o: Partial<Op> & { op: Op['op'] }) => { apply({ file: langFile('en'), path: listPath!, ...o } as Op); onClose(); };

  // place the card next to the text (bottom sheet on phones)
  const style: React.CSSProperties = innerWidth < 700
    ? { left: 8, right: 8, bottom: 76 }
    : { left: Math.min(Math.max(12, sel.rect.left), innerWidth - 452), top: sel.rect.bottom + 10 + 260 > innerHeight ? Math.max(12, sel.rect.top - 270) : sel.rect.bottom + 10, width: 440 };

  return (
    <div data-editor-ui className="fixed z-[160] rounded-2xl bg-white p-4 text-ink shadow-[0_30px_70px_-20px_rgb(6_48_59/.55)] ring-1 ring-line" style={style}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="truncate font-bold uppercase tracking-wider text-lagoon-deep">{friendly(sel.key)}</span>
        <button type="button" onClick={onClose} className="text-lg leading-none text-muted">×</button>
      </div>
      <textarea ref={ta} value={value} rows={long ? 5 : 2} dir="auto"
        onChange={(e) => { setValue(e.target.value); apply({ file: sel.file, op: 'set', path, value: e.target.value }); }}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !long) { e.preventDefault(); onClose(); } }}
        className="mt-2 w-full resize-y rounded-xl bg-mist p-3 text-base leading-relaxed ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-lagoon-deep" />
      {!isEn && typeof english === 'string' && <p className="mt-1 text-xs text-muted"><b>English:</b> {english}</p>}
      <p className="mt-1 text-xs text-muted">{isEn ? 'All other languages are translated automatically after you publish.' : 'You are correcting this language only. Your correction is kept.'}{/\{\w+\}/.test(value) ? ' Keep the {curly words}: the site fills them in.' : ''}</p>
      {isEn && list && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
          <span className="w-full text-xs font-bold text-muted">This item is part of a list</span>
          <button type="button" className={`${btn} bg-lagoon-soft text-ink hover:bg-lagoon/40`} onClick={() => listOp({ op: 'insert', index: index + 1, value: blank(list[index]) })}>+ Add one after</button>
          <button type="button" className={`${btn} bg-mist ring-1 ring-line`} disabled={index === 0} onClick={() => listOp({ op: 'move', from: index, to: index - 1 })}>↑ Up</button>
          <button type="button" className={`${btn} bg-mist ring-1 ring-line`} disabled={index === list.length - 1} onClick={() => listOp({ op: 'move', from: index, to: index + 1 })}>↓ Down</button>
          <button type="button" className={`${btn} bg-[#fdecea] text-[#9f2219]`} disabled={list.length < 2} onClick={() => listOp({ op: 'remove', index })}>Remove</button>
        </div>
      )}
      <div className="mt-3 flex justify-end"><button type="button" onClick={onClose} className={`${btn} bg-ink text-white`}>Done</button></div>
    </div>
  );
}

// ---------- a photo ----------
function PhotoTools({ src, rect, onDone, setBusy }: { src: string; rect: DOMRect; onDone: (msg?: string) => void; setBusy: (s: string) => void }) {
  const places = useMemo(() => pathsOf(src), [src]);
  if (rect.width < 60 || rect.height < 40) return null;
  // the photo is in a list of photos (album, program, gallery)? then it can move or be removed
  const onAlbumIndex = /\/gallery\/?$/.test(location.pathname); // album cards: the tools act on the album itself
  const inList = onAlbumIndex ? undefined : places.find((p) => p[p.length - 2] === 'photos' && typeof p[p.length - 1] === 'number');
  const listPath = inList?.slice(0, -1);
  const idx = inList ? (inList[inList.length - 1] as number) : -1;
  const albumPath = inList && inList[0] === 'albums' ? inList.slice(0, 2) : null;
  const len = listPath ? ((getAt(fileObj(SITE), listPath) as unknown[])?.length ?? 0) : 0;
  const top = Math.max(rect.top + 8, 8), left = rect.left + 8;
  const b = `${btn} bg-white/95 text-ink shadow ring-1 ring-line hover:bg-lagoon-soft`;
  const replace = async () => {
    if (!places.length) { onDone('This picture is part of the design and cannot be changed here.'); return; }
    const [f] = await pickFiles(false);
    if (!f) return;
    setBusy('Preparing photo…');
    const p = await addPhoto(f, src.split('/').pop()?.replace(/\.\w+$/, '').replace(/^o-|-\d+$/g, '') || 'photo');
    setBusy('');
    applyMany(places.map((path) => ({ file: SITE, op: 'set', path, value: p })));
    onDone('Photo replaced everywhere it was used. Publish when ready.');
  };
  // the photo is the picture of one item (award, funder, partner, album, banner photo)? then the item can move or be removed
  const items = inList ? [] : places.filter((p) => typeof p[p.length - 2] === 'number' && ['image', 'logo', 'cover'].includes(p[p.length - 1] as string));
  // the same picture can be used in several places: act on the list this page is about
  const want = /\/gallery\/?$/.test(location.pathname) ? 'albums' : /\/about\/awards/.test(location.pathname) ? 'awards' : /\/about\/funders/.test(location.pathname) ? 'funders' : /\/about\/partners/.test(location.pathname) ? 'partners' : 'site';
  const item = items.find((p) => p[0] === want) ?? items[0];
  const itemList = item?.slice(0, -2);
  const itemIdx = item ? (item[item.length - 2] as number) : -1;
  const kind = !itemList ? '' : itemList[0] === 'awards' ? 'award' : itemList[0] === 'funders' ? 'funder' : itemList[0] === 'partners' ? 'partner' : itemList[0] === 'albums' ? 'album' : itemList[1] === 'slides' ? 'banner photo' : '';
  const itemLen = itemList ? ((getAt(fileObj(SITE), itemList) as unknown[])?.length ?? 0) : 0;
  const removeItem = () => {
    if (!itemList || !kind || !confirm(`Remove this ${kind} from the website?`)) return;
    const it = (getAt(fileObj(SITE), itemList) as { id?: string }[])[itemIdx];
    const en = langFile('en');
    const text: Op[] = !it?.id ? [] : kind === 'award' ? [{ file: en, op: 'delete', path: ['awards', 'items', it.id] }] : kind === 'funder' ? [{ file: en, op: 'delete', path: ['funders', it.id] }] : kind === 'album' ? [{ file: en, op: 'delete', path: ['gallery', 'albums', it.id] }] : kind === 'banner photo' ? [{ file: en, op: 'delete', path: ['home', 'slides', it.id] }] : [];
    applyMany([{ file: SITE, op: 'remove', path: itemList, index: itemIdx }, ...text]);
    onDone(`The ${kind} was removed. Publish when ready (Undo brings it back).`);
  };
  return (
    <div data-editor-ui className="fixed z-[140] flex max-w-[90vw] flex-wrap gap-1.5" style={{ top, left }}>
      <button type="button" className={b} onClick={replace}>⟳ Change photo</button>
      {listPath && <button type="button" className={b} title="Show this photo earlier in the list" disabled={idx === 0} onClick={() => { apply({ file: SITE, op: 'move', path: listPath, from: idx, to: idx - 1 }); onDone(); }}>← Earlier</button>}
      {listPath && <button type="button" className={b} title="Show this photo later in the list" disabled={idx >= len - 1} onClick={() => { apply({ file: SITE, op: 'move', path: listPath, from: idx, to: idx + 1 }); onDone(); }}>Later →</button>}
      {albumPath && <button type="button" className={b} title="Use this photo as the album's cover picture" onClick={() => { apply({ file: SITE, op: 'set', path: [...albumPath, 'cover'], value: src }); onDone('Album cover changed.'); }}>★ Make cover</button>}
      {listPath && <button type="button" className={`${b} text-[#9f2219]`} disabled={len < 2} onClick={() => { apply({ file: SITE, op: 'remove', path: listPath, index: idx }); onDone('Photo removed. Publish when ready (Undo brings it back).'); }}>✕ Remove photo</button>}
      {kind && <button type="button" className={b} title={`Show this ${kind} earlier`} disabled={itemIdx === 0} onClick={() => { apply({ file: SITE, op: 'move', path: itemList!, from: itemIdx, to: itemIdx - 1 }); onDone(); }}>← Earlier</button>}
      {kind && <button type="button" className={b} title={`Show this ${kind} later`} disabled={itemIdx >= itemLen - 1} onClick={() => { apply({ file: SITE, op: 'move', path: itemList!, from: itemIdx, to: itemIdx + 1 }); onDone(); }}>Later →</button>}
      {kind && <button type="button" className={`${b} text-[#9f2219]`} disabled={itemLen < 2} onClick={removeItem}>✕ Remove {kind}</button>}
    </div>
  );
}

// ---------- home page banner photos ----------
function Slides({ onClose, setBusy }: { onClose: () => void; setBusy: (s: string) => void }) {
  useStore();
  const list = site.slides as { id: string; image: string; album?: string }[];
  const en = fileObj(langFile('en')) as { home: { slides: Record<string, string> } };
  const P = ['site', 'slides'];
  const change = async (i: number) => {
    const [f] = await pickFiles(false); if (!f) return;
    setBusy('Preparing photo…'); const img = await addPhoto(f, 'banner'); setBusy('');
    apply({ file: SITE, op: 'set', path: [...P, i, 'image'], value: img });
  };
  const add = async () => {
    const [f] = await pickFiles(false); if (!f) return;
    setBusy('Preparing photo…'); const img = await addPhoto(f, 'banner'); setBusy('');
    const id = uid('b');
    applyMany([{ file: SITE, op: 'insert', path: P, index: 0, value: { id, image: img } }, { file: langFile('en'), op: 'set', path: ['home', 'slides', id], value: 'A short caption for this photo' }]);
  };
  const b = `${btn} bg-mist ring-1 ring-line hover:bg-lagoon-soft`;
  return (
    <Modal title="Home page banner photos" onClose={onClose}>
      <p className="text-sm text-muted">They change every few seconds at the top of the home page, in this order. Photos of real Dar Wadai moments work best. The caption describes the photo for screen readers and is translated automatically.</p>
      <button type="button" onClick={add} className={`${btn} w-full bg-ink py-3 text-white`}>+ Add a banner photo</button>
      <ul className="space-y-3">
        {list.map((sl, i) => (
          <li key={sl.id} className="rounded-2xl bg-white p-3 ring-1 ring-line">
            <div className="flex gap-3">
              <img src={edit.previews[sl.image] ?? sl.image} alt="" className="h-20 w-32 shrink-0 rounded-xl object-cover" />
              <textarea rows={3} className="w-full rounded-xl bg-mist p-2 text-sm ring-1 ring-line" value={en.home.slides[sl.id] ?? ''} onChange={(e) => apply({ file: langFile('en'), op: 'set', path: ['home', 'slides', sl.id], value: e.target.value })} />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" className={b} onClick={() => change(i)}>⟳ Change photo</button>
              <button type="button" className={b} disabled={i === 0} onClick={() => apply({ file: SITE, op: 'move', path: P, from: i, to: i - 1 })}>↑ Earlier</button>
              <button type="button" className={b} disabled={i === list.length - 1} onClick={() => apply({ file: SITE, op: 'move', path: P, from: i, to: i + 1 })}>↓ Later</button>
              <button type="button" className={`${b} text-[#9f2219]`} disabled={list.length < 2} onClick={() => applyMany([{ file: SITE, op: 'remove', path: P, index: i }, { file: langFile('en'), op: 'delete', path: ['home', 'slides', sl.id] }])}>✕ Remove</button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onClose} className={`${btn} w-full bg-mist py-3 ring-1 ring-line`}>Done</button>
    </Modal>
  );
}

// ---------- a new award, funder or partner ----------
function NewItem({ kind, onClose, onDone, setBusy }: { kind: 'award' | 'funder' | 'partner'; onClose: () => void; onDone: (path: string, msg: string) => void; setBusy: (s: string) => void }) {
  const [name, setName] = useState('');
  const [by, setBy] = useState('');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState('');
  const ok = name.trim() && file;
  const create = async () => {
    if (!ok) return;
    const link = url.trim() && !/^https?:\/\//.test(url.trim()) ? `https://${url.trim()}` : url.trim();
    try {
      setBusy('Preparing picture…');
      const img = await addPhoto(file!, slugify(name));
      setBusy('');
      let id = slugify(name).slice(0, 24);
      const taken = (list: { id?: string }[]) => list.some((x) => x.id === id);
      const en = langFile('en');
      if (kind === 'award') {
        for (let i = 2; taken(awards); i++) id = `${slugify(name).slice(0, 22)}-${i}`;
        applyMany([{ file: SITE, op: 'insert', path: ['awards'], index: 0, value: { id, image: img } }, { file: en, op: 'set', path: ['awards', 'items', id], value: { t: name.trim(), o: by.trim(), d: text.trim() } }]);
        onDone('/about/awards', 'Award added at the top of Awards & recognition. Publish when ready.');
      } else if (kind === 'funder') {
        for (let i = 2; taken(funders); i++) id = `${slugify(name).slice(0, 22)}-${i}`;
        applyMany([{ file: SITE, op: 'insert', path: ['funders'], index: 9999, value: { id, name: name.trim(), url: link, logo: img } }, { file: en, op: 'set', path: ['funders', id], value: text.trim() || 'Funder' }]);
        onDone('/about/funders', 'Funder added. Publish when ready.');
      } else {
        applyMany([{ file: SITE, op: 'insert', path: ['partners'], index: 9999, value: { name: name.trim(), url: link, logo: img } }]);
        onDone('/about/partners', 'Partner added. Publish when ready.');
      }
    } catch (e) { setBusy(''); setErr((e as Error).message); }
  };
  const input = 'mt-1 block w-full rounded-xl bg-mist p-3 font-normal ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-lagoon-deep';
  const T = { award: 'New award or certificate', funder: 'New funder or donor', partner: 'New partner or sponsor' }[kind];
  return (
    <Modal title={T} onClose={onClose}>
      <Field label={kind === 'award' ? 'Name of the award' : 'Name of the organization'}><input className={input} value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
      {kind === 'award' && <Field label="Given by · year" hint="e.g. City of Toronto · 2027"><input className={input} value={by} onChange={(e) => setBy(e.target.value)} /></Field>}
      {kind !== 'partner' && <Field label={kind === 'award' ? 'A few words about it' : 'What they support (one short line)'} hint="Optional. Translated automatically."><textarea className={input} rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Field>}
      {kind !== 'award' && <Field label="Website" hint="Optional."><input className={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></Field>}
      <Field label={kind === 'award' ? 'Photo of the certificate or award' : 'Logo'} hint="A phone photo is fine: it is made smaller automatically.">
        <input type="file" accept="image/*" className="mt-1 block text-sm font-normal" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </Field>
      {err && <p className="rounded-xl bg-[#fdecea] p-3 text-sm text-[#9f2219]">{err}</p>}
      <button type="button" disabled={!ok} onClick={create} className={`${btn} w-full bg-ink py-3 text-white`}>Add</button>
    </Modal>
  );
}

// ---------- add a section ----------
const TYPES: { type: SectionType; icon: string; title: string; text: string }[] = [
  { type: 'text', icon: '¶', title: 'Text', text: 'A heading and paragraphs.' },
  { type: 'split', icon: '◧', title: 'Text with a photo', text: 'Text beside a photo.' },
  { type: 'gallery', icon: '▦', title: 'Photo gallery', text: 'Several photos; click one to enlarge.' },
  { type: 'list', icon: '☷', title: 'Cards', text: 'Numbered cards with a title and a line each (steps, services, facts).' },
  { type: 'cta', icon: '➜', title: 'Call to action', text: 'A coloured band with a button (donate, volunteer, contact…).' },
];
function AddSection({ page, onClose, setBusy }: { page: string; onClose: () => void; setBusy: (s: string) => void }) {
  const add = async (type: SectionType) => {
    const id = uid('s');
    const value: Record<string, unknown> = { id, type };
    if (type === 'split') {
      const [f] = await pickFiles(false);
      setBusy(f ? 'Preparing photo…' : '');
      value.image = f ? await addPhoto(f, 'section') : site.officePhoto;
    }
    if (type === 'gallery') {
      const files = await pickFiles(true);
      setBusy(files.length ? 'Preparing photos…' : '');
      const ps: string[] = [];
      for (const f of files) ps.push(await addPhoto(f, 'gallery'));
      value.photos = ps;
    }
    if (type === 'cta') value.href = '/contact';
    setBusy('');
    const text: Record<string, unknown> = { h: 'New section title', p: ['Click this text to write your own. Other languages are translated automatically after you publish.'] };
    if (type === 'list') text.items = [{ t: 'First point', d: 'A short description.' }, { t: 'Second point', d: 'A short description.' }, { t: 'Third point', d: 'A short description.' }];
    if (type === 'cta') text.btn = 'Contact us';
    if (type === 'gallery') text.p = [];
    const ops: Op[] = [];
    if (!sections[page]) ops.push({ file: SITE, op: 'set', path: ['sections', page], value: [] });
    ops.push({ file: SITE, op: 'insert', path: ['sections', page], index: 9999, value });
    ops.push({ file: langFile('en'), op: 'set', path: ['sections', id], value: text });
    applyMany(ops);
    onClose();
    setTimeout(() => document.querySelector(`[data-section="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
  };
  return (
    <Modal title="Add a section" onClose={onClose}>
      <p className="text-sm text-muted">It is added at the end of this page, in the site's design. You can move it, change it or remove it afterwards.</p>
      <div className="grid gap-2">{TYPES.map((t) => <Choice key={t.type} icon={t.icon} title={t.title} text={t.text} onClick={() => add(t.type)} />)}</div>
    </Modal>
  );
}

// ---------- a new page ----------
function NewPage({ onClose, onDone, setBusy }: { onClose: () => void; onDone: (slug: string) => void; setBusy: (s: string) => void }) {
  const [title, setTitle] = useState('');
  const [lead, setLead] = useState('');
  const [menu, setMenu] = useState<'about' | 'programs' | 'footer'>('about');
  const [file, setFile] = useState<File | null>(null);
  const create = async () => {
    if (!title.trim()) return;
    let slug = slugify(title);
    const taken = new Set(customPages.map((p) => p.slug));
    for (let i = 2; taken.has(slug); i++) slug = `${slugify(title)}-${i}`;
    const id = uid('pg');
    setBusy(file ? 'Preparing photo…' : '');
    const image = file ? await addPhoto(file, slug) : undefined;
    setBusy('');
    applyMany([
      { file: SITE, op: 'insert', path: ['pages'], index: 9999, value: { id, slug, menu, ...(image ? { image } : {}) } },
      { file: langFile('en'), op: 'set', path: ['pages', id], value: { title: title.trim(), lead: lead.trim() } },
    ]);
    onDone(slug);
  };
  const input = 'mt-1 block w-full rounded-xl bg-mist p-3 font-normal ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-lagoon-deep';
  return (
    <Modal title="New page" onClose={onClose}>
      <Field label="Title"><input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Our story" autoFocus /></Field>
      <Field label="Short introduction" hint="One or two sentences under the title."><textarea className={input} rows={3} value={lead} onChange={(e) => setLead(e.target.value)} /></Field>
      <Field label="Show it in the menu under">
        <select className={input} value={menu} onChange={(e) => setMenu(e.target.value as typeof menu)}>
          <option value="about">About us</option><option value="programs">Programs</option><option value="footer">Footer only</option>
        </select>
      </Field>
      <Field label="Header photo (optional)"><input type="file" accept="image/*" className="mt-1 block text-sm font-normal" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
      <button type="button" disabled={!title.trim()} onClick={create} className={`${btn} w-full bg-ink py-3 text-white`}>Create the page</button>
    </Modal>
  );
}

// ---------- a new album ----------
function NewAlbum({ onClose, onDone, setBusy }: { onClose: () => void; onDone: (id: string) => void; setBusy: (s: string) => void }) {
  const [t, setT] = useState('');
  const [w, setW] = useState('');
  const [d, setD] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const create = async () => {
    if (!t.trim() || !files.length) return;
    let id = slugify(t).slice(0, 32);
    for (let i = 2; albums.some((a) => a.id === id); i++) id = `${slugify(t).slice(0, 30)}-${i}`;
    const ps: string[] = [];
    for (const [i, f] of files.entries()) { setBusy(`Preparing photo ${i + 1} of ${files.length}…`); ps.push(await addPhoto(f, id)); }
    setBusy('');
    applyMany([
      { file: SITE, op: 'insert', path: ['albums'], index: 0, value: { id, photos: ps, cover: ps[0] } },
      { file: langFile('en'), op: 'set', path: ['gallery', 'albums', id], value: { t: t.trim(), w: w.trim(), d: d.trim() } },
    ]);
    onDone(id);
  };
  const input = 'mt-1 block w-full rounded-xl bg-mist p-3 font-normal ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-lagoon-deep';
  return (
    <Modal title="New photo album" onClose={onClose}>
      <Field label="Album title"><input className={input} value={t} onChange={(e) => setT(e.target.value)} placeholder="e.g. Welcome gathering for new families" autoFocus /></Field>
      <Field label="Date (as you want it shown)"><input className={input} value={w} onChange={(e) => setW(e.target.value)} placeholder="e.g. February 14, 2026" /></Field>
      <Field label="One-line description"><input className={input} value={d} onChange={(e) => setD(e.target.value)} /></Field>
      <Field label="Photos" hint={files.length ? `${files.length} selected. The first one is the cover.` : 'Choose one or more photos (phone photos are fine: they are made smaller automatically).'}>
        <input type="file" accept="image/*" multiple className="mt-1 block text-sm font-normal" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
      </Field>
      <button type="button" disabled={!t.trim() || !files.length} onClick={create} className={`${btn} w-full bg-ink py-3 text-white`}>Create the album</button>
    </Modal>
  );
}

// ---------- a new annual report ----------
function NewReport({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const list = (reports as { list: Report[] }).list;
  const next = Math.max(new Date().getFullYear() - 1, ...list.map((r) => r.year + 1));
  const [year, setYear] = useState(String(next));
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState('');
  const cur = (reports as unknown as { stats: { year: number; served: number; since2020: number; pantry: number; languages: number; growth?: number; clusters: number } }).stats;
  const [nums, setNums] = useState({ served: '', since2020: String(cur.since2020), pantry: String(cur.pantry), languages: String(cur.languages), growth: '' });
  const y = Number(year);
  const ok = y > 2000 && y < 2100 && !!file;
  const create = async () => {
    if (!ok) return;
    try {
      const pdf = await addPdf(file!, y);
      let id = `y${y}`;
      for (let i = 2; list.some((r) => r.id === id); i++) id = `y${y}-${i}`;
      applyMany([
        { file: SITE, op: 'insert', path: ['reports', 'list'], index: 0, value: { id, year: y, pdf } },
        { file: langFile('en'), op: 'set', path: ['reports', id], value: title.trim() || `${y} Annual Report` },
        { file: langFile('en'), op: 'set', path: ['reports', `${id}Text`], value: text.trim() || `Our programs, partners and results for ${y}.` },
        // the key numbers (home page and "at a glance") follow the newest report when they are given
        ...(Number(nums.served) > 0 && y >= cur.year ? [{ file: SITE, op: 'set' as const, path: ['reports', 'stats'], value: {
          year: y, served: Number(nums.served), since2020: Number(nums.since2020) || cur.since2020, pantry: Number(nums.pantry) || cur.pantry,
          languages: Number(nums.languages) || cur.languages, ...(Number(nums.growth) ? { growth: Number(nums.growth) } : {}), clusters: cur.clusters, rows: [] } }] : []),
      ]);
      onDone();
    } catch (e) { setErr((e as Error).message); }
  };
  const input = 'mt-1 block w-full rounded-xl bg-mist p-3 font-normal ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-lagoon-deep';
  return (
    <Modal title="New annual report" onClose={onClose}>
      <Field label="Year the report covers"><input className={input} inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} /></Field>
      <Field label="Title" hint={`Leave empty for “${y || next} Annual Report”.`}><input className={input} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="One or two sentences about it" hint="Optional."><textarea className={input} rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <Field label="The report (PDF)" hint="Up to 30 MB. The newest year is always shown first; the home page and menus already lead to the list of all reports.">
        <input type="file" accept="application/pdf" className="mt-1 block text-sm font-normal" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </Field>
      <fieldset className="rounded-2xl bg-mist p-4 ring-1 ring-line">
        <legend className="px-1 text-sm font-bold">Key numbers from this report (home page)</legend>
        <p className="text-xs text-muted">Fill in “unique clients served” and the home page and “at a glance” switch to this report. Leave it empty to keep showing the {cur.year} numbers.</p>
        {([['served', 'Unique clients served that year'], ['since2020', 'Families and individuals helped since 2020 (total)'], ['pantry', 'Families and individuals using the food pantry each month'], ['languages', 'Languages spoken by the team and volunteers'], ['growth', 'Increase in community contributions vs. the year before (%) — optional']] as const).map(([k, label]) => (
          <Field key={k} label={label}><input className={input} inputMode="numeric" value={nums[k]} onChange={(e) => setNums({ ...nums, [k]: e.target.value.replace(/\D/g, '').slice(0, 7) })} /></Field>
        ))}
      </fieldset>
      {err && <p className="rounded-xl bg-[#fdecea] p-3 text-sm text-[#9f2219]">{err}</p>}
      <button type="button" disabled={!ok} onClick={create} className={`${btn} w-full bg-ink py-3 text-white`}>Add the report</button>
    </Modal>
  );
}

// ---------- publish ----------
function Publish({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle');
  const [err, setErr] = useState('');
  const [prog, setProg] = useState('');
  const n = store.entries.length;
  const photos = store.uploads.filter((u) => !u.path.endsWith('-sm.webp')).length;
  const go = async () => {
    setState('sending');
    try {
      await publish(note.trim(), (d, t) => setProg(t ? `Sending files ${Math.min(d + 1, t)} of ${t}…` : ''));
      onDone('Published! The website updates in about 3 minutes. Other languages follow automatically.');
    } catch (e) { setErr((e as Error).message); setState('error'); }
  };
  return (
    <Modal title="Publish your changes" onClose={onClose}>
      <p><b>{n}</b> change{n === 1 ? '' : 's'}{photos ? <>, <b>{photos}</b> new photo{photos === 1 ? '' : 's'}</> : null}.</p>
      <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl bg-mist p-3 text-sm">
        {store.entries.slice(-30).map((e, i) => <li key={i} className="truncate">{e.op.op === 'set' ? 'Changed' : e.op.op === 'insert' ? 'Added' : e.op.op === 'remove' || e.op.op === 'delete' ? 'Removed' : 'Moved'}: <span className="text-muted">{friendly(e.op.path.join('.'))}</span></li>)}
      </ul>
      <Field label="Note (optional)" hint="A few words about what you changed, for the history."><input className="mt-1 block w-full rounded-xl bg-mist p-3 font-normal ring-1 ring-line" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {state === 'error' && <p className="rounded-xl bg-[#fdecea] p-3 text-sm text-[#9f2219]">Could not publish: {err}. Your changes are still here; try again in a moment.</p>}
      <button type="button" disabled={state === 'sending'} onClick={go} className={`${btn} w-full bg-[image:var(--grad-hills)] py-3 text-ink`}>{state === 'sending' ? (prog || 'Publishing…') : 'Publish now'}</button>
    </Modal>
  );
}

/** For visitors of the editor address who are not signed in. */
export function SignInPill() {
  return (
    <a href="/edit" data-editor-ui className="fixed bottom-4 start-4 z-[150] rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-white shadow-xl ring-1 ring-white/10">✎ Editor sign-in</a>
  );
}

export { langOf };
