import { removalLink } from './report';
import { external } from './external.js';
import { useHelpLanguage } from './translate.js';

/** Where the names come from, what is not done with them, and how an officer can have one changed. */
export default function AboutInfo() {
  const { t } = useHelpLanguage();
  return (
    <details className="dh-about">
      <summary>{t('About this information')}</summary>
      <ul>
        <li>{t('Names and posts come only from official government pages, each linked with the date it was last checked. Where a page prints no name, only the post is shown.')}</li>
        <li>{t('No personal phone numbers, email addresses or other personal details are shown.')}</li>
        <li>{t('Officers are not rated or ranked. Complaint totals are about a state, counted from what people record here, and are never linked to a named officer.')}</li>
        <li>{t('This is a demonstration project, not a government service. Officers change often, so check the linked official page before you write.')}</li>
        <li>
          {t('Named here and want it corrected or removed? {link} (needs a free GitHub account). Requests are handled by hand.', {
            link: <a href={removalLink()} {...external}>{t('Ask for a correction or removal')}</a>,
          })}
        </li>
      </ul>
    </details>
  );
}
