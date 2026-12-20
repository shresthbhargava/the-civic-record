import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { loadSaved } from './load';

/** A public section's data: a saved copy at once, then anything newer. */
export function useSaved(name) {
  const [state, setState] = useState({ data: null, loading: true });

  useEffect(() => {
    let left = false;
    const set = (next) => { if (!left) setState(next); };
    loadSaved(name, (data) => set({ data, loading: false }), { direct: apiFetch })
      .catch((err) => {
        console.warn(err.message);
        set({ data: null, loading: false });
      });
    return () => { left = true; };
  }, [name]);

  return state;
}
