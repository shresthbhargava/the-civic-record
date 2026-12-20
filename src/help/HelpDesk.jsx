import { useEffect, useState } from 'react';
import { PROBLEMS, USUALLY } from './data';
import { matchProblem } from './logic';
import { readLink, linkQuery } from './link';
import { STATE_OFFICERS, OFFICERS_SOURCE, officerFor } from './states';
import Answer from './Answer';
import Tracking from './Tracking';
import PincodeLookup from './PincodeLookup';
import DistrictCollector from './DistrictCollector';
import MpCard from './MpCard';
import AboutInfo from './AboutInfo';
import DelhiZone from './DelhiZone';
import { DateAge, StaleWarning, ReportWrong } from './CheckedNote';
import { external } from './external.js';
import { dateIn, HelpLanguage, useHelpLanguage } from './translate.js';
import './HelpDesk.css';

// Only the first answer, opened from a shared link, is scrolled to
let arrived = false;

const generalOption = (problem) => ({ id: `general-${problem.id}`, body: USUALLY[problem.id], general: true, time: null });

/** The post that answers for the state government, and the name where the official list prints one. */
function OfficerCard({ state }) {
  const { lang, t } = useHelpLanguage();
  const officer = officerFor(state);
  const list = <a href={OFFICERS_SOURCE.url} {...external}>{t('CPGRAMS nodal officer list')}</a>;
  const date = <DateAge date={OFFICERS_SOURCE.checkedOn} />;
  return (
    <div className="dh-officer">
      <p className="dh-eyebrow">{t('Public grievance officer, {state} government', { state: t(state) })}</p>
      {/* The post comes first: it stays the same when the person is transferred */}
      <h3 lang="en">{officer.post}</h3>
      <p>{officer.name ? t('Named on the official list: {name}', { name: <strong>{officer.name}</strong> }) : t('The official list does not print a name for this post.')}</p>
      <p className="dh-note">
        {t('Answers for grievances against state government bodies. Not the engineer or inspector for your street, so complain locally first.')}{' '}
        {OFFICERS_SOURCE.pageUpdated
          ? t('Source: {link}, page dated {pageDate}. Checked here {date}.', { link: list, pageDate: dateIn(lang, OFFICERS_SOURCE.pageUpdated), date })
          : t('Source: {link}. Checked here {date}.', { link: list, date })}
      </p>
      <StaleWarning date={OFFICERS_SOURCE.checkedOn} />
      <ReportWrong card={`Public grievance officer, ${state} government`} post={officer.post} name={officer.name} source={OFFICERS_SOURCE.url} checkedOn={OFFICERS_SOURCE.checkedOn} />
    </div>
  );
}

function Desk({ activeState, onRegionChange, onLanguage }) {
  const { lang, t } = useHelpLanguage();
  const [state, setState] = useState(() => (officerFor(activeState) ? activeState : ''));
  // A shared link, or the answer that was open before the region finished changing
  const [linked] = useState(() => {
    const link = readLink(window.location.search);
    return link.state === state ? link : { problem: '', option: '' };
  });
  const [problemId, setProblemId] = useState(linked.problem);
  const [optionId, setOptionId] = useState(linked.option);
  const [typed, setTyped] = useState('');
  const [typedNote, setTypedNote] = useState('');

  useEffect(() => {
    const query = linkQuery({ state, problem: problemId, option: optionId, lang }, window.location.search);
    window.history.replaceState(window.history.state, '', window.location.pathname + query + window.location.hash);
  }, [state, problemId, optionId, lang]);

  useEffect(() => {
    if (!arrived && linked.problem) document.querySelector('.dh-choices')?.scrollIntoView();
    arrived = true;
  }, [linked.problem]);

  const detailed = state === 'Delhi';
  const problem = PROBLEMS.find((p) => p.id === problemId);
  let option = null;
  if (problem && state) option = detailed ? problem.options.find((o) => o.id === optionId) : generalOption(problem);

  const pick = (id) => { setProblemId(id); setOptionId(''); setTypedNote(''); };

  const describe = (e) => {
    e.preventDefault();
    if (!typed.trim()) return;
    if (!state) { setTypedNote(t('Choose your state or union territory first.')); return; }
    const id = matchProblem(typed);
    if (id) pick(id);
    else setTypedNote(t('We could not tell which problem this is. Pick one of the buttons below.'));
  };

  const choose = (next) => {
    setState(next);
    pick('');
    // The rest of the page follows the region too
    onRegionChange?.(next || null);
  };

  return (
    <section className="help-desk" aria-labelledby="dh-title" lang={lang}>
      <div className="dh-language">
        {lang === 'hi'
          ? <button type="button" className="dh-link" lang="en" onClick={() => onLanguage?.('en')}>Read in English</button>
          : <button type="button" className="dh-link" lang="hi" onClick={() => onLanguage?.('hi')}>हिंदी में पढ़ें</button>}
      </div>
      <h2 id="dh-title">
        {state ? t('{state}: Who is responsible, and how to complain', { state: t(state) }) : t('Who is responsible, and how to complain')}
      </h2>
      <p className="dh-note">{t('No sign-up needed. Not a government service: you complain on the official channel, and this shows you which one.')}</p>

      <label className="dh-state">
        {t('Your state or union territory')}
        <select value={state} onChange={(e) => choose(e.target.value)}>
          <option value="">{t('Choose, or click the map below')}</option>
          {Object.keys(STATE_OFFICERS).map((name) => <option key={name} value={name}>{t(name)}</option>)}
        </select>
      </label>
      <PincodeLookup state={state} onState={choose} />

      <form className="dh-describe" onSubmit={describe}>
        <label>
          {t('Or describe the problem in your own words')}
          <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={200} placeholder={t('for example: pothole outside my house, or kachra nahi utha')} />
        </label>
        <button type="submit" className="dh-button">{t('Find who is responsible')}</button>
        {typedNote && <p className="dh-note" role="status">{typedNote}</p>}
      </form>

      {state && (
        <>
          <div className="dh-choices" role="group" aria-label={t('Choose the problem')}>
            {PROBLEMS.map((p) => (
              <button key={p.id} type="button" className="dh-button" aria-pressed={p.id === problemId} onClick={() => pick(p.id)}>
                {t(p.name)}
              </button>
            ))}
          </div>

          {problem && detailed && (
            <fieldset className="dh-options">
              <legend>{t(problem.question)}</legend>
              {problem.options.map((o) => (
                <label key={o.id}>
                  <input type="radio" name="dh-option" checked={o.id === optionId} onChange={() => setOptionId(o.id)} />
                  {t(o.label)}
                </label>
              ))}
            </fieldset>
          )}

          {option && <Answer key={`${state}-${option.id}`} state={state} problem={problem} option={option} />}
          {state === 'Delhi' && <DelhiZone />}
          <DistrictCollector key={`district-${state}`} state={state} />
          <MpCard key={`mp-${state}`} state={state} />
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

/** Who is responsible and how to complain, for the chosen region. Reading needs no sign-up. */
export default function HelpDesk({ language = 'en', ...props }) {
  return (
    <HelpLanguage.Provider value={language === 'hi' ? 'hi' : 'en'}>
      <Desk {...props} />
    </HelpLanguage.Provider>
  );
}
