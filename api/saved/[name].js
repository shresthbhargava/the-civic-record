import process from 'node:process';
import { PAGES, LIVE_BACKEND, fetchCopy } from '../../src/saved/pages.js';

// Vercel keeps the answer for ten minutes, then for a week serves it at once while asking for a
// newer one behind the scenes. If the backend fails, the old answer stays.
const WEEK = 7 * 24 * 60 * 60;
const KEEP = `s-maxage=600, stale-while-revalidate=${WEEK}, stale-if-error=${WEEK}`;

// Long enough for a sleeping backend to wake, inside Vercel's 300 second limit
const TIMEOUT = 240_000;

export default {
  async fetch(request) {
    const name = new URL(request.url).pathname.split('/').pop();
    if (!Object.hasOwn(PAGES, name)) return Response.json({ error: 'Not found' }, { status: 404 });
    try {
      const copy = await fetchCopy(process.env.VITE_API_BASE || LIVE_BACKEND, name, { timeout: TIMEOUT });
      return Response.json(copy, { headers: { 'Vercel-CDN-Cache-Control': KEEP, 'Cache-Control': 'no-cache' } });
    } catch (err) {
      console.error(`Could not copy ${name}:`, err.message);
      return Response.json({ error: 'The backend did not answer' }, { status: 502 });
    }
  },
};
