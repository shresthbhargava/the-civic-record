const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * One neutral sentence from the backend's totals for a state. Totals only, never about one officer;
 * below the minimum of different people the backend sends no numbers, so nothing can point to one person's complaint.
 */
export function outcomeText(totals) {
  if (!totals) return null;
  const { state, tracked, resolved, medianDays, minimum } = totals;
  if (tracked == null) {
    return `${state}: fewer than ${minimum} people have tracked a complaint here so far, so no totals yet.`;
  }
  if (resolved == null) return `${state}: ${plural(tracked, 'complaint')} tracked here.`;
  const median = medianDays == null ? '' : `, in a median of ${plural(medianDays, 'day')}`;
  return `${state}: ${plural(tracked, 'complaint')} tracked here, ${resolved} marked resolved${median}.`;
}
