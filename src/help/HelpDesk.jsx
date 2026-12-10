import { useState } from 'react';
import { PROBLEMS, CHECKED_ON } from './data';
import { complaintText, channelsFor, matchProblem } from './logic';
import { STATE_OFFICERS, OFFICERS_SOURCE, officerFor } from './states';
import { STATE_CHANNELS, CHANNELS_READ_ON } from './channels';
import { headFor } from './heads';
import Tracking from './Tracking';
import CopyBox from './CopyBox';
import IfIgnored from './IfIgnored';
import PincodeLookup from './PincodeLookup';
import DistrictCollector from './DistrictCollector';
import AboutInfo from './AboutInfo';
import DelhiZone from './DelhiZone';
import { DateAge, StaleWarning, ReportWrong } from './CheckedNote';
import './HelpDesk.css';

const external = { target: '_blank', rel: 'noopener noreferrer' };

// Outside Delhi we know the kind of body that is usually responsible, not which office
const USUALLY = {
  roads: 'Your municipality or gram panchayat; the state PWD for main roads',
  garbage: 'Your municipality or gram panchayat',
  water: 'Your water supply board, municipality or gram panchayat',
  drains: 'Your municipality or gram panchayat',
  streetlights: 'Your municipality or gram panchayat',
};

const generalOption = (problem) => ({ id: `general-${problem.id}`, body: USUALLY[problem.id], general: true, time: null });

/** The post that answers for the state government, and the name where the official list prints one. */
function OfficerCard({ state }) {
  const officer = officerFor(state);
  return (
    <div className="dh-officer">
      <p className="dh-eyebrow">Public grievance officer, {state} government</p>
      {/* The post comes first: it stays the same when the person is transferred */}
      <h3>{officer.post}</h3>
      <p>{officer.name ? <>Named on the official list: <strong>{officer.name}</strong></> : 'The official list does not print a name for this post.'}</p>
      <p className="dh-note">
        Answers for grievances against state government bodies. Not the engineer or inspector for your street, so complain locally first.
        Source: <a href={OFFICERS_SOURCE.url} {...external}>CPGRAMS nodal officer list</a>{OFFICERS_SOURCE.pageUpdated ? `, page dated ${OFFICERS_SOURCE.pageUpdated}` : ''}.
        Checked here <DateAge date={OFFICERS_SOURCE.checkedOn} />.
      </p>
      <StaleWarning date={OFFICERS_SOURCE.checkedOn} />
      <ReportWrong card={`Public grievance officer, ${state} government`} post={officer.post} name={officer.name} source={OFFICERS_SOURCE.url} checkedOn={OFFICERS_SOURCE.checkedOn} />
    </div>
  );
}

function StateChannels({ state, problem }) {
  const channels = channelsFor(STATE_CHANNELS, state, problem.id);
  if (channels.length === 0) {
    return (
      <p className="dh-note">
        We found no official helpline we could confirm for this in {state}. Use your municipality&apos;s or gram panchayat&apos;s own office,
        or <a href="https://pgportal.gov.in/" {...external}>pgportal.gov.in</a>.
      </p>
    );
  }
  const onlyGeneral = channels.every((c) => c.for === 'general');
  return (
    <>
      {onlyGeneral && <p className="dh-note">No channel just for this was confirmed, so this is the state&apos;s general grievance service.</p>}
      <ul className="dh-channels">
        {channels.map((c) => (
          <li key={`${c.label}-${c.phone}-${c.url}`}>
            {c.label}:{' '}
            {c.phone && <a href={`tel:${c.phone.replace(/[^0-9]/g, '')}`}>{c.phone}</a>}
            {c.phone && c.url && ' · '}
            {c.url && <a href={c.url} {...external}>website</a>}
            <span className="dh-source"> (<a href={c.sourceUrl} {...external}>source</a>)</span>
            {c.note && <div className="dh-note">{c.note}</div>}
          </li>
        ))}
      </ul>
      <p className="dh-note">Read on the official pages shown, <DateAge date={CHANNELS_READ_ON} />. We have not phoned the numbers.</p>
      <StaleWarning date={CHANNELS_READ_ON} />
    </>
  );
}

function DelhiChannels({ option }) {
  return (
    <>
      <ul className="dh-channels">
        {option.channels.map((channel) => (
          <li key={channel.label}>
            {channel.href ? <a href={channel.href} {...external}>{channel.label}</a> : channel.label}
          </li>
        ))}
      </ul>
      <p>
        <strong>Time limit:</strong> {option.time ? option.time.text : 'None found published'}
        {option.time?.url && <> (<a href={option.time.url} {...external}>where this is stated</a>)</>}
      </p>
      <p className="dh-note">
        Source: <a href={option.source.url} {...external}>{option.source.name}</a>, read <DateAge date={CHECKED_ON} />. We have not phoned the numbers.
      </p>
      <StaleWarning date={CHECKED_ON} />
    </>
  );
}

function Answer({ state, problem, option }) {
  const [fields, setFields] = useState({ location: '', since: '', details: '' });
  const set = (name) => (e) => setFields((prev) => ({ ...prev, [name]: e.target.value }));

  return (
    <div className="dh-answer">
      <p className="dh-eyebrow">{option.general ? 'Usually responsible' : 'Responsible'}</p>
      <h3>{option.body}</h3>
      {option.post && <p><strong>Post:</strong> {option.post}</p>}
      {(() => {
        const head = headFor(state, option.id, problem.id);
        if (!head) return <p className="dh-note">We have not yet confirmed who heads the department for this in {state}.</p>;
        return (
          <div className="dh-head">
            <p className="dh-eyebrow">Head of department</p>
            <p><strong>{head.post}</strong></p>
            <p>{head.name ? <>Named on the official page: <strong>{head.name}</strong></> : 'Name not confirmed.'}</p>
            <p className="dh-note">{head.department}.{head.note ? ` ${head.note}` : ''} Source: <a href={head.source.url} {...external}>{head.source.name}</a>, read <DateAge date={head.readOn} />.</p>
            <StaleWarning date={head.readOn} />
            <ReportWrong card={`Head of department, ${head.department}${head.department.includes(state) ? "" : `, ${state}`}`} post={head.post} name={head.name} source={head.source.url} checkedOn={head.readOn} />
          </div>
        );
      })()}
      {option.note && <p className="dh-note">{option.note}</p>}
      {option.general && <p className="dh-note">This is general guidance; we have not checked which office covers your street.</p>}

      <p className="dh-eyebrow">Complain here</p>
      {option.general ? <StateChannels state={state} problem={problem} /> : <DelhiChannels option={option} />}

      <p className="dh-eyebrow">What to say</p>
      <div className="dh-fields">
        <label>Exact place and landmark<input value={fields.location} onChange={set('location')} maxLength={200} /></label>
        <label>Since when<input value={fields.since} onChange={set('since')} maxLength={80} /></label>
        <label>What is happening<textarea rows={2} value={fields.details} onChange={set('details')} maxLength={600} /></label>
      </div>
      <CopyBox label="Ready-to-send complaint" text={complaintText({ body: option.general ? '' : option.body, problem: problem.name, ...fields })} />

      <p className="dh-eyebrow">If nothing happens</p>
      <IfIgnored state={state} />
    </div>
  );
}

/** Who is responsible and how to complain, for the chosen region. Reading needs no sign-up. */
export default function HelpDesk({ activeState, onRegionChange }) {
  const [state, setState] = useState(() => (officerFor(activeState) ? activeState : ''));
  const [problemId, setProblemId] = useState('');
  const [optionId, setOptionId] = useState('');
  const detailed = state === 'Delhi';
  const problem = PROBLEMS.find((p) => p.id === problemId);
  let option = null;
  if (problem && state) option = detailed ? problem.options.find((o) => o.id === optionId) : generalOption(problem);

  const [typed, setTyped] = useState('');
  const [typedNote, setTypedNote] = useState('');
  const describe = (e) => {
    e.preventDefault();
    if (!typed.trim()) return;
    if (!state) { setTypedNote('Choose your state or union territory first.'); return; }
    const id = matchProblem(typed);
    if (id) { setProblemId(id); setOptionId(''); setTypedNote(''); }
    else setTypedNote('We could not tell which problem this is. Pick one of the buttons below.');
  };

  const choose = (next) => {
    setState(next);
    setProblemId('');
    setOptionId('');
    // The rest of the page follows the region too
    onRegionChange?.(next || null);
  };

  return (
    <section className="help-desk" aria-labelledby="dh-title">
      <h2 id="dh-title">{state ? `${state}: ` : ''}Who is responsible, and how to complain</h2>
      <p className="dh-note">No sign-up needed. Not a government service: you complain on the official channel, and this shows you which one.</p>

      <label className="dh-state">
        Your state or union territory
        <select value={state} onChange={(e) => choose(e.target.value)}>
          <option value="">Choose, or click the map below</option>
          {Object.keys(STATE_OFFICERS).map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <PincodeLookup state={state} onState={choose} />

      <form className="dh-describe" onSubmit={describe}>
        <label>
          Or describe the problem in your own words
          <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={200} placeholder="for example: pothole outside my house, or kachra nahi utha" />
        </label>
        <button type="submit" className="dh-button">Find who is responsible</button>
        {typedNote && <p className="dh-note" role="status">{typedNote}</p>}
      </form>

      {state && (
        <>
          <div className="dh-choices">
            {PROBLEMS.map((p) => (
              <button key={p.id} type="button" className="dh-button" aria-pressed={p.id === problemId}
                onClick={() => { setProblemId(p.id); setOptionId(''); }}>
                {p.name}
              </button>
            ))}
          </div>

          {problem && detailed && (
            <fieldset className="dh-options">
              <legend>{problem.question}</legend>
              {problem.options.map((o) => (
                <label key={o.id}>
                  <input type="radio" name="dh-option" checked={o.id === optionId} onChange={() => setOptionId(o.id)} />
                  {o.label}
                </label>
              ))}
            </fieldset>
          )}

          {option && <Answer key={`${state}-${option.id}`} state={state} problem={problem} option={option} />}
          {state === 'Delhi' && <DelhiZone />}
          <DistrictCollector key={state} state={state} />
          <OfficerCard state={state} />
        </>
      )}

      <Tracking
        key={option?.id ?? 'none'}
        state={state}
        problem={option ? problem.name : ''}
        // Outside Delhi we do not know the office, so the citizen names it
        office={option && !option.general ? option.body : ''}
        limitHours={option?.time?.hours ?? null}
      />
      <AboutInfo />
    </section>
  );
}
