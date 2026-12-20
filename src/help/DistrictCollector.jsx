import { useEffect, useState } from 'react';
import { districtsIn, loadDistricts } from './districts.js';
import { latestDate } from './freshness.js';
import { DateAge, StaleWarning, ReportWrong } from './CheckedNote';
import { external } from './external.js';
import { useHelpLanguage } from './translate.js';
import checked from '../data/checked.json' with { type: 'json' };

/** Choose a district to see who heads its administration: the Collector, also called DM or Deputy Commissioner. */
export default function DistrictCollector({ state }) {
  const { t } = useHelpLanguage();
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
        {t('Your district')}
        <select value={district} onChange={(e) => setDistrict(e.target.value)}>
          <option value="">{t('Choose your district')}</option>
          {districts.map((d) => <option key={d.district} value={d.district}>{d.district}</option>)}
        </select>
      </label>
      {row && (
        <>
          <p className="dh-eyebrow">{t('Head of the district administration, {district}', { district: row.district })}</p>
          <h3 lang="en">{row.post}</h3>
          <p>
            {row.name && t("Named on the district's official website: {name}", { name: <strong>{row.name}</strong> })}
            {!row.name && row.source && t("We could not read a name from the district's official website.")}
            {!row.name && !row.source && t("We have not yet found this district's official website, so no name is shown.")}
          </p>
          <p className="dh-note">
            {t("Heads the district's administration, including revenue and disaster relief, and can take up problems other offices have not solved. For your street, complain to your municipality or panchayat first.")}{' '}
            {row.source
              ? t('Source: {link}. Checked here {date}.', {
                link: <a href={row.source} {...external}>{t("{district} district website, Who's Who", { district: row.district })}</a>,
                date: <DateAge date={checkedOn} />,
              })
              : t('Checked here {date}.', { date: <DateAge date={checkedOn} /> })}
          </p>
          <StaleWarning date={checkedOn} />
          {row.name && <ReportWrong card={`District head, ${row.district}, ${row.state}`} post={row.post} name={row.name} source={row.source} checkedOn={checkedOn} />}
        </>
      )}
    </div>
  );
}
