import { useEffect, useState } from 'react';
import { normalisePincode, lookupPincode, loadPincodeFile, shownAfterRebuild, placeLine } from './pincode.js';
import { external } from './external.js';
import { dateIn, useHelpLanguage } from './translate.js';

const SOURCE_URL = 'https://www.data.gov.in/catalog/all-india-pincode-directory-through-webservice';

// Kept outside the component, because choosing a state rebuilds the help desk
let indexFound = false;
let lastLookup = null;

// Hidden until the site has pincode files to look in
export default function PincodeLookup({ state, onState }) {
  const { lang, t } = useHelpLanguage();
  const kept = shownAfterRebuild(lastLookup, state);
  const [ready, setReady] = useState(indexFound);
  const [text, setText] = useState(kept?.text ?? '');
  const [note, setNote] = useState('');
  const [result, setResult] = useState(kept?.result ?? null);

  useEffect(() => {
    if (indexFound) return undefined;
    let live = true;
    loadPincodeFile('/data/pincodes/index.json')
      .then((index) => { indexFound = Boolean(index?.rows); if (live) setReady(indexFound); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  if (!ready) return null;

  const submit = async (e) => {
    e.preventDefault();
    setResult(null);
    lastLookup = null;
    const pin = normalisePincode(text);
    if (!pin) { setNote(t('Enter the 6-digit pincode.')); return; }
    const found = await lookupPincode(pin, loadPincodeFile);
    if (found.status === 'unknown') { setNote(t("We don't have this pincode yet. Choose your state above.")); return; }
    if (found.status === 'unavailable') { setNote(t('Pincode data could not be loaded. Choose your state above.')); return; }
    setNote('');
    setResult(found);
    lastLookup = { text, result: found };
    if (found.states.length === 1) onState?.(found.states[0]);
  };

  return (
    <form className="dh-pincode" onSubmit={submit}>
      <label>
        {t('Or enter your pincode')}
        <input value={text} onChange={(e) => setText(e.target.value)} inputMode="numeric" maxLength={7} placeholder={t('for example 110001')} />
      </label>
      <button type="submit" className="dh-button">{t('Find my district')}</button>
      {note && <p className="dh-note" role="status">{note}</p>}
      {result && (
        <div role="status">
          <ul className="dh-places">
            {result.places.map((p) => <li key={`${p.state}|${p.district}|${p.office}`}>{placeLine(p, result.states.length > 1, t)}</li>)}
          </ul>
          {result.states.length > 1 && <p className="dh-note">{t('This pincode covers more than one state. Choose yours above.')}</p>}
          <p className="dh-note">{t('We could not look up the local body (municipality or panchayat) for this pincode: no official list links pincodes to local bodies yet.')}</p>
          <p className="dh-note">{t('Source: {link}, updated here {date}.', { link: <a href={SOURCE_URL} {...external}>{t('India Post directory')}</a>, date: dateIn(lang, result.collectedOn) })}</p>
        </div>
      )}
    </form>
  );
}
