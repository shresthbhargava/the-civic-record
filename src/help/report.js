// A prefilled GitHub issue for reporting a wrong name or post. It carries only what the card shows.
const NEW_ISSUE = 'https://github.com/shresthbhargava/the-civic-record/issues/new';

export function reportLink({ card, post, name, source, checkedOn }) {
  const body = [
    `**Card:** ${card}`,
    `**Shown:** ${post}, ${name ?? 'no name shown'}`,
    `**Source shown:** ${source}${checkedOn ? `, checked ${checkedOn}` : ''}`,
    '',
    '**What is wrong?** (for example: the officer has been transferred, or the post has changed)',
    '',
    '',
    '**Link to the official page that shows the correct name and post:**',
    '',
    '',
    '_Do not include phone numbers, email addresses or other personal details. Only names and posts from official pages are shown on the site._',
  ].join('\n');
  const params = new URLSearchParams({ title: `Wrong name or post: ${card}`, body });
  return `${NEW_ISSUE}?${params}`;
}
