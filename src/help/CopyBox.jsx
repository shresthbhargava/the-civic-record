import { useState } from 'react';
import { useHelpLanguage } from './translate.js';

export default function CopyBox({ label, text }) {
  const { t } = useHelpLanguage();
  const [message, setMessage] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(t('Copied'));
    } catch {
      setMessage(t('Select the text and copy it'));
    }
  };
  return (
    <details className="dh-copy">
      <summary>{label}</summary>
      <pre>{text}</pre>
      <button type="button" className="dh-button" onClick={copy}>{t('Copy')}</button>
      <span role="status"> {message}</span>
    </details>
  );
}
