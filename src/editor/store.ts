/**
 * Visual editor state: the pending changes (operations + new photos), undo, and talking to the editor API.
 * The site's own content objects are edited IN PLACE, so the page updates instantly as you type.
 */
import { applyOp, getAt, type Op, type Path } from './ops';
import { edit, bump } from './flag';
import { dicts } from '../lib/i18n';
import { siteData } from '../lib/content';

export const SITE = 'src/content/site.json';
export const langFile = (l: string) => `src/content/i18n/${l}.json`;

export type Me = { name: string; email: string; admin: boolean };
export type Upload = { path: string; data: string }; // data = base64 (no prefix)

type Entry = { op: Op; before: string; group?: number };
let groupSeq = 0;
const state = {
  me: null as Me | null,
  entries: [] as Entry[],
  uploads: [] as Upload[],
  listeners: new Set<() => void>(),
};
export const store = state;
export const changed = () => { state.listeners.forEach((l) => l()); bump(); };

/** The live object behind a content file (the site re-renders from it). */
export function fileObj(file: string): Record<string, unknown> {
  if (file === SITE) return siteData;
  const m = file.match(/i18n\/([\w-]+)\.json$/);
  if (m) return ((dicts as Record<string, Record<string, unknown>>)[m[1]] ??= {});
  throw new Error(`Not editable here: ${file}`);
}

/** Replace the contents of `target` with `src`, keeping every object identity (the site holds references). */
export function syncInPlace(target: unknown, src: unknown): void {
  if (Array.isArray(target) && Array.isArray(src)) { target.splice(0, target.length, ...src); return; }
  if (!target || !src || typeof target !== 'object' || typeof src !== 'object') return;
  const t = target as Record<string, unknown>, s = src as Record<string, unknown>;
  for (const k of Object.keys(t)) if (!(k in s)) delete t[k];
  for (const [k, v] of Object.entries(s)) {
    const cur = t[k];
    if (cur && v && typeof cur === 'object' && typeof v === 'object' && Array.isArray(cur) === Array.isArray(v)) syncInPlace(cur, v);
    else t[k] = v;
  }
}

/** Apply an edit now (live) and remember it for Publish. Typing in the same text replaces the previous step. */
export function apply(op: Op) {
  const obj = fileObj(op.file);
  const last = state.entries[state.entries.length - 1];
  if (op.op === 'set' && last && last.op.op === 'set' && last.op.file === op.file && last.op.path.join('.') === op.path.join('.')) {
    last.op = op;
  } else {
    state.entries.push({ op, before: JSON.stringify(obj) });
  }
  applyOp(obj, op);
  changed();
}
/** Several edits that undo together (e.g. adding a section = its place + its text). */
export function applyMany(ops: Op[]) {
  const group = ++groupSeq;
  ops.forEach((o) => { const obj = fileObj(o.file); state.entries.push({ op: o, before: JSON.stringify(obj), group }); applyOp(obj, o); });
  changed();
}

export function undo() {
  const e = state.entries.pop();
  if (!e) return;
  syncInPlace(fileObj(e.op.file), JSON.parse(e.before));
  while (e.group && state.entries.length && state.entries[state.entries.length - 1].group === e.group) {
    const x = state.entries.pop()!;
    syncInPlace(fileObj(x.op.file), JSON.parse(x.before));
  }
  changed();
}

export function addUpload(path: string, base64: string, previewUrl?: string) {
  state.uploads = state.uploads.filter((u) => u.path !== path).concat({ path: path.replace(/^\//, 'public/'), data: base64 });
  if (previewUrl) edit.previews[path] = previewUrl;
}

/** Every place in site.json that holds exactly this value (e.g. a photo used as cover and in its album). */
export function pathsOf(value: string, root: unknown = siteData, at: Path = []): Path[] {
  if (root === value) return [at];
  if (!root || typeof root !== 'object') return [];
  const out: Path[] = [];
  if (Array.isArray(root)) root.forEach((v, i) => out.push(...pathsOf(value, v, [...at, i])));
  else for (const [k, v] of Object.entries(root)) out.push(...pathsOf(value, v, [...at, k]));
  return out;
}

/** "home.slides.0" -> ['home','slides',0] (numbers where the content has a list). */
export function keyToPath(obj: unknown, key: string): Path {
  const out: Path = [];
  let o: unknown = obj;
  for (const seg of key.split('.')) {
    const isIndex = Array.isArray(o) && /^\d+$/.test(seg);
    out.push(isIndex ? Number(seg) : seg);
    o = o && typeof o === 'object' ? (o as Record<string, unknown>)[seg] : undefined;
  }
  return out;
}
export const read = getAt;

// ---------- API ----------
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-wori-editor': '1', ...(init?.headers ?? {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error || `Error ${r.status}`);
  return j as T;
}
export const getMe = () => api<Me>('/api/editor/me');
export const getFiles = (paths: string[]) => api<Record<string, string>>(`/api/editor/files?paths=${encodeURIComponent(paths.join(','))}`);
/** Photos and PDFs go up one by one (each is stored on GitHub at once), then all the changes in one save. */
export async function publish(message: string, progress?: (done: number, total: number) => void) {
  const ops = state.entries.map((e) => e.op);
  const sent: { path: string; sha: string }[] = [];
  for (const [i, u] of state.uploads.entries()) {
    progress?.(i, state.uploads.length);
    const { sha } = await api<{ sha: string }>('/api/editor/upload', { method: 'POST', body: JSON.stringify(u) });
    sent.push({ path: u.path, sha });
  }
  progress?.(state.uploads.length, state.uploads.length);
  const res = await api<{ commit: string; url: string }>('/api/editor/publish', { method: 'POST', body: JSON.stringify({ ops, uploads: sent, message }) });
  state.entries = [];
  state.uploads = [];
  changed();
  return res;
}

/** Bring a content file up to date with GitHub (the deployed copy can be a few minutes behind). */
export async function refresh(paths: string[]) {
  const files = await getFiles(paths);
  for (const [p, text] of Object.entries(files)) {
    try {
      const v = JSON.parse(text);
      if (p === SITE) { v.sections ??= {}; v.pages ??= []; } // the site keeps references to these two
      syncInPlace(fileObj(p), v);
    } catch { /* keep the deployed copy */ }
  }
  bump();
}
