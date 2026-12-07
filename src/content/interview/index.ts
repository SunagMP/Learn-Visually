import { useEffect, useState } from 'react';
import type { Scenario } from '../types';

/** Interview scenarios: one lazy chunk per subject. */
const loaders: Record<string, () => Promise<{ default: Scenario[] }>> = {
  networking: () => import('./networking'),
  os: () => import('./os'),
  devops: () => import('./devops'),
  sql: () => import('./sql'),
  dsa: () => import('./dsa'),
  sysdesign: () => import('./sysdesign'),
};
const cache: Partial<Record<string, Scenario[]>> = {};

export function useScenarios(subjectId: string): Scenario[] | null {
  const [, force] = useState(0);
  useEffect(() => {
    let live = true;
    if (!cache[subjectId] && loaders[subjectId]) {
      loaders[subjectId]().then((m) => {
        cache[subjectId] = m.default;
        if (live) force((n) => n + 1);
      });
    }
    return () => {
      live = false;
    };
  }, [subjectId]);
  return cache[subjectId] ?? null;
}
