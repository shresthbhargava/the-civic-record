import { ageInWords, isStale } from './freshness.js';
import { reportLink } from './report.js';

const external = { target: '_blank', rel: 'noopener noreferrer' };

/** "9 December 2026 (3 days ago)" */
export function DateAge({ date }) {
  const age = ageInWords(date);
  return <>{date}{age && ` (${age})`}</>;
}

export function StaleWarning({ date }) {
  if (!isStale(date)) return null;
  return (
    <p className="dh-stale" role="note">
      This was last checked more than two months ago. Names and posts may have changed: confirm on the official page.
    </p>
  );
}

export function ReportWrong(props) {
  return (
    <p className="dh-note">
      <a href={reportLink(props)} {...external}>Wrong name or post? Tell us</a> (needs a free GitHub account; please add the official page that shows the correct one).
    </p>
  );
}
