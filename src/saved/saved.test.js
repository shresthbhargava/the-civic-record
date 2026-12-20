import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchCopy } from './pages.js';
import { loadSaved } from './load.js';
import savedRoute from '../../api/saved/[name].js';

const NOW = Date.parse('2026-12-20T12:00:00.000Z');
const at = (minutesAgo) => new Date(NOW - minutesAgo * 60_000).toISOString();
const reply = (body, status = 200) => async () => new Response(JSON.stringify(body), { status });
const never = () => new Promise(() => {});
const fail = async () => { throw new Error('asleep'); };

// Runs the page's loader against pretend sources and returns everything it showed
async function run({ built = fail, cached = fail, direct = fail }) {
  const shown = [];
  const asked = [];
  const get = (url) => (url.startsWith('/data/') ? built() : cached());
  const ask = (path) => { asked.push(path); return direct(); };
  let failed = false;
  await loadSaved('news', (data) => shown.push(data), { get, direct: ask, now: () => NOW, patience: 5 })
    .catch(() => { failed = true; });
  return { shown, asked, failed };
}

test('a copy keeps the data and when it was taken', async () => {
  const copy = await fetchCopy('https://backend.test', 'news', { get: reply({ success: true, data: [{ id: 1 }] }), now: () => NOW });
  assert.deepEqual(copy, { savedAt: at(0), data: [{ id: 1 }] });
});

test('an error, an empty list or a missing edition is never saved', async () => {
  const bad = [reply({ success: false }), reply({ success: true, data: [] }), reply({ success: true, data: null }),
    reply({ success: true, data: [1] }, 503), async () => new Response('<html>'), fail];
  for (const get of bad) await assert.rejects(fetchCopy('https://backend.test', 'news', { get, now: () => NOW }));
});

test('a recent saved copy is shown without waking the backend', async () => {
  const { shown, asked } = await run({ cached: async () => ({ savedAt: at(20), data: ['recent'] }) });
  assert.deepEqual(shown, [['recent']]);
  assert.deepEqual(asked, []);
});

test('an old copy is shown at once, then replaced by the backend', async () => {
  const { shown, asked } = await run({ built: async () => ({ savedAt: at(5000), data: ['old'] }), direct: async () => ['new'] });
  assert.deepEqual(shown, [['old'], ['new']]);
  assert.deepEqual(asked, ['/api/v1/news/latest']);
});

test('a slow cache does not hold the page up', async () => {
  const { shown } = await run({ cached: never, direct: async () => ['new'] });
  assert.deepEqual(shown, [['new']]);
});

test('an older copy never replaces a newer one', async () => {
  const { shown } = await run({
    built: () => new Promise((done) => setTimeout(() => done({ savedAt: at(5000), data: ['old'] }), 5)),
    cached: async () => ({ savedAt: at(20), data: ['recent'] }),
  });
  assert.deepEqual(shown, [['recent']]);
});

test('with the backend down, the old copy stays and nothing fails', async () => {
  const { shown, failed } = await run({ built: async () => ({ savedAt: at(5000), data: ['old'] }) });
  assert.deepEqual(shown, [['old']]);
  assert.equal(failed, false);
});

test('with no copy and no backend, the page is told it failed', async () => {
  const { shown, failed } = await run({ built: async () => ({ not: 'a copy' }) });
  assert.deepEqual(shown, []);
  assert.equal(failed, true);
});

test('the saved route answers only known names, and caches only good copies', async (t) => {
  const ask = (name) => savedRoute.fetch(new Request(`https://site.test/api/saved/${name}`));
  assert.equal((await ask('auth')).status, 404);
  assert.equal((await ask('constructor')).status, 404);

  t.mock.method(globalThis, 'fetch', reply({ success: true, data: [{ id: 1 }] }));
  const good = await ask('news');
  assert.equal(good.status, 200);
  assert.deepEqual((await good.json()).data, [{ id: 1 }]);
  assert.match(good.headers.get('Vercel-CDN-Cache-Control'), /s-maxage=\d+, stale-while-revalidate=\d+, stale-if-error=\d+/);

  t.mock.method(globalThis, 'fetch', fail);
  const bad = await ask('news');
  assert.equal(bad.status, 502);
  assert.equal(bad.headers.get('Vercel-CDN-Cache-Control'), null);
});
