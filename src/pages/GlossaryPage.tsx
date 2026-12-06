import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAllContent, allLessons, glossaryRows, sp, subjectById, subjects, type SubjectId } from '../content';

const esc = (k: string) => k.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

export function GlossaryPage() {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [only, setOnly] = useState<'all' | SubjectId>('all');

  // first lesson (per subject) that mentions each term
  const all = useAllContent();
  const firstUse = useMemo(() => {
    const m: Record<string, Partial<Record<SubjectId, { id: string; title: string }>>> = {};
    if (!all) return m;
    const fullOf = (r: (typeof allLessons)[number]) => all[r.subject.id]?.find((c) => c.id === r.chapter.id)?.lessons.find((l) => l.id === r.lesson.id);
    const text = new Map(allLessons.map((r) => [r, r.lesson.title + ' ' + (fullOf(r)?.steps ?? []).map((s) => `${s.title} ${s.body} ${s.deeper ?? ''}`).join(' ')]));
    for (const row of glossaryRows) {
      const re = new RegExp(`(?<![A-Za-z0-9])${esc(row.key)}(?![A-Za-z0-9])`);
      const hits: Partial<Record<SubjectId, { id: string; title: string }>> = {};
      for (const sid of subjects.map((x) => x.id)) {
        const hit = allLessons.find((r) => r.subject.id === sid && re.test(text.get(r)!));
        if (hit) hits[sid] = { id: hit.lesson.id, title: hit.lesson.title };
      }
      m[row.key] = hits;
    }
    return m;
  }, [all]);

  const s = q.trim().toLowerCase();
  const list = glossaryRows
    .map((r) => ({ ...r, meanings: r.meanings.filter((mm) => only === 'all' || mm.subjects.includes(only)) }))
    .filter((r) => r.meanings.length)
    .filter(
      (r) =>
        !s ||
        r.key.toLowerCase().includes(s) ||
        r.meanings.some((mm) => mm.entry.full.toLowerCase().includes(s) || mm.entry.desc.toLowerCase().includes(s)),
    );
  const letters = [...new Set(list.map((r) => r.key[0].toUpperCase()))];

  return (
    <div className="page">
      <div className="page-head">
        <h1>Glossary of abbreviations</h1>
        <p>
          Tech is an alphabet soup. Every abbreviation used in the courses is listed here with its full form, a one-line meaning and where you first
          meet it. A few mean different things in different subjects; those show each meaning.
        </p>
      </div>
      <div className="widget-row" style={{ marginBottom: 14 }}>
        <input
          className="filter"
          style={{ margin: 0 }}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Filter ${glossaryRows.length} terms…`}
          autoFocus
        />
        <div className="tabs" style={{ margin: 0 }}>
          {(['all', ...subjects.map((x) => x.id)] as ('all' | SubjectId)[]).map((k) => (
            <button key={k} className={'tab' + (only === k ? ' active' : '')} onClick={() => setOnly(k)}>
              {k === 'all' ? 'All subjects' : `${subjectById(k)!.icon} ${subjectById(k)!.short}`}
            </button>
          ))}
        </div>
      </div>
      {!q && (
        <div className="letters">
          {letters.map((l) => (
            <a
              key={l}
              href={`#letter-${l}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(`letter-${l}`)?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {l}
            </a>
          ))}
        </div>
      )}
      <div className="card sheet">
        <table className="tbl">
          <thead>
            <tr>
              <th>Abbr.</th>
              <th>Stands for</th>
              <th>Meaning</th>
              <th>First seen in</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r, i) => {
              const first = i === 0 || list[i - 1].key[0].toUpperCase() !== r.key[0].toUpperCase();
              const multi = r.meanings.length > 1;
              return r.meanings.map((mm, j) => (
                <tr key={r.key + j} id={first && j === 0 ? `letter-${r.key[0].toUpperCase()}` : undefined}>
                  <td>{j === 0 ? r.key : ''}</td>
                  <td style={{ fontWeight: 600 }}>
                    {multi && (
                      <span className="chip" style={{ marginRight: 6 }}>
                        {mm.subjects.map((x) => subjectById(x)!.short).join(' + ')}
                      </span>
                    )}
                    {mm.entry.full}
                  </td>
                  <td style={{ color: 'var(--ink-2)' }}>{mm.entry.desc}</td>
                  <td style={{ fontFamily: 'var(--font-sans)', fontWeight: 400, whiteSpace: 'normal' }}>
                    {mm.subjects.map((sid) => {
                      const h = firstUse[r.key]?.[sid];
                      return h ? (
                        <div key={sid}>
                          <span className="muted mono" style={{ fontSize: 11 }}>
                            {subjectById(sid)!.short}:
                          </span>{' '}
                          <Link to={sp(sid, `lesson/${h.id}/1`)}>{h.title}</Link>
                        </div>
                      ) : null;
                    })}
                  </td>
                </tr>
              ));
            })}
          </tbody>
        </table>
        {list.length === 0 && <p className="muted">No terms match “{q}”.</p>}
      </div>
    </div>
  );
}
