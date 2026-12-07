import { useEffect, useState } from 'react';
import type { Chapter, GlossEntry, Lesson } from './types';
import { baseGlossary } from './glossary';
import outlineData from './outline.generated.json';

/** Light-weight course outline: always loaded (titles and counts only). */
export interface OutlineLesson {
  id: string;
  title: string;
  minutes: number;
  level: Lesson['level'];
  summary: string;
}
export interface OutlineChapter {
  id: string;
  num: number;
  title: string;
  blurb: string;
  quizCount: number;
  lessons: OutlineLesson[];
}
const outline = outlineData as unknown as Record<string, { chapters: OutlineChapter[]; terms: Record<string, GlossEntry> }>;

/** Full lesson content: one lazy chunk per subject, fetched the first time it is needed. */
const loaders: Record<string, () => Promise<{ default: Chapter[] }>> = {
  networking: () => import('./subjects/networking'),
  os: () => import('./subjects/os'),
  devops: () => import('./subjects/devops'),
  sql: () => import('./subjects/sql'),
  dsa: () => import('./subjects/dsa'),
  sysdesign: () => import('./subjects/sysdesign'),
};
const loaded: Partial<Record<string, Chapter[]>> = {};
const pending: Partial<Record<string, Promise<Chapter[]>>> = {};
export function loadSubject(id: string): Promise<Chapter[]> {
  if (loaded[id]) return Promise.resolve(loaded[id]!);
  return (pending[id] ??= loaders[id]().then((m) => (loaded[id] = m.default)));
}
export const loadedSubject = (id: string) => loaded[id];
/** Full chapters of one subject (null while its chunk downloads). */
export function useSubjectContent(id: string | undefined): Chapter[] | null {
  const [, force] = useState(0);
  useEffect(() => {
    let live = true;
    if (id && !loaded[id]) loadSubject(id).then(() => live && force((n) => n + 1));
    return () => {
      live = false;
    };
  }, [id]);
  return id ? loaded[id] ?? null : null;
}
/** Full chapters of every subject (null until all chunks are in); for search and the glossary. */
export function useAllContent(): Record<string, Chapter[]> | null {
  const [, force] = useState(0);
  useEffect(() => {
    let live = true;
    Promise.all(Object.keys(loaders).map(loadSubject)).then(() => live && force((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);
  return Object.keys(loaders).every((k) => loaded[k]) ? (loaded as Record<string, Chapter[]>) : null;
}


export type SubjectId = 'networking' | 'os' | 'devops' | 'sql' | 'dsa' | 'sysdesign';

export interface Subject {
  id: SubjectId;
  title: string;
  short: string;
  icon: string;
  tagline: string;
  blurb: string;
  heroWord: string;
  chapters: OutlineChapter[];
}

export const subjects: Subject[] = [
  {
    id: 'networking',
    title: 'Computer Networking',
    short: 'Networking',
    icon: '🌐',
    tagline: 'How messages travel from your device to anywhere in the world.',
    blurb: 'From “what is a network?” to TLS, BGP and Kubernetes. Packets, addresses, protocols and the Internet, one animated step at a time.',
    heroWord: 'networking',
    chapters: outline.networking.chapters,
  },
  {
    id: 'os',
    title: 'Operating Systems',
    short: 'OS',
    icon: '🖥️',
    tagline: 'How your computer juggles programs, memory, files and devices.',
    blurb: 'From “what does an OS do?” to scheduling, memory, deadlocks, file systems and containers, with simulators you can play with.',
    heroWord: 'operating systems',
    chapters: outline.os.chapters,
  },
  {
    id: 'devops',
    title: 'DevOps & Deployment',
    short: 'DevOps',
    icon: '🚀',
    tagline: 'How an app travels from your laptop to users on Azure AKS.',
    blurb: 'Follow one simple app (TaskBoard: React + Node API + PostgreSQL) through Git, Docker, CI/CD pipelines, Kubernetes and Azure AKS, as a monolith and as microservices.',
    heroWord: 'DevOps & deployment',
    chapters: outline.devops.chapters,
  },
  {
    id: 'sql',
    title: 'SQL',
    short: 'SQL',
    icon: '🗄️',
    tagline: 'Ask questions of data, from your first SELECT to window functions and transactions.',
    blurb: 'Learn SQL (PostgreSQL) on one small company database: queries, joins, window functions, indexes and transactions, then the classic interview problems. A real Postgres runs in your browser to practise on.',
    heroWord: 'SQL',
    chapters: outline.sql.chapters,
  },
  {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    short: 'DSA',
    icon: '🧩',
    tagline: 'The patterns behind coding interviews: when to use which technique, and why.',
    blurb: 'Big-O, every core data structure, then pattern by pattern (two pointers, sliding window, binary search, backtracking, graphs, DP…) with step-by-step visuals and Python + C++ templates.',
    heroWord: 'DSA',
    chapters: outline.dsa.chapters,
  },
  {
    id: 'sysdesign',
    title: 'System Design',
    short: 'System Design',
    icon: '🏗️',
    tagline: 'How to design systems that serve millions of users, and explain your choices.',
    blurb: 'From requirements and back-of-the-envelope math to load balancers, databases, caches, queues, consensus and full case studies (URL shortener, news feed, chat, video). Real-world examples and interview-style scenarios in every chapter.',
    heroWord: 'system design',
    chapters: outline.sysdesign.chapters,
  },
];

export const subjectById = (id?: string) => subjects.find((s) => s.id === id);

/**
 * Each subject has its own glossary: the shared base terms plus the terms its chapters add.
 * Subject terms win over base ones, so an abbreviation can mean different things per subject
 * (e.g. TLS = Transport Layer Security in Networking, Thread-Local Storage in OS).
 */
export const glossaries = Object.fromEntries(
  subjects.map((s) => [s.id, { ...baseGlossary, ...outline[s.id].terms }]),
) as Record<SubjectId, Record<string, GlossEntry>>;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/** Longest keys first so "HTTPS" wins over "HTTP". Boundaries avoid matching inside words. */
const buildRegex = (g: Record<string, GlossEntry>) =>
  new RegExp(
    '(?<![A-Za-z0-9])(' +
      Object.keys(g)
        .sort((a, b) => b.length - a.length)
        .map(escape)
        .join('|') +
      ')(?![A-Za-z0-9])',
    'g',
  );
export const abbrRegexes = Object.fromEntries(subjects.map((s) => [s.id, buildRegex(glossaries[s.id])])) as Record<SubjectId, RegExp>;

/** Every abbreviation with its meaning(s); subjects that agree on a meaning are grouped. */
export interface GlossRow {
  key: string;
  meanings: { subjects: SubjectId[]; entry: GlossEntry }[];
}
export const glossaryRows: GlossRow[] = (() => {
  const keys = new Set(subjects.flatMap((s) => Object.keys(glossaries[s.id])));
  return [...keys]
    .sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
    .map((key) => {
      const meanings: GlossRow['meanings'] = [];
      for (const s of subjects) {
        const e = glossaries[s.id][key];
        if (!e) continue;
        const same = meanings.find((m) => m.entry.full.toLowerCase() === e.full.toLowerCase());
        if (same) same.subjects.push(s.id);
        else meanings.push({ subjects: [s.id], entry: e });
      }
      return { key, meanings };
    });
})();

/** A lesson with its full content (after the subject chunk has loaded). */
export interface FullLessonRef extends Omit<LessonRef, 'lesson' | 'chapter'> {
  lesson: Lesson;
  chapter: Chapter;
}

export interface LessonRef {
  lesson: OutlineLesson;
  chapter: OutlineChapter;
  subject: Subject;
  /** index within chapter */
  index: number;
  /** index within the subject's whole course (for prev/next) */
  globalIndex: number;
}

/** Every lesson of every subject. */
export const allLessons: LessonRef[] = subjects.flatMap((subject) => {
  const refs = subject.chapters.flatMap((chapter) =>
    chapter.lessons.map((lesson, index) => ({ lesson, chapter, subject, index, globalIndex: 0 })),
  );
  refs.forEach((r, i) => (r.globalIndex = i));
  return refs;
});

export const lessonsOf = (subject: SubjectId) => allLessons.filter((r) => r.subject.id === subject);
export const lessonById = (id: string) => allLessons.find((r) => r.lesson.id === id);
/** next / previous lesson within the same subject */
export const siblingLesson = (ref: Pick<LessonRef, 'subject' | 'globalIndex'>, delta: number) => lessonsOf(ref.subject.id)[ref.globalIndex + delta];

/** Build an in-app path for a subject. */
export const sp = (subject: SubjectId, rest = '') => `/${subject}${rest ? '/' + rest.replace(/^\//, '') : ''}`;
