// What counts as the head of a district's administration, and how a name read next to that post is cleaned.
import { isTitleLike, hasContactDetail } from './lib.js';

// (\b after each, so the office "Collectorate" is not the Collector)
const HEAD = /^(dm|district magistrate|collector|district collector|deputy commissioner|district commissioner|dc)\b/i;
const NOT_HEAD = /(additional|addl|add'l|\badm\b|sub[- ]?divisional|joint|assistant)/i;
// Words that mean a name cell holds a post or an office, misspellings included
const POST_WORDS = /\b(district|collector|magistrate|majistrate|commissioner|department|office|directorate|government|govt)\b/i;

export const isHead = (text) => HEAD.test(text) && !NOT_HEAD.test(text);

/** { name, post } with name null when it is not a person's name; null when either holds a contact detail */
export function tidyHead(rawName, post) {
  // Some sources repeat the post after the name: keep only what comes before it
  let name = String(rawName ?? '').split(/,\s*(?=district|collector|deputy commissioner|dm\b)/i)[0].replace(/[\s,;]+$/, '').trim();
  if (hasContactDetail(`${name} ${post}`)) return null;
  if (!name || isTitleLike(name, post) || HEAD.test(name) || POST_WORDS.test(name)) name = null;
  return { name, post };
}
