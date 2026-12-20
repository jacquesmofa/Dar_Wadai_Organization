/** Editor build only: if the visitor is a signed-in editor, switch edit mode on and load the latest content. */
import { edit } from './flag';
import { store, getMe, refresh, SITE, langFile } from './store';

export async function bootEditor(lang: string): Promise<void> {
  try {
    store.me = await getMe();
  } catch {
    return; // not signed in: the site works normally, with an "Editor sign-in" button
  }
  edit.active = true;
  try { await refresh([SITE, langFile('en'), ...(lang === 'en' ? [] : [langFile(lang)])]); } catch { /* use the deployed copy */ }
}
