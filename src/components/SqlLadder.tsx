import { useEffect, useState } from 'react';
import type { SqlLadderItem } from '../content/types';
import { Inline } from '../engine/Rich';

let cache: SqlLadderItem[] | null = null;
function useLadders() {
  const [items, setItems] = useState<SqlLadderItem[] | null>(cache);
  useEffect(() => {
    if (cache) return;
    let live = true;
    import('../content/sql/ladders').then((m) => {
      cache = m.default;
      if (live) setItems(cache);
    });
    return () => {
      live = false;
    };
  }, []);
  return items;
}

const CHIP: Record<SqlLadderItem['level'], string> = { Easy: 't-ok', Medium: 't-ctrl', Hard: 't-bad' };

function Item({ it }: { it: SqlLadderItem }) {
  const [hint, setHint] = useState(false);
  const [sol, setSol] = useState(false);
  const load = (sql: string, run = true) => {
    window.dispatchEvent(new CustomEvent('sql:load', { detail: { sql, run } }));
    document.querySelector('.stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <div className="lad-item">
      <div className="lad-top">
        <span className={'chip ' + CHIP[it.level]}>{it.level}</span>
        <span className="lad-tables">
          {it.tables.map((t) => (
            <code key={t}>{t}</code>
          ))}
        </span>
      </div>
      <p className="lad-task">
        <b>The task:</b> <Inline text={it.task} />
      </p>
      <p className="lad-q">
        <b>What we find:</b> <Inline text={it.question} />
      </p>
      <div className="lad-actions">
        <button className="btn ghost" onClick={() => setHint((h) => !h)}>
          {hint ? 'Hide hint' : '💡 Hint'}
        </button>
        <button className="btn ghost" onClick={() => load('-- ' + it.question.replace(/\s+/g, ' ') + String.fromCharCode(10), false)}>
          ✎ Start in editor
        </button>
        <button className="btn ghost" onClick={() => setSol((s) => !s)}>
          {sol ? 'Hide solution' : '✅ Solution'}
        </button>
      </div>
      {hint && (
        <div className="iv-hint">
          <Inline text={it.hint} />
        </div>
      )}
      {sol && (
        <div className="lad-sol">
          <pre>{it.sql}</pre>
          <p className="muted" style={{ margin: '6px 0' }}>
            <Inline text={it.explain} />
          </p>
          <button className="btn primary" onClick={() => load(it.sql)}>
            ▶ Run this solution
          </button>
        </div>
      )}
    </div>
  );
}

/** Easy / Medium / Hard questions on the company database for the chapter being studied. */
export function SqlLadder({ chapterId }: { chapterId: string }) {
  const all = useLadders();
  const items = (all ?? []).filter((i) => i.chapter === chapterId);
  if (items.length === 0) return null;
  const order = { Easy: 0, Medium: 1, Hard: 2 };
  items.sort((a, b) => order[a.level] - order[b.level]);
  return (
    <div className="card ladder">
      <h3 style={{ fontSize: 18 }}>Practice ladder: try similar questions</h3>
      <p className="muted" style={{ margin: '4px 0 10px', fontSize: 14 }}>
        Same database, same ideas, three levels. Read the task, work out what we need to find, try it in the editor above, then peek at the hint or the solution.
      </p>
      {items.map((it) => (
        <Item key={it.id} it={it} />
      ))}
    </div>
  );
}
