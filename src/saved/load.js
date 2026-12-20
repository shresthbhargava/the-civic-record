import { PAGES } from './pages.js';

// Older than this, a copy is still shown but the backend is asked for a newer one
const FRESH_FOR = 60 * 60 * 1000;

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

/**
 * Calls `show` with the first copy to arrive, and again for each newer one.
 * The sources: the copy made when the site was built, the copy kept by the host
 * (api/saved), and the backend itself when those are missing or old.
 * Rejects only when none of them had anything.
 */
export async function loadSaved(name, show, { direct, get = getJson, now = Date.now, patience = 3000 }) {
  let newest = null;
  const offer = (copy) => {
    const taken = Date.parse(copy?.savedAt);
    if (Number.isNaN(taken) || copy.data == null || (newest !== null && taken <= newest)) return;
    newest = taken;
    show(copy.data);
  };
  const skip = () => {};

  const built = get(`/data/saved/${name}.json`).then(offer, skip);
  const kept = get(`/api/saved/${name}`).then(offer, skip);
  await built;
  // With nothing kept, api/saved waits for the backend to wake, so it is not waited for long
  let timer;
  await Promise.race([kept, new Promise((done) => { timer = setTimeout(done, patience); })]);
  clearTimeout(timer);

  if (newest === null || now() - newest > FRESH_FOR) {
    await direct(PAGES[name]).then((data) => offer({ savedAt: new Date(now()).toISOString(), data }), skip);
  }
  if (newest === null) await kept;
  if (newest === null) throw new Error(`Nothing could be loaded for ${name}`);
}
