import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { CustomScene } from '../content/types';
import { COMPANY_SCHEMA_SQL, COMPANY_TABLES } from '../data/companyDb';
import { SQL_EXERCISES } from '../data/sqlExercises';
import { SchemaDiagram, tablesInSql } from './SchemaDiagram';

/* ══════════════════════ PGlite singleton ══════════════════════ */
/** The subset of the PGlite API we use (keeps this file typed without importing PGlite eagerly). */
export interface SqlDb {
  exec(query: string, options?: { rowMode?: 'array' | 'object' }): Promise<{ rows: unknown[]; fields: { name: string }[]; affectedRows?: number }[]>;
  close(): Promise<void>;
}

// Keep dates/timestamps/numerics as the exact text Postgres prints (no JS Date timezone surprises).
const keepText = (v: string) => v;
const TEXT_PARSERS = { 1082: keepText, 1114: keepText, 1184: keepText, 1083: keepText, 1700: keepText };

let dbPromise: Promise<SqlDb> | null = null;

/** Lazily boots one in-browser PostgreSQL (PGlite) and seeds the company DB. Shared by every playground. */
export function getDb(): Promise<SqlDb> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const { PGlite } = await import('@electric-sql/pglite');
      const db = new PGlite({ parsers: TEXT_PARSERS });
      await db.waitReady;
      await db.exec(COMPANY_SCHEMA_SQL);
      return db as unknown as SqlDb;
    })();
    dbPromise.catch(() => {
      dbPromise = null; // allow a retry after a failed boot
    });
  }
  return dbPromise;
}

/** Drops the database and recreates it from the seed (undoes any INSERT/UPDATE/DELETE experiments). */
export async function resetDb(): Promise<SqlDb> {
  const old = dbPromise;
  dbPromise = null;
  if (old) {
    try {
      await (await old).close();
    } catch {
      /* ignore */
    }
  }
  return getDb();
}

/* ══════════════════════ running queries ══════════════════════ */
export interface SqlResult {
  columns: string[];
  rows: (string | null)[][];
  /** true when the last statement returned a result set (SELECT / RETURNING) */
  hasRows: boolean;
  affected: number;
  statements: number;
  ms: number;
}

export function fmtValue(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'string') return v;
  if (v instanceof Date) return isNaN(v.getTime()) ? String(v) : v.toISOString().replace('T00:00:00.000Z', '');
  if (typeof v === 'object') {
    try {
      return JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x));
    } catch {
      return String(v);
    }
  }
  return String(v);
}

/** Runs one or more statements; returns the last result set (or the last statement's affected-row count). */
export async function runSql(db: SqlDb, sql: string): Promise<SqlResult> {
  const t0 = performance.now();
  const results = await db.exec(sql, { rowMode: 'array' });
  const ms = performance.now() - t0;
  let pick = -1;
  for (let i = results.length - 1; i >= 0; i--) {
    if (results[i].fields.length > 0) {
      pick = i;
      break;
    }
  }
  const last = results[results.length - 1];
  if (pick < 0) {
    return { columns: [], rows: [], hasRows: false, affected: last?.affectedRows ?? 0, statements: results.length, ms };
  }
  const r = results[pick];
  return {
    columns: r.fields.map((f) => f.name),
    rows: (r.rows as unknown[][]).map((row) => row.map(fmtValue)),
    hasRows: true,
    affected: r.affectedRows ?? 0,
    statements: results.length,
    ms,
  };
}

/** Runs read-only checks inside a transaction that is always rolled back. */
export async function runSqlRolledBack(db: SqlDb, sql: string): Promise<SqlResult> {
  await db.exec('BEGIN');
  try {
    return await runSql(db, sql);
  } finally {
    try {
      await db.exec('ROLLBACK');
    } catch {
      /* ignore */
    }
  }
}

const HINTS: [RegExp, string][] = [
  [/must appear in the GROUP BY clause or be used in an aggregate function/i, 'Every selected column must either be in GROUP BY or wrapped in an aggregate like COUNT/SUM/MAX.'],
  [/aggregate functions are not allowed in WHERE/i, 'WHERE runs before grouping. Filter on aggregates with HAVING instead.'],
  [/window functions are not allowed in (WHERE|HAVING|GROUP BY)/i, 'Window functions are computed in the SELECT phase. Compute it in a CTE or subquery, then filter outside.'],
  [/column "[^"]+" does not exist/i, 'Check the spelling and table alias (see the schema). A SELECT alias cannot be used in WHERE because WHERE runs first. Text values need single quotes, not double quotes.'],
  [/relation "[^"]+" does not exist/i, 'Unknown table. Tables: ' + COMPANY_TABLES.map((t) => t.name).join(', ') + '.'],
  [/is ambiguous/i, 'Two joined tables have a column with that name. Prefix it with the table alias, e.g. e.name.'],
  [/syntax error at or near/i, 'Look just before the quoted token: a missing comma, an extra comma before FROM, or an unclosed quote/parenthesis.'],
  [/missing FROM-clause entry/i, 'You used an alias that is not defined in FROM/JOIN.'],
  [/operator does not exist/i, 'The two sides have different types. Add a cast, e.g. value::int or value::text.'],
  [/invalid input syntax/i, 'A literal could not be converted to the column type (e.g. a malformed date: use \'2024-01-31\').'],
  [/division by zero/i, 'Guard the divisor with NULLIF(x, 0).'],
  [/violates foreign key constraint/i, 'The referenced row does not exist (or other rows still reference the one you are deleting).'],
  [/duplicate key value violates unique constraint/i, 'A row with that primary key / unique value already exists.'],
  [/violates (not-null|check) constraint/i, 'The value breaks a column rule (NOT NULL / CHECK) from the schema.'],
  [/subquery used as an expression|more than one row returned by a subquery/i, 'A scalar subquery must return exactly one row. Use IN / EXISTS or add an aggregate/LIMIT.'],
  [/current transaction is aborted/i, 'A previous statement failed inside a transaction. Run ROLLBACK (or reset the database).'],
];

export function errorHint(msg: string): string | null {
  for (const [re, h] of HINTS) if (re.test(msg)) return h;
  return null;
}

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/* ══════════════════════ result checker ══════════════════════ */
const NUMERIC = /^-?\d+(\.\d+)?$/;
/** Normalises a value for comparison: numbers compare by value (120000 = 120000.00), everything else as text. */
function norm(v: string | null): string {
  if (v === null) return '␀NULL';
  const s = v.trim();
  if (NUMERIC.test(s)) {
    const n = Math.round(Number(s) * 1e6) / 1e6;
    return String(n);
  }
  return s;
}
const rowKey = (r: (string | null)[]) => r.map(norm).join('␟');

export interface CheckResult {
  ok: boolean;
  summary: string;
}

export function compareResults(expected: SqlResult, got: SqlResult, ordered: boolean): CheckResult {
  if (!got.hasRows) return { ok: false, summary: 'Your SQL did not return a result set. Write a SELECT.' };
  if (expected.columns.length !== got.columns.length)
    return { ok: false, summary: `Expected ${expected.columns.length} column(s), got ${got.columns.length}.` };
  const e = expected.rows.map(rowKey);
  const g = got.rows.map(rowKey);
  if (e.length !== g.length) return { ok: false, summary: `Expected ${e.length} row(s), got ${g.length}.` };
  if (ordered) {
    const sameSet = [...e].sort().join('\n') === [...g].sort().join('\n');
    const bad = e.findIndex((k, i) => k !== g[i]);
    if (bad < 0) return { ok: true, summary: `${e.length} row(s) match, in the right order.` };
    if (sameSet) return { ok: false, summary: `The rows are right but the order is not (first difference at row ${bad + 1}). Check ORDER BY.` };
    return { ok: false, summary: `Row ${bad + 1} differs: expected (${expected.rows[bad].map((v) => v ?? 'NULL').join(', ')}).` };
  }
  const counts = new Map<string, number>();
  for (const k of e) counts.set(k, (counts.get(k) ?? 0) + 1);
  let extra = 0;
  for (const k of g) {
    const c = counts.get(k) ?? 0;
    if (c > 0) counts.set(k, c - 1);
    else extra++;
  }
  if (extra === 0) return { ok: true, summary: `${e.length} row(s) match.` };
  const missingIdx = e.findIndex((k) => (counts.get(k) ?? 0) > 0);
  const sample = missingIdx >= 0 ? ` e.g. missing (${expected.rows[missingIdx].map((v) => v ?? 'NULL').join(', ')})` : '';
  return { ok: false, summary: `Expected ${e.length} rows / got ${g.length}: ${extra} of your rows don't match the expected ones${sample}.` };
}

/* ══════════════════════ shared UI pieces ══════════════════════ */
const MAX_ROWS = 100;

function ResultTable({ res }: { res: SqlResult }) {
  if (!res.hasRows) {
    return (
      <div className="sqlpg-meta">
        ✓ {res.statements > 1 ? `${res.statements} statements ran` : 'Statement ran'} · {res.affected} row(s) affected · {res.ms.toFixed(1)} ms
      </div>
    );
  }
  const shown = res.rows.slice(0, MAX_ROWS);
  return (
    <>
      <div className="sqlpg-res">
        <table className="tbl sqlpg-tbl">
          <thead>
            <tr>
              {res.columns.map((c, i) => (
                <th key={i}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                {r.map((v, j) => (
                  <td key={j}>{v === null ? <span className="sqlpg-null">NULL</span> : v}</td>
                ))}
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={Math.max(1, res.columns.length)} className="muted">
                  (no rows)
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="sqlpg-meta">
        {res.rows.length} row{res.rows.length === 1 ? '' : 's'}
        {res.rows.length > MAX_ROWS ? ` (showing first ${MAX_ROWS})` : ''} · {res.ms.toFixed(1)} ms
      </div>
    </>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  const hint = errorHint(msg);
  return (
    <div className="sqlpg-err">
      <b>ERROR:</b> {msg}
      {hint && <div className="sqlpg-hint">💡 {hint}</div>}
    </div>
  );
}

function SchemaPanel({ used }: { used?: string[] }) {
  return (
    <>
      <details className="sqlpg-schema" open={!!used && used.length > 0}>
        <summary>Schema design (ER diagram){used && used.length > 0 ? ` · this query uses ${used.join(', ')}` : ''}</summary>
        <SchemaDiagram used={used} />
      </details>
      <TableList />
    </>
  );
}

function TableList() {
  return (
    <details className="sqlpg-schema">
      <summary>Schema · {COMPANY_TABLES.length} tables</summary>
      <table className="tbl">
        <tbody>
          {COMPANY_TABLES.map((t) => (
            <tr key={t.name}>
              <td>{t.name}</td>
              <td>
                <span className="mono">{t.cols}</span>
                <div className="muted" style={{ fontSize: 12 }}>
                  {t.note}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function useDbBoot() {
  const [ready, setReady] = useState(false);
  const [bootErr, setBootErr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getDb().then(
      () => alive && setReady(true),
      (e) => alive && setBootErr(errMsg(e)),
    );
    return () => {
      alive = false;
    };
  }, []);
  return { ready, bootErr };
}

const isRunKey = (e: KeyboardEvent) => e.key === 'Enter' && (e.ctrlKey || e.metaKey);

/** Tab inserts two spaces instead of leaving the editor. */
function handleTab(e: KeyboardEvent<HTMLTextAreaElement>, set: (v: string) => void) {
  if (e.key !== 'Tab' || e.shiftKey) return;
  e.preventDefault();
  const el = e.currentTarget;
  const { selectionStart: s, selectionEnd: t, value } = el;
  set(value.slice(0, s) + '  ' + value.slice(t));
  requestAnimationFrame(() => {
    el.selectionStart = el.selectionEnd = s + 2;
  });
}

/* ══════════════════════ SqlPlayground ══════════════════════ */
const DEFAULT_SQL = 'SELECT name, title, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 5;';

export function SqlPlayground({ scene }: { scene: CustomScene }) {
  const sceneSql = typeof scene.sql === 'string' ? scene.sql : DEFAULT_SQL;
  const autoRun = typeof scene.autoRun === 'boolean' ? scene.autoRun : true;
  const height = typeof scene.height === 'number' ? scene.height : 150;

  const goal = typeof scene.goal === 'string' ? scene.goal : '';
  const [text, setText] = useState(sceneSql);
  const [res, setRes] = useState<SqlResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const { ready, bootErr } = useDbBoot();
  const runId = useRef(0);

  // SQL of the lesson's earlier steps (passed by the lesson player). If a step needs a table, view or index
  // that an earlier step builds, and the learner jumped straight here, we replay those steps once, then retry.
  const history = useRef<string[]>([]);
  history.current = Array.isArray(scene.history) ? (scene.history as string[]).filter((s) => typeof s === 'string') : [];

  const run = useCallback(async (sql: string) => {
    const id = ++runId.current;
    setBusy(true);
    setFlash(null);
    try {
      const db = await getDb();
      let r: SqlResult;
      try {
        r = await runSql(db, sql);
      } catch (first) {
        const missing = /does not exist/i.test(errMsg(first));
        if (!missing || history.current.length === 0) throw first;
        for (const prev of history.current) {
          try {
            await runSql(db, prev);
          } catch {
            /* earlier steps may fail on purpose; keep going */
          }
        }
        r = await runSql(db, sql);
        if (id === runId.current) setFlash('This step builds on earlier steps, so they were run first to create what it needs.');
      }
      if (id !== runId.current) return;
      setRes(r);
      setErr(null);
    } catch (e) {
      if (id !== runId.current) return;
      setErr(errMsg(e));
      setRes(null);
    } finally {
      if (id === runId.current) setBusy(false);
    }
  }, []);

  // New scene SQL → replace the editor text and (optionally) run it. Depends on the string, not the object,
  // so re-renders never re-run queries.
  useEffect(() => {
    setText(sceneSql);
    setErr(null);
    setRes(null);
    if (autoRun) void run(sceneSql);
  }, [sceneSql, autoRun, run]);

  // "Load in editor" buttons elsewhere on the page (practice ladders) send their SQL here
  useEffect(() => {
    const on = (e: Event) => {
      const q = (e as CustomEvent<{ sql: string; run?: boolean }>).detail?.sql;
      if (typeof q !== 'string') return;
      setText(q);
      setErr(null);
      setRes(null);
      if ((e as CustomEvent<{ run?: boolean }>).detail?.run !== false) void run(q);
    };
    window.addEventListener('sql:load', on);
    return () => window.removeEventListener('sql:load', on);
  }, [run]);

  const used = useMemo(() => tablesInSql(text), [text]);

  const reset = async () => {
    setBusy(true);
    try {
      await resetDb();
      setFlash('Database reset to the original seed data.');
      setErr(null);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="widget sqlpg">
      {goal && (
        <div className="sqlpg-goal">
          <b>What we are going to find</b>
          <span>{goal}</span>
          {used.length > 0 && (
            <small>
              Tables used: {used.map((t) => (
                <code key={t}>{t}</code>
              ))}
            </small>
          )}
        </div>
      )}
      <textarea
        className="sqlpg-editor"
        style={{ height }}
        value={text}
        spellCheck={false}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (isRunKey(e)) {
            e.preventDefault();
            void run(text);
          } else handleTab(e, setText);
        }}
        aria-label="SQL editor"
      />
      <div className="widget-row" style={{ marginTop: 8 }}>
        <button className="btn primary" onClick={() => void run(text)} disabled={busy}>
          ▶ Run
        </button>
        <span className="muted mono" style={{ fontSize: 12 }}>
          Ctrl/⌘ + Enter
        </span>
        <button className="btn ghost" onClick={() => void reset()} disabled={busy} title="Recreate all tables from the seed data">
          ↺ Reset database
        </button>
        {text !== sceneSql && (
          <button className="btn ghost" onClick={() => setText(sceneSql)}>
            Restore example
          </button>
        )}
        <span className="chip t-data">PostgreSQL · PGlite</span>
      </div>
      <div style={{ marginTop: 10 }}>
        {bootErr ? (
          <ErrorBox msg={`Could not start PostgreSQL: ${bootErr}`} />
        ) : !ready ? (
          <div className="sqlpg-meta">Loading PostgreSQL…</div>
        ) : err ? (
          <ErrorBox msg={err} />
        ) : res ? (
          <ResultTable res={res} />
        ) : busy ? (
          <div className="sqlpg-meta">Running…</div>
        ) : (
          <div className="sqlpg-meta">Press Run to execute the query.</div>
        )}
        {flash && <div className="sqlpg-meta">{flash}</div>}
      </div>
      <SchemaPanel used={used} />
    </div>
  );
}

/* ══════════════════════ SqlExercises (Practice page) ══════════════════════ */
const SOLVED_KEY = 'pp:sqlsolved';

function loadSolved(): Set<string> {
  try {
    const raw = localStorage.getItem(SOLVED_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}
function saveSolved(s: Set<string>) {
  try {
    localStorage.setItem(SOLVED_KEY, JSON.stringify([...s]));
  } catch {
    /* ignore */
  }
}

type Verdict = { ok: boolean; summary: string } | null;
const LEVELS = ['All', 'Easy', 'Medium', 'Hard'] as const;
const LEVEL_CHIP: Record<string, string> = { Easy: 't-ok', Medium: 't-ctrl', Hard: 't-bad' };

export function SqlExercises() {
  const [idx, setIdx] = useState(0);
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('All');
  const [q, setQ] = useState('');
  const [solved, setSolved] = useState<Set<string>>(loadSolved);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [verdict, setVerdict] = useState<Verdict>(null);
  const [res, setRes] = useState<SqlResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSol, setShowSol] = useState(false);
  const [busy, setBusy] = useState(false);
  const { ready, bootErr } = useDbBoot();
  const runId = useRef(0);

  const ex = SQL_EXERCISES[idx];
  const starter = '-- Write your query here\nSELECT ';
  const text = drafts[ex.id] ?? starter;
  const setText = (v: string) => setDrafts((d) => ({ ...d, [ex.id]: v }));

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return SQL_EXERCISES.map((e, i) => ({ e, i })).filter(
      ({ e }) => (level === 'All' || e.level === level) && (!needle || (e.title + ' ' + e.prompt).toLowerCase().includes(needle)),
    );
  }, [level, q]);

  useEffect(() => {
    runId.current++;
    setVerdict(null);
    setRes(null);
    setErr(null);
    setShowHint(false);
    setShowSol(false);
    setBusy(false);
  }, [idx]);

  const check = async () => {
    const id = ++runId.current;
    setBusy(true);
    try {
      const db = await getDb();
      let got: SqlResult;
      try {
        got = await runSqlRolledBack(db, text);
      } catch (e) {
        if (id !== runId.current) return;
        setErr(errMsg(e));
        setRes(null);
        setVerdict({ ok: false, summary: 'Your query raised an error.' });
        return;
      }
      const expected = await runSqlRolledBack(db, ex.solution);
      if (id !== runId.current) return;
      const v = compareResults(expected, got, !!ex.ordered);
      setErr(null);
      setRes(got);
      setVerdict(v);
      if (v.ok && !solved.has(ex.id)) {
        const next = new Set(solved);
        next.add(ex.id);
        setSolved(next);
        saveSolved(next);
      }
    } catch (e) {
      if (id !== runId.current) return;
      setErr(errMsg(e));
      setVerdict(null);
    } finally {
      if (id === runId.current) setBusy(false);
    }
  };

  return (
    <div className="sqlex">
      <aside className="sqlex-list card">
        <div className="sqlex-progress mono">
          {solved.size} / {SQL_EXERCISES.length} solved
        </div>
        <input className="filter" placeholder="Filter exercises…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="sqlex-levels">
          {LEVELS.map((l) => (
            <button key={l} className={'btn' + (level === l ? ' primary' : '')} onClick={() => setLevel(l)}>
              {l}
            </button>
          ))}
        </div>
        <ol className="sqlex-items">
          {list.map(({ e, i }) => (
            <li key={e.id}>
              <button className={'sqlex-item' + (i === idx ? ' on' : '')} onClick={() => setIdx(i)}>
                <span className="sqlex-tick">{solved.has(e.id) ? '✓' : String(i + 1)}</span>
                <span className="sqlex-title">{e.title}</span>
                <span className={'chip ' + LEVEL_CHIP[e.level]}>{e.level}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="muted">No exercises match.</li>}
        </ol>
      </aside>

      <section className="sqlex-main card">
        <div className="widget-row" style={{ gap: 10 }}>
          <span className={'chip ' + LEVEL_CHIP[ex.level]}>{ex.level}</span>
          <h3 style={{ margin: 0 }}>
            {idx + 1}. {ex.title}
          </h3>
          {solved.has(ex.id) && <span className="chip t-ok">✓ solved</span>}
          {ex.ordered && <span className="chip">order matters</span>}
        </div>
        <p>{ex.prompt}</p>
        <textarea
          className="sqlpg-editor"
          style={{ height: 170 }}
          value={text}
          spellCheck={false}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (isRunKey(e)) {
              e.preventDefault();
              void check();
            } else handleTab(e, setText);
          }}
          aria-label="Your SQL"
        />
        <div className="widget-row" style={{ marginTop: 8, gap: 10 }}>
          <button className="btn primary" onClick={() => void check()} disabled={busy || !ready}>
            ▶ Run &amp; check
          </button>
          <button className="btn" onClick={() => setShowHint((v) => !v)}>
            {showHint ? 'Hide hint' : 'Hint'}
          </button>
          <button className="btn" onClick={() => setShowSol((v) => !v)}>
            {showSol ? 'Hide solution' : 'Show solution'}
          </button>
          <button className="btn ghost" onClick={() => setIdx((i) => (i + 1) % SQL_EXERCISES.length)}>
            Next →
          </button>
          <span className="muted mono" style={{ fontSize: 12 }}>
            Ctrl/⌘ + Enter
          </span>
        </div>
        {showHint && <div className="explain">💡 {ex.hint}</div>}
        {showSol && (
          <div>
            <pre className="codeblock" data-lang="sql">
              <code>{ex.solution}</code>
            </pre>
            <button className="btn ghost" onClick={() => setText(ex.solution)}>
              Copy into editor
            </button>
          </div>
        )}
        {bootErr && <ErrorBox msg={`Could not start PostgreSQL: ${bootErr}`} />}
        {!ready && !bootErr && <div className="sqlpg-meta">Loading PostgreSQL…</div>}
        {verdict && (
          <div className={'sqlex-verdict ' + (verdict.ok ? 'ok' : 'bad')}>
            {verdict.ok ? '✓ Correct!' : '✕ Not yet.'} <span>{verdict.summary}</span>
          </div>
        )}
        {err && <ErrorBox msg={err} />}
        {res && <ResultTable res={res} />}
        <SchemaPanel />
      </section>
    </div>
  );
}
