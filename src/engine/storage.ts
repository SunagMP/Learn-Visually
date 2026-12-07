import { useEffect, useState, useCallback } from 'react';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable — progress just won't persist */
  }
}

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

export interface ProgressState {
  /** lessonId → highest step index reached (0-based) */
  steps: Record<string, number>;
  /** lessonId → finished */
  done: Record<string, boolean>;
  /** chapterId → best quiz score (0..1) */
  quiz: Record<string, number>;
  last?: { lesson: string; step: number };
}

const KEY = 'pp:progress:v1';
let state: ProgressState = read<ProgressState>(KEY, { steps: {}, done: {}, quiz: {} });

export function getProgress() {
  return state;
}
function save(next: ProgressState) {
  state = next;
  write(KEY, state);
  emit();
}
export function markStep(lesson: string, step: number, total: number) {
  const prev = state.steps[lesson] ?? -1;
  const done = !!state.done[lesson] || step >= total - 1;
  if (step <= prev && !!state.done[lesson] === done && state.last?.lesson === lesson && state.last.step === step) return;
  save({
    ...state,
    steps: { ...state.steps, [lesson]: Math.max(prev, step) },
    done: { ...state.done, [lesson]: done },
    last: { lesson, step },
  });
}
/** "Finished": mark every lesson of a chapter as done (or undo it). */
export function markChapter(lessonIds: string[], done: boolean) {
  const nextDone = { ...state.done };
  for (const id of lessonIds) {
    if (done) nextDone[id] = true;
    else delete nextDone[id];
  }
  const steps = { ...state.steps };
  if (!done) for (const id of lessonIds) delete steps[id];
  save({ ...state, done: nextDone, steps });
}
export function saveQuiz(chapter: string, score: number) {
  const best = Math.max(score, state.quiz[chapter] ?? 0);
  save({ ...state, quiz: { ...state.quiz, [chapter]: best } });
}
export function resetProgress() {
  save({ steps: {}, done: {}, quiz: {} });
}

export function useProgress() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return state;
}

/* theme */
const THEME_KEY = 'pp:theme';
export type Theme = 'light' | 'dark' | 'system';
export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => read<Theme>(THEME_KEY, 'system'));
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    write(THEME_KEY, theme);
  }, [theme]);
  return [theme, useCallback((t: Theme) => setTheme(t), [])];
}
