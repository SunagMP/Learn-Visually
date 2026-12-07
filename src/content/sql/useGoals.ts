import { useEffect, useState } from 'react';

let cache: Record<string, string> | null = null;

/** "What are we going to find?" sentence for every SQL step that runs a query, keyed `lessonId#stepNumber`. */
export function useSqlGoals(enabled: boolean): Record<string, string> {
  const [goals, setGoals] = useState<Record<string, string>>(cache ?? {});
  useEffect(() => {
    if (!enabled || cache) return;
    let live = true;
    Promise.all([import('./goals-a'), import('./goals-b')]).then(([a, b]) => {
      cache = { ...a.default, ...b.default };
      if (live) setGoals(cache);
    });
    return () => {
      live = false;
    };
  }, [enabled]);
  return goals;
}
