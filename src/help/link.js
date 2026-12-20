// The address bar carries the region, problem and answer, so a page can be shared or bookmarked.
import { PROBLEMS } from './data.js';
import { STATE_OFFICERS } from './states.js';

// The help desk's own languages
const LANGS = ['en', 'hi'];

/** Only values the site knows are accepted; anything else reads as not chosen. */
export function readLink(search) {
  const params = new URLSearchParams(search);
  const state = Object.hasOwn(STATE_OFFICERS, params.get('state') ?? '') ? params.get('state') : '';
  const problem = state ? PROBLEMS.find((p) => p.id === params.get('problem')) : undefined;
  const option = state === 'Delhi' ? problem?.options.find((o) => o.id === params.get('option')) : undefined;
  const lang = LANGS.includes(params.get('lang')) ? params.get('lang') : '';
  return { state, problem: problem?.id ?? '', option: option?.id ?? '', lang };
}

/** The query string for a choice, keeping any parameters that are not ours. */
export function linkQuery({ state, problem, option, lang }, search = '') {
  const params = new URLSearchParams(search);
  const ours = { state, problem, option, lang: lang === 'en' ? '' : lang };
  for (const [key, value] of Object.entries(ours)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const text = params.toString();
  return text && `?${text}`;
}
