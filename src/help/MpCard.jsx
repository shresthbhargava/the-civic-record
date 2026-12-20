import { useEffect, useState } from 'react';
import { loadMps, seatsIn } from './mps.js';
import { latestDate } from './freshness.js';
import { DateAge, StaleWarning, ReportWrong } from './CheckedNote';
import { external } from './external.js';
import { useHelpLanguage } from './translate.js';
import checked from '../data/checked.json' with { type: 'json' };

/** Choose a constituency to see who represents it in the Lok Sabha. */
export default function MpCard({ state }) {
  const { t } = useHelpLanguage();
  const [data, setData] = useState(null);
  const [chosen, setChosen] = useState('');

  useEffect(() => {
    let live = true;
    loadMps().then((d) => { if (live) setData(d); });
    return () => { live = false; };
  }, []);

  const seats = seatsIn(data, state);
  if (seats.length === 0) return null;
  // A state with one seat needs no choosing
  const seat = seats.length === 1 ? seats[0] : seats.find((s) => s.constituency === chosen);
  const checkedOn = latestDate(checked.mps, data.meta?.collectedOn);

  return (
    <div className="dh-officer">
      {seats.length > 1 && (
        <label className="dh-state">
          {t('Your Lok Sabha constituency')}
          <select value={chosen} onChange={(e) => setChosen(e.target.value)}>
            <option value="">{t('Choose your constituency')}</option>
            {seats.map((s) => <option key={s.constituency} value={s.constituency}>{s.constituency}</option>)}
          </select>
        </label>
      )}
      {!seat && (
        <p className="dh-note">
          {t('You can look it up on the {link}. A constituency that is missing here has no sitting member on the official list.', {
            link: <a href="https://electoralsearch.eci.gov.in/" {...external}>{t("Election Commission's voter search")}</a>,
          })}
        </p>
      )}
      {seat && (
        <>
          <p className="dh-eyebrow">{t('Your representative in Parliament')}</p>
          <h3>{t('Member of Parliament (Lok Sabha), {seat}', { seat: seat.constituency })}</h3>
          <p>{t('Named on the official list: {name}', { name: <strong>{seat.name}</strong> })}</p>
          <p className="dh-note">
            {t('Does not run local services, but can raise a problem with the government. Complain to the responsible office first.')}{' '}
            {t('Source: {link}. Checked here {date}.', {
              link: <a href={data.meta.source} {...external}>{t('Lok Sabha list of members')}</a>,
              date: <DateAge date={checkedOn} />,
            })}
          </p>
          <StaleWarning date={checkedOn} />
          <ReportWrong card={`Member of Parliament, ${seat.constituency}, ${state}`} post="Member of Parliament (Lok Sabha)" name={seat.name} source={data.meta.source} checkedOn={checkedOn} />
        </>
      )}
    </div>
  );
}
