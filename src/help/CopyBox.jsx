import { useState } from 'react';

export default function CopyBox({ label, text }) {
  const [message, setMessage] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied');
    } catch {
      setMessage('Select the text and copy it');
    }
  };
  return (
    <details className="dh-copy">
      <summary>{label}</summary>
      <pre>{text}</pre>
      <button type="button" className="dh-button" onClick={copy}>Copy</button>
      <span role="status"> {message}</span>
    </details>
  );
}
