import { useEffect, useId, useMemo, useState, type ReactElement } from 'react';
import type { CustomScene } from '../content/types';
import { useClock } from '../engine/clock';

const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const pick = <T extends string>(v: unknown, allowed: readonly T[], d: T): T =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : d;
const PCOL = ['req', 'data', 'ctrl', 'ok', 'res', 'bad'];
const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/** show a cell value: NULL for null, thousands separators for big numbers */
const show = (v: Val | undefined) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? (Math.abs(v) >= 10000 ? money(v) : String(v)) : v);
function frameAt<T>(frames: T[], t: number, step: number): [T, number] {
  const i = Math.max(0, Math.min(frames.length - 1, Math.floor(t / step)));
  return [frames[i], i];
}
/** naive word wrap for SVG text lines */
function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    if (line && (line + ' ' + w).length > max) {
      out.push(line);
      line = w;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) out.push(line);
  return out;
}
type Val = string | number | null;

/* ══════════════════════ 1. Logical execution order ══════════════════════ */
export type ExecPhase = 'FROM' | 'JOIN' | 'WHERE' | 'GROUP BY' | 'HAVING' | 'SELECT' | 'DISTINCT' | 'ORDER BY' | 'LIMIT';
export const EXEC_PHASES: ExecPhase[] = ['FROM', 'JOIN', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'DISTINCT', 'ORDER BY', 'LIMIT'];
export type ExecQuery = 'basic' | 'group' | 'having' | 'window' | 'distinct';
const EXEC_QUERY_KEYS: readonly ExecQuery[] = ['basic', 'group', 'having', 'window', 'distinct'];
type Rec = Record<string, Val | undefined>;
const gOf = (r: Rec) => (typeof r._g === 'number' ? r._g : undefined);
export interface ExecRow {
  cells: Val[];
  state: 'keep' | 'out' | 'cut';
  group?: number;
}
export interface ExecFrame {
  phase: ExecPhase;
  cols: string[];
  rows: ExecRow[];
  note: string;
  rowsIn: number;
  rowsOut: number;
  final?: string;
}
type ExecOp =
  | { phase: 'FROM' }
  | { phase: 'WHERE'; test: (r: Rec) => boolean; desc: string }
  | { phase: 'GROUP BY' }
  | { phase: 'HAVING'; aggCols: string[]; agg: (g: Rec[]) => Rec; test: (a: Rec) => boolean; desc: string }
  | { phase: 'SELECT'; cols: string[]; map: (r: Rec, i: number, all: Rec[]) => Rec; desc: string }
  | { phase: 'DISTINCT' }
  | { phase: 'ORDER BY'; cmp: (a: Rec, b: Rec) => number; desc: string }
  | { phase: 'LIMIT'; n: number };

/** subset of the company DB employees (emp_id, first name, dept_id, salary) */
const EXEC_EMPS: [number, string, number, number][] = [
  [4, 'Rohan', 1, 120000],
  [5, 'Priya', 1, 120000],
  [6, 'Karan', 1, 90000],
  [8, 'Arjun', 2, 110000],
  [9, 'Divya', 2, 65000],
  [10, 'Farhan', 2, 65000],
  [11, 'Neha', 3, 105000],
  [12, 'Imran', 3, 70000],
  [13, 'Lakshmi', 4, 115000],
  [14, 'Tarun', 4, 60000],
];
const n_ = (v: Val | undefined) => (typeof v === 'number' ? v : 0);
const EXEC_QUERIES: Record<ExecQuery, { sql: [ExecPhase, string][]; ops: ExecOp[] }> = {
  basic: {
    sql: [
      ['SELECT', 'SELECT name, salary'],
      ['FROM', 'FROM employees'],
      ['WHERE', 'WHERE dept_id = 1'],
      ['ORDER BY', 'ORDER BY salary DESC'],
      ['LIMIT', 'LIMIT 2'],
    ],
    ops: [
      { phase: 'FROM' },
      { phase: 'WHERE', test: (r) => r.dept_id === 1, desc: 'dept_id = 1' },
      { phase: 'SELECT', cols: ['name', 'salary'], map: (r) => ({ name: r.name, salary: r.salary }), desc: 'SELECT keeps only the columns name and salary.' },
      { phase: 'ORDER BY', cmp: (a, b) => n_(b.salary) - n_(a.salary), desc: 'salary DESC' },
      { phase: 'LIMIT', n: 2 },
    ],
  },
  group: {
    sql: [
      ['SELECT', 'SELECT dept_id, COUNT(*) AS n, AVG(salary)'],
      ['FROM', 'FROM employees'],
      ['WHERE', 'WHERE salary > 60000'],
      ['GROUP BY', 'GROUP BY dept_id'],
      ['HAVING', 'HAVING COUNT(*) >= 2'],
      ['ORDER BY', 'ORDER BY n DESC'],
      ['LIMIT', 'LIMIT 3'],
    ],
    ops: [
      { phase: 'FROM' },
      { phase: 'WHERE', test: (r) => n_(r.salary) > 60000, desc: 'salary > 60000' },
      { phase: 'GROUP BY' },
      {
        phase: 'HAVING',
        aggCols: ['dept_id', 'COUNT(*)', 'AVG(salary)'],
        agg: (g) => ({ dept_id: g[0].dept_id, 'COUNT(*)': g.length, 'AVG(salary)': g.reduce((a, r) => a + n_(r.salary), 0) / g.length }),
        test: (a) => n_(a['COUNT(*)']) >= 2,
        desc: 'COUNT(*) >= 2',
      },
      {
        phase: 'SELECT',
        cols: ['dept_id', 'n', 'avg'],
        map: (r) => ({ dept_id: r.dept_id, n: r['COUNT(*)'], avg: r['AVG(salary)'] }),
        desc: 'SELECT outputs one row per group and names COUNT(*) as n.',
      },
      { phase: 'ORDER BY', cmp: (a, b) => n_(b.n) - n_(a.n), desc: 'n DESC' },
      { phase: 'LIMIT', n: 3 },
    ],
  },
  having: {
    sql: [
      ['SELECT', 'SELECT dept_id, SUM(salary) AS total'],
      ['FROM', 'FROM employees'],
      ['GROUP BY', 'GROUP BY dept_id'],
      ['HAVING', 'HAVING SUM(salary) > 200000'],
      ['ORDER BY', 'ORDER BY total DESC'],
    ],
    ops: [
      { phase: 'FROM' },
      { phase: 'GROUP BY' },
      {
        phase: 'HAVING',
        aggCols: ['dept_id', 'SUM(salary)'],
        agg: (g) => ({ dept_id: g[0].dept_id, 'SUM(salary)': g.reduce((a, r) => a + n_(r.salary), 0) }),
        test: (a) => n_(a['SUM(salary)']) > 200000,
        desc: 'SUM(salary) > 200000',
      },
      { phase: 'SELECT', cols: ['dept_id', 'total'], map: (r) => ({ dept_id: r.dept_id, total: r['SUM(salary)'] }), desc: 'SELECT names the sum "total".' },
      { phase: 'ORDER BY', cmp: (a, b) => n_(b.total) - n_(a.total), desc: 'total DESC' },
    ],
  },
  window: {
    sql: [
      ['SELECT', 'SELECT name, dept_id, salary, RANK() OVER (ORDER BY salary DESC) AS rnk'],
      ['FROM', 'FROM employees'],
      ['WHERE', 'WHERE dept_id IN (1, 2)'],
      ['ORDER BY', 'ORDER BY rnk'],
      ['LIMIT', 'LIMIT 4'],
    ],
    ops: [
      { phase: 'FROM' },
      { phase: 'WHERE', test: (r) => r.dept_id === 1 || r.dept_id === 2, desc: 'dept_id IN (1, 2)' },
      {
        phase: 'SELECT',
        cols: ['name', 'dept_id', 'salary', 'rnk'],
        map: (r, _i, all) => ({ name: r.name, dept_id: r.dept_id, salary: r.salary, rnk: 1 + all.filter((x) => n_(x.salary) > n_(r.salary)).length }),
        desc: 'SELECT computes RANK() OVER (...) here, after WHERE, which is why you cannot filter on rnk in WHERE (use a subquery/CTE).',
      },
      { phase: 'ORDER BY', cmp: (a, b) => n_(a.rnk) - n_(b.rnk), desc: 'rnk' },
      { phase: 'LIMIT', n: 4 },
    ],
  },
  distinct: {
    sql: [
      ['SELECT', 'SELECT'],
      ['DISTINCT', 'DISTINCT'],
      ['SELECT', 'dept_id'],
      ['FROM', 'FROM employees'],
      ['WHERE', 'WHERE salary >= 100000'],
      ['ORDER BY', 'ORDER BY dept_id'],
    ],
    ops: [
      { phase: 'FROM' },
      { phase: 'WHERE', test: (r) => n_(r.salary) >= 100000, desc: 'salary >= 100000' },
      { phase: 'SELECT', cols: ['dept_id'], map: (r) => ({ dept_id: r.dept_id }), desc: 'SELECT keeps only dept_id, so duplicates appear.' },
      { phase: 'DISTINCT' },
      { phase: 'ORDER BY', cmp: (a, b) => n_(a.dept_id) - n_(b.dept_id), desc: 'dept_id' },
    ],
  },
};

export function execOrderTrace(query: ExecQuery, upTo = 99): ExecFrame[] {
  const def = EXEC_QUERIES[query] ?? EXEC_QUERIES.group;
  const ops = def.ops.slice(0, Math.max(1, upTo));
  let cols: string[] = [];
  let rows: Rec[] = [];
  let groups: Rec[][] | null = null;
  const frames: ExecFrame[] = [];
  const cellsOf = (r: Rec, cs = cols): Val[] => cs.map((c) => r[c] ?? null);
  let grouped = false;
  let sorted = false;
  for (const op of ops) {
    const rowsIn = groups ? groups.length : rows.length;
    const push = (f: Omit<ExecFrame, 'phase' | 'rowsIn' | 'rowsOut'>, out: number) => frames.push({ phase: op.phase, rowsIn, rowsOut: out, ...f });
    switch (op.phase) {
      case 'FROM': {
        cols = ['emp_id', 'name', 'dept_id', 'salary'];
        rows = EXEC_EMPS.map(([emp_id, name, dept_id, salary]) => ({ emp_id, name, dept_id, salary }));
        push({ cols, rows: rows.map((r) => ({ cells: cellsOf(r), state: 'keep' })), note: `FROM runs first: read all ${rows.length} rows of employees.` }, rows.length);
        break;
      }
      case 'WHERE': {
        const fr: ExecRow[] = rows.map((r) => ({ cells: cellsOf(r), state: op.test(r) ? 'keep' : 'out' }));
        rows = rows.filter(op.test);
        push(
          { cols, rows: fr, note: `WHERE ${op.desc} checks every row: ${rows.length} kept, ${rowsIn - rows.length} struck out. SELECT aliases don't exist yet at this point.` },
          rows.length,
        );
        break;
      }
      case 'GROUP BY': {
        grouped = true;
        const keys = [...new Set(rows.map((r) => r.dept_id))].sort((a, b) => n_(a) - n_(b));
        groups = keys.map((k) => rows.filter((r) => r.dept_id === k));
        const fr: ExecRow[] = groups.flatMap((g, gi) => g.map((r) => ({ cells: cellsOf(r), state: 'keep' as const, group: gi })));
        push({ cols, rows: fr, note: `GROUP BY dept_id sorts the ${rows.length} rows into ${groups.length} groups (one colour each); each group will become one output row.` }, groups.length);
        break;
      }
      case 'HAVING': {
        const gs = groups ?? [rows];
        const aggs: Rec[] = gs.map((g, i) => ({ ...op.agg(g), _g: i }));
        const ok = aggs.map(op.test);
        const dropped = aggs.filter((_, i) => !ok[i]);
        cols = op.aggCols;
        push(
          {
            cols,
            rows: aggs.map((a, i) => ({ cells: cellsOf(a), state: ok[i] ? 'keep' : 'out', group: i })),
            note: `HAVING ${op.desc} filters whole groups after aggregating: ${dropped.length ? `dept ${dropped.map((d) => show(d.dept_id)).join(', ')} dropped` : 'none dropped'}.`,
          },
          aggs.length - dropped.length,
        );
        rows = aggs.filter((_, i) => ok[i]);
        groups = null;
        break;
      }
      case 'SELECT': {
        const src = rows;
        rows = src.map((r, i) => ({ ...op.map(r, i, src), _g: gOf(r) }));
        cols = op.cols;
        push({ cols, rows: rows.map((r) => ({ cells: cellsOf(r), state: 'keep', group: gOf(r) })), note: op.desc }, rows.length);
        break;
      }
      case 'DISTINCT': {
        const seen = new Set<string>();
        const fr: ExecRow[] = rows.map((r) => {
          const k = JSON.stringify(cellsOf(r));
          const dup = seen.has(k);
          seen.add(k);
          return { cells: cellsOf(r), state: dup ? 'out' : 'keep' };
        });
        rows = rows.filter((_, i) => fr[i].state === 'keep');
        push({ cols, rows: fr, note: `DISTINCT removes ${rowsIn - rows.length} duplicate row(s), leaving ${rows.length}.` }, rows.length);
        break;
      }
      case 'ORDER BY': {
        sorted = true;
        rows = [...rows].sort(op.cmp);
        push({ cols, rows: rows.map((r) => ({ cells: cellsOf(r), state: 'keep', group: gOf(r) })), note: `ORDER BY ${op.desc} sorts the result. It runs after SELECT, so it CAN use aliases.` }, rows.length);
        break;
      }
      case 'LIMIT': {
        const fr: ExecRow[] = rows.map((r, i) => ({ cells: cellsOf(r), state: i < op.n ? 'keep' : 'cut', group: gOf(r) }));
        const cut = Math.max(0, rows.length - op.n);
        rows = rows.slice(0, op.n);
        push({ cols, rows: fr, note: `LIMIT ${op.n} keeps the first ${op.n} rows${cut ? ` and cuts ${cut}` : ` (only ${rows.length} rows, nothing to cut)`}. It runs last.` }, rows.length);
        break;
      }
    }
  }
  const last = frames[frames.length - 1];
  last.final = `Result: ${rows.length} row(s). Cost ≈ O(n) scan${grouped ? ' + O(n) hash GROUP BY' : ''}${sorted ? ' + O(k log k) sort' : ''}; memory O(groups or rows kept).`;
  return frames;
}
/** final result table of a query (for tests) */
export function execOrderResult(query: ExecQuery): Val[][] {
  const f = execOrderTrace(query);
  return f[f.length - 1].rows.filter((r) => r.state === 'keep').map((r) => r.cells);
}

export function SqlExecOrder({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [query, setQuery] = useState<ExecQuery>(pick(scene.query, EXEC_QUERY_KEYS, 'group'));
  useEffect(() => setQuery(pick(scene.query, EXEC_QUERY_KEYS, 'group')), [scene]);
  useEffect(() => clock.restart(), [query]); // eslint-disable-line react-hooks/exhaustive-deps
  const upTo = num(scene.upTo, 99);
  const frames = useMemo(() => execOrderTrace(query, upTo), [query, upTo]);
  const STEP = 1.4;
  const [f, idx] = frameAt(frames, clock.t, STEP);
  const done = idx === frames.length - 1 && clock.t >= frames.length * STEP;
  const present = new Set<ExecPhase>(EXEC_QUERIES[query].ops.map((o) => o.phase));
  const played = frames.slice(0, idx).map((x) => x.phase);
  // SQL text with clause highlight (manual wrap)
  const CW = 6.6;
  let x = 20;
  let line = 0;
  const segs = EXEC_QUERIES[query].sql.map(([ph, text]) => {
    const w = (text.length + 1) * CW;
    if (x + w > 785) {
      x = 20;
      line++;
    }
    const s = { ph, text, x, y: 20 + line * 18, w };
    x += w;
    return s;
  });
  const bw = (760 - 8 * 6) / 9;
  const nc = f.cols.length;
  const cw = Math.min(190, 760 / nc);
  const noteLines = wrap(f.note, 118);
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 392" role="img" aria-label="SQL logical execution order">
        {segs.map((s, i) => {
          const hot = s.ph === f.phase;
          return (
            <g key={i}>
              {hot && <rect x={s.x - 2} y={s.y - 13} width={s.w - 2} height={18} rx={4} fill="var(--accent-soft)" stroke="var(--accent)" />}
              <text x={s.x} y={s.y} fontSize={11} fontWeight={hot ? 700 : 400} fill={hot ? 'var(--accent)' : 'var(--ink-2)'}>
                {s.text}
              </text>
            </g>
          );
        })}
        {EXEC_PHASES.map((p, i) => {
          const has = present.has(p);
          const cur = p === f.phase;
          const was = played.includes(p);
          const bx = 20 + i * (bw + 6);
          return (
            <g key={p} opacity={has ? 1 : 0.35}>
              <rect
                x={bx}
                y={52}
                width={bw}
                height={40}
                rx={7}
                fill={cur ? 'var(--accent-soft)' : was ? 'var(--res-soft)' : 'var(--surface)'}
                stroke={cur ? 'var(--accent)' : was ? 'var(--res)' : 'var(--border-strong)'}
                strokeWidth={cur ? 2.2 : 1.2}
                strokeDasharray={has ? undefined : '3 3'}
              />
              <text x={bx + 6} y={64} fontSize={9} fill="var(--ink-3)">
                {i + 1}
              </text>
              <text x={bx + bw / 2} y={80} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={cur ? 'var(--accent)' : 'var(--ink)'}>
                {p}
              </text>
              {i < 8 && <path d={`M${bx + bw} 72 h6`} stroke="var(--border-strong)" strokeWidth={2} />}
            </g>
          );
        })}
        <text x={20} y={112} fontSize={11} fill="var(--ink-3)">
          SQL is written SELECT-first but runs FROM-first, which is why you can't use a SELECT alias in WHERE.
        </text>
        <text x={790} y={134} textAnchor="end" fontSize={11} fontWeight={700} fill="var(--ink-2)">
          rows: {f.rowsIn} → {f.rowsOut}
        </text>
        {f.cols.map((c, j) => (
          <text key={c} x={24 + j * cw} y={134} fontSize={11} fontWeight={700} fill="var(--ink-3)">
            {c}
          </text>
        ))}
        {f.rows.slice(0, 10).map((r, i) => {
          const y = 140 + i * 18;
          const tone = r.group !== undefined ? PCOL[r.group % PCOL.length] : null;
          const out = r.state !== 'keep';
          return (
            <g key={i} opacity={r.state === 'cut' ? 0.4 : 1}>
              <rect
                x={20}
                y={y}
                width={nc * cw}
                height={16}
                rx={3}
                fill={r.state === 'out' ? 'var(--bad-soft)' : tone ? `var(--${tone}-soft)` : 'var(--surface-2)'}
                stroke={tone && r.state === 'keep' ? `var(--${tone})` : 'none'}
                strokeWidth={0.8}
              />
              {r.cells.map((v, j) => (
                <text key={j} x={24 + j * cw} y={y + 12} fontSize={11} fill={out ? 'var(--ink-3)' : v === null ? 'var(--ink-3)' : 'var(--ink)'}>
                  {show(v)}
                </text>
              ))}
              {r.state === 'out' && <line x1={20} x2={20 + nc * cw} y1={y + 8} y2={y + 8} stroke="var(--bad)" strokeWidth={1.4} />}
              {r.state === 'cut' && i > 0 && f.rows[i - 1].state === 'keep' && (
                <line x1={14} x2={26 + nc * cw} y1={y - 1} y2={y - 1} stroke="var(--bad)" strokeWidth={1.6} strokeDasharray="5 3" />
              )}
            </g>
          );
        })}
        {noteLines.slice(0, 2).map((l, i) => (
          <text key={i} x={20} y={342 + i * 16} fontSize={12} fontWeight={600} fill="var(--ink)">
            {i === 0 ? `${f.phase}: ` : ''}
            {l}
          </text>
        ))}
        {done && f.final && (
          <text x={20} y={382} fontSize={12.5} fontWeight={700} fill="var(--ok)">
            ✓ {f.final}
          </text>
        )}
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {EXEC_QUERY_KEYS.map((q) => (
            <button key={q} className={'btn' + (query === q ? ' primary' : '')} onClick={() => setQuery(q)}>
              {q === 'basic' ? 'WHERE + ORDER' : q === 'group' ? 'GROUP BY' : q === 'having' ? 'HAVING' : q === 'window' ? 'Window fn' : 'DISTINCT'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 2. Joins ══════════════════════ */
export type JoinType = 'inner' | 'left' | 'right' | 'full' | 'cross' | 'self' | 'semi' | 'anti';
const JOIN_TYPES: readonly JoinType[] = ['inner', 'left', 'right', 'full', 'cross', 'self', 'semi', 'anti'];
export interface JoinFrame {
  active: { side: 'L' | 'R'; i: number } | null;
  links: [number, number][];
  rows: Val[][];
  note: string;
  total: number;
  final?: string;
}
export interface JoinTraceResult {
  leftTitle: string;
  rightTitle: string;
  leftCols: string[];
  rightCols: string[];
  left: Val[][];
  right: Val[][];
  cols: string[];
  sql: string;
  frames: JoinFrame[];
}
const J_EMPS: [string, number | null][] = [
  ['Rohan', 1],
  ['Divya', 2],
  ['Neha', 3],
  ['Tarun', 4],
  ['Zoya', null],
];
const J_DEPTS: [number, string][] = [
  [1, 'Engineering'],
  [2, 'Sales'],
  [3, 'Marketing'],
  [4, 'Finance'],
  [5, 'Research'],
];
/** for the self join: [emp_id, name, manager_id] */
const J_SELF: [number, string, number | null][] = [
  [1, 'Asha', null],
  [2, 'Vikram', 1],
  [4, 'Rohan', 2],
  [6, 'Karan', 4],
  [7, 'Sneha', 4],
];
const JOIN_SQL: Record<JoinType, string> = {
  inner: 'SELECT e.name, d.name FROM employees e JOIN departments d ON e.dept_id = d.dept_id',
  left: 'SELECT e.name, d.name FROM employees e LEFT JOIN departments d ON e.dept_id = d.dept_id',
  right: 'SELECT e.name, d.name FROM employees e RIGHT JOIN departments d ON e.dept_id = d.dept_id',
  full: 'SELECT e.name, d.name FROM employees e FULL OUTER JOIN departments d ON e.dept_id = d.dept_id',
  cross: 'SELECT e.name, d.name FROM employees e CROSS JOIN departments d',
  self: 'SELECT e.name, m.name AS manager FROM employees e LEFT JOIN employees m ON e.manager_id = m.emp_id',
  semi: 'SELECT d.name FROM departments d WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)',
  anti: 'SELECT d.name FROM departments d WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)',
};

export function joinTrace(type: JoinType): JoinTraceResult {
  const frames: JoinFrame[] = [];
  const rows: Val[][] = [];
  const allLinks: [number, number][] = [];
  let total = 0;
  const add = (active: JoinFrame['active'], links: [number, number][], note: string, newRows: Val[][], countOnly = false) => {
    if (!countOnly) rows.push(...newRows);
    total += newRows.length;
    allLinks.push(...links);
    frames.push({ active, links: [...links], rows: rows.slice(), note, total });
  };
  if (type === 'self') {
    const left = J_SELF.map(([, n, m]) => [n, m] as Val[]);
    const right = J_SELF.map(([id, n]) => [id, n] as Val[]);
    frames.push({ active: null, links: [], rows: [], note: 'One table, two aliases: e (the employee) and m (the manager). Match e.manager_id = m.emp_id.', total: 0 });
    J_SELF.forEach(([, name, mgr], i) => {
      const j = J_SELF.findIndex(([id]) => id === mgr);
      if (j < 0) add({ side: 'L', i }, [], `${name} has manager_id NULL (the CEO): no manager row matches, LEFT JOIN keeps her with NULL.`, [[name, null]]);
      else add({ side: 'L', i }, [[i, j]], `${name}.manager_id = ${mgr} matches m.emp_id ${mgr} (${J_SELF[j][1]}).`, [[name, J_SELF[j][1]]]);
    });
    const res: JoinTraceResult = {
      leftTitle: 'employees e',
      rightTitle: 'employees m',
      leftCols: ['name', 'manager_id'],
      rightCols: ['emp_id', 'name'],
      left,
      right,
      cols: ['e.name', 'manager'],
      sql: JOIN_SQL.self,
      frames,
    };
    frames[frames.length - 1].final = `Result: ${rows.length} rows. A self join is a normal join of a table with itself: hash join ≈ O(n) time, O(n) memory.`;
    return res;
  }
  const left = J_EMPS.map(([n, d]) => [n, d] as Val[]);
  const right = J_DEPTS.map(([d, n]) => [d, n] as Val[]);
  const matchesOfL = (i: number) => J_DEPTS.map((d, j) => (J_EMPS[i][1] !== null && d[0] === J_EMPS[i][1] ? j : -1)).filter((j) => j >= 0);
  const matchesOfR = (j: number) => J_EMPS.map((e, i) => (e[1] === J_DEPTS[j][0] ? i : -1)).filter((i) => i >= 0);
  let cols = ['e.name', 'd.name'];
  frames.push({ active: null, links: [], rows: [], note: 'Start: for each row on one side, look for rows on the other side where the ON condition is true.', total: 0 });
  if (type === 'inner' || type === 'left' || type === 'full') {
    J_EMPS.forEach(([name, dept], i) => {
      const m = matchesOfL(i);
      if (m.length) add({ side: 'L', i }, m.map((j) => [i, j] as [number, number]), `${name} (dept ${dept}) matches ${J_DEPTS[m[0]][1]} → 1 result row.`, m.map((j) => [name, J_DEPTS[j][1]]));
      else if (type === 'inner') add({ side: 'L', i }, [], `${name}'s dept_id is NULL, and NULL = anything is never true: no match, so INNER JOIN drops her.`, []);
      else add({ side: 'L', i }, [], `${name}'s dept_id is NULL: no match, but ${type === 'left' ? 'LEFT' : 'FULL'} JOIN keeps her and fills the department side with NULL.`, [[name, null]]);
    });
    if (type === 'full') {
      const un = J_DEPTS.map((_, j) => j).filter((j) => matchesOfR(j).length === 0);
      un.forEach((j) => add({ side: 'R', i: j }, [], `${J_DEPTS[j][1]} was never matched: FULL JOIN also keeps unmatched right rows, with NULL for the employee.`, [[null, J_DEPTS[j][1]]]));
    }
  } else if (type === 'right') {
    J_DEPTS.forEach(([, dname], j) => {
      const m = matchesOfR(j);
      if (m.length) add({ side: 'R', i: j }, m.map((i) => [i, j] as [number, number]), `${dname} matches ${m.map((i) => J_EMPS[i][0]).join(', ')}.`, m.map((i) => [J_EMPS[i][0], dname]));
      else add({ side: 'R', i: j }, [], `${dname} has no employees, but RIGHT JOIN keeps every right row: employee side = NULL.`, [[null, dname]]);
    });
    frames[frames.length - 1].note += ' (Zoya, with no department, is dropped.)';
  } else if (type === 'cross') {
    J_EMPS.forEach(([name], i) => {
      const links = J_DEPTS.map((_, j) => [i, j] as [number, number]);
      const newRows = J_DEPTS.map(([, d]) => [name, d] as Val[]);
      add({ side: 'L', i }, links, `${name} pairs with all 5 departments (no ON condition) → ${(i + 1) * 5} rows so far.`, newRows);
    });
  } else {
    // semi / anti: outer table is departments (right side here)
    cols = ['d.name'];
    J_DEPTS.forEach(([, dname], j) => {
      const m = matchesOfR(j);
      const has = m.length > 0;
      const links: [number, number][] = has ? [[m[0], j]] : [];
      if (type === 'semi')
        add({ side: 'R', i: j }, links, has ? `${dname}: EXISTS finds ${J_EMPS[m[0]][0]} and stops at the first match → keep ${dname} once (never duplicated).` : `${dname}: no employee → EXISTS is false, skip.`, has ? [[dname]] : []);
      else add({ side: 'R', i: j }, links, has ? `${dname}: an employee exists (${J_EMPS[m[0]][0]}) → NOT EXISTS is false, skip.` : `${dname}: no employee at all → NOT EXISTS is true, keep it.`, has ? [] : [[dname]]);
    });
  }
  const last = frames[frames.length - 1];
  last.final =
    type === 'cross'
      ? `Result: 5 × 5 = ${total} rows. A cross join is O(n × m) rows, so it explodes fast.`
      : `Result: ${total} row(s). Hash join ≈ O(n + m) time and O(smaller table) memory; a nested loop would be O(n × m).`;
  return {
    leftTitle: 'employees e',
    rightTitle: 'departments d',
    leftCols: ['name', 'dept_id'],
    rightCols: ['dept_id', 'name'],
    left,
    right,
    cols,
    sql: JOIN_SQL[type],
    frames,
  };
}

function Venn({ type }: { type: JoinType }) {
  const id = useId().replace(/:/g, '');
  const cx = 245;
  const cy = 44;
  const r = 14;
  const a = { cx: cx - 8, cy, r };
  const b = { cx: cx + 8, cy, r };
  const fill = 'var(--accent-soft)';
  const st = 'var(--accent)';
  if (type === 'cross')
    return (
      <g>
        {[0, 1, 2].map((i) => [0, 1, 2].map((j) => <rect key={i + '-' + j} x={cx - 15 + i * 10} y={cy - 15 + j * 10} width={8} height={8} rx={1.5} fill={fill} stroke={st} strokeWidth={0.8} />))}
      </g>
    );
  if (type === 'self')
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill={fill} stroke={st} />
        <path d={`M${cx + 10} ${cy - 12} a 10 10 0 1 1 4 14`} fill="none" stroke={st} strokeWidth={1.4} />
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={9} fill={st}>
          e↔m
        </text>
      </g>
    );
  const showA = type === 'left' || type === 'full';
  const showB = type === 'right' || type === 'full' || type === 'anti';
  const showAB = type !== 'anti';
  return (
    <g>
      <defs>
        <clipPath id={`va${id}`}>
          <circle {...a} />
        </clipPath>
      </defs>
      {showA && <circle {...a} fill={fill} />}
      {showB && <circle {...b} fill={fill} />}
      <circle {...b} clipPath={`url(#va${id})`} fill={showAB ? fill : 'var(--surface)'} />
      <circle {...a} fill="none" stroke={st} strokeWidth={1.2} />
      <circle {...b} fill="none" stroke={st} strokeWidth={1.2} />
    </g>
  );
}

export function JoinViz({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [type, setType] = useState<JoinType>(pick(scene.type, JOIN_TYPES, 'inner'));
  useEffect(() => setType(pick(scene.type, JOIN_TYPES, 'inner')), [scene]);
  useEffect(() => clock.restart(), [type]); // eslint-disable-line react-hooks/exhaustive-deps
  const tr = useMemo(() => joinTrace(type), [type]);
  const STEP = 1.2;
  const [f, idx] = frameAt(tr.frames, clock.t, STEP);
  const done = idx === tr.frames.length - 1 && clock.t >= tr.frames.length * STEP;
  const RH = 26;
  const ly = (i: number) => 64 + i * RH;
  const tableAt = (x: number, title: string, colsH: string[], data: Val[][], side: 'L' | 'R') => (
    <g>
      <text x={x} y={52} fontSize={11.5} fontWeight={700} fill="var(--ink)">
        {title}
      </text>
      {colsH.map((c, j) => (
        <text key={c} x={x + 6 + j * 85} y={ly(0) - 2} fontSize={9.5} fill="var(--ink-3)">
          {c}
        </text>
      ))}
      {data.map((row, i) => {
        const act = f.active?.side === side && f.active.i === i;
        const linked = f.links.some(([l, r]) => (side === 'L' ? l : r) === i);
        return (
          <g key={i}>
            <rect
              x={x}
              y={ly(i) + 2}
              width={170}
              height={RH - 4}
              rx={5}
              fill={act ? 'var(--accent-soft)' : linked ? 'var(--res-soft)' : 'var(--surface)'}
              stroke={act ? 'var(--accent)' : linked ? 'var(--res)' : 'var(--border)'}
              strokeWidth={act ? 2 : 1}
            />
            {row.map((v, j) => (
              <text key={j} x={x + 6 + j * 85} y={ly(i) + 17} fontSize={11} fill={v === null ? 'var(--ink-3)' : 'var(--ink)'}>
                {show(v)}
              </text>
            ))}
          </g>
        );
      })}
    </g>
  );
  const RX = 510;
  const resCw = 280 / tr.cols.length;
  const shown = f.rows.slice(0, 9);
  const noteLines = wrap(f.note, 118);
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 356" role="img" aria-label={`${type} join`}>
        <text x={20} y={20} fontSize={11} fill="var(--ink-2)">
          {tr.sql}
        </text>
        <Venn type={type} />
        {tableAt(20, tr.leftTitle, tr.leftCols, tr.left, 'L')}
        {tableAt(300, tr.rightTitle, tr.rightCols, tr.right, 'R')}
        {f.links.map(([l, r], k) => (
          <path
            key={k}
            d={`M190 ${ly(l) + 13} C 245 ${ly(l) + 13}, 245 ${ly(r) + 13}, 300 ${ly(r) + 13}`}
            fill="none"
            stroke={type === 'anti' ? 'var(--bad)' : 'var(--res)'}
            strokeWidth={1.8}
          />
        ))}
        <text x={RX} y={52} fontSize={11.5} fontWeight={700} fill="var(--ink)">
          result ({f.total} row{f.total === 1 ? '' : 's'})
        </text>
        {tr.cols.map((c, j) => (
          <text key={c} x={RX + 6 + j * resCw} y={ly(0) - 2} fontSize={9.5} fill="var(--ink-3)">
            {c}
          </text>
        ))}
        {shown.map((row, i) => (
          <g key={i}>
            <rect x={RX} y={64 + i * 22 + 2} width={280} height={19} rx={4} fill={i === f.rows.length - 1 && !done ? 'var(--accent-soft)' : 'var(--surface-2)'} />
            {row.map((v, j) => (
              <text key={j} x={RX + 6 + j * resCw} y={64 + i * 22 + 16} fontSize={11} fill={v === null ? 'var(--ink-3)' : 'var(--ink)'} fontStyle={v === null ? 'italic' : undefined}>
                {show(v)}
              </text>
            ))}
          </g>
        ))}
        {f.rows.length > 9 && (
          <text x={RX} y={64 + 9 * 22 + 16} fontSize={11} fill="var(--ink-3)">
            … +{f.rows.length - 9} more rows ({f.total} total)
          </text>
        )}
        {noteLines.slice(0, 2).map((l, i) => (
          <text key={i} x={20} y={304 + i * 16} fontSize={12} fontWeight={600} fill="var(--ink)">
            {l}
          </text>
        ))}
        {done && f.final && (
          <text x={20} y={344} fontSize={12.5} fontWeight={700} fill="var(--ok)">
            ✓ {f.final}
          </text>
        )}
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {JOIN_TYPES.map((t) => (
            <button key={t} className={'btn' + (type === t ? ' primary' : '')} onClick={() => setType(t)}>
              {t === 'semi' ? 'SEMI (EXISTS)' : t === 'anti' ? 'ANTI (NOT EXISTS)' : t.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 3. Indexes ══════════════════════ */
export type IndexMode = 'scan' | 'btree' | 'composite' | 'covering';
const INDEX_MODES: readonly IndexMode[] = ['scan', 'btree', 'composite', 'covering'];
export interface IdxFrame {
  pages: number;
  /** heap page being read (0-based) */
  page?: number;
  /** b-tree node id: root, i0..i2, l0..l8 */
  node?: string;
  /** composite index entry under the cursor */
  entry?: number;
  matched: number[];
  heapVisited: number[];
  found: boolean;
  note: string;
  final?: string;
}
const HEAP_PAGES = 16;
const ROWS_PER_PAGE = 4;
const heapPageOf = (id: number) => Math.floor((id - 1) / ROWS_PER_PAGE);
const LEAF_RANGES: [number, number][] = [
  [1, 7],
  [8, 14],
  [15, 21],
  [22, 28],
  [29, 35],
  [36, 42],
  [43, 49],
  [50, 56],
  [57, 64],
];
/** index on (dept_id, salary): sorted entries [dept_id, salary, name, emp_id]; NULLs last (Postgres default) */
const COMP_ENTRIES: [number | null, number, string, number][] = [
  [1, 90000, 'Karan', 6],
  [1, 95000, 'Sneha', 7],
  [1, 120000, 'Rohan', 4],
  [1, 120000, 'Priya', 5],
  [1, 180000, 'Vikram', 2],
  [2, 65000, 'Divya', 9],
  [2, 65000, 'Farhan', 10],
  [2, 110000, 'Arjun', 8],
  [2, 170000, 'Meera', 3],
  [3, 70000, 'Imran', 12],
  [3, 105000, 'Neha', 11],
  [4, 60000, 'Tarun', 14],
  [4, 115000, 'Lakshmi', 13],
  [null, 80000, 'Zoya', 15],
  [null, 250000, 'Asha', 1],
];

export function indexTrace(mode: IndexMode, key = 11, withPrefix = true): IdxFrame[] {
  const frames: IdxFrame[] = [];
  const base = { matched: [] as number[], heapVisited: [] as number[], found: false };
  if (mode === 'scan') {
    const kp = key >= 1 && key <= HEAP_PAGES * ROWS_PER_PAGE ? heapPageOf(key) : -1;
    for (let p = 0; p < HEAP_PAGES; p++) {
      frames.push({
        ...base,
        pages: p + 1,
        page: p,
        heapVisited: Array.from({ length: p + 1 }, (_, i) => i),
        found: kp >= 0 && p >= kp,
        note:
          p === kp
            ? `Page ${p + 1}: found emp_id = ${key}! But a Seq Scan doesn't know there's only one, so it keeps reading.`
            : `Read page ${p + 1} and check its ${ROWS_PER_PAGE} rows${kp >= 0 && p > kp ? ' (already found, still scanning)' : `: no emp_id = ${key}`}.`,
      });
    }
    frames[frames.length - 1].final = `Done: read all ${HEAP_PAGES} pages to find ${kp >= 0 ? '1 row' : 'nothing'}. Seq Scan = O(n) pages, O(1) memory.`;
    return frames;
  }
  if (mode === 'btree') {
    const leaf = key < 1 ? 0 : key > 64 ? 8 : LEAF_RANGES.findIndex(([a, b]) => key >= a && key <= b);
    const inner = Math.floor(leaf / 3);
    const found = key >= 1 && key <= 64;
    const child = key < 22 ? 1 : key < 43 ? 2 : 3;
    frames.push({ ...base, pages: 1, node: 'root', note: `Root page [22 | 43]: ${key} ${child === 1 ? '< 22' : child === 2 ? 'is in 22–42' : '≥ 43'} → go to child ${child}.` });
    const ik = [
      [8, 15],
      [29, 36],
      [50, 57],
    ][inner];
    const lc = leaf % 3;
    frames.push({ ...base, pages: 2, node: 'i' + inner, note: `Internal page [${ik[0]} | ${ik[1]}]: ${key} ${lc === 0 ? `< ${ik[0]}` : lc === 1 ? `is in ${ik[0]}–${ik[1] - 1}` : `≥ ${ik[1]}`} → go to leaf ${LEAF_RANGES[leaf].join('–')}.` });
    if (!found) {
      frames.push({ ...base, pages: 3, node: 'l' + leaf, note: `Leaf ${LEAF_RANGES[leaf].join('–')}: key ${key} is not there → no row, and no heap visit needed.` });
      frames[frames.length - 1].final = 'Done: 3 pages read to prove the row does not exist. B-tree lookup = O(log n).';
      return frames;
    }
    const hp = heapPageOf(key);
    frames.push({ ...base, pages: 3, node: 'l' + leaf, found: true, note: `Leaf page: found key ${key}; its pointer (TID) says heap page ${hp + 1}.` });
    frames.push({ ...base, pages: 4, node: 'l' + leaf, page: hp, heapVisited: [hp], found: true, note: `Heap page ${hp + 1}: fetch the full row. 4 pages instead of 16.` });
    frames[frames.length - 1].final = 'Done: 4 pages. B-tree lookup = O(log n): height 3 here, and even millions of rows need only ~3–4 levels.';
    return frames;
  }
  const isStart = (e: (typeof COMP_ENTRIES)[number]) => e[0] === 2 && e[1] > 60000;
  if (mode === 'composite' && !withPrefix) {
    const matched = COMP_ENTRIES.map((e, i) => (e[1] > 60000 ? i : -1)).filter((i) => i >= 0);
    frames.push({ ...base, pages: 0, matched, note: 'WHERE salary > 60000 alone: matching entries are scattered through every dept_id group, because the index is sorted by dept_id first.' });
    frames.push({ ...base, pages: 0, matched, note: 'There is no single range to jump to (leftmost-prefix rule), so the planner falls back to a Seq Scan.' });
    frames.push({
      ...base,
      pages: HEAP_PAGES,
      matched,
      heapVisited: Array.from({ length: HEAP_PAGES }, (_, i) => i),
      note: `Seq Scan reads all ${HEAP_PAGES} pages and filters salary > 60000 → ${matched.length} rows.`,
    });
    frames[frames.length - 1].final = `Done: ${matched.length} rows, ${HEAP_PAGES} pages, O(n). An index on (dept_id, salary) helps WHERE dept_id = … but not WHERE salary = … alone.`;
    return frames;
  }
  const covering = mode === 'covering';
  const start = COMP_ENTRIES.findIndex(covering ? (e) => e[0] === 2 : isStart);
  frames.push({ ...base, pages: 1, node: 'root', note: `Descend the (dept_id, salary) index from the root towards (2, ${covering ? 'any' : '> 60000'}).` });
  const matched: number[] = [];
  const heap: number[] = [];
  let pages = 2;
  for (let i = start; i < COMP_ENTRIES.length; i++) {
    const e = COMP_ENTRIES[i];
    if (e[0] !== 2) {
      frames.push({ ...base, pages, entry: i, matched: matched.slice(), heapVisited: heap.slice(), found: true, note: `Next entry is (${show(e[0])}, ${money(e[1])}): dept_id ≠ 2, and the index is sorted, so stop here.` });
      break;
    }
    matched.push(i);
    if (!covering) {
      heap.push(e[3] - 1);
      pages++;
    }
    frames.push({
      ...base,
      pages,
      entry: i,
      page: covering ? undefined : e[3] - 1,
      matched: matched.slice(),
      heapVisited: heap.slice(),
      found: true,
      note: covering
        ? `(2, ${money(e[1])}) ${e[2]}: dept_id and salary are right here in the index entry, so no heap visit.`
        : `(2, ${money(e[1])}) ${e[2]} matches → fetch the rest of the row from the heap (page ${e[3]}).`,
    });
  }
  frames[frames.length - 1].final = covering
    ? `Done: Index Only Scan, ${matched.length} rows with ${pages} pages and Heap Fetches: 0. Range scan = O(log n + k).`
    : `Done: ${matched.length} rows with ${pages} page reads (2 index + ${heap.length} heap). Range scan = O(log n + k).`;
  return frames;
}

const EXPLAIN: Record<string, [string, string]> = {
  scan: ['Seq Scan on employees  (cost=0.00..16.80 rows=1 width=40)', '  Filter: (emp_id = $KEY)'],
  btree: ['Index Scan using employees_pkey on employees  (cost=0.28..8.29 rows=1 width=40)', '  Index Cond: (emp_id = $KEY)'],
  composite: ['Index Scan using idx_emp_dept_salary on employees  (cost=0.14..8.22 rows=4 width=40)', '  Index Cond: ((dept_id = 2) AND (salary > 60000))'],
  composite_no: ['Seq Scan on employees  (cost=0.00..16.80 rows=14 width=40)', '  Filter: (salary > 60000)   -- index on (dept_id, salary) not usable'],
  covering: ['Index Only Scan using idx_emp_dept_salary on employees  (cost=0.14..4.20 rows=4 width=12)', '  Index Cond: (dept_id = 2)   Heap Fetches: 0'],
};
const INDEX_SQL: Record<string, string> = {
  scan: 'SELECT * FROM employees WHERE emp_id = $KEY;   -- no index',
  btree: 'SELECT * FROM employees WHERE emp_id = $KEY;   -- PRIMARY KEY b-tree',
  composite: 'CREATE INDEX idx_emp_dept_salary ON employees (dept_id, salary);  SELECT * … WHERE dept_id = 2 AND salary > 60000',
  composite_no: 'CREATE INDEX idx_emp_dept_salary ON employees (dept_id, salary);  SELECT * … WHERE salary > 60000',
  covering: 'SELECT dept_id, salary FROM employees WHERE dept_id = 2;   -- all columns live in the index',
};

export function IndexViz({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [mode, setMode] = useState<IndexMode>(pick(scene.mode, INDEX_MODES, 'scan'));
  const [key, setKey] = useState(num(scene.key, 11));
  const [prefix, setPrefix] = useState(true);
  useEffect(() => {
    setMode(pick(scene.mode, INDEX_MODES, 'scan'));
    setKey(num(scene.key, 11));
    setPrefix(true);
  }, [scene]);
  useEffect(() => clock.restart(), [mode, key, prefix]); // eslint-disable-line react-hooks/exhaustive-deps
  const frames = useMemo(() => indexTrace(mode, key, prefix), [mode, key, prefix]);
  const STEP = mode === 'scan' ? 0.7 : 1.1;
  const [f, idx] = frameAt(frames, clock.t, STEP);
  const done = idx === frames.length - 1 && clock.t >= frames.length * STEP;
  const ek = mode === 'composite' && !prefix ? 'composite_no' : mode;
  const [ex1, ex2] = EXPLAIN[ek];
  const sub = (s: string) => s.replace('$KEY', String(key));
  const bars: [string, number, string][] =
    mode === 'scan'
      ? [
          ['Seq Scan (this)', f.pages, 'bad'],
          ['B-tree lookup', 4, 'ok'],
        ]
      : mode === 'btree'
        ? [
            ['Index Scan (this)', f.pages, 'ok'],
            ['Seq Scan', HEAP_PAGES, 'bad'],
          ]
        : mode === 'composite'
          ? prefix
            ? [
                ['Index Scan (this)', f.pages, 'ok'],
                ['Seq Scan', HEAP_PAGES, 'bad'],
              ]
            : [
                ['Seq Scan (this)', f.pages, 'bad'],
                ['with dept_id = 2', 6, 'ok'],
              ]
          : [
              ['Index Only (this)', f.pages, 'ok'],
              ['Index Scan + heap', 6, 'ctrl'],
              ['Seq Scan', HEAP_PAGES, 'bad'],
            ];
  const noteLines = wrap(f.note, 118);
  const heapRow = (y: number) => (
    <g>
      <text x={20} y={y - 4} fontSize={10} fill="var(--ink-3)">
        heap (table) pages
      </text>
      {Array.from({ length: HEAP_PAGES }).map((_, p) => {
        const cur = f.page === p;
        const vis = f.heapVisited.includes(p);
        return (
          <g key={p}>
            <rect
              x={20 + p * 47.5}
              y={y}
              width={44}
              height={22}
              rx={4}
              fill={cur ? 'var(--accent-soft)' : vis ? 'var(--data-soft)' : 'var(--surface)'}
              stroke={cur ? 'var(--accent)' : vis ? 'var(--data)' : 'var(--border)'}
              strokeWidth={cur ? 2 : 1}
            />
            <text x={42 + p * 47.5} y={y + 15} textAnchor="middle" fontSize={9.5} fill="var(--ink-2)">
              p{p + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
  let body: ReactElement;
  if (mode === 'scan') {
    const pw = (760 - 7 * 8) / 8;
    body = (
      <g>
        {Array.from({ length: HEAP_PAGES }).map((_, p) => {
          const x = 20 + (p % 8) * (pw + 8);
          const y = 60 + Math.floor(p / 8) * 104;
          const cur = f.page === p;
          const vis = f.heapVisited.includes(p);
          return (
            <g key={p}>
              <rect x={x} y={y} width={pw} height={96} rx={7} fill={vis ? 'var(--surface-2)' : 'var(--surface)'} stroke={cur ? 'var(--accent)' : 'var(--border)'} strokeWidth={cur ? 2.4 : 1} />
              <text x={x + 6} y={y + 14} fontSize={10} fontWeight={700} fill={cur ? 'var(--accent)' : 'var(--ink-3)'}>
                page {p + 1}
              </text>
              {Array.from({ length: ROWS_PER_PAGE }).map((__, r) => {
                const id = p * ROWS_PER_PAGE + r + 1;
                const hit = id === key && vis;
                return (
                  <g key={r}>
                    <rect x={x + 5} y={y + 20 + r * 18} width={pw - 10} height={15} rx={3} fill={hit ? 'var(--ok-soft)' : 'transparent'} stroke={hit ? 'var(--ok)' : 'none'} />
                    <text x={x + 10} y={y + 31 + r * 18} fontSize={10} fill={hit ? 'var(--ok)' : vis ? 'var(--ink-2)' : 'var(--ink-3)'} fontWeight={hit ? 700 : 400}>
                      emp_id {id}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </g>
    );
  } else if (mode === 'btree') {
    const leafX = (i: number) => 20 + i * 86;
    const inX = [140, 400, 660];
    const nodeOn = (id: string) => frames.slice(0, idx + 1).some((x) => x.node === id);
    const ikeys = ['8 | 15', '29 | 36', '50 | 57'];
    body = (
      <g>
        <rect x={340} y={58} width={120} height={30} rx={6} fill={nodeOn('root') ? 'var(--accent-soft)' : 'var(--surface)'} stroke={nodeOn('root') ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={1.6} />
        <text x={400} y={78} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="var(--ink)">
          root: 22 | 43
        </text>
        {inX.map((cx, k) => {
          const on = nodeOn('i' + k);
          return (
            <g key={k}>
              <line x1={400} y1={88} x2={cx} y2={118} stroke={on ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={on ? 2.4 : 1.2} />
              <rect x={cx - 55} y={118} width={110} height={28} rx={6} fill={on ? 'var(--accent-soft)' : 'var(--surface)'} stroke={on ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={1.4} />
              <text x={cx} y={137} textAnchor="middle" fontSize={11} fill="var(--ink)">
                {ikeys[k]}
              </text>
            </g>
          );
        })}
        {LEAF_RANGES.map(([a, b], i) => {
          const on = nodeOn('l' + i);
          const cx = leafX(i) + 39;
          return (
            <g key={i}>
              <line x1={inX[Math.floor(i / 3)]} y1={146} x2={cx} y2={176} stroke={on ? 'var(--accent)' : 'var(--border)'} strokeWidth={on ? 2.4 : 1} />
              <rect x={leafX(i)} y={176} width={78} height={28} rx={5} fill={on ? (f.found ? 'var(--ok-soft)' : 'var(--accent-soft)') : 'var(--surface)'} stroke={on ? (f.found ? 'var(--ok)' : 'var(--accent)') : 'var(--border)'} strokeWidth={1.3} />
              <text x={cx} y={194} textAnchor="middle" fontSize={10.5} fill="var(--ink)">
                {a}–{b}
              </text>
            </g>
          );
        })}
        {f.page !== undefined && <line x1={leafX(Math.max(0, LEAF_RANGES.findIndex(([a, b]) => key >= a && key <= b))) + 39} y1={204} x2={42 + f.page * 47.5} y2={236} stroke="var(--data)" strokeWidth={2} strokeDasharray="4 3" />}
        <text x={790} y={70} textAnchor="end" fontSize={10.5} fill="var(--ink-3)">
          level 1 · root
        </text>
        <text x={790} y={112} textAnchor="end" fontSize={10.5} fill="var(--ink-3)">
          level 2 · internal
        </text>
        {heapRow(236)}
      </g>
    );
  } else {
    const ew = 48;
    const ex = (i: number) => 20 + i * (ew + 2);
    body = (
      <g>
        <rect x={290} y={58} width={220} height={30} rx={6} fill={f.node === 'root' || f.entry !== undefined ? 'var(--accent-soft)' : 'var(--surface)'} stroke="var(--accent)" strokeWidth={1.4} />
        <text x={400} y={78} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--ink)">
          index (dept_id, salary)
        </text>
        <text x={20} y={118} fontSize={10} fill="var(--ink-3)">
          leaf entries, sorted by dept_id, then salary (NULLs last)
        </text>
        {COMP_ENTRIES.map((e, i) => {
          const tone = e[0] === null ? null : PCOL[(e[0] - 1) % PCOL.length];
          const cur = f.entry === i;
          const hit = f.matched.includes(i);
          return (
            <g key={i}>
              <rect
                x={ex(i)}
                y={124}
                width={ew}
                height={44}
                rx={4}
                fill={hit ? 'var(--ok-soft)' : tone ? `var(--${tone}-soft)` : 'var(--surface-2)'}
                stroke={cur ? 'var(--accent)' : hit ? 'var(--ok)' : 'var(--border)'}
                strokeWidth={cur ? 2.4 : 1}
              />
              <text x={ex(i) + ew / 2} y={140} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="var(--ink)">
                {e[0] === null ? 'NULL' : e[0]}, {Math.round(e[1] / 1000)}k
              </text>
              <text x={ex(i) + ew / 2} y={158} textAnchor="middle" fontSize={9} fill="var(--ink-2)">
                {e[2]}
              </text>
            </g>
          );
        })}
        {f.node === 'root' && <path d={`M400 88 L ${ex(COMP_ENTRIES.findIndex((e) => e[0] === 2)) + ew / 2} 124`} stroke="var(--accent)" strokeWidth={2} fill="none" />}
        {mode === 'covering' ? (
          <text x={20} y={200} fontSize={11.5} fontWeight={700} fill="var(--ok)">
            Index Only Scan: no arrows to the heap, the answer comes straight from the index (Heap Fetches: 0).
          </text>
        ) : (
          heapRow(206)
        )}
        <text x={20} y={252} fontSize={11} fill="var(--ink-2)">
          rows matched: {f.matched.length} {f.matched.length ? '· ' + f.matched.map((i) => COMP_ENTRIES[i][2]).slice(0, 14).join(', ') : ''}
        </text>
      </g>
    );
  }
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 384" role="img" aria-label="Index lookup">
        <text x={20} y={16} fontSize={10.5} fill="var(--ink-3)">
          {sub(INDEX_SQL[ek])}
        </text>
        <text x={20} y={32} fontSize={10.5} fontWeight={700} fill="var(--ctrl)">
          {sub(ex1)}
        </text>
        <text x={20} y={46} fontSize={10.5} fill="var(--ctrl)">
          {sub(ex2)}
        </text>
        {body}
        <text x={20} y={274} fontSize={11} fontWeight={700} fill="var(--ink)">
          pages read
        </text>
        {bars.map(([label, v, tone], i) => (
          <g key={label}>
            <text x={20} y={292 + i * 16} fontSize={10.5} fill="var(--ink-2)">
              {label}
            </text>
            <rect x={160} y={282 + i * 16} width={400} height={12} rx={3} fill="var(--surface-2)" />
            <rect x={160} y={282 + i * 16} width={(Math.min(v, HEAP_PAGES) / HEAP_PAGES) * 400} height={12} rx={3} fill={`var(--${tone})`} />
            <text x={568} y={292 + i * 16} fontSize={10.5} fontWeight={700} fill={`var(--${tone})`}>
              {v}
            </text>
          </g>
        ))}
        {noteLines.slice(0, 2).map((l, i) => (
          <text key={i} x={20} y={346 + i * 15} fontSize={12} fontWeight={600} fill="var(--ink)">
            {l}
          </text>
        ))}
        {done && f.final && (
          <text x={20} y={378} fontSize={12} fontWeight={700} fill="var(--ok)">
            ✓ {f.final}
          </text>
        )}
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {INDEX_MODES.map((m) => (
            <button key={m} className={'btn' + (mode === m ? ' primary' : '')} onClick={() => setMode(m)}>
              {m === 'scan' ? 'Seq Scan' : m === 'btree' ? 'B-tree' : m === 'composite' ? 'Composite' : 'Covering'}
            </button>
          ))}
          {(mode === 'scan' || mode === 'btree') && (
            <label className="toggle">
              emp_id ={' '}
              <input className="ipin" style={{ width: 90 }} type="number" min={1} max={64} value={key} onChange={(e) => setKey(Math.round(+e.target.value) || 1)} />
            </label>
          )}
          {mode === 'composite' && (
            <label className="toggle">
              <input type="checkbox" checked={!prefix} onChange={(e) => setPrefix(!e.target.checked)} /> Drop dept_id from WHERE (salary only)
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 4. Window functions ══════════════════════ */
export type WinFn = 'row_number' | 'rank' | 'dense_rank' | 'sum' | 'avg' | 'lag' | 'lead' | 'ntile';
const WIN_FNS: readonly WinFn[] = ['row_number', 'rank', 'dense_rank', 'sum', 'avg', 'lag', 'lead', 'ntile'];
export interface WinRow {
  name: string;
  dept: number;
  salary: number;
  id: number;
  part: number;
  pos: number;
  rn: number;
  rk: number;
  dr: number;
}
export interface WinFrame {
  cur: number;
  shown: number;
  frameStart?: number;
  src?: number | null;
  note: string;
  final?: string;
}
const WIN_EMPS: [string, number, number, number][] = [
  ['Rohan', 1, 120000, 4],
  ['Priya', 1, 120000, 5],
  ['Sneha', 1, 95000, 7],
  ['Karan', 1, 90000, 6],
  ['Arjun', 2, 110000, 8],
  ['Divya', 2, 65000, 9],
  ['Farhan', 2, 65000, 10],
  ['Neha', 3, 105000, 11],
  ['Imran', 3, 70000, 12],
];
const WIN_CALL: Record<WinFn, [string, string]> = {
  row_number: ['ROW_NUMBER()', 'rn'],
  rank: ['RANK()', 'rnk'],
  dense_rank: ['DENSE_RANK()', 'drnk'],
  sum: ['SUM(salary)', 'running_total'],
  avg: ['AVG(salary)', 'running_avg'],
  lag: ['LAG(salary)', 'prev_salary'],
  lead: ['LEAD(salary)', 'next_salary'],
  ntile: ['NTILE(3)', 'bucket'],
};

export function windowTrace(fn: WinFn, partition: boolean): { rows: WinRow[]; values: (number | null)[]; frames: WinFrame[] } {
  const sorted = WIN_EMPS.map(([name, dept, salary, id]) => ({ name, dept, salary, id })).sort((a, b) => (partition ? a.dept - b.dept : 0) || b.salary - a.salary || a.id - b.id);
  const partKey = (r: { dept: number }) => (partition ? r.dept : 0);
  const parts = [...new Set(sorted.map(partKey))];
  const rows: WinRow[] = sorted.map((r, i) => {
    const same = sorted.filter((x) => partKey(x) === partKey(r));
    const pos = same.indexOf(sorted[i]);
    return {
      ...r,
      part: parts.indexOf(partKey(r)),
      pos,
      rn: pos + 1,
      rk: 1 + same.filter((x) => x.salary > r.salary).length,
      dr: 1 + new Set(same.filter((x) => x.salary > r.salary).map((x) => x.salary)).size,
    };
  });
  const partRows = (i: number) => rows.filter((x) => x.part === rows[i].part);
  const startOf = (i: number) => i - rows[i].pos;
  const values: (number | null)[] = rows.map((r, i) => {
    const pr = partRows(i);
    switch (fn) {
      case 'row_number':
        return r.rn;
      case 'rank':
        return r.rk;
      case 'dense_rank':
        return r.dr;
      case 'sum':
      case 'avg': {
        const s = pr.slice(0, r.pos + 1).reduce((a, x) => a + x.salary, 0);
        return fn === 'sum' ? s : Math.round(s / (r.pos + 1));
      }
      case 'lag':
        return r.pos > 0 ? pr[r.pos - 1].salary : null;
      case 'lead':
        return r.pos < pr.length - 1 ? pr[r.pos + 1].salary : null;
      case 'ntile': {
        const n = pr.length;
        const k = 3;
        const q = Math.floor(n / k);
        const rem = n % k;
        let acc = 0;
        for (let b = 0; b < k; b++) {
          acc += q + (b < rem ? 1 : 0);
          if (r.pos < acc) return b + 1;
        }
        return k;
      }
    }
    return null;
  });
  const frames: WinFrame[] = rows.map((r, i) => {
    const v = values[i];
    const prev = r.pos > 0 ? rows[i - 1] : null;
    const tie = prev && prev.salary === r.salary;
    const newPart = partition && r.pos === 0 ? `New partition (dept ${r.dept}): numbering and totals restart. ` : '';
    let note = '';
    let src: number | null | undefined;
    switch (fn) {
      case 'row_number':
        note = `${r.name}: ROW_NUMBER = ${v}. It always counts 1, 2, 3…${tie ? ` even on a tie with ${prev!.name} (the tie is broken arbitrarily).` : '.'}`;
        break;
      case 'rank':
        note = tie
          ? `${r.name} ties with ${prev!.name} at ${money(r.salary)}, so both get rank ${v}.`
          : `${r.name}: rank ${v} = 1 + number of rows with a higher salary${prev && prev.rk !== r.rk - 1 ? '. RANK skipped a number after the tie!' : '.'}`;
        break;
      case 'dense_rank':
        note = tie ? `${r.name} ties with ${prev!.name}: same dense rank ${v}.` : `${r.name}: dense rank ${v}. DENSE_RANK never leaves gaps after ties.`;
        break;
      case 'sum':
        note = `Running total: ${r.pos === 0 ? '' : money(values[i - 1] ?? 0) + ' + '}${money(r.salary)} = ${money(v ?? 0)} (frame: first row of the partition … current row).`;
        break;
      case 'avg':
        note = `Running average of the ${r.pos + 1} row(s) in the frame = ${money(v ?? 0)}.`;
        break;
      case 'lag':
        src = r.pos > 0 ? i - 1 : null;
        note = r.pos > 0 ? `LAG(salary) looks one row back: ${rows[i - 1].name}'s ${money(v ?? 0)}.` : `${r.name} is the first row${partition ? ' of the partition' : ''}: no previous row, so LAG gives NULL.`;
        break;
      case 'lead':
        src = v !== null ? i + 1 : null;
        note = v !== null ? `LEAD(salary) looks one row ahead: ${rows[i + 1].name}'s ${money(v)}.` : `${r.name} is the last row${partition ? ' of the partition' : ''}: no next row, so LEAD gives NULL.`;
        break;
      case 'ntile':
        note = `NTILE(3) splits the ${partRows(i).length} rows${partition ? ' of this partition' : ''} into 3 buckets as evenly as possible → bucket ${v}.`;
        break;
    }
    return { cur: i, shown: i + 1, frameStart: fn === 'sum' || fn === 'avg' ? startOf(i) : undefined, src, note: newPart + note };
  });
  frames.push({
    cur: -1,
    shown: rows.length,
    note: 'All rows filled. Unlike GROUP BY, a window function keeps every row and just adds a column.',
    final: 'Cost: O(n log n) to sort by the PARTITION BY / ORDER BY keys, then one O(n) pass; O(n) memory.',
  });
  return { rows, values, frames };
}

export function WindowViz({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [fn, setFn] = useState<WinFn>(pick(scene.fn, WIN_FNS, 'rank'));
  const [partition, setPartition] = useState(bool(scene.partition, false));
  useEffect(() => {
    setFn(pick(scene.fn, WIN_FNS, 'rank'));
    setPartition(bool(scene.partition, false));
  }, [scene]);
  useEffect(() => clock.restart(), [fn, partition]); // eslint-disable-line react-hooks/exhaustive-deps
  const tr = useMemo(() => windowTrace(fn, partition), [fn, partition]);
  const STEP = 0.9;
  const [f, idx] = frameAt(tr.frames, clock.t, STEP);
  const done = idx === tr.frames.length - 1 && clock.t >= tr.frames.length * STEP;
  const [call, alias] = WIN_CALL[fn];
  const frameClause = fn === 'sum' || fn === 'avg' ? ' ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW' : '';
  const sql = [`SELECT name, dept_id, salary, ${call} OVER (`, `    ${partition ? 'PARTITION BY dept_id ' : ''}ORDER BY salary DESC${frameClause}) AS ${alias}`, 'FROM employees;'];
  const ranking = fn === 'row_number' || fn === 'rank' || fn === 'dense_rank';
  const RH = 24;
  const ry = (i: number) => 78 + i * RH;
  const X = { dept: 60, name: 130, sal: 250, val: 380, rn: 530, rk: 610, dr: 690 };
  const isMoney = fn === 'sum' || fn === 'avg' || fn === 'lag' || fn === 'lead';
  const noteLines = wrap(f.note, 118);
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 372" role="img" aria-label="Window function">
        {sql.map((l, i) => (
          <text key={i} x={20} y={16 + i * 14} fontSize={11} fill={i === 0 || i === 1 ? 'var(--ink)' : 'var(--ink-2)'} fontWeight={i === 1 ? 700 : 400}>
            {l}
          </text>
        ))}
        {[
          ['dept_id', X.dept],
          ['name', X.name],
          ['salary', X.sal],
          [alias, X.val],
        ].map(([h, x]) => (
          <text key={h} x={x} y={70} fontSize={10.5} fontWeight={700} fill={h === alias ? 'var(--accent)' : 'var(--ink-3)'}>
            {h}
          </text>
        ))}
        {ranking &&
          [
            ['ROW_NUMBER', X.rn, 'row_number'],
            ['RANK', X.rk, 'rank'],
            ['DENSE_RANK', X.dr, 'dense_rank'],
          ].map(([h, x, k]) => (
            <text key={h} x={x as number} y={70} fontSize={9.5} fontWeight={700} fill={k === fn ? 'var(--accent)' : 'var(--ink-3)'}>
              {h}
            </text>
          ))}
        {tr.rows.map((r, i) => {
          const tone = partition ? PCOL[r.part % PCOL.length] : null;
          const cur = f.cur === i;
          const inFrame = f.frameStart !== undefined && i >= f.frameStart && i <= f.cur;
          const tieWithNeighbour = tr.rows.some((x, j) => j !== i && x.part === r.part && x.salary === r.salary);
          const v = tr.values[i];
          const vis = i < f.shown;
          return (
            <g key={r.id}>
              <rect
                x={50}
                y={ry(i) + 2}
                width={710}
                height={RH - 4}
                rx={4}
                fill={cur ? 'var(--accent-soft)' : inFrame ? 'var(--data-soft)' : tone ? `var(--${tone}-soft)` : 'var(--surface-2)'}
                stroke={cur ? 'var(--accent)' : tone ? `var(--${tone})` : 'none'}
                strokeWidth={cur ? 1.8 : 0.6}
              />
              <text x={X.dept} y={ry(i) + 16} fontSize={11} fill="var(--ink-2)">
                {r.dept}
              </text>
              <text x={X.name} y={ry(i) + 16} fontSize={11} fill="var(--ink)">
                {r.name}
              </text>
              <text x={X.sal} y={ry(i) + 16} fontSize={11} fill={tieWithNeighbour ? 'var(--bad)' : 'var(--ink)'} fontWeight={tieWithNeighbour ? 700 : 400}>
                {money(r.salary)}
                {tieWithNeighbour ? ' (tie)' : ''}
              </text>
              {vis && (
                <text x={X.val} y={ry(i) + 16} fontSize={12} fontWeight={700} fill={v === null ? 'var(--ink-3)' : 'var(--accent)'}>
                  {v === null ? 'NULL' : isMoney ? money(v) : v}
                </text>
              )}
              {ranking && vis && (
                <>
                  <text x={X.rn + 20} y={ry(i) + 16} fontSize={11} fill={fn === 'row_number' ? 'var(--accent)' : 'var(--ink-3)'}>
                    {r.rn}
                  </text>
                  <text x={X.rk + 10} y={ry(i) + 16} fontSize={11} fill={fn === 'rank' ? 'var(--accent)' : 'var(--ink-3)'}>
                    {r.rk}
                  </text>
                  <text x={X.dr + 20} y={ry(i) + 16} fontSize={11} fill={fn === 'dense_rank' ? 'var(--accent)' : 'var(--ink-3)'}>
                    {r.dr}
                  </text>
                </>
              )}
            </g>
          );
        })}
        {f.frameStart !== undefined && f.cur >= 0 && (
          <g>
            <path d={`M44 ${ry(f.frameStart) + 3} h-8 V ${ry(f.cur) + RH - 3} h8`} fill="none" stroke="var(--data)" strokeWidth={2.2} />
            <text x={30} y={(ry(f.frameStart) + ry(f.cur) + RH) / 2 + 4} textAnchor="end" fontSize={9} fill="var(--data)">
              frame
            </text>
          </g>
        )}
        {f.src !== undefined && f.src !== null && f.cur >= 0 && (
          <path
            d={`M${X.sal + 70} ${ry(f.src) + 12} C ${X.sal + 110} ${ry(f.src) + 12}, ${X.sal + 110} ${ry(f.cur) + 12}, ${X.val - 6} ${ry(f.cur) + 12}`}
            fill="none"
            stroke="var(--ctrl)"
            strokeWidth={2}
          />
        )}
        {noteLines.slice(0, 2).map((l, i) => (
          <text key={i} x={20} y={322 + i * 15} fontSize={12} fontWeight={600} fill="var(--ink)">
            {l}
          </text>
        ))}
        {done && f.final && (
          <text x={20} y={362} fontSize={12} fontWeight={700} fill="var(--ok)">
            ✓ {f.final}
          </text>
        )}
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {WIN_FNS.map((k) => (
            <button key={k} className={'btn' + (fn === k ? ' primary' : '')} onClick={() => setFn(k)}>
              {WIN_CALL[k][0]}
            </button>
          ))}
          <label className="toggle">
            <input type="checkbox" checked={partition} onChange={(e) => setPartition(e.target.checked)} /> PARTITION BY dept_id
          </label>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 5. Isolation levels ══════════════════════ */
export type IsoLevel = 'read_uncommitted' | 'read_committed' | 'repeatable_read' | 'serializable';
export type IsoAnomaly = 'dirty' | 'nonrepeatable' | 'phantom' | 'lost_update';
const ISO_LEVELS: readonly IsoLevel[] = ['read_uncommitted', 'read_committed', 'repeatable_read', 'serializable'];
const ISO_ANOMALIES: readonly IsoAnomaly[] = ['dirty', 'nonrepeatable', 'phantom', 'lost_update'];
const LEVEL_SQL: Record<IsoLevel, string> = {
  read_uncommitted: 'READ UNCOMMITTED',
  read_committed: 'READ COMMITTED',
  repeatable_read: 'REPEATABLE READ',
  serializable: 'SERIALIZABLE',
};
const LEVEL_SHORT: Record<IsoLevel, string> = { read_uncommitted: 'RU', read_committed: 'RC', repeatable_read: 'RR', serializable: 'SER' };
const ANOMALY_NAME: Record<IsoAnomaly, string> = { dirty: 'Dirty read', nonrepeatable: 'Non-repeatable read', phantom: 'Phantom read', lost_update: 'Lost update' };
const ANOMALY_SHORT: Record<IsoAnomaly, string> = { dirty: 'dirty', nonrepeatable: 'non-rep', phantom: 'phantom', lost_update: 'lost' };
export interface IsoStep {
  tx: 'T1' | 'T2';
  lines: string[];
  result?: string;
  kind: 'stmt' | 'read' | 'block' | 'error' | 'commit' | 'rollback';
  note: string;
}
/** PostgreSQL semantics: RU behaves as RC; RR is snapshot isolation (no non-repeatable/phantom reads, lost updates raise a serialization error) */
export function isolationOutcome(level: IsoLevel, anomaly: IsoAnomaly): 'HAPPENS' | 'PREVENTED' {
  if (anomaly === 'dirty') return 'PREVENTED';
  return level === 'repeatable_read' || level === 'serializable' ? 'PREVENTED' : 'HAPPENS';
}
export function isolationTrace(level: IsoLevel, anomaly: IsoAnomaly): { steps: IsoStep[]; verdict: 'HAPPENS' | 'PREVENTED'; summary: string; t1Reads: string[] } {
  const snap = level === 'repeatable_read' || level === 'serializable';
  const verdict = isolationOutcome(level, anomaly);
  const ru = level === 'read_uncommitted' ? ' (Postgres runs READ UNCOMMITTED exactly like READ COMMITTED.)' : '';
  const sel = ['SELECT salary FROM employees', 'WHERE emp_id = 9;'];
  const cnt = ['SELECT COUNT(*) FROM orders', "WHERE status = 'placed';"];
  let steps: IsoStep[] = [];
  let t1Reads: string[] = [];
  let summary = '';
  if (anomaly === 'dirty') {
    steps = [
      { tx: 'T2', lines: ['UPDATE employees SET salary = 90000', 'WHERE emp_id = 9;  -- no COMMIT yet'], result: '1 row updated (uncommitted)', kind: 'stmt', note: "T2 changes Divya's salary from 65,000 to 90,000 but hasn't committed." },
      { tx: 'T1', lines: sel, result: '→ 65000 (only committed data)', kind: 'read', note: `T1 reads the salary. Postgres never shows another transaction's uncommitted change, so T1 sees 65,000.${ru}` },
      { tx: 'T2', lines: ['ROLLBACK;'], result: 'the 90000 never existed', kind: 'rollback', note: 'T2 rolls back. If T1 had seen 90,000 it would have read a value that never existed: that is a dirty read.' },
      { tx: 'T1', lines: ['COMMIT;'], kind: 'commit', note: 'T1 commits. It only ever saw committed data.' },
    ];
    t1Reads = ['65000'];
    summary = 'Dirty read PREVENTED: in PostgreSQL every level, even READ UNCOMMITTED, only sees committed data.';
  } else if (anomaly === 'nonrepeatable') {
    const second = snap ? '65000' : '70000';
    steps = [
      { tx: 'T1', lines: sel, result: '→ 65000', kind: 'read', note: `T1 (${LEVEL_SQL[level]}) reads Divya's salary: 65,000.${snap ? ' Its snapshot is taken at this first query.' : ''}${ru}` },
      { tx: 'T2', lines: ['UPDATE employees SET salary = 70000', 'WHERE emp_id = 9;  COMMIT;'], result: 'committed', kind: 'commit', note: 'T2 gives Divya a raise and commits.' },
      {
        tx: 'T1',
        lines: sel,
        result: snap ? '→ 65000 (same snapshot)' : '→ 70000 (changed!)',
        kind: 'read',
        note: snap ? 'T1 reads again and still sees 65,000: REPEATABLE READ keeps one snapshot for the whole transaction.' : 'T1 reads again and now sees 70,000: READ COMMITTED takes a fresh snapshot for every statement.',
      },
      { tx: 'T1', lines: ['COMMIT;'], kind: 'commit', note: 'T1 commits.' },
    ];
    t1Reads = ['65000', second];
    summary = `Non-repeatable read ${verdict}: the same SELECT in T1 returned ${t1Reads.join(' then ')}.`;
  } else if (anomaly === 'phantom') {
    const second = snap ? '1' : '2';
    steps = [
      { tx: 'T1', lines: cnt, result: '→ 1  (order 109)', kind: 'read', note: `T1 (${LEVEL_SQL[level]}) counts placed orders: 1.${ru}` },
      { tx: 'T2', lines: ['INSERT INTO orders VALUES', "(113, 7, '2024-05-20', 'placed'); COMMIT;"], result: 'committed', kind: 'commit', note: 'T2 inserts a new placed order for Gita and commits.' },
      {
        tx: 'T1',
        lines: cnt,
        result: snap ? '→ 1 (same snapshot)' : '→ 2 (a phantom row appeared!)',
        kind: 'read',
        note: snap ? "T1 counts again: still 1. Postgres' REPEATABLE READ snapshot hides new rows too (stricter than the SQL standard requires)." : 'T1 counts again: 2. A new row matching the WHERE appeared, a phantom.',
      },
      { tx: 'T1', lines: ['COMMIT;'], kind: 'commit', note: 'T1 commits.' },
    ];
    t1Reads = ['1', second];
    summary = `Phantom read ${verdict}: the same COUNT(*) in T1 returned ${t1Reads.join(' then ')}.`;
  } else {
    steps = [
      { tx: 'T1', lines: sel, result: '→ 65000', kind: 'read', note: `T1 (${LEVEL_SQL[level]}) reads Divya's salary to give her +5,000.${ru}` },
      { tx: 'T2', lines: sel, result: '→ 65000', kind: 'read', note: 'T2 reads the same salary to give her +10,000.' },
      { tx: 'T1', lines: ['UPDATE employees SET salary = 70000', 'WHERE emp_id = 9;  -- 65000 + 5000'], result: '1 row updated (row now locked)', kind: 'stmt', note: 'T1 writes 70,000 and holds a row lock until it ends.' },
      { tx: 'T2', lines: ['UPDATE employees SET salary = 75000', 'WHERE emp_id = 9;  -- 65000 + 10000'], result: '⏳ waits for T1’s row lock', kind: 'block', note: 'T2 tries to write 75,000 and has to wait for T1.' },
      { tx: 'T1', lines: ['COMMIT;'], result: 'salary = 70000', kind: 'commit', note: 'T1 commits; T2 wakes up.' },
      snap
        ? { tx: 'T2', lines: ['ERROR: could not serialize access', 'due to concurrent update'], result: '→ T2 must ROLLBACK and retry', kind: 'error', note: `At ${LEVEL_SQL[level]}, T2 sees the row changed after its snapshot, so Postgres aborts it instead of overwriting.` }
        : { tx: 'T2', lines: ['UPDATE 1  (resumes, overwrites)'], result: 'salary = 75000', kind: 'stmt', note: "At READ COMMITTED, T2 re-checks the row and simply overwrites T1's 70,000 with its stale 75,000." },
      snap
        ? { tx: 'T2', lines: ['ROLLBACK;  retry: SELECT → 70000', 'UPDATE … SET salary = 80000; COMMIT;'], result: 'final salary = 80000 ✓', kind: 'commit', note: 'The retry reads the new value 70,000 and writes 80,000: both raises are kept.' }
        : { tx: 'T2', lines: ['COMMIT;'], result: 'final salary = 75000 ✕ (should be 80000)', kind: 'commit', note: "T1's +5,000 raise is lost. Fix: SELECT … FOR UPDATE, an atomic UPDATE salary = salary + 10000, or a higher level." },
    ];
    t1Reads = ['65000'];
    summary = snap ? `Lost update PREVENTED at ${LEVEL_SQL[level]}: the conflicting write fails with a serialization error and is retried.` : `Lost update HAPPENS at ${LEVEL_SQL[level]}: the final salary is 75,000 instead of 80,000.`;
  }
  if (level === 'serializable') summary += ' SERIALIZABLE also catches write skew; on any conflict, retry the transaction.';
  return { steps, verdict, summary, t1Reads };
}

export function IsolationViz({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [level, setLevel] = useState<IsoLevel>(pick(scene.level, ISO_LEVELS, 'read_committed'));
  const [anomaly, setAnomaly] = useState<IsoAnomaly>(pick(scene.anomaly, ISO_ANOMALIES, 'nonrepeatable'));
  useEffect(() => {
    setLevel(pick(scene.level, ISO_LEVELS, 'read_committed'));
    setAnomaly(pick(scene.anomaly, ISO_ANOMALIES, 'nonrepeatable'));
  }, [scene]);
  useEffect(() => clock.restart(), [level, anomaly]); // eslint-disable-line react-hooks/exhaustive-deps
  const tr = useMemo(() => isolationTrace(level, anomaly), [level, anomaly]);
  const STEP = 1.5;
  const n = tr.steps.length;
  const idx = Math.max(0, Math.min(n - 1, Math.floor(clock.t / STEP)));
  const done = clock.t >= n * STEP;
  const cur = tr.steps[idx];
  const SH = 40;
  const sy = (i: number) => 56 + i * SH;
  const COLX = { T1: 20, T2: 295 };
  const CW = 265;
  const KIND: Record<IsoStep['kind'], string> = { stmt: 'req', read: 'data', block: 'ctrl', error: 'bad', commit: 'ok', rollback: 'bad' };
  const MX = 580;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 400" role="img" aria-label="Transaction isolation">
        {(['T1', 'T2'] as const).map((t) => (
          <g key={t}>
            <text x={COLX[t]} y={20} fontSize={12.5} fontWeight={700} fill="var(--ink)">
              {t}
            </text>
            <text x={COLX[t] + 26} y={20} fontSize={10.5} fill="var(--ink-3)">
              BEGIN ISOLATION LEVEL {LEVEL_SQL[level]};
            </text>
            <line x1={COLX[t] + 4} x2={COLX[t] + 4} y1={30} y2={sy(n) - 4} stroke="var(--border-strong)" strokeWidth={2} />
          </g>
        ))}
        <text x={20} y={42} fontSize={10} fill="var(--ink-3)">
          time ↓ · {ANOMALY_NAME[anomaly]} · Divya (emp_id 9) earns 65,000; 1 order is 'placed'
        </text>
        {tr.steps.slice(0, idx + 1).map((s, i) => {
          const tone = KIND[s.kind];
          const x = COLX[s.tx];
          const on = i === idx && !done;
          return (
            <g key={i}>
              <rect x={x + 12} y={sy(i)} width={CW - 12} height={SH - 4} rx={6} fill={`var(--${tone}-soft)`} stroke={on ? 'var(--accent)' : `var(--${tone})`} strokeWidth={on ? 2.2 : 1} />
              <text x={x - 2} y={sy(i) + 14} fontSize={9} fill="var(--ink-3)">
                {i + 1}
              </text>
              {s.lines.slice(0, 2).map((l, k) => (
                <text key={k} x={x + 18} y={sy(i) + 12 + k * 11} fontSize={9.5} fill="var(--ink)">
                  {l}
                </text>
              ))}
              {s.result && (
                <text x={x + 18} y={sy(i) + 33} fontSize={9.5} fontWeight={700} fill={`var(--${tone})`}>
                  {s.result}
                </text>
              )}
            </g>
          );
        })}
        {/* matrix */}
        <text x={MX} y={20} fontSize={11} fontWeight={700} fill="var(--ink)">
          PostgreSQL
        </text>
        {ISO_ANOMALIES.map((a, j) => (
          <text key={a} x={MX + 36 + j * 44 + 22} y={40} textAnchor="middle" fontSize={9} fontWeight={700} fill={a === anomaly ? 'var(--accent)' : 'var(--ink-3)'}>
            {ANOMALY_SHORT[a]}
          </text>
        ))}
        {ISO_LEVELS.map((lv, i) => (
          <g key={lv}>
            <text x={MX} y={62 + i * 28} fontSize={10} fontWeight={700} fill={lv === level ? 'var(--accent)' : 'var(--ink-3)'}>
              {LEVEL_SHORT[lv]}
            </text>
            {ISO_ANOMALIES.map((a, j) => {
              const o = isolationOutcome(lv, a);
              const hot = lv === level && a === anomaly;
              const tone = o === 'HAPPENS' ? 'bad' : 'ok';
              return (
                <g key={a}>
                  <rect x={MX + 36 + j * 44} y={46 + i * 28} width={40} height={24} rx={4} fill={`var(--${tone}-soft)`} stroke={hot ? 'var(--accent)' : 'var(--border)'} strokeWidth={hot ? 2.6 : 1} />
                  <text x={MX + 56 + j * 44} y={62 + i * 28} textAnchor="middle" fontSize={11} fontWeight={700} fill={`var(--${tone})`}>
                    {o === 'HAPPENS' ? '✕' : '✓'}
                  </text>
                </g>
              );
            })}
          </g>
        ))}
        <text x={MX} y={172} fontSize={9} fill="var(--ink-3)">
          ✕ = anomaly can happen · ✓ = prevented
        </text>
        <text x={MX} y={186} fontSize={9} fill="var(--ink-3)">
          RU behaves like RC in Postgres
        </text>
        <text x={MX} y={210} fontSize={10.5} fontWeight={700} fill="var(--ink-2)">
          T1 read: {tr.t1Reads.slice(0, anomaly === 'lost_update' ? 1 : idx >= 2 ? 2 : 1).join(' → ')}
        </text>
        {wrap(cur.note, 34)
          .slice(0, 7)
          .map((l, i) => (
            <text key={'w' + i} x={MX} y={232 + i * 14} fontSize={10.5} fill="var(--ink)">
              {l}
            </text>
          ))}
        {done && (
          <g>
            <rect x={20} y={338} width={760} height={58} rx={8} fill={tr.verdict === 'HAPPENS' ? 'var(--bad-soft)' : 'var(--ok-soft)'} stroke={tr.verdict === 'HAPPENS' ? 'var(--bad)' : 'var(--ok)'} />
            <text x={32} y={356} fontSize={13} fontWeight={700} fill={tr.verdict === 'HAPPENS' ? 'var(--bad)' : 'var(--ok)'}>
              {ANOMALY_NAME[anomaly]} {tr.verdict} at {LEVEL_SQL[level]}
            </text>
            {wrap(tr.summary, 120)
              .slice(0, 2)
              .map((l, i) => (
                <text key={l} x={32} y={372 + i * 14} fontSize={10.5} fill="var(--ink)">
                  {l}
                </text>
              ))}
          </g>
        )}
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {ISO_LEVELS.map((lv) => (
            <button key={lv} className={'btn' + (level === lv ? ' primary' : '')} onClick={() => setLevel(lv)}>
              {LEVEL_SQL[lv]}
            </button>
          ))}
        </div>
        <div className="widget-row">
          {ISO_ANOMALIES.map((a) => (
            <button key={a} className={'btn' + (anomaly === a ? ' primary' : '')} onClick={() => setAnomaly(a)}>
              {ANOMALY_NAME[a]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
