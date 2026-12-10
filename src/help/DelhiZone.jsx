import { useEffect, useState } from 'react';
import { findColonies, zoneHead, loadMcd } from './delhiZones.js';
import { latestDate } from './freshness.js';
import { DateAge, StaleWarning, ReportWrong } from './CheckedNote';
import checked from '../data/checked.json' with { type: 'json' };

const external = { target: '_blank', rel: 'noopener noreferrer' };
const ZONES_URL = 'https://mcdonline.nic.in/portal/zones';

/** Delhi: type your colony to see your MCD zone and the officer who heads it. */
export default function DelhiZone() {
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
        Your colony (MCD area)
        <input type="search" value={query} placeholder="for example: Lajpat Nagar or Rohini Sector 7"
          onChange={(e) => { setQuery(e.target.value); setPicked(null); }} />
      </label>
      {matches.length > 0 && (
        <ul className="dh-places" aria-label="Matching colonies">
          {matches.map((m) => (
            <li key={`${m.colony}-${m.zone}`}>
              <button type="button" className="dh-link" onClick={() => { setPicked(m); setQuery(m.colony); }}>
                {m.colony} <span className="dh-muted">({m.zone} zone)</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!picked && query.trim().length >= 3 && matches.length === 0 && (
        <p className="dh-note">
          No MCD colony matches. Try another spelling or a nearby landmark. Areas run by NDMC (central New Delhi)
          or a Cantonment Board are not in MCD&apos;s list.
        </p>
      )}
      {head && (
        <>
          <p className="dh-eyebrow">Your MCD zone: {head.zone}</p>
          <h3>{head.post}</h3>
          <p>
            {head.name ? <>Named on MCD&apos;s zone page: <strong>{head.name}</strong></> : 'MCD’s page for this zone does not print the name in a form we can read.'}
          </p>
          <p className="dh-note">
            Heads MCD&apos;s work in the zone: colony roads, garbage, drains and streetlights. Complain on MCD 311 first
            (call 155305 or use the MCD311 app); if it is not solved, write to the zone&apos;s Deputy Commissioner.
            {' '}Source: <a href={ZONES_URL} {...external}>MCD zones and &ldquo;Know Your Zone&rdquo;</a>.
            {' '}Checked here <DateAge date={checkedOn} />.
          </p>
          <StaleWarning date={checkedOn} />
          {head.name && <ReportWrong card={`MCD zone head, ${head.zone}`} post={head.post} name={head.name} source={ZONES_URL} checkedOn={checkedOn} />}
        </>
      )}
    </div>
  );
}
