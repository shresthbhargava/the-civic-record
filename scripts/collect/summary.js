// Describes a collection run in plain words, for the pull request a person reviews before anything goes live.

const describe = (row) => (row.constituency !== undefined
  ? [`${row.state}, ${row.constituency}`, `${row.name} (${row.partyShort})`]
  : [null, `${row.name ?? 'name withheld: title printed instead'} (${row.post})`]);

function entries(data) {
  const rows = data?.rows ?? {};
  const list = Array.isArray(rows) ? rows.map((r) => describe(r)) : Object.entries(rows).map(([k, r]) => [k, describe(r)[1]]);
  return new Map(list);
}

function changes(before, after) {
  const old = entries(before);
  const next = entries(after);
  const lines = [];
  for (const [key, text] of next) {
    if (!old.has(key)) lines.push(`Added: ${key}: ${text}`);
    else if (old.get(key) !== text) lines.push(`${key}: ${old.get(key)} → ${text}`);
  }
  for (const [key, text] of old) if (!next.has(key)) lines.push(`Removed: ${key}: ${text}`);
  return lines;
}

export function summarise(results) {
  const failures = results.filter((r) => r.failed).map((r) => r.failed);
  const flags = results.flatMap((r) => r.flagged ?? []);
  const sections = results.filter((r) => !r.failed)
    .map((r) => [r.label, changes(r.before, r.after)]).filter(([, lines]) => lines.length);
  if (!failures.length && !flags.length && !sections.length) return 'No changes.';

  const out = [];
  if (failures.length) out.push('## Could not update', ...failures.map((f) => `- ${f}`), '');
  if (flags.length) out.push('## Check these', ...flags.map((f) => `- ${f}`), '');
  for (const [label, lines] of sections) out.push(`## ${label}`, ...lines.map((l) => `- ${l}`), '');
  out.push('Nothing here is live until this pull request is merged.');
  return out.join('\n');
}
