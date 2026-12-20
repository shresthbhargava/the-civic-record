// Pincode → district and post office, looked up in files this site serves itself
// (public/data/pincodes, from India Post's directory). The pincode never leaves the browser.

export function normalisePincode(text) {
  const pin = String(text ?? '').replace(/\s+/g, '');
  return /^[1-9]\d{5}$/.test(pin) ? pin : null;
}

export async function lookupPincode(pin, load) {
  const none = (status) => ({ status, places: [], states: [] });
  try {
    const index = await load('/data/pincodes/index.json');
    if (!index?.rows) return none('unavailable');
    const slugs = index.rows[pin.slice(0, 3)];
    if (!slugs?.length) return none('unknown');
    const places = [];
    for (const slug of slugs) {
      const file = await load(`/data/pincodes/${slug}.json`);
      if (!file?.rows) return none('unavailable');
      places.push(...(file.rows[pin] ?? []));
    }
    if (!places.length) return none('unknown');
    return { status: 'found', places, states: [...new Set(places.map((p) => p.state))], collectedOn: index.meta?.collectedOn };
  } catch {
    return none('unavailable');
  }
}

/**
 * The help desk is rebuilt whenever the region changes, including when a pincode chooses it.
 * The last lookup stays on screen only while its state is the one chosen.
 */
export const shownAfterRebuild = (last, state) => (last?.result?.states?.includes(state) ? last : null);

const plain = (text, params = {}) => text.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? '');

export const placeLine = (place, manyStates, say = plain) =>
  (manyStates ? `${say(place.state)}. ` : '') + say('District: {district}. Post office: {office}.', { district: place.district, office: place.office });

/** Fetches one of this site's own pincode files; anything else is refused. */
export async function loadPincodeFile(path) {
  if (!/^\/data\/pincodes\/[a-z-]+\.json$/.test(path)) throw new Error('not a pincode file');
  const response = await fetch(path);
  if (!response.ok) return null;
  // A host may answer a missing file with the site's HTML page
  return response.json().catch(() => null);
}
