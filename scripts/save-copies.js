// Runs before each build: puts a copy of the public sections into the site, so the first visitor
// after a deploy sees them even while the backend sleeps. It never fails the build.
import { mkdir, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { PAGES, LIVE_BACKEND, fetchCopy } from '../src/saved/pages.js';

const SITE = 'https://the-civic-record.vercel.app';
const FOLDER = new URL('../public/data/saved/', import.meta.url);

// When the backend does not answer, the copy already on the live site is carried over
async function carriedOver(name) {
  const response = await fetch(`${SITE}/data/saved/${name}.json`, { signal: AbortSignal.timeout(20_000) });
  const copy = await response.json();
  if (!response.ok || !copy.savedAt || !copy.data) throw new Error('no copy on the live site');
  return copy;
}

await mkdir(FOLDER, { recursive: true });
await Promise.all(Object.keys(PAGES).map(async (name) => {
  try {
    const copy = await fetchCopy(process.env.VITE_API_BASE || LIVE_BACKEND, name)
      .catch(() => carriedOver(name));
    await writeFile(new URL(`${name}.json`, FOLDER), JSON.stringify(copy));
    console.log(`Saved ${name}, taken ${copy.savedAt}`);
  } catch (err) {
    console.warn(`No copy of ${name}: ${err.message}`);
  }
}));
