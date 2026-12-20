const DAY = 86_400_000;
const toDate = (text) => new Date(`${text}T00:00:00Z`);

/** Where a filed complaint stands. Dates are YYYY-MM-DD; `hours` is the published limit or null. */
export function followUp({ filedOn, hours }, today) {
  const days = Math.max(0, Math.round((toDate(today) - toDate(filedOn)) / DAY));
  if (!hours) return { state: 'no-limit', due: null, days };
  const due = new Date(toDate(filedOn).getTime() + Math.ceil(hours / 24) * DAY).toISOString().slice(0, 10);
  return { state: today > due ? 'overdue' : 'waiting', due, days };
}

const or = (value, blank) => value?.trim() || blank;
const plain = (text, params = {}) => text.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? '');

/** Drafts are written in the reader's language when a translator is passed. */
export function complaintText({ body, problem, location, since, details }, say = plain) {
  const place = or(location, say('[exact place and landmark]'));
  return [
    say('To: {office}', { office: or(body, say('[name of the office]')) }),
    say('Subject: {problem} at {place}', { problem, place }),
    '',
    say('I want to report: {problem}.', { problem }),
    say('Place: {place}', { place }),
    say('Since: {since}', { since: or(since, say('[since when]')) }),
    say('Details: {details}', { details: or(details, say('[what is happening and who is affected]')) }),
    '',
    say('Please act on this, and give me a complaint reference number and the name and post of the officer responsible.'),
  ].join('\n');
}

export function rtiText({ body, problem, reference, filedOn }, say = plain) {
  return [
    say('To: The Public Information Officer, {office}', { office: body }),
    say('Subject: Application under the Right to Information Act, 2005'),
    '',
    say('I complained about "{problem}" on {date}, reference number {reference}. Please give me:',
      { problem, date: filedOn, reference: or(reference, say('[reference number]')) }),
    say('1. The action taken on this complaint so far, with dates.'),
    say('2. The name and post of each officer who has handled it.'),
    say('3. The time allowed for resolving such a complaint, and a copy of the rule or order that sets it.'),
    say('4. If it is closed, a copy of the record showing what was done.'),
    '',
    say('[Your name and postal address]'),
    say('[Application fee as required]'),
  ].join('\n');
}

// Which researched channels suit each problem
const KINDS = {
  roads: ['municipal'],
  garbage: ['municipal'],
  water: ['water'],
  drains: ['municipal'],
  // Not the electricity companies' supply-fault lines: streetlights are usually the local body's
  streetlights: ['municipal'],
  electricity: ['electricity'],
};

/** The state's channels for a problem, followed by its general grievance channel. */
export function channelsFor(data, state, problemId) {
  const all = data[state] ?? [];
  // `only` lists the problems a narrow service accepts
  const specific = all.filter((c) => KINDS[problemId]?.includes(c.for) && (!c.only || c.only.includes(problemId)));
  // The general service stays listed: many specific ones cover only part of a state
  return [...specific, ...all.filter((c) => c.for === 'general')];
}

// Words citizens use for each problem, including Hindi and Hinglish. A sentence that matches
// one problem clearly selects it; several or none means the citizen is asked to choose.
const WORDS = {
  roads: ['road', 'pothole', 'potholes', 'gaddha', 'gadda', 'sadak', 'sadkon', 'सड़क', 'गड्ढा', 'गड्ढे', 'footpath', 'bridge', 'flyover'],
  garbage: ['garbage', 'trash', 'waste', 'kachra', 'kooda', 'kuda', 'dustbin', 'sweeping', 'कचरा', 'कूड़ा', 'safai', 'सफाई'],
  water: ['water', 'paani', 'pani', 'tanker', 'tap', 'pipeline', 'जल', 'पानी'],
  drains: ['drain', 'sewer', 'naali', 'nali', 'nala', 'waterlogging', 'manhole', 'overflow', 'नाली', 'नाला', 'सीवर'],
  streetlights: ['streetlight', 'streetlights', 'street light', 'lamp', 'lamppost', 'batti', 'बत्ती', 'light'],
  // In everyday Hindi "light nahi hai" means the power is off
  electricity: ['electricity', 'bijli', 'bijlee', 'बिजली', 'power', 'power cut', 'transformer', 'voltage', 'no light',
    'light nahi', 'light nahin', 'light gayi', 'light chali', 'लाइट नहीं', 'लाइट चली'],
};

/** The one problem a typed sentence is about, or null when it is unclear or matches several. */
export function matchProblem(text) {
  const words = ` ${String(text ?? '').toLowerCase().replace(/[^a-z\p{Script=Devanagari}\s]/gu, ' ').replace(/\s+/g, ' ')} `;
  const hits = Object.entries(WORDS)
    // A phrase counts for each of its words, so "light nahi" outweighs "light"
    .map(([id, list]) => [id, list.filter((w) => words.includes(` ${w} `))
      .reduce((sum, w) => sum + w.split(' ').length, 0)])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  if (hits.length === 0) return null;
  if (hits.length > 1 && hits[0][1] === hits[1][1]) return null;
  return hits[0][0];
}
