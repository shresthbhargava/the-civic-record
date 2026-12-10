// Shared checks for collecting "who is responsible" data from official sources.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

/** The site's 37 states and union territories, in the order the site lists them. */
export const SITE_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli', 'Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
];

// Government domains only: .gov.in and .nic.in are issued only to government bodies in India
const ALLOWED_HOSTS = ['gov.in', 'nic.in', 'sansad.in'];
// Found on two official-looking sites that had been taken over (5 December 2026)
const SPAM = /\b(casino|slot ?gacor|gacor|judi|togel|sbobet|situs slot|maxwin|rtp slot|online betting)\b/i;

// spamCheck: off for structured data, where a real place name ("Judi") could match a spam word
// postJson: for official APIs that are asked with a JSON body
export async function fetchOfficial(url, { fetchImpl = fetch, timeoutMs = 30000, spamCheck = true, postJson } = {}) {
  const { hostname } = new URL(url);
  if (!ALLOWED_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`))) {
    throw new Error(`${hostname} is not allowed as a source`);
  }
  const headers = { 'User-Agent': 'TheCivicRecord-data-check (+https://the-civic-record.vercel.app)' };
  const response = await fetchImpl(url, {
    headers: postJson ? { ...headers, 'Content-Type': 'application/json' } : headers,
    ...(postJson && { method: 'POST', body: JSON.stringify(postJson) }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const body = await response.text();
  if (spamCheck && SPAM.test(body)) throw new Error(`${url} shows spam words; the site may have been taken over`);
  return body;
}

// Source spellings that differ from the site's
const ALIASES = {
  chattisgarh: 'Chhattisgarh',
  'nct of delhi': 'Delhi',
  'andaman and nicobar': 'Andaman and Nicobar Islands',
  pondicherry: 'Puducherry',
  orissa: 'Odisha',
  keralam: 'Kerala',
};
const BY_LOWER = Object.fromEntries(SITE_STATES.map((s) => [s.toLowerCase(), s]));

export function siteStateName(raw) {
  const key = String(raw ?? '').replace(/^union territory of\s+/i, '').replace(/&/g, 'and')
    .replace(/\s+/g, ' ').trim().toLowerCase();
  if (key in ALIASES) return ALIASES[key];
  return BY_LOWER[key] ?? null;
}

const TITLE_WORDS = /\b(secretary|officer|director|commissioner|nodal|deputy|under|joint|additional|principal|section)\b/i;

// Honorifics and service tags, which on their own are not a name
const NOT_A_NAME = /^(shri|smt|smti|sh|sri|mr|mrs|ms|miss|dr|ias|ips|ifs|irs|pcs|jkas|danics|tcs|gr|i)$/i;

export function isTitleLike(name, post) {
  if (TITLE_WORDS.test(name) || name.trim().toLowerCase() === String(post).trim().toLowerCase()) return true;
  const words = name.split(/[\s.,()-]+/).filter(Boolean);
  return words.every((w) => NOT_A_NAME.test(w));
}

// An email, or a run of 5+ digits once spacing and punctuation are removed (phones, pincodes)
export const hasContactDetail = (text) => /@|[[(]\s*at\s*[\])]/i.test(text) || /\d{5,}/.test(String(text).replace(/[\s.\-()/]/g, ''));

export function guardRemovals(oldKeys, newKeys) {
  if (newKeys.length === 0) return { ok: false, reason: 'the source returned nothing' };
  const kept = new Set(newKeys);
  const removed = oldKeys.filter((k) => !kept.has(k)).length;
  if (oldKeys.length && removed / oldKeys.length > 0.25) {
    return { ok: false, reason: `it would remove ${Math.round((removed / oldKeys.length) * 100)}% of the rows` };
  }
  return { ok: true };
}

export const readJson = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null);

export function writeJsonIfChanged(path, next, compareKey = 'rows', { compact = false } = {}) {
  const current = readJson(path);
  // compareKey may list several keys, for files with more than one part that matters
  const parts = (data) => JSON.stringify([compareKey].flat().map((k) => data?.[k]));
  if (current && parts(current) === parts(next)) return false;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(next, null, compact ? 0 : 2)}\n`);
  return true;
}

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');

/** The visible text of an HTML fragment, on one line */
export const htmlText = (html) => decode(String(html).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** "7 December 2026" */
export const longDate = (date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
