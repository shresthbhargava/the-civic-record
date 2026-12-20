import { ageInWords, isStale } from './freshness.js';
import { reportLink } from './report.js';
import { external } from './external.js';
import { dateIn, useHelpLanguage } from './translate.js';

/** "9 December 2026 (3 days ago)" */
export function DateAge({ date }) {
  const { lang, t } = useHelpLanguage();
  const age = ageInWords(date, new Date(), t);
  return <>{dateIn(lang, date)}{age && ` (${age})`}</>;
}

export function StaleWarning({ date }) {
  const { t } = useHelpLanguage();
  if (!isStale(date)) return null;
  return (
    <p className="dh-stale" role="note">
      {t('This was last checked more than two months ago. Names and posts may have changed: confirm on the official page.')}
    </p>
  );
}

export function ReportWrong(props) {
  const { t } = useHelpLanguage();
  return (
    <p className="dh-note">
      {t('{link} (needs a free GitHub account; please add the official page that shows the correct one).', {
        link: <a href={reportLink(props)} {...external}>{t('Wrong name or post? Tell us')}</a>,
      })}
    </p>
  );
}
