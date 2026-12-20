/**
 * Dar Wadai website editor (Cloudflare Worker, free plan).
 *
 * Serves the editor build of the site (dist-editor/) and a small API:
 *   GET  /edit                   sign-in help page (editors use their personal link)
 *   GET  /edit/login?t=…         personal sign-in link → session cookie (30 days)
 *   GET  /edit/logout
 *   GET  /edit/admin             admin page: create / revoke editor links (needs ADMIN_KEY)
 *   GET  /api/editor/me          who is signed in
 *   GET  /api/editor/files       latest content files from GitHub
 *   POST /api/editor/publish     apply the editor's operations to the LATEST files and commit once
 *
 * Settings (Cloudflare → Workers → dwo-editor → Settings → Variables and secrets):
 *   GITHUB_TOKEN   secret: fine-grained token, repository jacquesmofa/Dar_Wadai_Organization, "Contents: read and write"
 *   ADMIN_KEY      secret: the admin password (to create editor links)
 *   REPO           variable (default jacquesmofa/Dar_Wadai_Organization), BRANCH (default main)
 * Editors are listed in editor/editors.json in the repository (only a fingerprint of each link is stored).
 */
import { applyOp, formatLike, summarize, type Op } from '../src/editor/ops';

interface Env {
  ASSETS: { fetch: (r: Request) => Promise<Response> };
  GITHUB_TOKEN?: string;
  ADMIN_KEY?: string;
  SESSION_SECRET?: string;
  REPO?: string;
  BRANCH?: string;
}
// The repository is public: an editor is stored by name and a fingerprint of their email (`id`), never the email itself.
type Editor = { name: string; id?: string; email?: string; hash: string; created: string; active: boolean };
const AUTHOR = { name: 'Jacques Mofa', email: '245858745+jacquesmofa@users.noreply.github.com' }; // every commit, whoever edits (the editor's name is in the message)
/** Only first names appear in the public repository (list of editors, history of changes). */
const first = (name: string) => name.trim().split(/\s+/)[0] || 'Editor';
const idOf = (email: string) => sha256(`dwo-editor:${email.trim().toLowerCase()}`);
/** `who` is an email or an id (the session cookie holds the id). */
const idMatch = async (e: Editor, who: string) => (e.id || (e.email ? await idOf(e.email) : '')) === (who.includes('@') ? await idOf(who) : who);
type Session = { n: string; e: string; adm?: boolean; x: number };

const ALLOWED = /^(src\/content\/(site|languages)\.json|src\/content\/i18n\/[\w-]+\.json)$/;
const UPLOAD = /^public\/media\/(uploads\/[a-z0-9-]+\.(webp|jpg|jpeg|png)|reports\/[a-z0-9-]+\.pdf)$/;
const enc = new TextEncoder();

// ---------- small helpers ----------
const b64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function sha256(s: string) { return b64url(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
function same(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const utf8ToB64 = (s: string) => { const b = enc.encode(s); let out = ''; for (let i = 0; i < b.length; i += 0x8000) out += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(out); };

// ---------- GitHub ----------
function gh(env: Env) {
  const repo = env.REPO || 'jacquesmofa/Dar_Wadai_Organization';
  const branch = env.BRANCH || 'main';
  const call = async (path: string, init: RequestInit = {}, accept = 'application/vnd.github+json') => {
    const r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept, 'user-agent': 'dwo-editor', 'x-github-api-version': '2022-11-28', ...(init.body ? { 'content-type': 'application/json' } : {}) },
    });
    return r;
  };
  return {
    branch,
    async raw(path: string, ref = branch): Promise<string | null> {
      const r = await call(`/contents/${path}?ref=${ref}`, {}, 'application/vnd.github.raw+json');
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`GitHub read ${path}: ${r.status}`);
      return r.text();
    },
    async j<T>(path: string, init?: RequestInit): Promise<T> {
      const r = await call(path, init);
      if (!r.ok) throw Object.assign(new Error(`GitHub ${path}: ${r.status} ${(await r.text()).slice(0, 200)}`), { status: r.status });
      return r.json() as Promise<T>;
    },
  };
}

/** One commit with many files (text or base64), on top of the latest branch head. */
async function commitFiles(env: Env, files: { path: string; text?: string; base64?: string; sha?: string }[], message: string, author: { name: string; email: string }, head: string) {
  const g = gh(env);
  const commit = await g.j<{ tree: { sha: string } }>(`/git/commits/${head}`);
  const tree = [];
  for (const f of files) {
    if (f.sha) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: f.sha }); continue; }
    const blob = await g.j<{ sha: string }>('/git/blobs', { method: 'POST', body: JSON.stringify(f.base64 !== undefined ? { content: f.base64, encoding: 'base64' } : { content: utf8ToB64(f.text!), encoding: 'base64' }) });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const t = await g.j<{ sha: string }>('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: commit.tree.sha, tree }) });
  const date = new Date().toISOString();
  const c = await g.j<{ sha: string; html_url: string }>('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: t.sha, parents: [head], author: { ...author, date } }) });
  await g.j(`/git/refs/heads/${g.branch}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha, force: false }) });
  return c;
}

// ---------- editors & sessions ----------
let editorsCache: { at: number; list: Editor[] } | null = null;
async function editors(env: Env, fresh = false): Promise<Editor[]> {
  if (!fresh && editorsCache && Date.now() - editorsCache.at < 60_000) return editorsCache.list;
  const text = await gh(env).raw('editor/editors.json');
  const list = text ? (JSON.parse(text).editors as Editor[]) : [];
  editorsCache = { at: Date.now(), list };
  return list;
}
const secret = (env: Env) => env.SESSION_SECRET || `dwo:${env.ADMIN_KEY}`;
async function makeCookie(env: Env, s: Session) {
  const payload = b64url(enc.encode(JSON.stringify(s)));
  return `dwo_ed=${payload}.${await hmac(secret(env), payload)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 86400}`;
}
async function session(req: Request, env: Env): Promise<Session | null> {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)dwo_ed=([\w-]+)\.([\w-]+)/);
  if (!m || !env.ADMIN_KEY) return null;
  if (!same(await hmac(secret(env), m[1]), m[2])) return null;
  const s = JSON.parse(new TextDecoder().decode(fromB64url(m[1]))) as Session;
  if (s.x < Date.now()) return null;
  if (!s.adm) {
    let ok = false;
    for (const e of await editors(env)) if (e.active && await idMatch(e, s.e)) { ok = true; break; }
    if (!ok) return null; // link revoked
  }
  return s;
}

// ---------- pages ----------
const page = (title: string, body: string) => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} · Dar Wadai editor</title>
<style>body{font:16px/1.6 system-ui,sans-serif;background:#f4faf8;color:#06303b;margin:0;display:grid;min-height:100vh;place-items:center}main{background:#fff;max-width:560px;width:calc(100% - 32px);padding:32px;border-radius:24px;box-shadow:0 30px 60px -30px rgba(6,48,59,.4)}h1{margin:0 0 8px;font-size:26px}a.b,button{display:inline-block;background:#06303b;color:#fff;border:0;border-radius:999px;padding:12px 20px;font-weight:700;text-decoration:none;cursor:pointer;font-size:15px}input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #d3e6e1;font-size:16px;margin:4px 0 12px}table{width:100%;border-collapse:collapse;font-size:14px}td{padding:6px 4px;border-top:1px solid #e6f3ef}.m{color:#48616a;font-size:14px}.ok{background:#eaf6dc;padding:12px;border-radius:12px;word-break:break-all}.bar{height:6px;border-radius:6px;background:linear-gradient(90deg,#84c443,#b9d531,#5fc6c6);margin-bottom:20px}</style></head><body><main><div class="bar"></div>${body}</main></body></html>`,
  { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });

async function admin(req: Request, env: Env, url: URL): Promise<Response> {
  const s = await session(req, env);
  if (req.method === 'POST' && !s?.adm) {
    const f = await req.formData();
    const key = String(f.get('key') || '');
    if (!env.ADMIN_KEY || !same(await sha256(key), await sha256(env.ADMIN_KEY))) {
      await new Promise((r) => setTimeout(r, 1200));
      return page('Admin', `<h1>Admin</h1><p class="m">Wrong password.</p><a class="b" href="/edit/admin">Try again</a>`);
    }
    return new Response(null, { status: 303, headers: { location: '/edit/admin', 'set-cookie': await makeCookie(env, { n: 'Admin', e: 'admin', adm: true, x: Date.now() + 7 * 86400_000 }) } });
  }
  if (!s?.adm) {
    return page('Admin', `<h1>Editor administration</h1><p class="m">Create sign-in links for Dar Wadai's editors.</p><form method="post"><label>Admin password<input type="password" name="key" autocomplete="current-password" required></label><button>Sign in</button></form>`);
  }
  let note = '';
  if (req.method === 'POST') {
    const f = await req.formData();
    const action = String(f.get('action'));
    const list = await editors(env, true);
    const g = gh(env);
    const head = (await g.j<{ object: { sha: string } }>(`/git/ref/heads/${g.branch}`)).object.sha;
    if (action === 'invite') {
      const name = String(f.get('name') || '').trim().slice(0, 80);
      const email = String(f.get('email') || '').trim().toLowerCase().slice(0, 120);
      if (name && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
        const id = await idOf(email);
        const others: Editor[] = [];
        for (const e of list) if (!(await idMatch(e, email))) others.push(e.email ? { name: first(e.name), id: await idOf(e.email), hash: e.hash, created: e.created, active: e.active } : e);
        others.push({ name: first(name), id, hash: await sha256(token), created: new Date().toISOString().slice(0, 10), active: true });
        await commitFiles(env, [{ path: 'editor/editors.json', text: JSON.stringify({ editors: others }, null, 1) + '\n' }], `Website editor: sign-in link for ${first(name)}`, AUTHOR, head);
        editorsCache = null;
        const link = `${url.origin}/edit/login?t=${token}`;
        note = `<div class="ok"><b>Sign-in link for ${esc(name)}</b> (send it privately, it works like a key; a new link replaces the old one):<br><a href="${esc(link)}">${esc(link)}</a></div>`;
      } else note = '<p class="m">Please give a name and a valid email.</p>';
    }
    if (action === 'revoke') {
      const id = String(f.get('id'));
      const gone = list.find((e) => (e.id || e.email) === id);
      const next: Editor[] = [];
      for (const e of list) { const clean = e.email ? { name: e.name, id: await idOf(e.email), hash: e.hash, created: e.created, active: e.active } : e; next.push((e.id || e.email) === id ? { ...clean, active: false } : clean); }
      await commitFiles(env, [{ path: 'editor/editors.json', text: JSON.stringify({ editors: next }, null, 1) + '\n' }], `Website editor: link removed for ${gone?.name ?? 'an editor'}`, AUTHOR, head);
      editorsCache = null;
      note = `<p class="ok">${esc(gone?.name ?? 'This editor')} can no longer edit.</p>`;
    }
  }
  const list = await editors(env, true);
  const rows = list.filter((e) => e.active).map((e) => `<tr><td>${esc(e.name)}</td><td class="m">since ${e.created}</td><td><form method="post" onsubmit="return confirm('Remove access?')"><input type="hidden" name="action" value="revoke"><input type="hidden" name="id" value="${esc(e.id || e.email || '')}"><button style="padding:6px 12px;background:#b3261e">Remove</button></form></td></tr>`).join('');
  return page('Admin', `<h1>Editors</h1>${note}<table>${rows || '<tr><td class="m">No editors yet.</td></tr>'}</table>
<h2 style="font-size:18px;margin-top:28px">Add an editor</h2><form method="post"><input type="hidden" name="action" value="invite"><label>Name<input name="name" required></label><label>Email<input name="email" type="email" required></label><button>Create sign-in link</button></form>
<p class="m" style="margin-top:24px"><a href="/">Open the editor</a> · <a href="/edit/logout">Sign out</a></p>`);
}

// ---------- publish ----------
// Cloudflare's free plan gives each request very little computing time, so heavy work is split:
//  - each photo or PDF is sent on its own (/api/editor/upload) and stored on GitHub straight away (a "blob");
//  - when English lists change shape (an item added, moved or removed), only English is changed here and the
//    change is noted in editor/pending-ops.json: the website robot (GitHub Actions) mirrors it into the 21 other
//    languages and the translation memory a minute later (scripts/apply-pending-ops.mjs).
const PENDING = 'editor/pending-ops.json';
const bad = (msg: string, status = 400) => Object.assign(new Error(msg), { status });

async function uploadBlob(env: Env, body: { path: string; data: string }) {
  if (!UPLOAD.test(body.path ?? '')) throw bad(`Bad file name: ${body.path}`);
  if (typeof body.data !== 'string' || body.data.length > (body.path.endsWith('.pdf') ? 42_000_000 : 8_000_000)) throw bad('This file is too large', 413);
  const blob = await gh(env).j<{ sha: string }>('/git/blobs', { method: 'POST', body: JSON.stringify({ content: body.data, encoding: 'base64' }) });
  return { sha: blob.sha };
}

async function publishOps(env: Env, s: Session, body: { ops: Op[]; uploads?: { path: string; sha: string }[]; message?: string }) {
  const ops = body.ops ?? [];
  const uploads = body.uploads ?? [];
  if (!Array.isArray(ops) || ops.length > 2000) throw bad('Too many changes at once');
  for (const o of ops) if (!ALLOWED.test(o.file)) throw bad(`Not editable: ${o.file}`);
  for (const u of uploads) if (!UPLOAD.test(u.path) || !/^[0-9a-f]{40}$/.test(u.sha)) throw bad(`Bad file: ${u.path}`);
  const g = gh(env);
  const enFile = 'src/content/i18n/en.json';
  const structural = ops.filter((o) => o.file === enFile && o.op !== 'set');
  for (let attempt = 0; attempt < 4; attempt++) {
    const head = (await g.j<{ object: { sha: string } }>(`/git/ref/heads/${g.branch}`)).object.sha;
    const paths = new Set(ops.map((o) => o.file));
    const texts: Record<string, string> = {};
    const data: Record<string, Record<string, unknown>> = {};
    for (const p of paths) {
      const t = await g.raw(p, head);
      texts[p] = t ?? '{}';
      data[p] = JSON.parse(texts[p]);
    }
    let skipped = 0;
    for (const o of ops) if (!applyOp(data[o.file], o)) skipped++;
    const files: { path: string; text?: string; sha?: string }[] = [];
    for (const p of paths) {
      const out = formatLike(texts[p], data[p]);
      if (out !== texts[p]) files.push({ path: p, text: out });
    }
    if (structural.length) {
      const prev = await g.raw(PENDING, head);
      const pending = prev ? (JSON.parse(prev) as { ops: Op[] }) : { ops: [] };
      pending.ops.push(...structural);
      files.push({ path: PENDING, text: JSON.stringify(pending) + '\n' });
    }
    for (const u of uploads) files.push({ path: u.path, sha: u.sha });
    if (!files.length) return { commit: head, skipped, url: '' };
    const msg = `Website editor: ${body.message?.trim() ? body.message.trim().slice(0, 120) : summarize(ops)} (by ${first(s.n)})`;
    try {
      const c = await commitFiles(env, files, msg, AUTHOR, head);
      return { commit: c.sha, url: c.html_url, skipped };
    } catch (e) {
      if ((e as { status?: number }).status === 422 && attempt < 3) continue; // someone else saved meanwhile: redo on the newest version
      throw e;
    }
  }
  throw new Error('The website was busy; please publish again.');
}

// ---------- router ----------
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      if (p === '/edit' || p === '/edit/') {
        const s = await session(req, env);
        return page('Sign in', s
          ? `<h1>You are signed in</h1><p>As <b>${esc(s.n)}</b>.</p><a class="b" href="/">Start editing</a> <a href="/edit/logout" style="margin-left:12px">Sign out</a>`
          : `<h1>Dar Wadai website editor</h1><p>To edit the website, open the <b>personal sign-in link</b> you received from the Dar Wadai website administrator.</p><p class="m">No link, or it stopped working? Ask the administrator for a new one.</p><p class="m"><a href="/edit/admin">Administrator</a></p>`);
      }
      if (p === '/edit/login') {
        const t = url.searchParams.get('t') || '';
        const h = await sha256(t);
        const e = (await editors(env, true)).find((x) => x.active && same(x.hash, h));
        if (!e || !env.ADMIN_KEY) return page('Sign in', `<h1>This link does not work</h1><p class="m">It may have been replaced or removed. Ask the administrator for a new one.</p>`);
        return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': await makeCookie(env, { n: e.name, e: e.id || await idOf(e.email || ''), x: Date.now() + 30 * 86400_000 }) } });
      }
      if (p === '/edit/logout') return new Response(null, { status: 303, headers: { location: '/edit', 'set-cookie': 'dwo_ed=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' } });
      if (p === '/edit/admin') return admin(req, env, url);

      if (p.startsWith('/api/editor/')) {
        if (!env.GITHUB_TOKEN || !env.ADMIN_KEY) return json({ error: 'The editor is not set up yet (GITHUB_TOKEN / ADMIN_KEY).' }, 503);
        const s = await session(req, env);
        if (!s) return json({ error: 'Please sign in again with your link.' }, 401);
        if (req.method !== 'GET' && (req.headers.get('x-dwo-editor') !== '1' || !(req.headers.get('content-type') || '').includes('application/json'))) return json({ error: 'Bad request' }, 400);
        if (p === '/api/editor/me') return json({ name: s.n, admin: !!s.adm });
        if (p === '/api/editor/files') {
          const list = (url.searchParams.get('paths') || '').split(',').filter((x) => ALLOWED.test(x)).slice(0, 10);
          const g = gh(env);
          const out: Record<string, string> = {};
          for (const f of list) { const t = await g.raw(f); if (t !== null) out[f] = t; }
          return json(out);
        }
        if (p === '/api/editor/upload' && req.method === 'POST') return json(await uploadBlob(env, await req.json()));
        if (p === '/api/editor/publish' && req.method === 'POST') return json(await publishOps(env, s, await req.json()));
        return json({ error: 'Not found' }, 404);
      }
      const res = await env.ASSETS.fetch(req);
      const r = new Response(res.body, res);
      r.headers.set('x-robots-tag', 'noindex, nofollow');
      return r;
    } catch (e) {
      const status = (e as { status?: number }).status;
      return json({ error: (e as Error).message }, status && status >= 400 && status < 600 ? status : 500);
    }
  },
};
