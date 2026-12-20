import { useState } from 'react';
import { CHECKED_ON } from './data';
import { complaintText, channelsFor } from './logic';
import { STATE_CHANNELS, CHANNELS_READ_ON } from './channels';
import { headFor } from './heads';
import CopyBox from './CopyBox';
import IfIgnored from './IfIgnored';
import ShareAnswer from './ShareAnswer';
import { DateAge, StaleWarning, ReportWrong } from './CheckedNote';
import { external, telLink } from './external.js';
import { useHelpLanguage } from './translate.js';

function StateChannels({ state, problem }) {
  const { t } = useHelpLanguage();
  const channels = channelsFor(STATE_CHANNELS, state, problem.id);
  if (channels.length === 0) {
    return (
      <p className="dh-note">
        {t("We found no official helpline we could confirm for this in {state}. Use your municipality's or gram panchayat's own office, or {portal}.", {
          state: t(state), portal: <a href="https://pgportal.gov.in/" {...external}>pgportal.gov.in</a>,
        })}
      </p>
    );
  }
  const onlyGeneral = channels.every((c) => c.for === 'general');
  return (
    <>
      {onlyGeneral && <p className="dh-note">{t("No channel just for this was confirmed, so this is the state's general grievance service.")}</p>}
      <ul className="dh-channels">
        {channels.map((c) => (
          <li key={`${c.label}-${c.phone}-${c.url}`}>
            {/* Names of services and their notes stay as the official pages give them */}
            <span lang="en">{c.label}</span>:{' '}
            {c.phone && <a href={telLink(c.phone)}>{c.phone}</a>}
            {c.phone && c.url && ' · '}
            {c.url && <a href={c.url} {...external}>{t('website')}</a>}
            <span className="dh-source"> (<a href={c.sourceUrl} {...external}>{t('source')}</a>)</span>
            {c.note && <div className="dh-note" lang="en">{c.note}</div>}
          </li>
        ))}
      </ul>
      <p className="dh-note">
        {t('Read on the official pages shown, {date}. We have not phoned the numbers.', { date: <DateAge date={CHANNELS_READ_ON} /> })}
      </p>
      <StaleWarning date={CHANNELS_READ_ON} />
    </>
  );
}

function DelhiChannels({ option }) {
  const { t } = useHelpLanguage();
  const readOn = option.readOn ?? CHECKED_ON;
  return (
    <>
      <ul className="dh-channels">
        {option.channels.map((channel) => {
          const label = t(channel.label, { number: channel.number });
          return <li key={channel.href ?? channel.label}>{channel.href ? <a href={channel.href} {...external}>{label}</a> : label}</li>;
        })}
      </ul>
      <p>
        <strong>{t('Time limit:')}</strong> {option.time ? t(option.time.text) : t('None found published')}
        {option.time?.url && <> (<a href={option.time.url} {...external}>{t('where this is stated')}</a>)</>}
      </p>
      <p className="dh-note">
        {t('Source: {link}, read {date}. We have not phoned the numbers.', {
          link: <a href={option.source.url} {...external}>{option.source.name}</a>, date: <DateAge date={readOn} />,
        })}
      </p>
      <StaleWarning date={readOn} />
    </>
  );
}

function DepartmentHead({ state, option, problem }) {
  const { t } = useHelpLanguage();
  const head = headFor(state, option.id, problem.id);
  if (!head) return <p className="dh-note">{t('We have not yet confirmed who heads the department for this in {state}.', { state: t(state) })}</p>;
  return (
    <div className="dh-head">
      <p className="dh-eyebrow">{t('Head of department')}</p>
      <p lang="en"><strong>{head.post}</strong></p>
      <p>{head.name ? t('Named on the official page: {name}', { name: <strong>{head.name}</strong> }) : t('Name not confirmed.')}</p>
      <p className="dh-note">
        <span lang="en">{head.department}.{head.note ? ` ${head.note}` : ''}</span>{' '}
        {t('Source: {link}, read {date}.', { link: <a href={head.source.url} {...external}>{head.source.name}</a>, date: <DateAge date={head.readOn} /> })}
      </p>
      <StaleWarning date={head.readOn} />
      <ReportWrong card={`Head of department, ${head.department}${head.department.includes(state) ? '' : `, ${state}`}`} post={head.post} name={head.name} source={head.source.url} checkedOn={head.readOn} />
    </div>
  );
}

/** Who is responsible for one problem in one place, where to complain, what to say and what to do if ignored. */
export default function Answer({ state, problem, option }) {
  const { t } = useHelpLanguage();
  const [fields, setFields] = useState({ location: '', since: '', details: '' });
  const set = (name) => (e) => setFields((prev) => ({ ...prev, [name]: e.target.value }));

  return (
    <div className="dh-answer">
      <p className="dh-eyebrow">{option.general ? t('Usually responsible') : t('Responsible')}</p>
      <h3>{t(option.body)}</h3>
      {option.post && <p><strong>{t('Post:')}</strong> {t(option.post)}</p>}
      <DepartmentHead state={state} option={option} problem={problem} />
      {option.note && <p className="dh-note">{t(option.note)}</p>}
      {option.general && <p className="dh-note">{t('This is general guidance; we have not checked which office covers your street.')}</p>}

      <p className="dh-eyebrow">{t('Complain here')}</p>
      {option.general ? <StateChannels state={state} problem={problem} /> : <DelhiChannels option={option} />}
      <ShareAnswer state={state} problem={problem} option={option} />

      <p className="dh-eyebrow">{t('What to say')}</p>
      <div className="dh-fields">
        <label>{t('Exact place and landmark')}<input value={fields.location} onChange={set('location')} maxLength={200} /></label>
        <label>{t('Since when')}<input value={fields.since} onChange={set('since')} maxLength={80} /></label>
        <label>{t('What is happening')}<textarea rows={2} value={fields.details} onChange={set('details')} maxLength={600} /></label>
      </div>
      <CopyBox label={t('Ready-to-send complaint')} text={complaintText({ body: option.general ? '' : t(option.body), problem: t(problem.name), ...fields }, t)} />

      <p className="dh-eyebrow">{t('If nothing happens')}</p>
      <IfIgnored state={state} problem={problem.name} />
    </div>
  );
}
