import { useEffect, useState } from 'react';
import { districtsIn, loadDistricts } from './districts.js';
import { latestDate } from './freshness.js';
import { DateAge, StaleWarning, ReportWrong } from './CheckedNote';
import checked from '../data/checked.json' with { type: 'json' };

const external = { target: '_blank', rel: 'noopener noreferrer' };

/** Choose a district to see who heads its administration: the Collector, also called DM or Deputy Commissioner. */
export default function DistrictCollector({ state }) {
  const [data, setData] = useState(null);
  const [district, setDistrict] = useState('');

  useEffect(() => {
    let live = true;
    loadDistricts().then((d) => { if (live) setData(d); });
    return () => { live = false; };
  }, []);

  const districts = districtsIn(data, state);
  if (districts.length === 0) return null;
  const row = districts.find((d) => d.district === district);
  const checkedOn = latestDate(checked.districts, data.meta?.collectedOn);

  return (
    <div className="dh-officer">
      <label className="dh-state">
        Your district
        <select value={district} onChange={(e) => setDistrict(e.target.value)}>
          <option value="">Choose your district</option>
          {districts.map((d) => <option key={d.district} value={d.district}>{d.district}</option>)}
        </select>
      </label>
      {row && (
        <>
          <p className="dh-eyebrow">Head of the district administration, {row.district}</p>
          <h3>{row.post}</h3>
          <p>
            {row.name && <>Named on the district&apos;s official website: <strong>{row.name}</strong></>}
            {!row.name && row.source && 'We could not read a name from the district’s official website.'}
            {!row.name && !row.source && 'We have not yet found this district’s official website, so no name is shown.'}
          </p>
          <p className="dh-note">
            Heads the district&apos;s administration, including revenue and disaster relief, and can take up problems
            other offices have not solved. For your street, complain to your municipality or panchayat first.
            {row.source && <> Source: <a href={row.source} {...external}>{row.district} district website, Who&apos;s Who</a>.</>}
            {' '}Checked here <DateAge date={checkedOn} />.
          </p>
          <StaleWarning date={checkedOn} />
          {row.name && <ReportWrong card={`District head, ${row.district}, ${row.state}`} post={row.post} name={row.name} source={row.source} checkedOn={checkedOn} />}
        </>
      )}
    </div>
  );
}
