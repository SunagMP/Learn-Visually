import type { Chapter, GlossEntry, Lesson } from './types';
import { baseGlossary } from './glossary';
// Networking
import ch01 from './ch01-foundations';
import ch02 from './ch02-layers';
import ch03 from './ch03-link';
import ch04 from './ch04-network';
import ch05 from './ch05-transport';
import ch06 from './ch06-application';
import ch07 from './ch07-security';
import ch08 from './ch08-together';
import ch09 from './ch09-scale';
import ch10 from './ch10-cloud';
// Operating systems
import os01 from './os/ch01-intro';
import os02 from './os/ch02-processes';
import os03 from './os/ch03-threads';
import os04 from './os/ch04-scheduling';
import os05 from './os/ch05-sync';
import os06 from './os/ch06-memory';
import os07 from './os/ch07-virtual-memory';
import os08 from './os/ch08-files';
import os09 from './os/ch09-io';
import os10 from './os/ch10-virtualization';
// DevOps & deployment
import dv01 from './devops/ch01-big-picture';
import dv02 from './devops/ch02-architecture';
import dv03 from './devops/ch03-git';
import dv04 from './devops/ch04-containers';
import dv05 from './devops/ch05-ci';
import dv06 from './devops/ch06-kubernetes';
import dv07 from './devops/ch07-azure-aks';
import dv08 from './devops/ch08-cd';
import dv09 from './devops/ch09-production';
import dv10 from './devops/ch10-observability-tools';
import dv11 from './devops/ch11-scaling-tools';
import dv12 from './devops/ch10-journey';
// SQL
import sq01 from './sql/ch01-basics';
import sq02 from './sql/ch02-filtering';
import sq03 from './sql/ch03-aggregation';
import sq04 from './sql/ch04-joins';
import sq05 from './sql/ch05-subqueries-ctes';
import sq06 from './sql/ch06-window-functions';
import sq07 from './sql/ch07-modify-design';
import sq08 from './sql/ch08-indexes';
import sq09 from './sql/ch09-transactions';
import sq10 from './sql/ch10-interview';
// DSA
import ds01 from './dsa/ch01-foundations';
import ds02 from './dsa/ch02-arrays-hashing';
import ds03 from './dsa/ch03-lists-stacks-queues';
import ds04 from './dsa/ch04-trees-heaps-graphs';
import ds05 from './dsa/ch05-array-patterns';
import ds06 from './dsa/ch06-hashing-patterns';
import ds07 from './dsa/ch07-list-stack-patterns';
import ds08 from './dsa/ch08-search-sort';
import ds09 from './dsa/ch09-backtracking';
import ds10 from './dsa/ch10-tree-patterns';
import ds11 from './dsa/ch11-heap-greedy';
import ds12 from './dsa/ch12-graph-patterns';
import ds13 from './dsa/ch13-dynamic-programming';
import ds14 from './dsa/ch14-advanced';
import ds15 from './dsa/ch15-interview-playbook';


export type SubjectId = 'networking' | 'os' | 'devops' | 'sql' | 'dsa';

export interface Subject {
  id: SubjectId;
  title: string;
  short: string;
  icon: string;
  tagline: string;
  blurb: string;
  heroWord: string;
  chapters: Chapter[];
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
    chapters: [ch01, ch02, ch03, ch04, ch05, ch06, ch07, ch08, ch09, ch10],
  },
  {
    id: 'os',
    title: 'Operating Systems',
    short: 'OS',
    icon: '🖥️',
    tagline: 'How your computer juggles programs, memory, files and devices.',
    blurb: 'From “what does an OS do?” to scheduling, memory, deadlocks, file systems and containers, with simulators you can play with.',
    heroWord: 'operating systems',
    chapters: [os01, os02, os03, os04, os05, os06, os07, os08, os09, os10],
  },
  {
    id: 'devops',
    title: 'DevOps & Deployment',
    short: 'DevOps',
    icon: '🚀',
    tagline: 'How an app travels from your laptop to users on Azure AKS.',
    blurb: 'Follow one simple app (TaskBoard: React + Node API + PostgreSQL) through Git, Docker, CI/CD pipelines, Kubernetes and Azure AKS, as a monolith and as microservices.',
    heroWord: 'DevOps & deployment',
    chapters: [dv01, dv02, dv03, dv04, dv05, dv06, dv07, dv08, dv09, dv10, dv11, dv12],
  },
  {
    id: 'sql',
    title: 'SQL',
    short: 'SQL',
    icon: '🗄️',
    tagline: 'Ask questions of data, from your first SELECT to window functions and transactions.',
    blurb: 'Learn SQL (PostgreSQL) on one small company database: queries, joins, window functions, indexes and transactions, then the classic interview problems. A real Postgres runs in your browser to practise on.',
    heroWord: 'SQL',
    chapters: [sq01, sq02, sq03, sq04, sq05, sq06, sq07, sq08, sq09, sq10],
  },
  {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    short: 'DSA',
    icon: '🧩',
    tagline: 'The patterns behind coding interviews: when to use which technique, and why.',
    blurb: 'Big-O, every core data structure, then pattern by pattern (two pointers, sliding window, binary search, backtracking, graphs, DP…) with step-by-step visuals and Python + C++ templates.',
    heroWord: 'DSA',
    chapters: [ds01, ds02, ds03, ds04, ds05, ds06, ds07, ds08, ds09, ds10, ds11, ds12, ds13, ds14, ds15],
  },
];

export const subjectById = (id?: string) => subjects.find((s) => s.id === id);

/**
 * Each subject has its own glossary: the shared base terms plus the terms its chapters add.
 * Subject terms win over base ones, so an abbreviation can mean different things per subject
 * (e.g. TLS = Transport Layer Security in Networking, Thread-Local Storage in OS).
 */
export const glossaries = Object.fromEntries(
  subjects.map((s) => [s.id, s.chapters.reduce((acc, c) => ({ ...acc, ...(c.terms ?? {}) }), { ...baseGlossary })]),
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

export interface LessonRef {
  lesson: Lesson;
  chapter: Chapter;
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
export const siblingLesson = (ref: LessonRef, delta: number) => lessonsOf(ref.subject.id)[ref.globalIndex + delta];

/** Build an in-app path for a subject. */
export const sp = (subject: SubjectId, rest = '') => `/${subject}${rest ? '/' + rest.replace(/^\//, '') : ''}`;
