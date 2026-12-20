const plain = (text, params = {}) => text.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? '');

/**
 * One neutral sentence from the backend's totals for a state. Totals only, never about one officer;
 * below the minimum of different people the backend sends no numbers, so nothing can point to one person's complaint.
 */
export function outcomeText(totals, say = plain) {
  if (!totals) return null;
  const { tracked, resolved, medianDays, minimum } = totals;
  const state = say(totals.state);
  if (tracked == null) {
    return say('{state}: fewer than {minimum} people have tracked a complaint here so far, so no totals yet.', { state, minimum });
  }
  // The minimum is several people, so these counts are never one
  if (resolved == null) return say('{state}: {tracked} complaints tracked here.', { state, tracked });
  if (medianDays == null) return say('{state}: {tracked} complaints tracked here, {resolved} marked resolved.', { state, tracked, resolved });
  if (medianDays === 1) return say('{state}: {tracked} complaints tracked here, {resolved} marked resolved, in a median of 1 day.', { state, tracked, resolved });
  return say('{state}: {tracked} complaints tracked here, {resolved} marked resolved, in a median of {days} days.', { state, tracked, resolved, days: medianDays });
}
