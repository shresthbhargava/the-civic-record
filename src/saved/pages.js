// The public sections whose data is kept as a saved copy, because the free backend sleeps and
// takes a minute or two to wake. Only answers that are the same for everyone belong here.
export const PAGES = {
  news: '/api/v1/news/latest',
  edition: '/api/v1/news/edition/today',
  projects: '/api/v1/projects/active',
  fiscal: '/api/v1/fiscal-health',
};

// For code that runs outside the page; the page itself reads VITE_API_BASE through config.js
export const LIVE_BACKEND = 'https://civicos-r2sf.onrender.com';

/** Takes a copy from the backend. Throws rather than return an error or an empty answer. */
export async function fetchCopy(base, name, { timeout = 120_000, get = fetch, now = Date.now } = {}) {
  const response = await get(`${base}${PAGES[name]}`, { signal: AbortSignal.timeout(timeout) });
  const answer = await response.json();
  const { data } = answer;
  if (!response.ok || !answer.success || !data || data.length === 0) throw new Error(`No usable answer for ${name}`);
  return { savedAt: new Date(now()).toISOString(), data };
}
