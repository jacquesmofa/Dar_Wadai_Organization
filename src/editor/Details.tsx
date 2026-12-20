/**
 * "Lists & details" window of the visual editor: everything on the site that is a list or a setting rather
 * than a sentence (people, contact details, links, donors, partners, hidden pages). Add, remove, reorder, change.
 */
import { useState, useSyncExternalStore } from 'react';
import { store, apply, applyMany, fileObj, read, SITE, langFile } from './store';
import type { Op, Path } from './ops';
import { edit } from './flag';

type Field = { k: string; label: string; type?: 'text' | 'url' | 'photo' | 'tel' | 'role' | 'email' | 'long'; roles?: 'board' | 'team'; en?: (row: Record<string, unknown>) => Path };
type Tab = { id: string; title: string; hint: string; path?: Path; fields?: Field[]; one?: boolean; strings?: boolean; make?: () => Record<string, unknown> | string; noun?: string };

const TABS: Tab[] = [
  { id: 'contact', title: 'Contact & links', one: true, path: ['site'], hint: 'Email, charity number, donation and booking links, and where form messages go.',
    fields: [{ k: 'email', label: 'Email', type: 'email' }, { k: 'charity', label: 'Charity registration number' }, { k: 'booking', label: 'Appointment booking link (optional: shows a Book button)', type: 'url' },
      { k: 'zeffyPage', label: 'Donation page link (Zeffy)', type: 'url' }, { k: 'zeffy', label: 'Donation form shown on the Donate page (Zeffy embed link)', type: 'url' }, { k: 'web3formsKey', label: 'Forms key (Web3Forms: where Contact and Volunteer messages are emailed)' }] },
  { id: 'phones', title: 'Phone numbers', path: ['site', 'phones'], noun: 'phone number', hint: 'Shown in the top bar, the footer and the Contact page.',
    fields: [{ k: 'display', label: 'Number as shown', type: 'tel' }], make: () => ({ label: 'other', display: '', tel: '' }) },
  { id: 'offices', title: 'Offices', path: ['site', 'offices'], noun: 'office', hint: 'Addresses in the footer and on the Contact page. The office name is a text: click it on the page to change it.',
    fields: [{ k: 'street', label: 'Street' }, { k: 'city', label: 'City' }, { k: 'region', label: 'Province' }, { k: 'postal', label: 'Postal code' }, { k: 'map', label: 'Google Maps link', type: 'url' }],
    make: () => ({ id: `office${Date.now().toString(36)}`, street: '', city: '', region: 'ON', postal: '', phone: { display: '437-913-9422', tel: '+14379139422' }, map: '' }) },
  { id: 'socials', title: 'Social media', path: ['site', 'socials'], noun: 'link', hint: 'The round icons in the footer (Facebook, Instagram, X, YouTube, TikTok, LinkedIn, WhatsApp).',
    fields: [{ k: 'name', label: 'Network (e.g. Facebook)' }, { k: 'url', label: 'Link', type: 'url' }], make: () => ({ name: 'Facebook', url: '' }) },
  { id: 'ed', title: 'Executive Director', one: true, path: ['people', 'ed'], hint: 'Name, portrait and LinkedIn on the Executive Director page and the home page.',
    fields: [{ k: 'name', label: 'Name' }, { k: 'photo', label: 'Portrait', type: 'photo' }, { k: 'linkedin', label: 'LinkedIn link', type: 'url' }] },
  { id: 'board', title: 'Board of Directors', path: ['people', 'board'], noun: 'board member', hint: 'In the order shown on the Board page.',
    fields: [{ k: 'name', label: 'Name' }, { k: 'role', label: 'Role', type: 'role', roles: 'board' }, { k: 'photo', label: 'Photo', type: 'photo' }], make: () => ({ name: '', role: 'member', photo: '' }) },
  { id: 'team', title: 'Management & team', path: ['people', 'team'], noun: 'team member', hint: 'Staff on the Management & team page.',
    fields: [{ k: 'name', label: 'Name' }, { k: 'role', label: 'Role', type: 'role', roles: 'team' }, { k: 'phone', label: 'Phone', type: 'tel' }, { k: 'photo', label: 'Photo', type: 'photo' }], make: () => ({ name: '', role: 'pm', phone: '', photo: '' }) },
  { id: 'volunteers', title: 'Volunteers', path: ['people', 'volunteers'], strings: true, noun: 'volunteer', hint: 'Names thanked on the Management & team page.', make: () => '' },
  { id: 'funders', title: 'Funders & donors', path: ['funders'], noun: 'funder', hint: 'On the Funders page and in the logo band.',
    fields: [{ k: 'name', label: 'Name' }, { k: 'url', label: 'Website', type: 'url' }, { k: 'logo', label: 'Logo', type: 'photo' }, { k: 'what', label: 'What they support (translated)', type: 'long', en: (r) => ['funders', String(r.id)] }],
    make: () => ({ id: `f${Date.now().toString(36)}`, name: '', url: '', logo: '' }) },
  { id: 'partners', title: 'Partners & sponsors', path: ['partners'], noun: 'partner', hint: 'On the Partners page and in the logo band.',
    fields: [{ k: 'name', label: 'Name' }, { k: 'url', label: 'Website', type: 'url' }, { k: 'logo', label: 'Logo', type: 'photo' }], make: () => ({ name: '', url: '', logo: '' }) },
  { id: 'news', title: 'News links', path: ['news', 'sudanLinks'], noun: 'link', hint: 'Live coverage links on the “War in Sudan” news page.',
    fields: [{ k: 'label', label: 'Name shown' }, { k: 'url', label: 'Link', type: 'url' }], make: () => ({ label: '', url: '' }) },
  { id: 'hidden', title: 'Hidden pages', hint: 'Hidden pages disappear from menus and lists; their address shows “page not found”. Nothing is deleted.' },
];

/** Tabs this site uses (the others appear when their pages exist). */
const USED = ['contact', 'phones', 'offices', 'socials', 'hidden'];
const input = 'mt-1 block w-full rounded-xl bg-mist p-2.5 text-[15px] font-normal ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-lagoon-deep';
const btn = 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold disabled:opacity-40';
const tel = (v: string) => { const d = v.replace(/\D/g, ''); return d.length === 10 ? `+1${d}` : d ? `+${d}` : ''; };
const slug = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20);

export default function Details({ start, path, onClose, addPhoto, pickFiles, setBusy, Modal, pageLabel }: {
  start?: string; path: string; onClose: () => void; setBusy: (s: string) => void; pageLabel: (p: string) => string;
  addPhoto: (f: File, hint: string) => Promise<string>; pickFiles: (multiple: boolean) => Promise<File[]>;
  Modal: (p: { title: string; children: React.ReactNode; onClose: () => void }) => React.ReactElement;
}) {
  useSyncExternalStore((l) => { store.listeners.add(l); return () => store.listeners.delete(l); }, () => store.entries.length);
  const [tab, setTab] = useState(start ?? 'contact');
  const T = TABS.find((x) => x.id === tab)!;
  const site = fileObj(SITE);
  const en = fileObj(langFile('en'));
  const set = (p: Path, value: unknown, file = SITE) => apply({ file, op: 'set', path: p, value });

  const photo = async (p: Path, hint: string) => {
    const [f] = await pickFiles(false); if (!f) return;
    setBusy('Preparing photo…'); const src = await addPhoto(f, hint); setBusy('');
    set(p, src);
  };

  const fieldUI = (f: Field, base: Path, row: Record<string, unknown>) => {
    const v = f.en ? read(en, f.en(row)) : row[f.k];
    const val = typeof v === 'string' ? v : '';
    if (f.type === 'photo') return (
      <div key={f.k} className="flex items-center gap-3">
        {val ? <img src={edit.previews[val] ?? val} alt="" className="h-14 w-14 rounded-xl bg-white object-contain ring-1 ring-line" /> : <span className="grid h-14 w-14 place-items-center rounded-xl bg-mist text-xs text-muted ring-1 ring-line">none</span>}
        <button type="button" className={`${btn} bg-mist ring-1 ring-line`} onClick={() => photo([...base, f.k], String(row.name ?? f.k))}>{val ? '⟳ Change' : '+ Add'} {f.label.toLowerCase()}</button>
      </div>);
    if (f.type === 'role') {
      const roles = (read(en, [f.roles!, 'roles']) ?? {}) as Record<string, string>;
      return (
        <label key={f.k} className="block text-sm font-bold">{f.label}
          <select className={input} value={val} onChange={(e) => {
            if (e.target.value !== '__new') return set([...base, f.k], e.target.value);
            const name = prompt('Name of the new role (in English; it is translated automatically)'); if (!name?.trim()) return;
            let key = slug(name) || 'role'; for (let i = 2; roles[key]; i++) key = `${slug(name)}${i}`;
            applyMany([{ file: langFile('en'), op: 'set', path: [f.roles!, 'roles', key], value: name.trim() }, { file: SITE, op: 'set', path: [...base, f.k], value: key }]);
          }}>
            {Object.entries(roles).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            <option value="__new">+ A new role…</option>
          </select>
        </label>);
    }
    return (
      <label key={f.k} className="block text-sm font-bold">{f.label}
        {f.type === 'long'
          ? <textarea rows={2} className={input} value={val} onChange={(e) => set(f.en!(row), e.target.value, langFile('en'))} />
          : <input className={input} value={val} type={f.type === 'email' ? 'email' : 'text'} inputMode={f.type === 'url' ? 'url' : f.type === 'tel' ? 'tel' : undefined}
              placeholder={f.type === 'url' ? 'https://' : undefined}
              onChange={(e) => {
                if (f.en) return set(f.en(row), e.target.value, langFile('en'));
                if (f.type === 'tel' && base.includes('phones')) return applyMany([{ file: SITE, op: 'set', path: [...base, 'display'], value: e.target.value }, { file: SITE, op: 'set', path: [...base, 'tel'], value: tel(e.target.value) }]);
                set([...base, f.k], e.target.value);
              }} />}
      </label>);
  };

  const body = () => {
    if (T.id === 'hidden') {
      const hidden = ((read(site, ['site', 'hidden']) ?? []) as string[]);
      const cur = path;
      const canHide = cur !== '/' && !cur.startsWith('/p/') && !hidden.includes(cur);
      return (
        <div className="space-y-3">
          {canHide && <button type="button" className={`${btn} bg-[#fdecea] text-[#9f2219]`} onClick={() => { if (confirm(`Hide the page “${pageLabel(cur)}”?`)) set(['site', 'hidden'], [...hidden, cur]); }}>Hide this page ({pageLabel(cur)})</button>}
          {cur.startsWith('/p/') && <p className="text-sm text-muted">Pages you created are deleted with + Add → Delete this page.</p>}
          {hidden.length ? <ul className="space-y-2">{hidden.map((h) => (
            <li key={h} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-line"><span className="text-sm font-semibold">{pageLabel(h)} <span className="font-normal text-muted">{h}</span></span>
              <button type="button" className={`${btn} bg-leaf-soft text-ink`} onClick={() => set(['site', 'hidden'], hidden.filter((x) => x !== h))}>Show again</button></li>))}</ul>
            : <p className="text-sm text-muted">No hidden pages.</p>}
        </div>);
    }
    if (T.one) return <div className="space-y-3">{T.fields!.map((f) => fieldUI(f, T.path!, (read(site, T.path!) ?? {}) as Record<string, unknown>))}</div>;
    const list = (read(site, T.path!) ?? []) as unknown[];
    const add = () => applyMany([...(read(site, T.path!) ? [] : [{ file: SITE, op: 'set', path: T.path!, value: [] } as Op]), { file: SITE, op: 'insert', path: T.path!, index: T.id === 'board' || T.id === 'team' || T.id === 'volunteers' || T.id === 'funders' || T.id === 'partners' || T.id === 'socials' || T.id === 'news' || T.id === 'phones' || T.id === 'offices' ? list.length : 0, value: T.make!() }]);
    return (
      <div className="space-y-3">
        {list.map((row, i) => {
          const base = [...T.path!, i];
          const remove = () => {
            const r = row as Record<string, unknown>;
            const extra: Op[] = T.id === 'funders' && r.id ? [{ file: langFile('en'), op: 'delete', path: ['funders', String(r.id)] }] : [];
            applyMany([{ file: SITE, op: 'remove', path: T.path!, index: i }, ...extra]);
          };
          return (
            <div key={i} className="rounded-2xl bg-white p-3 ring-1 ring-line">
              {T.strings
                ? <input className={input} value={String(row)} onChange={(e) => set(base, e.target.value)} placeholder="Name" />
                : <div className="grid gap-2.5 sm:grid-cols-2">{T.fields!.map((f) => fieldUI(f, base, row as Record<string, unknown>))}</div>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button type="button" className={`${btn} bg-mist ring-1 ring-line`} disabled={i === 0} onClick={() => apply({ file: SITE, op: 'move', path: T.path!, from: i, to: i - 1 })}>↑ Earlier</button>
                <button type="button" className={`${btn} bg-mist ring-1 ring-line`} disabled={i === list.length - 1} onClick={() => apply({ file: SITE, op: 'move', path: T.path!, from: i, to: i + 1 })}>↓ Later</button>
                <button type="button" className={`${btn} bg-[#fdecea] text-[#9f2219]`} onClick={remove}>✕ Remove</button>
              </div>
            </div>);
        })}
        <button type="button" onClick={add} className={`${btn} w-full justify-center bg-ink py-3 text-white`}>+ Add a {T.noun}</button>
      </div>);
  };

  return (
    <Modal title="Lists & details" onClose={onClose}>
      <div className="-mx-1 flex flex-wrap gap-1.5">
        {TABS.filter((x) => USED.includes(x.id)).map((x) => <button key={x.id} type="button" onClick={() => setTab(x.id)} className={`${btn} ${x.id === tab ? 'bg-ink text-white' : 'bg-mist ring-1 ring-line hover:bg-lagoon-soft'}`}>{x.title}</button>)}
      </div>
      <p className="text-sm text-muted">{T.hint} Changes show on the page at once; Publish when ready.</p>
      {body()}
      <button type="button" onClick={onClose} className={`${btn} w-full justify-center bg-mist py-3 ring-1 ring-line`}>Done</button>
    </Modal>
  );
}
