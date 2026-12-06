import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllContent, allLessons, glossaryRows, sp, subjects, subjectById } from '../content';

interface Item {
  kind: string;
  title: string;
  sub: string;
  to: string;
  hay: string;
}

function score(hay: string, title: string, q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  let s = 0;
  for (const w of words) {
    const t = title.toLowerCase();
    if (t === w) s += 50;
    else if (t.startsWith(w)) s += 25;
    else if (t.includes(w)) s += 12;
    else if (hay.includes(w)) s += 3;
    else return -1;
  }
  return s;
}

export function SearchPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const nav = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const all = useAllContent();
  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    for (const r of allLessons) {
      const l = r.lesson;
      out.push({
        kind: `${r.subject.short} lesson · Ch ${r.chapter.num}`,
        title: l.title,
        sub: l.summary,
        to: sp(r.subject.id, `lesson/${l.id}/1`),
        hay: [l.title, l.summary].join(' ').toLowerCase(),
      });
      const full = all?.[r.subject.id]?.find((c) => c.id === r.chapter.id)?.lessons.find((x) => x.id === l.id);
      full?.steps.forEach((s, i) =>
        out.push({
          kind: `${r.subject.short} step · ${l.title}`,
          title: s.title,
          sub: s.body.replace(/[*`]/g, '').slice(0, 90) + '…',
          to: sp(r.subject.id, `lesson/${l.id}/${i + 1}`),
          hay: (s.title + ' ' + s.body + ' ' + (s.analogy ?? '') + ' ' + (s.deeper ?? '')).toLowerCase(),
        }),
      );
    }
    for (const r of glossaryRows)
      for (const m of r.meanings)
        out.push({
          kind: r.meanings.length > 1 ? `Abbreviation · ${m.subjects.map((x) => subjectById(x)!.short).join(' + ')}` : 'Abbreviation',
          title: `${r.key} — ${m.entry.full}`,
          sub: m.entry.desc,
          to: `/glossary?q=${encodeURIComponent(r.key)}`,
          hay: `${r.key} ${m.entry.full} ${m.entry.desc}`.toLowerCase(),
        });
    for (const subj of subjects) {
      out.push({ kind: 'Subject', title: `${subj.icon} ${subj.title}`, sub: subj.tagline, to: sp(subj.id), hay: `${subj.title} ${subj.short} ${subj.tagline}`.toLowerCase() });
      for (const c of subj.chapters)
        if (c.quizCount) out.push({ kind: `${subj.short} quiz`, title: `Chapter ${c.num} quiz: ${c.title}`, sub: `${c.quizCount} questions`, to: sp(subj.id, `quiz/${c.id}`), hay: `quiz test mcq ${c.title}`.toLowerCase() });
      out.push({ kind: 'Page', title: `${subj.short} practice`, sub: 'Simulators, calculators and a mixed quiz drill', to: sp(subj.id, 'practice'), hay: `practice drill simulator calculator ${subj.short}`.toLowerCase() });
      out.push({ kind: 'Page', title: `${subj.short} cheatsheets`, sub: 'Quick-reference tables and commands', to: sp(subj.id, 'cheatsheets'), hay: `cheatsheet reference commands ${subj.short}`.toLowerCase() });
    }
    return out;
  }, [all]);

  const results = useMemo(() => {
    if (!q.trim()) return items.filter((i) => i.kind === 'Subject' || i.kind.includes('lesson')).slice(0, 10);
    return items
      .map((i) => ({ i, s: score(i.hay, i.title, q) + (i.kind.includes('lesson') ? 4 : i.kind.startsWith('Abbreviation') ? 2 : 0) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((x) => x.i);
  }, [q, items]);

  useEffect(() => setSel(0), [q]);
  const open = (it: Item) => {
    nav(it.to);
    onClose();
  };

  return (
    <div className="palette-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card palette" role="dialog" aria-label="Search">
        <input
          ref={input}
          value={q}
          placeholder="Search lessons, concepts, abbreviations…"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
            else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSel((s) => Math.min(s + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSel((s) => Math.max(s - 1, 0));
            } else if (e.key === 'Enter' && results[sel]) open(results[sel]);
          }}
        />
        <ul>
          {results.length === 0 && <li className="muted" style={{ padding: 12 }}>No matches</li>}
          {results.map((r, i) => (
            <li key={r.to + r.title}>
              <button className={i === sel ? 'sel' : ''} onMouseEnter={() => setSel(i)} onClick={() => open(r)}>
                <span className="kind">{r.kind}</span>
                <span style={{ fontWeight: 600 }}>{r.title}</span>
                <small>{r.sub}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
