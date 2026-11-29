import { useEffect, useState } from 'react';
import { onSnapshot, type DocumentReference, type Query } from 'firebase/firestore';

export function useCollection<T>(q: Query | null, deps: unknown[] = []) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(!!q);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!q) { setData([]); setLoading(false); return; }
    setLoading(true);
    setError(null);
    return onSnapshot(
      q,
      (s) => { setData(s.docs.map((d) => ({ id: d.id, ...d.data() }) as T)); setLoading(false); },
      (e) => { console.error(e); setError(e.message); setLoading(false); },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading, error };
}

export function useDocument<T>(ref: DocumentReference | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!ref);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!ref) { setData(null); setLoading(false); return; }
    setLoading(true);
    return onSnapshot(
      ref,
      (s) => { setData(s.exists() ? ({ id: s.id, ...s.data() } as T) : null); setLoading(false); },
      (e) => { setError(e.message); setLoading(false); },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading, error };
}
