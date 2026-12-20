/**
 * Edits made in the visual editor are recorded as small operations on the JSON content files, e.g.
 *   { file: 'src/content/i18n/en.json', op: 'set', path: ['home', 'title'], value: 'New title' }
 * The browser applies them at once (live preview); on Publish the editor worker re-applies them to the
 * LATEST files on GitHub, so nobody's work is overwritten (unlike saving a whole file).
 * Shared by the browser (src/editor) and the worker (worker/editor.ts): no DOM, no Node APIs here.
 */
export type Path = (string | number)[];
export type Op =
  | { file: string; op: 'set'; path: Path; value: unknown }
  | { file: string; op: 'delete'; path: Path }
  | { file: string; op: 'insert'; path: Path; index: number; value: unknown }
  | { file: string; op: 'remove'; path: Path; index: number }
  | { file: string; op: 'move'; path: Path; from: number; to: number };

type Obj = Record<string, unknown>;
const clone = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/** The value at a path (undefined if any step is missing). */
export function getAt(root: unknown, path: Path): unknown {
  let o: unknown = root;
  for (const k of path) {
    if (o === null || typeof o !== 'object') return undefined;
    o = (o as Obj)[k as string];
  }
  return o;
}

/** The parent container of path, created on the way when `create` (objects, or arrays when the next key is a number). */
function parentOf(root: Obj, path: Path, create: boolean): Obj | unknown[] | undefined {
  let o: unknown = root;
  for (let i = 0; i < path.length - 1; i++) {
    const k = path[i];
    let next = (o as Obj)[k as string];
    if (next === undefined || next === null || typeof next !== 'object') {
      if (!create) return undefined;
      next = typeof path[i + 1] === 'number' ? [] : {};
      (o as Obj)[k as string] = next;
    }
    o = next;
  }
  return o as Obj | unknown[];
}

/** Apply one operation to a parsed JSON file, in place. Returns false if it could not apply (path gone). */
export function applyOp(root: Obj, o: Op): boolean {
  if (o.op === 'set') {
    const parent = parentOf(root, o.path, true)!;
    (parent as Obj)[o.path[o.path.length - 1] as string] = clone(o.value);
    return true;
  }
  if (o.op === 'delete') {
    const parent = parentOf(root, o.path, false);
    if (!parent) return false;
    const k = o.path[o.path.length - 1];
    if (Array.isArray(parent) && typeof k === 'number') parent.splice(k, 1);
    else delete (parent as Obj)[k as string];
    return true;
  }
  let list = getAt(root, o.path);
  if (!Array.isArray(list)) {
    if (o.op !== 'insert') return false;
    const parent = parentOf(root, o.path, true)!;
    list = (parent as Obj)[o.path[o.path.length - 1] as string] = [];
  }
  const arr = list as unknown[];
  if (o.op === 'insert') { arr.splice(Math.max(0, Math.min(o.index, arr.length)), 0, clone(o.value)); return true; }
  if (o.op === 'remove') { if (o.index < 0 || o.index >= arr.length) return false; arr.splice(o.index, 1); return true; }
  if (o.op === 'move') {
    if (o.from < 0 || o.from >= arr.length) return false;
    const [item] = arr.splice(o.from, 1);
    arr.splice(Math.max(0, Math.min(o.to, arr.length)), 0, item);
    return true;
  }
  return false;
}

/**
 * Changes to the SHAPE of English lists must happen in every language file too, or translations would
 * slide onto the wrong items. Given an op on en.json, returns the same op for another language file
 * (inserted items start as the English text; the translation robot then translates them).
 */
export function mirrorForLanguage(o: Op, langFile: string): Op | null {
  if (o.op === 'insert' || o.op === 'remove' || o.op === 'move' || o.op === 'delete') return { ...o, file: langFile } as Op;
  return null;
}

/**
 * The robot's memory (translations/memory.json) is keyed by flat paths like "about.values.3.t".
 * When an English list changes shape, the keys after the change point are renumbered the same way.
 */
export function remapMemory(memory: Record<string, Record<string, unknown>>, o: Op): void {
  if (!(o.op === 'insert' || o.op === 'remove' || o.op === 'move' || o.op === 'delete')) return;
  const prefix = o.path.join('.') + '.';
  for (const lang of Object.keys(memory)) {
    const mem = memory[lang];
    if (o.op === 'delete') {
      const exact = o.path.join('.');
      for (const k of Object.keys(mem)) if (k === exact || k.startsWith(exact + '.')) delete mem[k];
      continue;
    }
    const moved: Record<string, unknown> = {};
    for (const k of Object.keys(mem)) {
      if (!k.startsWith(prefix)) continue;
      const rest = k.slice(prefix.length);
      const dot = rest.indexOf('.');
      const idx = Number(dot < 0 ? rest : rest.slice(0, dot));
      if (!Number.isInteger(idx)) continue;
      const tail = dot < 0 ? '' : rest.slice(dot);
      let ni: number | null = idx;
      if (o.op === 'insert') ni = idx >= o.index ? idx + 1 : idx;
      else if (o.op === 'remove') ni = idx === o.index ? null : idx > o.index ? idx - 1 : idx;
      else if (o.op === 'move') {
        if (idx === o.from) ni = o.to;
        else if (o.from < o.to && idx > o.from && idx <= o.to) ni = idx - 1;
        else if (o.from > o.to && idx >= o.to && idx < o.from) ni = idx + 1;
      }
      const v = mem[k];
      delete mem[k];
      if (ni !== null) moved[prefix + ni + tail] = v;
    }
    Object.assign(mem, moved);
  }
}

/** Write JSON back in the same style the file already uses (minified, or indented by N spaces). */
export function formatLike(original: string, value: unknown): string {
  const t = original.trimStart();
  const m = t.match(/^\{\r?\n( +)/);
  const out = m ? JSON.stringify(value, null, m[1].length) : JSON.stringify(value);
  return original.endsWith('\n') ? out + '\n' : out;
}

/** A short, human summary of a list of operations (used for the commit message). */
export function summarize(ops: Op[]): string {
  const files = new Set(ops.map((o) => o.file.split('/').pop()));
  return `${ops.length} change${ops.length === 1 ? '' : 's'} (${[...files].join(', ')})`;
}
