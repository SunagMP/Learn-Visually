import { useCallback, useEffect, useState } from 'react';

const KEY = 'pp:interview-done';
function read(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}
/** Which interview scenarios the learner has marked as practised (kept in localStorage). */
export function usePracticed(): [Record<string, boolean>, (id: string) => void] {
  const [done, setDone] = useState(read);
  useEffect(() => {
    const on = () => setDone(read());
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);
  const toggle = useCallback((id: string) => {
    setDone((d) => {
      const n = { ...d, [id]: !d[id] };
      if (!n[id]) delete n[id];
      try {
        localStorage.setItem(KEY, JSON.stringify(n));
      } catch {
        /* ignore */
      }
      return n;
    });
  }, []);
  return [done, toggle];
}
