import { STATE_CHANNELS } from './channels';
import { isPower } from './data';
import { external, telLink } from './external.js';
import { useHelpLanguage } from './translate.js';

const ACT_URL = 'https://electricity.py.gov.in/chapter-vi-indian-electricity-act-2003';

function StateStep({ state }) {
  const { t } = useHelpLanguage();
  const portal = <a href="https://pgportal.gov.in/" {...external}>pgportal.gov.in</a>;
  if (state === 'Delhi') {
    return t("Take it to the Delhi government's {portal} portal, helpline {phone}. We have not confirmed that it covers NDMC.", {
      portal: <a href="https://cmjansunwai.delhi.gov.in/" {...external}>CM Jan Sunwai</a>,
      phone: <a href="tel:1902">1902</a>,
    });
  }
  const general = (STATE_CHANNELS[state] ?? []).find((c) => c.for === 'general');
  if (!general) return t('Lodge it on {portal} under your state government.', { portal });
  const ways = (
    <>
      {general.phone && <a href={telLink(general.phone)}>{general.phone}</a>}
      {general.phone && general.url && ', '}
      {general.url && <a href={general.url} {...external}>{t('website')}</a>}
    </>
  );
  return t('Take it to the state grievance service ({ways}), or lodge it on {portal} under your state government.', { ways, portal });
}

export default function IfIgnored({ state, problem }) {
  const { t } = useHelpLanguage();
  if (isPower(problem)) {
    return (
      <ol className="dh-steps">
        <li>{t('Send a reminder with your reference number on the same channel.')}</li>
        <li>
          {t("Write to the electricity company's Consumer Grievance Redressal Forum. Every company must have one ({act}, section 42).", {
            act: <a href={ACT_URL} {...external}>{t('Electricity Act, 2003')}</a>,
          })}
        </li>
        <li>{t("If the forum does not settle it, go to your state's Electricity Ombudsman.")}</li>
      </ol>
    );
  }
  return (
    <ol className="dh-steps">
      <li>{t('Send a reminder with your reference number on the same channel.')}</li>
      <li><StateStep state={state} /></li>
      <li>{t('File an RTI application asking what was done and which officer has your complaint.')}</li>
    </ol>
  );
}
