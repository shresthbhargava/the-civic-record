import { removalLink } from './report';

/** Where the names come from, what is not done with them, and how an officer can have one changed. */
export default function AboutInfo() {
  return (
    <details className="dh-about">
      <summary>About this information</summary>
      <ul>
        <li>Names and posts come only from official government pages, each linked with the date it was last checked. Where a page prints no name, only the post is shown.</li>
        <li>No phone numbers, email addresses or other personal details are shown.</li>
        <li>Officers are not rated or ranked. Complaint totals are about a state, counted from what people record here, and are never linked to a named officer.</li>
        <li>This is a demonstration project, not a government service. Officers change often, so check the linked official page before you write.</li>
        <li>
          Named here and want it corrected or removed?{' '}
          <a href={removalLink()} target="_blank" rel="noreferrer">Ask for a correction or removal</a>{' '}
          (needs a free GitHub account). Requests are handled by hand.
        </li>
      </ul>
    </details>
  );
}
