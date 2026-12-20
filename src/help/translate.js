// The help desk's sentences are written in English where they are used; hindi.js holds the Hindi for each.
// A sentence without one is shown in English. Names of people, and text quoted from official pages, stay as printed.
import { createContext, createElement, Fragment, useContext, useMemo } from 'react';
import { HINDI } from './hindi.js';

const MONTHS = {
  January: 'जनवरी', February: 'फ़रवरी', March: 'मार्च', April: 'अप्रैल', May: 'मई', June: 'जून',
  July: 'जुलाई', August: 'अगस्त', September: 'सितंबर', October: 'अक्टूबर', November: 'नवंबर', December: 'दिसंबर',
};

/** Fills {blanks} with words, numbers or elements. Gives text, or a fragment when an element is inside. */
export function translate(lang, text, params) {
  const sentence = lang === 'hi' && Object.hasOwn(HINDI, text) ? HINDI[text] : text;
  if (!params) return sentence;
  const parts = sentence.split(/\{(\w+)\}/).map((part, i) => (i % 2 ? params[part] ?? '' : part));
  return parts.some((part) => typeof part === 'object') ? createElement(Fragment, null, ...parts) : parts.join('');
}

/** "9 December 2026" in the chosen language */
export const dateIn = (lang, date) => (lang === 'hi' ? String(date).replace(/[A-Z][a-z]+/, (m) => MONTHS[m] ?? m) : date);

export const HelpLanguage = createContext('en');

export function useHelpLanguage() {
  const lang = useContext(HelpLanguage);
  return useMemo(() => ({ lang, t: (text, params) => translate(lang, text, params) }), [lang]);
}
