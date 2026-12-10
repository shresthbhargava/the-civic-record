const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * One neutral sentence from the backend's totals for a state. Totals only, never about one officer;
 * below the minimum the backend sends no numbers, so nothing can point to one person's complaint.
 */
export function outcomeText(totals) {
  if (!totals) return null;
  const { state, tracked, resolved, medianDays, minimum } = totals;
  if (tracked == null) {
    return `${state}: fewer than ${minimum} complaints tracked here so far, so no totals yet.`;
  }
  const median = medianDays == null ? '' : `, in a median of ${plural(medianDays, 'day')}`;
  return `${state}: ${plural(tracked, 'complaint')} tracked here, ${resolved} marked resolved${median}.`;
}
