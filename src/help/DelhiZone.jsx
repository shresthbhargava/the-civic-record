import { useEffect, useState } from 'react';
import { findColonies, zoneHead, loadMcd } from './delhiZones.js';
import { latestDate } from './freshness.js';
import { DateAge, StaleWarning, ReportWrong } from './CheckedNote';
import { external } from './external.js';
import { useHelpLanguage } from './translate.js';
import checked from '../data/checked.json' with { type: 'json' };

const ZONES_URL = 'https://mcdonline.nic.in/portal/zones';

/** Delhi: type your colony to see your MCD zone and the officer who heads it. */
export default function DelhiZone() {
  const { t } = useHelpLanguage();
  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(null);

  useEffect(() => {
    let live = true;
    loadMcd().then((d) => { if (live) setData(d); });
    return () => { live = false; };
  }, []);

  if (!data?.colonies?.length) return null;
  const matches = picked ? [] : findColonies(data, query);
  const head = picked && zoneHead(data, picked.zone);
  const checkedOn = latestDate(checked.mcd, data.meta?.collectedOn);

  return (
    <div className="dh-officer dh-zone">
      <label className="dh-state">
        {t('Your colony (MCD area)')}
        <input type="search" value={query} placeholder={t('for example: Lajpat Nagar or Rohini Sector 7')}
          onChange={(e) => { setQuery(e.target.value); setPicked(null); }} />
      </label>
      {matches.length > 0 && (
        <ul className="dh-places" aria-label={t('Matching colonies')}>
          {matches.map((m) => (
            <li key={`${m.colony}-${m.zone}`}>
              <button type="button" className="dh-link" onClick={() => { setPicked(m); setQuery(m.colony); }}>
                {m.colony} <span className="dh-muted">({t('{zone} zone', { zone: m.zone })})</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!picked && query.trim().length >= 3 && matches.length === 0 && (
        <p className="dh-note">
          {t("No MCD colony matches. Try another spelling or a nearby landmark. Areas run by NDMC (central New Delhi) or a Cantonment Board are not in MCD's list.")}
        </p>
      )}
      {head && (
        <>
          <p className="dh-eyebrow">{t('Your MCD zone: {zone}', { zone: head.zone })}</p>
          <h3 lang="en">{head.post}</h3>
          <p>
            {head.name
              ? t("Named on MCD's zone page: {name}", { name: <strong>{head.name}</strong> })
              : t("MCD's page for this zone does not print the name in a form we can read.")}
          </p>
          <p className="dh-note">
            {t("Heads MCD's work in the zone: colony roads, garbage, drains and streetlights. Complain on MCD 311 first (call 155305 or use the MCD311 app); if it is not solved, write to the zone's Deputy Commissioner.")}{' '}
            {t('Source: {link}. Checked here {date}.', {
              link: <a href={ZONES_URL} {...external}>{t('MCD zones and "Know Your Zone"')}</a>,
              date: <DateAge date={checkedOn} />,
            })}
          </p>
          <StaleWarning date={checkedOn} />
          {head.name && <ReportWrong card={`MCD zone head, ${head.zone}`} post={head.post} name={head.name} source={ZONES_URL} checkedOn={checkedOn} />}
        </>
      )}
    </div>
  );
}
