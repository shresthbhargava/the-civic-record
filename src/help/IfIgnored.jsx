import { STATE_CHANNELS } from './channels';

const external = { target: '_blank', rel: 'noopener noreferrer' };

export default function IfIgnored({ state }) {
  const general = (STATE_CHANNELS[state] ?? []).find((c) => c.for === 'general');
  return (
    <ol className="dh-steps">
      <li>Send a reminder with your reference number on the same channel.</li>
      {state === 'Delhi' ? (
        <li>
          Take it to the Delhi government&apos;s <a href="https://cmjansunwai.delhi.gov.in/" {...external}>CM Jan Sunwai</a> portal,
          helpline <a href="tel:1902">1902</a>. We have not confirmed that it covers NDMC.
        </li>
      ) : general ? (
        <li>
          Take it to the state grievance service
          {general.phone && <>, <a href={`tel:${general.phone.replace(/[^0-9]/g, '')}`}>{general.phone}</a></>}
          {general.url && <>, <a href={general.url} {...external}>website</a></>}
          , or lodge it on <a href="https://pgportal.gov.in/" {...external}>pgportal.gov.in</a> under your state government.
        </li>
      ) : (
        <li>Lodge it on <a href="https://pgportal.gov.in/" {...external}>pgportal.gov.in</a> under your state government.</li>
      )}
      <li>File an RTI application asking what was done and which officer has your complaint.</li>
    </ol>
  );
}
