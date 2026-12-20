import { useState } from 'react';
import { linkQuery } from './link.js';
import { external } from './external.js';
import { useHelpLanguage } from './translate.js';

/** Passes the answer on. The link holds only the region, problem and language: nothing the visitor typed. */
export default function ShareAnswer({ state, problem, option }) {
  const { lang, t } = useHelpLanguage();
  const [message, setMessage] = useState('');
  const url = window.location.origin + window.location.pathname
    + linkQuery({ state, problem: problem.id, option: option.general ? '' : option.id, lang });
  const text = t('{problem}, {state}: who is responsible and how to complain. {link}', { problem: t(problem.name), state: t(state), link: url });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setMessage(t('Link copied'));
    } catch {
      setMessage(url);
    }
  };

  return (
    <div className="dh-share">
      <a className="dh-button" href={`https://wa.me/?text=${encodeURIComponent(text)}`} {...external}>{t('Share on WhatsApp')}</a>
      <button type="button" className="dh-button" onClick={copy}>{t('Copy link')}</button>
      <span role="status">{message}</span>
    </div>
  );
}
