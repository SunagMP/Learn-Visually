import { useEffect, useMemo, useState } from 'react';
import type { CustomScene } from '../content/types';
import { clamp01, useClock } from '../engine/clock';

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const parseNums = (s: string) =>
  s
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number)
    .filter((x) => Number.isFinite(x));
const PTR_COLORS = ['var(--req)', 'var(--ctrl)', 'var(--data)', 'var(--ok)', 'var(--accent)', 'var(--bad)'];
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/** index of the frame to show at clock time t */
const frameAt = (t: number, len: number, step: number) => Math.max(0, Math.min(len - 1, Math.floor(t / step)));

/* ══════════════════════ Big-O growth chart ══════════════════════ */
export const BIGO_KEYS = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)', 'O(n!)'] as const;
const BIGO_COLORS = ['var(--ok)', 'var(--res)', 'var(--req)', 'var(--data)', 'var(--ctrl)', 'var(--accent)', 'var(--bad)'];

function factorial(x: number): number {
  if (x <= 1) return 1;
  const f = Math.floor(x);
  let p = 1;
  for (let i = 2; i <= f; i++) p *= i;
  if (x === f) return p;
  // log-linear interpolation between f! and (f+1)! so curves stay smooth
  return p * Math.pow(f + 1, x - f);
}

/** number of "operations" for a complexity class at input size n (log base 2) */
export function bigOValue(key: string, n: number): number {
  const lg = n <= 1 ? 0 : Math.log2(n);
  switch (key) {
    case 'O(1)':
      return 1;
    case 'O(log n)':
      return lg;
    case 'O(n)':
      return n;
    case 'O(n log n)':
      return n * lg;
    case 'O(n^2)':
      return n * n;
    case 'O(2^n)':
      return Math.pow(2, n);
    case 'O(n!)':
      return factorial(n);
    default:
      return n;
  }
}

/** human formatting: 1, 4.3, 86, 1,048,576, 2.4e18 */
export function fmtOps(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  if (v >= 1e7) {
    const [m, e] = v.toExponential(1).split('e');
    return `${m}e${e.replace('+', '')}`;
  }
  if (v >= 10 || Number.isInteger(v)) return Math.round(v).toLocaleString('en-US');
  return (Math.round(v * 10) / 10).toString();
}

/** how long `ops` operations take at 10^8 ops/sec */
export function fmtTime(ops: number): string {
  const s = ops / 1e8;
  if (s < 1e-6) return `${Math.max(1, Math.round(s * 1e9))} ns`;
  if (s < 1e-3) return `${Math.round(s * 1e6)} µs`;
  if (s < 1) return `${Math.round(s * 1e3)} ms`;
  if (s < 60) return `${s.toFixed(1)} s`;
  if (s < 3600) return `${(s / 60).toFixed(1)} min`;
  if (s < 86400) return `${(s / 3600).toFixed(1)} h`;
  if (s < 3.15e7) return `${(s / 86400).toFixed(1)} days`;
  const y = s / 3.15e7;
  return y < 1e6 ? `${fmtOps(y)} years` : `${fmtOps(y)} yrs 🔥`;
}

export function BigOChart({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const initHl = () => (Array.isArray(scene.highlight) ? (scene.highlight as unknown[]).filter((k): k is string => typeof k === 'string') : []);
  const [hl, setHl] = useState<string[]>(initHl);
  const [n, setN] = useState(Math.max(1, Math.min(64, num(scene.n, 16))));
  const [logScale, setLogScale] = useState(bool(scene.log, false));
  useEffect(() => {
    setHl(initHl());
    setN(Math.max(1, Math.min(64, num(scene.n, 16))));
    setLogScale(bool(scene.log, false));
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [n, logScale]); // eslint-disable-line react-hooks/exhaustive-deps

  const X0 = 60, X1 = 470, Y0 = 300, Y1 = 40;
  const xMax = Math.max(2, n);
  const yMaxLin = Math.max(16, n * n * 1.1);
  const yMaxLog = 20; // log10 scale up to 10^20
  const yOf = (v: number) => {
    const frac = logScale ? Math.log10(Math.max(1, v)) / yMaxLog : v / yMaxLin;
    return Y0 - Math.min(1, frac) * (Y0 - Y1);
  };
  const xOf = (x: number) => X0 + ((x - 1) / Math.max(1, xMax - 1)) * (X1 - X0);
  const prog = clamp01(clock.t / 2.5);
  const isHl = (k: string) => hl.length === 0 || hl.includes(k);
  const toggle = (k: string) => setHl((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k]));

  const curve = (k: string) => {
    const pts: string[] = [];
    const steps = 120;
    const xEnd = 1 + (xMax - 1) * prog;
    for (let i = 0; i <= steps; i++) {
      const x = 1 + ((xEnd - 1) * i) / steps;
      const v = bigOValue(k, x);
      pts.push(`${xOf(x).toFixed(1)},${yOf(v).toFixed(1)}`);
      if ((logScale ? Math.log10(Math.max(1, v)) / yMaxLog : v / yMaxLin) >= 1) break; // clipped at the top
    }
    return pts.join(' ');
  };
  const yTicks = logScale ? [0, 5, 10, 15, 20].map((e) => ({ v: Math.pow(10, e), label: `10^${e}` })) : [0, 0.25, 0.5, 0.75, 1].map((f) => ({ v: f * yMaxLin, label: fmtOps(f * yMaxLin) }));
  const fastest = BIGO_KEYS.filter((k) => bigOValue(k, n) <= 1e8);
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 360" role="img" aria-label="Big-O growth curves">
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          operations vs input size n ({logScale ? 'log scale' : 'linear scale, clipped at the top'}) · n = 1…{n}
        </text>
        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={X0} x2={X1} y1={yOf(t.v)} y2={yOf(t.v)} stroke="var(--border)" strokeDasharray="3 4" />
            <text x={X0 - 6} y={yOf(t.v) + 4} textAnchor="end" fontSize={9.5} fill="var(--ink-3)">
              {t.label}
            </text>
          </g>
        ))}
        <line x1={X0} x2={X1} y1={Y0} y2={Y0} stroke="var(--border-strong)" />
        <line x1={X0} x2={X0} y1={Y0} y2={Y1} stroke="var(--border-strong)" />
        {[1, Math.round(xMax / 2), xMax].map((x) => (
          <text key={x} x={xOf(x)} y={Y0 + 16} textAnchor="middle" fontSize={10} fill="var(--ink-3)">
            {x}
          </text>
        ))}
        <text x={(X0 + X1) / 2} y={Y0 + 32} textAnchor="middle" fontSize={11} fill="var(--ink-2)">
          n (input size)
        </text>
        {BIGO_KEYS.map((k, i) => (
          <polyline key={k} points={curve(k)} fill="none" stroke={BIGO_COLORS[i]} strokeWidth={isHl(k) ? 3 : 1.4} opacity={isHl(k) ? 1 : 0.25} strokeLinejoin="round" />
        ))}
        {/* table */}
        <text x={490} y={52} fontSize={11} fontWeight={700} fill="var(--ink-2)">
          class
        </text>
        <text x={600} y={52} fontSize={11} fontWeight={700} fill="var(--ink-2)" textAnchor="end">
          ops at n={n}
        </text>
        <text x={785} y={52} fontSize={11} fontWeight={700} fill="var(--ink-2)" textAnchor="end">
          ≈ time @10⁸/s
        </text>
        {BIGO_KEYS.map((k, i) => {
          const v = bigOValue(k, n);
          const y = 78 + i * 28;
          const on = isHl(k);
          return (
            <g key={k} opacity={on ? 1 : 0.4} style={{ cursor: 'pointer' }} onClick={() => toggle(k)}>
              <rect x={482} y={y - 17} width={308} height={24} rx={6} fill={on && hl.length ? 'var(--accent-soft)' : 'var(--surface-2)'} stroke="var(--border)" />
              <rect x={488} y={y - 9} width={10} height={10} rx={2} fill={BIGO_COLORS[i]} />
              <text x={504} y={y} fontSize={12} fontWeight={700} fill="var(--ink)">
                {k}
              </text>
              <text x={600} y={y} fontSize={12} textAnchor="end" fill="var(--ink)">
                {fmtOps(v)}
              </text>
              <text x={785} y={y} fontSize={12} textAnchor="end" fill={v / 1e8 > 1 ? 'var(--bad)' : 'var(--ink-2)'}>
                {fmtTime(v)}
              </text>
            </g>
          );
        })}
        <text x={490} y={292} fontSize={10.5} fill="var(--ink-3)">
          click a row (or the buttons) to highlight it
        </text>
        <text x={20} y={350} fontSize={12.5} fontWeight={700} fill="var(--accent)">
          {prog < 1
            ? 'Drawing the curves…'
            : `At n = ${n}, ${fastest.length === BIGO_KEYS.length ? 'every class fits in a second' : `${BIGO_KEYS.filter((k) => !fastest.includes(k)).join(', ')} already need more than a second`}. Constants fade; growth rate wins.`}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {BIGO_KEYS.map((k) => (
            <button key={k} className={'btn' + (hl.includes(k) ? ' primary' : '')} onClick={() => toggle(k)}>
              {k}
            </button>
          ))}
        </div>
        <div className="widget-row">
          <label className="slider">
            n = {n}
            <input type="range" min={1} max={64} value={n} onChange={(e) => setN(+e.target.value)} />
          </label>
          <label className="toggle">
            <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} /> Log scale
          </label>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Array pointer patterns ══════════════════════ */
export const AP_MODES = [
  'two-sum-sorted',
  'reverse',
  'remove-duplicates',
  'move-zeroes',
  'container-water',
  'sliding-fixed',
  'sliding-variable',
  'longest-unique',
  'prefix-sum',
  'binary-search',
  'lower-bound',
  'kadane',
  'dutch-flag',
] as const;
const AP_DEFAULTS: Record<string, { data: string; target?: number; k?: number; label: string; cx: string }> = {
  'two-sum-sorted': { data: '1, 2, 4, 6, 8, 9, 14, 15', target: 13, label: 'Two sum (sorted)', cx: 'O(n) time · O(1) space' },
  reverse: { data: '1, 2, 3, 4, 5, 6', label: 'Reverse in place', cx: 'O(n) time · O(1) space' },
  'remove-duplicates': { data: '1, 1, 2, 2, 3, 4, 4', label: 'Remove duplicates', cx: 'O(n) time · O(1) space' },
  'move-zeroes': { data: '0, 1, 0, 3, 12', label: 'Move zeroes', cx: 'O(n) time · O(1) space' },
  'container-water': { data: '1, 8, 6, 2, 5, 4, 8, 3, 7', label: 'Container with most water', cx: 'O(n) time · O(1) space' },
  'sliding-fixed': { data: '2, 1, 5, 1, 3, 2', k: 3, label: 'Fixed window max sum', cx: 'O(n) time · O(1) space' },
  'sliding-variable': { data: '2, 3, 1, 2, 4, 3', target: 7, label: 'Min window with sum ≥ target', cx: 'O(n) time · O(1) space' },
  'longest-unique': { data: 'abcabcbb', label: 'Longest substring w/o repeats', cx: 'O(n) time · O(k) space (k = alphabet)' },
  'prefix-sum': { data: '3, 1, 4, 1, 5, 9, 2, 6', k: 2, target: 5, label: 'Prefix sums', cx: 'O(n) build · O(1) per query · O(n) space' },
  'binary-search': { data: '1, 3, 5, 7, 9, 11, 13, 15', target: 9, label: 'Binary search', cx: 'O(log n) time · O(1) space' },
  'lower-bound': { data: '1, 2, 2, 2, 3, 5, 8', target: 2, label: 'Lower bound', cx: 'O(log n) time · O(1) space' },
  kadane: { data: '-2, 1, -3, 4, -1, 2, 1, -5, 4', label: "Kadane's max subarray", cx: 'O(n) time · O(1) space' },
  'dutch-flag': { data: '2, 0, 2, 1, 1, 0', label: 'Dutch national flag', cx: 'O(n) time · O(1) space' },
};
const AP_USES_TARGET = new Set(['two-sum-sorted', 'sliding-variable', 'prefix-sum', 'binary-search', 'lower-bound']);
const AP_USES_K = new Set(['sliding-fixed', 'prefix-sum']);

export interface APFrame {
  arr: (number | string)[];
  ptrs: Record<string, number>;
  win?: [number, number];
  hl?: number[];
  done?: number[];
  rows?: { label: string; cells: (number | string)[]; hl?: number[] }[];
  vars: string;
  note: string;
  answer?: unknown;
}

export function arrayTrace(mode: string, data: number[] | string, target?: number, k?: number): APFrame[] {
  const D = AP_DEFAULTS[mode] ?? AP_DEFAULTS['two-sum-sorted'];
  const F: APFrame[] = [];
  const add = (f: Omit<APFrame, 'arr'> & { arr: (number | string)[] }) => F.push({ ...f, arr: [...f.arr], ptrs: { ...f.ptrs } });
  const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  if (mode === 'longest-unique') {
    const s = (typeof data === 'string' ? data : data.join('')).slice(0, 16);
    const a = s.split('');
    const last = new Map<string, number>();
    let L = 0, best = 0, bestL = 0;
    const mapStr = () => '{' + [...last.entries()].map(([c, i]) => `${c}:${i}`).join(', ') + '}';
    add({ arr: a, ptrs: { L: 0, R: 0 }, vars: 'best = 0 · map = {}', note: 'Grow the window with R; remember where each character was last seen.' });
    for (let R = 0; R < a.length; R++) {
      const c = a[R];
      const p = last.get(c);
      let note: string;
      if (p !== undefined && p >= L) {
        L = p + 1;
        note = `'${c}' repeats (last seen at ${p}), so jump L to ${L}.`;
      } else note = `'${c}' is new in the window, so keep it.`;
      last.set(c, R);
      if (R - L + 1 > best) {
        best = R - L + 1;
        bestL = L;
        note += ` New best length ${best}.`;
      }
      add({ arr: a, ptrs: { L, R }, win: [L, R], hl: [R], vars: `window = "${s.slice(L, R + 1)}" · best = ${best} · map = ${mapStr()}`, note });
    }
    add({
      arr: a,
      ptrs: {},
      win: best ? [bestL, bestL + best - 1] : undefined,
      done: range(bestL, bestL + best - 1),
      vars: `best = ${best} ("${s.slice(bestL, bestL + best)}")`,
      note: `Answer: the longest substring without repeats is "${s.slice(bestL, bestL + best)}", length ${best}.`,
      answer: { len: best, sub: s.slice(bestL, bestL + best) },
    });
    return F;
  }

  let a = (typeof data === 'string' ? parseNums(data) : [...data]).slice(0, 16);
  if (a.length === 0) a = parseNums(D.data);
  const n = a.length;
  const t = target ?? D.target ?? 0;
  const kk = k ?? D.k ?? 1;

  switch (mode) {
    case 'reverse': {
      let L = 0, R = n - 1;
      add({ arr: a, ptrs: { L, R }, vars: `L = ${L} · R = ${R}`, note: 'Put L at the start and R at the end.' });
      while (L < R) {
        [a[L], a[R]] = [a[R], a[L]];
        add({ arr: a, ptrs: { L, R }, hl: [L, R], done: [...range(0, L - 1), ...range(R + 1, n - 1)], vars: `L = ${L} · R = ${R}`, note: `Swap a[${L}] and a[${R}], then move both inward.` });
        L++;
        R--;
      }
      add({ arr: a, ptrs: {}, done: range(0, n - 1), vars: `reversed = [${a.join(', ')}]`, note: 'The pointers met in the middle, so the array is reversed.', answer: [...a] });
      return F;
    }
    case 'remove-duplicates': {
      let slow = 0;
      add({ arr: a, ptrs: { slow: 0, fast: 1 }, done: [0], vars: 'slow = 0 · k = 1', note: 'slow marks the end of the unique part; fast scans ahead.' });
      for (let fast = 1; fast < n; fast++) {
        if (a[fast] !== a[slow]) {
          slow++;
          a[slow] = a[fast];
          add({ arr: a, ptrs: { slow, fast }, hl: [slow, fast], done: range(0, slow), vars: `slow = ${slow} · fast = ${fast} · k = ${slow + 1}`, note: `${a[fast]} is new, so advance slow and copy it to index ${slow}.` });
        } else add({ arr: a, ptrs: { slow, fast }, hl: [fast], done: range(0, slow), vars: `slow = ${slow} · fast = ${fast} · k = ${slow + 1}`, note: `${a[fast]} equals a[slow], a duplicate, so just move fast.` });
      }
      const kRes = n ? slow + 1 : 0;
      add({ arr: a, ptrs: {}, done: range(0, kRes - 1), vars: `k = ${kRes} · unique = [${a.slice(0, kRes).join(', ')}]`, note: `Answer: k = ${kRes}. The first ${kRes} cells hold the unique values.`, answer: { k: kRes, arr: a.slice(0, kRes) } });
      return F;
    }
    case 'move-zeroes': {
      let w = 0;
      add({ arr: a, ptrs: { w: 0, r: 0 }, vars: 'w = 0', note: 'w is where the next non-zero goes; r reads every cell.' });
      for (let r = 0; r < n; r++) {
        if (a[r] !== 0) {
          [a[w], a[r]] = [a[r], a[w]];
          add({ arr: a, ptrs: { w, r }, hl: [w, r], done: range(0, w), vars: `w = ${w} · r = ${r}`, note: `${a[w]} is non-zero, so swap it to index ${w} and advance w.` });
          w++;
        } else add({ arr: a, ptrs: { w, r }, hl: [r], done: range(0, w - 1), vars: `w = ${w} · r = ${r}`, note: 'A zero: skip it (it will drift to the end).' });
      }
      add({ arr: a, ptrs: {}, done: range(0, n - 1), vars: `result = [${a.join(', ')}]`, note: 'All non-zeros kept their order; zeros are at the end.', answer: [...a] });
      return F;
    }
    case 'container-water': {
      let L = 0, R = n - 1, best = 0, bL = 0, bR = n - 1;
      while (L < R) {
        const area = Math.min(a[L], a[R]) * (R - L);
        let note = `Area = min(${a[L]}, ${a[R]}) × ${R - L} = ${area}.`;
        if (area > best) {
          best = area;
          bL = L;
          bR = R;
          note += ' New best!';
        }
        note += a[L] < a[R] ? ' The left wall is shorter, so move L right.' : ' The right wall is shorter (or equal), so move R left.';
        add({ arr: a, ptrs: { L, R }, win: [L, R], hl: [L, R], vars: `L = ${L} · R = ${R} · area = ${area} · best = ${best}`, note });
        if (a[L] < a[R]) L++;
        else R--;
      }
      add({ arr: a, ptrs: {}, win: [bL, bR], done: [bL, bR], vars: `best = ${best} (walls ${bL} and ${bR})`, note: `Answer: the most water is ${best}, between index ${bL} and ${bR}.`, answer: best });
      return F;
    }
    case 'sliding-fixed': {
      const K = Math.max(1, Math.min(n, kk));
      let sum = 0;
      for (let i = 0; i < K; i++) sum += a[i];
      let best = sum, bs = 0;
      add({ arr: a, ptrs: { L: 0, R: K - 1 }, win: [0, K - 1], vars: `k = ${K} · sum = ${sum} · best = ${best}`, note: `Sum the first window of ${K}: ${sum}.` });
      for (let R = K; R < n; R++) {
        const L = R - K + 1;
        sum += a[R] - a[R - K];
        let note = `Slide: add ${a[R]}, drop ${a[R - K]} → sum ${sum}.`;
        if (sum > best) {
          best = sum;
          bs = L;
          note += ' New best!';
        }
        add({ arr: a, ptrs: { L, R }, win: [L, R], hl: [R, R - K], vars: `k = ${K} · sum = ${sum} · best = ${best}`, note });
      }
      add({ arr: a, ptrs: {}, win: [bs, bs + K - 1], done: range(bs, bs + K - 1), vars: `best = ${best} · window = [${a.slice(bs, bs + K).join(', ')}]`, note: `Answer: max sum ${best} from the window [${a.slice(bs, bs + K).join(', ')}].`, answer: { best, start: bs } });
      return F;
    }
    case 'sliding-variable': {
      let L = 0, sum = 0, best = Infinity, bL = -1;
      add({ arr: a, ptrs: { L: 0, R: 0 }, vars: `target = ${t} · sum = 0`, note: `Grow R until the sum reaches ${t}, then shrink L as far as possible.` });
      for (let R = 0; R < n; R++) {
        sum += a[R];
        add({ arr: a, ptrs: { L, R }, win: [L, R], hl: [R], vars: `sum = ${sum} · best = ${best === Infinity ? '∞' : best}`, note: `Grow: add ${a[R]} → sum ${sum}${sum >= t ? ` ≥ ${t}` : ` < ${t}, keep growing`}.` });
        while (sum >= t && L <= R) {
          let note = `Window length ${R - L + 1} works.`;
          if (R - L + 1 < best) {
            best = R - L + 1;
            bL = L;
            note += ` New best ${best}.`;
          }
          sum -= a[L];
          L++;
          note += ` Shrink: drop ${a[L - 1]} → sum ${sum}.`;
          add({ arr: a, ptrs: { L, R }, win: [L, R], hl: [L - 1], vars: `sum = ${sum} · best = ${best}`, note });
        }
      }
      const res = best === Infinity ? 0 : best;
      add({
        arr: a,
        ptrs: {},
        win: res ? [bL, bL + res - 1] : undefined,
        done: res ? range(bL, bL + res - 1) : [],
        vars: `min length = ${res}`,
        note: res ? `Answer: the shortest window with sum ≥ ${t} is [${a.slice(bL, bL + res).join(', ')}], length ${res}.` : `No window reaches ${t}, so the answer is 0.`,
        answer: res,
      });
      return F;
    }
    case 'prefix-sum': {
      const P: number[] = [0];
      add({ arr: a, ptrs: {}, rows: [{ label: 'P', cells: [0] }], vars: 'P[0] = 0', note: 'P[i] = sum of the first i elements. Start with P[0] = 0.' });
      for (let i = 0; i < n; i++) {
        P.push(P[i] + a[i]);
        add({ arr: a, ptrs: { i }, hl: [i], rows: [{ label: 'P', cells: [...P], hl: [i + 1] }], vars: `P[${i + 1}] = P[${i}] + a[${i}] = ${P[i]} + ${a[i]} = ${P[i + 1]}`, note: `Running total: P[${i + 1}] = ${P[i + 1]}.` });
      }
      let qi = Math.max(0, Math.min(n - 1, kk)), qj = Math.max(0, Math.min(n - 1, t));
      if (qi > qj) [qi, qj] = [qj, qi];
      const ans = P[qj + 1] - P[qi];
      add({
        arr: a,
        ptrs: { i: qi, j: qj },
        win: [qi, qj],
        rows: [{ label: 'P', cells: [...P], hl: [qi, qj + 1] }],
        vars: `sum(${qi}..${qj}) = P[${qj + 1}] − P[${qi}] = ${P[qj + 1]} − ${P[qi]} = ${ans}`,
        note: `Query sum(${qi}..${qj}) in O(1): subtract two prefix values.`,
      });
      add({ arr: a, ptrs: { i: qi, j: qj }, win: [qi, qj], done: range(qi, qj), rows: [{ label: 'P', cells: [...P], hl: [qi, qj + 1] }], vars: `sum(${qi}..${qj}) = ${ans}`, note: `Answer: ${a.slice(qi, qj + 1).join(' + ')} = ${ans}.`, answer: ans });
      return F;
    }
    case 'binary-search': {
      a.sort((x, y) => x - y);
      let lo = 0, hi = n - 1, found = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        let note = `mid = (${lo} + ${hi}) / 2 = ${mid}, a[mid] = ${a[mid]}. `;
        if (a[mid] === t) {
          found = mid;
          note += `Found ${t}!`;
          add({ arr: a, ptrs: { lo, mid, hi }, win: [lo, hi], done: [mid], vars: `lo = ${lo} · mid = ${mid} · hi = ${hi}`, note });
          break;
        }
        note += a[mid] < t ? `${a[mid]} < ${t}, so discard the left half: lo = ${mid + 1}.` : `${a[mid]} > ${t}, so discard the right half: hi = ${mid - 1}.`;
        add({ arr: a, ptrs: { lo, mid, hi }, win: [lo, hi], hl: [mid], vars: `lo = ${lo} · mid = ${mid} · hi = ${hi}`, note });
        if (a[mid] < t) lo = mid + 1;
        else hi = mid - 1;
      }
      add({ arr: a, ptrs: found >= 0 ? { mid: found } : { lo, hi }, done: found >= 0 ? [found] : [], vars: `answer = ${found}`, note: found >= 0 ? `Answer: ${t} is at index ${found}.` : `lo passed hi, so ${t} is not in the array (−1).`, answer: found });
      return F;
    }
    case 'lower-bound': {
      a.sort((x, y) => x - y);
      let lo = 0, hi = n;
      add({ arr: a, ptrs: { lo, hi }, win: [lo, hi - 1], vars: `lo = 0 · hi = ${n} (one past the end)`, note: `Find the first index with a value ≥ ${t}. The answer lies in [lo, hi].` });
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        const go = a[mid] < t;
        add({
          arr: a,
          ptrs: { lo, mid, hi },
          win: [lo, hi - 1],
          hl: [mid],
          vars: `lo = ${lo} · mid = ${mid} · hi = ${hi}`,
          note: go ? `a[${mid}] = ${a[mid]} < ${t}, so the answer is to the right: lo = ${mid + 1}.` : `a[${mid}] = ${a[mid]} ≥ ${t}: mid could be the answer, keep it: hi = ${mid}.`,
        });
        if (go) lo = mid + 1;
        else hi = mid;
      }
      add({ arr: a, ptrs: { lo }, done: lo < n ? [lo] : [], vars: `lower_bound = ${lo}`, note: lo < n ? `Answer: index ${lo} is the first value ≥ ${t}.` : `Every value is < ${t}, so the answer is n = ${n}.`, answer: lo });
      return F;
    }
    case 'kadane': {
      let cur = a[0], best = a[0], cs = 0, bs = 0, be = 0;
      add({ arr: a, ptrs: { i: 0 }, win: [0, 0], hl: [0], vars: `cur = ${cur} · best = ${best}`, note: 'Start: the best subarray ending at index 0 is just a[0].' });
      for (let i = 1; i < n; i++) {
        let note: string;
        if (cur + a[i] < a[i]) {
          cur = a[i];
          cs = i;
          note = `Starting fresh at ${a[i]} beats extending a negative run.`;
        } else {
          cur += a[i];
          note = `Extend the run with ${a[i]} → cur ${cur}.`;
        }
        if (cur > best) {
          best = cur;
          bs = cs;
          be = i;
          note += ` New best ${best}!`;
        }
        add({ arr: a, ptrs: { i }, win: [cs, i], hl: [i], vars: `cur = ${cur} · best = ${best} (indices ${bs}..${be})`, note });
      }
      add({ arr: a, ptrs: {}, win: [bs, be], done: range(bs, be), vars: `best = ${best} · subarray = [${a.slice(bs, be + 1).join(', ')}]`, note: `Answer: max subarray sum ${best} from [${a.slice(bs, be + 1).join(', ')}].`, answer: { best, range: [bs, be] } });
      return F;
    }
    case 'dutch-flag': {
      let lo = 0, mid = 0, hi = n - 1;
      const dn = () => [...range(0, lo - 1), ...range(hi + 1, n - 1)];
      add({ arr: a, ptrs: { low: lo, mid, high: hi }, vars: `low = 0 · mid = 0 · high = ${hi}`, note: '0s go left of low, 2s go right of high, mid scans the unknown middle.' });
      while (mid <= hi) {
        const v = a[mid];
        let note: string;
        if (v === 0) {
          [a[lo], a[mid]] = [a[mid], a[lo]];
          note = `a[mid] = 0: swap it to low (${lo}), advance low and mid.`;
          lo++;
          mid++;
        } else if (v === 1) {
          note = 'a[mid] = 1 is already in the middle; just advance mid.';
          mid++;
        } else {
          [a[mid], a[hi]] = [a[hi], a[mid]];
          note = `a[mid] = ${v}: swap it to high (${hi}), shrink high (don't move mid, the swapped-in value is unchecked).`;
          hi--;
        }
        add({ arr: a, ptrs: { low: lo, mid, high: hi }, done: dn(), vars: `low = ${lo} · mid = ${mid} · high = ${hi}`, note });
      }
      add({ arr: a, ptrs: {}, done: range(0, n - 1), vars: `sorted = [${a.join(', ')}]`, note: 'mid crossed high: 0s, 1s and 2s are grouped in one pass.', answer: [...a] });
      return F;
    }
    case 'two-sum-sorted':
    default: {
      a.sort((x, y) => x - y);
      let L = 0, R = n - 1, ans: [number, number] | null = null;
      add({ arr: a, ptrs: { L, R }, vars: `target = ${t}`, note: 'L starts at the smallest value, R at the largest.' });
      while (L < R) {
        const s = a[L] + a[R];
        if (s === t) {
          ans = [L, R];
          add({ arr: a, ptrs: { L, R }, done: [L, R], vars: `L = ${L} · R = ${R} · sum = ${s}`, note: `${a[L]} + ${a[R]} = ${t}. Found it!` });
          break;
        }
        add({
          arr: a,
          ptrs: { L, R },
          hl: [L, R],
          vars: `L = ${L} · R = ${R} · sum = ${s}`,
          note: s < t ? `Sum ${s} is too small, so move L right.` : `Sum ${s} is too big, so move R left.`,
        });
        if (s < t) L++;
        else R--;
      }
      add({
        arr: a,
        ptrs: ans ? { L: ans[0], R: ans[1] } : {},
        done: ans ?? [],
        vars: ans ? `indices (${ans[0]}, ${ans[1]})` : 'no pair',
        note: ans ? `Answer: indices (${ans[0]}, ${ans[1]}), since ${a[ans[0]]} + ${a[ans[1]]} = ${t}.` : `The pointers met: no pair sums to ${t}.`,
        answer: ans,
      });
      return F;
    }
  }
}

export function ArrayPointers({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const sMode = () => {
    const m = str(scene.mode, 'two-sum-sorted');
    return (AP_MODES as readonly string[]).includes(m) ? m : 'two-sum-sorted';
  };
  const sText = (m: string) => {
    const d = scene.data;
    if (Array.isArray(d)) return d.join(', ');
    if (typeof d === 'string') return d;
    return AP_DEFAULTS[m].data;
  };
  const [mode, setMode] = useState(sMode);
  const [text, setText] = useState(() => sText(sMode()));
  const [target, setTarget] = useState(() => num(scene.target, AP_DEFAULTS[sMode()].target ?? 0));
  const [k, setK] = useState(() => num(scene.k, AP_DEFAULTS[sMode()].k ?? 1));
  useEffect(() => {
    const m = sMode();
    setMode(m);
    setText(sText(m));
    setTarget(num(scene.target, AP_DEFAULTS[m].target ?? 0));
    setK(num(scene.k, AP_DEFAULTS[m].k ?? 1));
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [mode, text, target, k]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickMode = (m: string) => {
    setMode(m);
    setText(AP_DEFAULTS[m].data);
    setTarget(AP_DEFAULTS[m].target ?? 0);
    setK(AP_DEFAULTS[m].k ?? 1);
  };
  const frames = useMemo(() => arrayTrace(mode, mode === 'longest-unique' ? text : parseNums(text), target, k), [mode, text, target, k]);
  const STEP = 0.9;
  const idx = frameAt(clock.t, frames.length, STEP);
  const fr = frames[idx];
  const last = idx === frames.length - 1;
  const n = fr.arr.length;
  const cw = Math.min(70, 740 / (n + 1));
  const x0 = 400 - (n * cw) / 2;
  const CY = 56, CH = 44;
  const ptrNames = Object.keys(fr.ptrs);
  const byIdx = new Map<number, string[]>();
  ptrNames.forEach((p) => {
    const i = fr.ptrs[p];
    if (i >= -1 && i <= n) byIdx.set(i, [...(byIdx.get(i) ?? []), p]);
  });
  const allPtrNames = Array.from(new Set(frames.flatMap((f) => Object.keys(f.ptrs))));
  const ptrColor = (p: string) => PTR_COLORS[Math.max(0, allPtrNames.indexOf(p)) % PTR_COLORS.length];
  const D = AP_DEFAULTS[mode];
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 360" role="img" aria-label="Array pointer pattern">
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {D.label}
          {AP_USES_TARGET.has(mode) && mode !== 'prefix-sum' ? ` · target = ${target}` : ''}
          {mode === 'sliding-fixed' ? ` · k = ${k}` : ''}
          {mode === 'prefix-sum' ? ` · query sum(${k}..${target})` : ''} · step {idx + 1}/{frames.length}
        </text>
        {fr.win && fr.win[1] >= fr.win[0] && (
          <rect x={x0 + fr.win[0] * cw - 4} y={CY - 6} width={(fr.win[1] - fr.win[0] + 1) * cw + 8} height={CH + 12} rx={10} fill="var(--data-soft)" stroke="var(--data)" strokeDasharray="5 4" />
        )}
        {fr.arr.map((v, i) => {
          const isDone = fr.done?.includes(i);
          const isHl = fr.hl?.includes(i);
          return (
            <g key={i}>
              <text x={x0 + i * cw + cw / 2} y={CY - 10} textAnchor="middle" fontSize={10} fill="var(--ink-3)">
                {i}
              </text>
              <rect
                x={x0 + i * cw + 3}
                y={CY}
                width={cw - 6}
                height={CH}
                rx={7}
                fill={isDone ? 'var(--res-soft)' : isHl ? 'var(--accent-soft)' : 'var(--surface)'}
                stroke={isDone ? 'var(--res)' : isHl ? 'var(--accent)' : 'var(--border-strong)'}
                strokeWidth={isHl || isDone ? 2.2 : 1.2}
              />
              <text x={x0 + i * cw + cw / 2} y={CY + 28} textAnchor="middle" fontSize={cw < 45 ? 13 : 16} fontWeight={700} fill="var(--ink)">
                {v}
              </text>
            </g>
          );
        })}
        {[...byIdx.entries()].map(([i, names]) => {
          const cx = x0 + i * cw + cw / 2;
          return (
            <g key={i}>
              {names.map((p, j) => (
                <g key={p}>
                  {j === 0 && <path d={`M${cx} ${CY + CH + 6} l-7 10 h14 z`} fill={ptrColor(p)} />}
                  <text x={cx} y={CY + CH + 32 + j * 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={ptrColor(p)}>
                    {p}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
        {fr.rows?.map((r, ri) => {
          const y = 182 + ri * 50;
          const pw = Math.min(70, 740 / (r.cells.length + 1));
          const px = 400 - (r.cells.length * pw) / 2;
          return (
            <g key={ri}>
              <text x={px - 10} y={y + 26} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--ctrl)">
                {r.label}
              </text>
              {r.cells.map((c, i) => (
                <g key={i}>
                  <text x={px + i * pw + pw / 2} y={y - 4} textAnchor="middle" fontSize={9.5} fill="var(--ink-3)">
                    {i}
                  </text>
                  <rect x={px + i * pw + 3} y={y} width={pw - 6} height={38} rx={6} fill={r.hl?.includes(i) ? 'var(--ctrl-soft)' : 'var(--surface-2)'} stroke={r.hl?.includes(i) ? 'var(--ctrl)' : 'var(--border)'} strokeWidth={r.hl?.includes(i) ? 2 : 1} />
                  <text x={px + i * pw + pw / 2} y={y + 24} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">
                    {c}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
        <rect x={20} y={240} width={760} height={32} rx={8} fill="var(--surface-2)" stroke="var(--border)" />
        <text x={32} y={261} fontSize={12.5} fill="var(--ink)">
          {cut(fr.vars, 110)}
        </text>
        <text x={20} y={298} fontSize={13} fontWeight={700} fill={last ? 'var(--res)' : 'var(--accent)'}>
          {cut(fr.note, 112)}
        </text>
        {last && (
          <text x={20} y={326} fontSize={12} fill="var(--ink-2)">
            Complexity: {D.cx}
          </text>
        )}
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          <label className="slider" style={{ flex: 0 }}>
            Pattern
            <select className="ipin" value={mode} onChange={(e) => pickMode(e.target.value)}>
              {AP_MODES.map((m) => (
                <option key={m} value={m}>
                  {AP_DEFAULTS[m].label}
                </option>
              ))}
            </select>
          </label>
          <label className="slider" style={{ flex: 0 }}>
            {mode === 'longest-unique' ? 'String' : 'Data (comma-separated)'}
            <input className="ipin" style={{ width: 260 }} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
          </label>
          {AP_USES_K.has(mode) && (
            <label className="slider" style={{ flex: 0 }}>
              {mode === 'prefix-sum' ? 'i (from)' : 'k (window)'}
              <input className="ipin" style={{ width: 90 }} type="number" value={k} onChange={(e) => setK(+e.target.value)} />
            </label>
          )}
          {AP_USES_TARGET.has(mode) && (
            <label className="slider" style={{ flex: 0 }}>
              {mode === 'prefix-sum' ? 'j (to)' : 'target'}
              <input className="ipin" style={{ width: 90 }} type="number" value={target} onChange={(e) => setTarget(+e.target.value)} />
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Sorting ══════════════════════ */
export const SORT_ALGOS = ['bubble', 'selection', 'insertion', 'merge', 'quick', 'heap', 'counting'] as const;
const SORT_INFO: Record<string, [string, string, string, string, string, boolean]> = {
  bubble: ['Bubble', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', true],
  selection: ['Selection', 'O(n²)', 'O(n²)', 'O(n²)', 'O(1)', false],
  insertion: ['Insertion', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', true],
  merge: ['Merge', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', true],
  quick: ['Quick', 'O(n log n)', 'O(n log n)', 'O(n²)', 'O(log n)', false],
  heap: ['Heap', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(1)', false],
  counting: ['Counting', 'O(n + k)', 'O(n + k)', 'O(n + k)', 'O(n + k)', true],
};

export interface SortFrame {
  arr: number[];
  cmp?: number[];
  swap?: number[];
  sorted: number[];
  range?: [number, number];
  pivot?: number;
  counts?: number[];
  countBase?: number;
  comps: number;
  writes: number;
  note: string;
}

export function sortTrace(algo: string, data: number[]): SortFrame[] {
  const a = [...data];
  const n = a.length;
  const F: SortFrame[] = [];
  let comps = 0, writes = 0;
  const sorted = new Set<number>();
  const snap = (note: string, extra: Partial<SortFrame> = {}) => F.push({ arr: [...a], sorted: [...sorted], comps, writes, note, ...extra });
  const swap = (i: number, j: number) => {
    [a[i], a[j]] = [a[j], a[i]];
    writes++;
  };
  snap(`Unsorted input of ${n} values.`);
  switch (algo) {
    case 'selection':
      for (let i = 0; i < n - 1; i++) {
        let m = i;
        for (let j = i + 1; j < n; j++) {
          comps++;
          if (a[j] < a[m]) m = j;
          snap(`Scan for the minimum of the unsorted part: smallest so far is ${a[m]}.`, { cmp: [m, j] });
        }
        if (m !== i) swap(i, m);
        sorted.add(i);
        snap(`Swap the minimum ${a[i]} into position ${i}.`, { swap: [i, m] });
      }
      break;
    case 'insertion':
      for (let i = 1; i < n; i++) {
        const key = a[i];
        let j = i - 1;
        while (j >= 0) {
          comps++;
          if (a[j] > key) {
            a[j + 1] = a[j];
            a[j] = key;
            writes++;
            snap(`${a[j + 1]} > ${key}, so shift ${a[j + 1]} right and keep looking left.`, { swap: [j, j + 1], range: [0, i] });
            j--;
          } else {
            snap(`${a[j]} ≤ ${key}, so ${key} stays here. The prefix 0..${i} is sorted.`, { cmp: [j, j + 1], range: [0, i] });
            break;
          }
        }
        if (j < 0) snap(`${key} is the smallest so far; it goes to the front.`, { cmp: [0], range: [0, i] });
      }
      break;
    case 'merge': {
      const ms = (lo: number, hi: number) => {
        if (lo >= hi) return;
        const mid = (lo + hi) >> 1;
        ms(lo, mid);
        ms(mid + 1, hi);
        const L = a.slice(lo, mid + 1), R = a.slice(mid + 1, hi + 1);
        let i = 0, j = 0, k = lo;
        while (i < L.length || j < R.length) {
          let take: number;
          if (i < L.length && j < R.length) {
            comps++;
            take = L[i] <= R[j] ? L[i++] : R[j++];
          } else take = i < L.length ? L[i++] : R[j++];
          a[k] = take;
          writes++;
          snap(`Merge [${lo}..${mid}] and [${mid + 1}..${hi}]: write the smaller front value ${take} to index ${k}.`, { swap: [k], range: [lo, hi] });
          k++;
        }
      };
      ms(0, n - 1);
      break;
    }
    case 'quick': {
      const qs = (lo: number, hi: number) => {
        if (lo > hi) return;
        if (lo === hi) {
          sorted.add(lo);
          return;
        }
        const p = a[hi];
        let i = lo;
        for (let j = lo; j < hi; j++) {
          comps++;
          if (a[j] < p) {
            swap(i, j);
            snap(`${a[i]} < pivot ${p}, so move it into the "smaller" zone.`, { swap: [i, j], pivot: hi, range: [lo, hi] });
            i++;
          } else snap(`${a[j]} ≥ pivot ${p}, so leave it on the right.`, { cmp: [j, hi], pivot: hi, range: [lo, hi] });
        }
        swap(i, hi);
        sorted.add(i);
        snap(`Put pivot ${p} at index ${i}: everything left is smaller, everything right is larger.`, { swap: [i, hi], pivot: i, range: [lo, hi] });
        qs(lo, i - 1);
        qs(i + 1, hi);
      };
      qs(0, n - 1);
      break;
    }
    case 'heap': {
      const sift = (i: number, size: number) => {
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let big = i;
          if (l < size) {
            comps++;
            if (a[l] > a[big]) big = l;
          }
          if (r < size) {
            comps++;
            if (a[r] > a[big]) big = r;
          }
          if (big === i) {
            snap(`${a[i]} is bigger than its children, so the heap property holds.`, { cmp: [i], range: [0, size - 1] });
            return;
          }
          swap(i, big);
          snap(`Sift down: swap ${a[big]} with its larger child ${a[i]}.`, { swap: [i, big], range: [0, size - 1] });
          i = big;
        }
      };
      for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
      snap(`Max-heap built: the largest value ${a[0]} is at the root.`, { cmp: [0] });
      for (let end = n - 1; end > 0; end--) {
        swap(0, end);
        sorted.add(end);
        snap(`Move the max ${a[end]} to the end (index ${end}), then repair the heap.`, { swap: [0, end], range: [0, end - 1] });
        sift(0, end);
      }
      break;
    }
    case 'counting': {
      if (n === 0) break;
      const mn = Math.min(...a), mx = Math.max(...a);
      const counts = Array(mx - mn + 1).fill(0) as number[];
      for (let i = 0; i < n; i++) {
        counts[a[i] - mn]++;
        snap(`Count: count[${a[i]}] becomes ${counts[a[i] - mn]}. No comparisons needed.`, { cmp: [i], counts: [...counts], countBase: mn });
      }
      let k = 0;
      const left = [...counts];
      for (let v = 0; v < left.length; v++) {
        while (left[v] > 0) {
          a[k] = v + mn;
          writes++;
          left[v]--;
          sorted.add(k);
          snap(`Write ${v + mn} to index ${k} (${left[v]} more ${v + mn}s left).`, { swap: [k], counts: [...left], countBase: mn });
          k++;
        }
      }
      break;
    }
    case 'bubble':
    default:
      for (let i = 0; i < n - 1; i++) {
        let swapped = false;
        for (let j = 0; j < n - 1 - i; j++) {
          comps++;
          if (a[j] > a[j + 1]) {
            swap(j, j + 1);
            swapped = true;
            snap(`${a[j + 1]} > ${a[j]}, so swap them; the bigger value bubbles right.`, { swap: [j, j + 1] });
          } else snap(`${a[j]} ≤ ${a[j + 1]}, already in order.`, { cmp: [j, j + 1] });
        }
        sorted.add(n - 1 - i);
        if (!swapped) {
          snap('A full pass with no swaps, so the array is sorted (early exit).');
          break;
        }
      }
  }
  for (let i = 0; i < n; i++) sorted.add(i);
  const info = SORT_INFO[algo] ?? SORT_INFO.bubble;
  snap(`Sorted! ${comps} comparisons, ${writes} swaps/writes. ${info[0]} sort: ${info[2]} average time, ${info[4]} extra space, ${info[5] ? 'stable' : 'not stable'}.`);
  return F;
}

export function SortViz({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const sAlgo = () => {
    const a = str(scene.algo, 'bubble');
    return (SORT_ALGOS as readonly string[]).includes(a) ? a : 'bubble';
  };
  const sData = () => {
    const d = Array.isArray(scene.data) ? (scene.data as unknown[]).filter((x): x is number => typeof x === 'number') : [];
    return d.length ? d.slice(0, 20) : [5, 2, 9, 1, 6, 3, 8, 4, 7];
  };
  const [algo, setAlgo] = useState(sAlgo);
  const [data, setData] = useState<number[]>(sData);
  useEffect(() => {
    setAlgo(sAlgo());
    setData(sData());
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [algo, data]); // eslint-disable-line react-hooks/exhaustive-deps
  const shuffle = (size: number) => setData(Array.from({ length: size }, () => 1 + Math.floor(Math.random() * Math.max(9, size))));
  const frames = useMemo(() => sortTrace(algo, data), [algo, data]);
  const STEP = data.length > 12 ? 0.35 : 0.6;
  const idx = frameAt(clock.t, frames.length, STEP);
  const fr = frames[idx];
  const last = idx === frames.length - 1;
  const n = fr.arr.length;
  const mx = Math.max(1, ...fr.arr);
  const bw = 740 / Math.max(1, n);
  const BASE = 200, BH = 150;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 400" role="img" aria-label="Sorting visualisation">
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {SORT_INFO[algo][0]} sort · step {idx + 1}/{frames.length} · comparisons {fr.comps} · swaps/writes {fr.writes}
        </text>
        {fr.range && <rect x={30 + fr.range[0] * bw} y={36} width={(fr.range[1] - fr.range[0] + 1) * bw} height={BASE - 30} rx={6} fill="var(--surface-2)" stroke="var(--border)" strokeDasharray="4 4" />}
        {fr.arr.map((v, i) => {
          const h = (v / mx) * BH;
          const st = fr.swap?.includes(i) ? 'swap' : fr.cmp?.includes(i) ? 'cmp' : fr.pivot === i ? 'pivot' : fr.sorted.includes(i) ? 'sorted' : 'idle';
          const [fill, stroke] =
            st === 'swap' ? ['var(--bad-soft)', 'var(--bad)'] : st === 'cmp' ? ['var(--req-soft)', 'var(--req)'] : st === 'pivot' ? ['var(--ctrl-soft)', 'var(--ctrl)'] : st === 'sorted' ? ['var(--res-soft)', 'var(--res)'] : ['var(--surface)', 'var(--border-strong)'];
          return (
            <g key={i}>
              <rect x={30 + i * bw + 3} y={BASE - h} width={bw - 6} height={h} rx={4} fill={fill} stroke={stroke} strokeWidth={st === 'idle' ? 1.2 : 2.2} />
              <text x={30 + i * bw + bw / 2} y={BASE - h - 5} textAnchor="middle" fontSize={bw < 40 ? 10 : 12} fontWeight={700} fill="var(--ink)">
                {v}
              </text>
              <text x={30 + i * bw + bw / 2} y={BASE + 14} textAnchor="middle" fontSize={9} fill="var(--ink-3)">
                {i}
              </text>
            </g>
          );
        })}
        {fr.counts && (
          <text x={20} y={234} fontSize={11.5} fill="var(--ctrl)">
            {cut('count: ' + fr.counts.map((c, i) => `${i + (fr.countBase ?? 0)}:${c}`).join('  '), 118)}
          </text>
        )}
        <text x={20} y={254} fontSize={13} fontWeight={700} fill={last ? 'var(--res)' : 'var(--accent)'}>
          {cut(fr.note, 112)}
        </text>
        <g fontSize={10.5}>
          {['algorithm', 'best', 'average', 'worst', 'space', 'stable'].map((h, i) => (
            <text key={h} x={[30, 160, 280, 400, 520, 640][i]} y={278} fontWeight={700} fill="var(--ink-2)">
              {h}
            </text>
          ))}
          {SORT_ALGOS.map((k, r) => {
            const row = SORT_INFO[k];
            const y = 294 + r * 15;
            const on = k === algo;
            return (
              <g key={k}>
                {on && <rect x={22} y={y - 11} width={700} height={14} rx={4} fill="var(--accent-soft)" />}
                {[row[0], row[1], row[2], row[3], row[4], row[5] ? 'yes' : 'no'].map((c, i) => (
                  <text key={i} x={[30, 160, 280, 400, 520, 640][i]} y={y} fill={on ? 'var(--ink)' : 'var(--ink-3)'} fontWeight={on ? 700 : 400}>
                    {c}
                  </text>
                ))}
              </g>
            );
          })}
        </g>
        <g fontSize={10}>
          {(
            [
              ['var(--req)', 'compare'],
              ['var(--bad)', 'swap / write'],
              ['var(--ctrl)', 'pivot'],
              ['var(--res)', 'in final place'],
            ] as const
          ).map(([c, l], i) => (
            <g key={l}>
              <rect x={740} y={276 + i * 18} width={10} height={10} rx={2} fill={c} />
              <text x={756} y={285 + i * 18} fill="var(--ink-3)">
                {l.split(' ')[0]}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {SORT_ALGOS.map((a) => (
            <button key={a} className={'btn' + (algo === a ? ' primary' : '')} onClick={() => setAlgo(a)}>
              {SORT_INFO[a][0]}
            </button>
          ))}
        </div>
        <div className="widget-row">
          <button className="btn" onClick={() => shuffle(data.length)}>
            Shuffle
          </button>
          <label className="slider">
            size = {data.length}
            <input type="range" min={5} max={20} value={data.length} onChange={(e) => shuffle(+e.target.value)} />
          </label>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Linear data structures ══════════════════════ */
export const LINEAR_KINDS = ['stack', 'queue', 'deque', 'linked-list', 'reverse-list', 'fast-slow', 'monotonic-stack', 'valid-parens'] as const;
const LINEAR_LABEL: Record<string, string> = {
  stack: 'Stack (LIFO)',
  queue: 'Queue (FIFO)',
  deque: 'Deque',
  'linked-list': 'Linked list',
  'reverse-list': 'Reverse a list',
  'fast-slow': 'Fast & slow pointers',
  'monotonic-stack': 'Monotonic stack',
  'valid-parens': 'Valid parentheses',
};
const LINEAR_CX: Record<string, string> = {
  stack: 'push / pop / peek: O(1) each',
  queue: 'enqueue / dequeue: O(1) each (circular buffer or linked list)',
  deque: 'push/pop at either end: O(1)',
  'linked-list': 'insert at head O(1) · at tail O(1) with a tail pointer · search/delete O(n)',
  'reverse-list': 'O(n) time · O(1) space',
  'fast-slow': "Floyd's cycle detection: O(n) time · O(1) space",
  'monotonic-stack': 'O(n) time (each index pushed and popped once) · O(n) space',
  'valid-parens': 'O(n) time · O(n) space',
};

export interface LFrame {
  items?: (number | string)[];
  hl?: number;
  hlTone?: 'ok' | 'bad' | 'req';
  next?: (number | null)[];
  ptrs?: Record<string, number | null>;
  head?: number | null;
  input?: (number | string)[];
  i?: number;
  res?: (number | null)[];
  stack?: (number | string)[];
  out?: string;
  note: string;
  answer?: unknown;
}

const DEFAULT_OPS: Record<string, string[]> = {
  stack: ['push 3', 'push 7', 'push 1', 'pop', 'peek', 'push 9'],
  queue: ['enqueue 3', 'enqueue 7', 'enqueue 1', 'dequeue', 'enqueue 9', 'peek', 'dequeue'],
  deque: ['push_back 3', 'push_back 7', 'push_front 1', 'pop_back', 'push_front 9', 'pop_front'],
  'linked-list': ['insert-head 1', 'insert-tail 23', 'search 15', 'delete 8'],
};

export function linearTrace(kind: string, data?: unknown, alt = false): LFrame[] {
  const F: LFrame[] = [];
  const nums = Array.isArray(data) ? (data as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const ops = Array.isArray(data) && (data as unknown[]).every((x) => typeof x === 'string') && (data as unknown[]).length ? (data as string[]) : null;

  if (kind === 'stack' || kind === 'queue' || kind === 'deque') {
    const list = ops ?? (nums.length ? nums.map((v) => (kind === 'queue' ? `enqueue ${v}` : kind === 'deque' ? `push_back ${v}` : `push ${v}`)) : DEFAULT_OPS[kind]);
    const items: (number | string)[] = [];
    F.push({ items: [], note: kind === 'stack' ? 'An empty stack: we only touch the top.' : kind === 'queue' ? 'An empty queue: add at the back, remove from the front.' : 'An empty deque: add or remove at either end.' });
    for (const op of list) {
      const [cmd, arg] = op.trim().split(/\s+/);
      const v = arg === undefined ? undefined : isNaN(+arg) ? arg : +arg;
      const c = cmd.toLowerCase();
      if ((c === 'push' || c === 'enqueue' || c === 'push_back') && v !== undefined) {
        items.push(v);
        F.push({ items: [...items], hl: items.length - 1, hlTone: 'ok', out: op, note: `${c}(${v}): add ${v} at the ${kind === 'stack' ? 'top' : 'back'}.` });
      } else if (c === 'push_front' && v !== undefined) {
        items.unshift(v);
        F.push({ items: [...items], hl: 0, hlTone: 'ok', out: op, note: `push_front(${v}): add ${v} at the front.` });
      } else if (c === 'pop' || c === 'pop_back') {
        const x = items.pop();
        F.push({ items: [...items], out: `${op} → ${x ?? 'empty!'}`, note: x === undefined ? 'Nothing to remove: underflow!' : `${c}(): remove ${x} from the ${kind === 'stack' ? 'top (last in, first out)' : 'back'}.` });
      } else if (c === 'dequeue' || c === 'pop_front') {
        const x = items.shift();
        F.push({ items: [...items], out: `${op} → ${x ?? 'empty!'}`, note: x === undefined ? 'Nothing to remove: underflow!' : `${c}(): remove ${x} from the front (first in, first out).` });
      } else if (c === 'peek' || c === 'front' || c === 'top') {
        const pi = kind === 'stack' ? items.length - 1 : 0;
        F.push({ items: [...items], hl: pi, hlTone: 'req', out: `${op} → ${items[pi] ?? 'empty'}`, note: `peek(): look at ${items[pi] ?? 'nothing'} without removing it.` });
      }
    }
    F.push({ items: [...items], note: `Done. Final contents (${kind === 'stack' ? 'bottom → top' : 'front → back'}): [${items.join(', ')}].`, answer: [...items] });
    return F;
  }

  if (kind === 'linked-list') {
    const list: number[] = nums.length ? [...nums] : [4, 8, 15];
    const lops = ops ?? DEFAULT_OPS['linked-list'];
    F.push({ items: [...list], note: 'Each node holds a value and a pointer to the next node. head points to the first.' });
    for (const op of lops) {
      const [cmd, arg] = op.trim().split(/\s+/);
      const v = Number(arg);
      if (cmd === 'insert-head') {
        list.unshift(v);
        F.push({ items: [...list], hl: 0, hlTone: 'ok', out: op, note: `Insert ${v} at the head: new node points to the old head. O(1).` });
      } else if (cmd === 'insert-tail') {
        list.push(v);
        F.push({ items: [...list], hl: list.length - 1, hlTone: 'ok', out: op, note: `Insert ${v} at the tail: the old tail now points to it. O(1) with a tail pointer.` });
      } else if (cmd === 'search' || cmd === 'delete') {
        let found = -1;
        for (let i = 0; i < list.length; i++) {
          const hit = list[i] === v;
          F.push({ items: [...list], hl: i, hlTone: hit ? 'ok' : 'req', ptrs: { curr: i }, out: op, note: hit ? `curr.value = ${v}: found it at position ${i}.` : `curr.value = ${list[i]} ≠ ${v}, follow next.` });
          if (hit) {
            found = i;
            break;
          }
        }
        if (found < 0) F.push({ items: [...list], out: op, note: `Reached null: ${v} is not in the list.` });
        else if (cmd === 'delete') {
          F.push({ items: [...list], hl: found, hlTone: 'bad', ptrs: { prev: found - 1 >= 0 ? found - 1 : null, curr: found }, out: op, note: found === 0 ? `Delete ${v}: move head to the next node.` : `Delete ${v}: point prev.next past it to curr.next.` });
          list.splice(found, 1);
          F.push({ items: [...list], out: op, note: `${v} is unlinked. Deletion is O(1) once you hold prev, but finding it was O(n).` });
        }
      }
    }
    F.push({ items: [...list], note: `Final list: ${list.join(' → ')} → null.`, answer: [...list] });
    return F;
  }

  if (kind === 'reverse-list') {
    const items = nums.length ? nums.slice(0, 8) : [1, 2, 3, 4, 5];
    const n = items.length;
    const next: (number | null)[] = items.map((_, i) => (i < n - 1 ? i + 1 : null));
    let prev: number | null = null, curr: number | null = 0;
    const fr = (note: string, nx: number | null) => F.push({ items, next: [...next], head: null, ptrs: { prev, curr, next: nx }, note });
    fr('prev = null, curr = head. We flip one arrow per step.', null);
    while (curr !== null) {
      const nx: number | null = next[curr];
      fr(`Save next = ${nx === null ? 'null' : items[nx]} so we don't lose the rest of the list.`, nx);
      next[curr] = prev;
      fr(`Reverse: ${items[curr]}.next now points to ${prev === null ? 'null' : items[prev]}.`, nx);
      prev = curr;
      curr = nx;
      fr(`Advance: prev = ${items[prev]}, curr = ${curr === null ? 'null' : items[curr]}.`, nx);
    }
    const order: number[] = [];
    for (let p: number | null = prev; p !== null; p = next[p]) order.push(items[p]);
    F.push({ items, next: [...next], head: prev, ptrs: { head: prev }, note: `curr is null, so prev is the new head: ${order.join(' → ')} → null.`, answer: order });
    return F;
  }

  if (kind === 'fast-slow') {
    const items = nums.length ? nums.slice(0, 8) : [1, 2, 3, 4, 5, 6];
    const n = items.length;
    const cyc = Math.max(0, Math.min(n - 1, 2));
    const next: (number | null)[] = items.map((_, i) => (i < n - 1 ? i + 1 : cyc));
    let slow = 0, fast = 0;
    F.push({ items, next, ptrs: { slow, fast }, note: 'Both start at the head. slow moves 1 step, fast moves 2.' });
    let guard = 0;
    do {
      slow = next[slow]!;
      fast = next[next[fast]!]!;
      F.push({ items, next, ptrs: { slow, fast }, note: slow === fast ? `They meet at ${items[slow]}! Fast lapped slow, so there IS a cycle.` : `slow → ${items[slow]}, fast → ${items[fast]}.` });
    } while (slow !== fast && ++guard < 50);
    const meet = slow;
    let p = 0, q = meet;
    F.push({ items, next, ptrs: { p, q }, note: 'Phase 2: put p at the head, q at the meeting point; move both 1 step.' });
    while (p !== q && ++guard < 100) {
      p = next[p]!;
      q = next[q]!;
      F.push({ items, next, ptrs: { p, q }, note: p === q ? `They meet at ${items[p]}: that is where the cycle starts.` : `p → ${items[p]}, q → ${items[q]}.` });
    }
    F.push({ items, next, ptrs: { start: p }, hl: p, hlTone: 'ok', note: `Cycle detected (met at ${items[meet]}); the cycle starts at node ${items[p]}.`, answer: { meet: items[meet], start: items[p] } });
    return F;
  }

  if (kind === 'monotonic-stack') {
    const a = nums.length ? nums.slice(0, 12) : [2, 1, 2, 4, 3];
    const res: (number | null)[] = a.map(() => null);
    const st: number[] = [];
    const vals = () => st.map((i) => a[i]);
    F.push({ input: a, res: [...res], stack: [], note: 'Find the next greater element for each value. The stack keeps indices still waiting for an answer.' });
    for (let i = 0; i < a.length; i++) {
      while (st.length && a[i] > a[st[st.length - 1]]) {
        const j = st.pop()!;
        res[j] = a[i];
        F.push({ input: a, i, res: [...res], stack: vals(), note: `${a[i]} > ${a[j]}: pop index ${j}; its next greater element is ${a[i]}.` });
      }
      st.push(i);
      F.push({ input: a, i, res: [...res], stack: vals(), note: `Push ${a[i]} (index ${i}). The stack stays decreasing from bottom to top.` });
    }
    const out = res.map((v) => (v === null ? -1 : v));
    F.push({ input: a, res: out, stack: vals(), note: `Indices left on the stack have no greater element → −1. Result [${out.join(', ')}].`, answer: out });
    return F;
  }

  // valid-parens
  const s = typeof data === 'string' && data.length ? data.slice(0, 16) : alt ? '([)]' : '({[]})';
  const input = s.split('');
  const pair: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const st: string[] = [];
  F.push({ input, stack: [], note: 'Push every opener; each closer must match the opener on top.' });
  let ok = true;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (c === '(' || c === '[' || c === '{') {
      st.push(c);
      F.push({ input, i, stack: [...st], note: `'${c}' opens a group: push it.` });
    } else if (pair[c]) {
      const top = st[st.length - 1];
      if (top === pair[c]) {
        st.pop();
        F.push({ input, i, stack: [...st], note: `'${c}' matches the top '${top}': pop it.` });
      } else {
        ok = false;
        F.push({ input, i, stack: [...st], hlTone: 'bad', note: `'${c}' does not match the top ${top ? `'${top}'` : '(stack is empty)'}, so the string is INVALID.` });
        break;
      }
    }
  }
  if (ok && st.length) {
    ok = false;
    F.push({ input, stack: [...st], hlTone: 'bad', note: `Unclosed openers remain on the stack, so the string is INVALID.` });
  }
  F.push({ input, stack: [...st], hlTone: ok ? 'ok' : 'bad', note: ok ? `"${s}" is VALID: every closer matched and the stack is empty.` : `"${s}" is INVALID.`, answer: ok });
  return F;
}

export function LinearDS({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const sKind = () => {
    const k = str(scene.kind, 'stack');
    return (LINEAR_KINDS as readonly string[]).includes(k) ? k : 'stack';
  };
  const [kind, setKind] = useState(sKind);
  const [alt, setAlt] = useState(bool(scene.invalid, false));
  const [useScene, setUseScene] = useState(true);
  useEffect(() => {
    setKind(sKind());
    setAlt(bool(scene.invalid, false));
    setUseScene(true);
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [kind, alt]); // eslint-disable-line react-hooks/exhaustive-deps
  const data = useScene && kind === sKind() && !(kind === 'valid-parens' && alt) ? scene.data : undefined;
  const frames = useMemo(() => linearTrace(kind, data, alt), [kind, data, alt]);
  const STEP = 1.0;
  const idx = frameAt(clock.t, frames.length, STEP);
  const fr = frames[idx];
  const last = idx === frames.length - 1;
  const tone = (t?: string) => (t === 'ok' ? 'res' : t === 'bad' ? 'bad' : 'req');

  const drawBoxes = () => {
    const items = fr.items ?? [];
    if (kind === 'stack') {
      return (
        <g>
          <path d="M310 60 V250 H490 V60" fill="none" stroke="var(--border-strong)" strokeWidth={2} />
          {items.map((v, i) => {
            const y = 214 - i * 38;
            const h = fr.hl === i;
            return (
              <g key={i}>
                <rect x={320} y={y} width={160} height={32} rx={6} fill={h ? `var(--${tone(fr.hlTone)}-soft)` : 'var(--surface)'} stroke={h ? `var(--${tone(fr.hlTone)})` : 'var(--border-strong)'} strokeWidth={h ? 2.2 : 1.2} />
                <text x={400} y={y + 22} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--ink)">
                  {v}
                </text>
                {i === items.length - 1 && (
                  <text x={496} y={y + 21} fontSize={12} fontWeight={700} fill="var(--ctrl)">
                    ← top
                  </text>
                )}
              </g>
            );
          })}
          {items.length === 0 && (
            <text x={400} y={236} textAnchor="middle" fontSize={12} fill="var(--ink-3)">
              (empty)
            </text>
          )}
        </g>
      );
    }
    if (kind === 'queue' || kind === 'deque') {
      const w = 70;
      const x0 = 400 - (Math.max(1, items.length) * w) / 2;
      return (
        <g>
          <line x1={60} x2={740} y1={110} y2={110} stroke="var(--border-strong)" strokeWidth={2} />
          <line x1={60} x2={740} y1={170} y2={170} stroke="var(--border-strong)" strokeWidth={2} />
          {items.map((v, i) => {
            const h = fr.hl === i;
            return (
              <g key={i}>
                <rect x={x0 + i * w + 4} y={118} width={w - 8} height={44} rx={7} fill={h ? `var(--${tone(fr.hlTone)}-soft)` : 'var(--surface)'} stroke={h ? `var(--${tone(fr.hlTone)})` : 'var(--border-strong)'} strokeWidth={h ? 2.2 : 1.2} />
                <text x={x0 + i * w + w / 2} y={146} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--ink)">
                  {v}
                </text>
              </g>
            );
          })}
          {items.length > 0 && (
            <>
              <text x={x0 + w / 2} y={190} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--req)">
                ▲ front
              </text>
              <text x={x0 + (items.length - 1) * w + w / 2} y={items.length === 1 ? 206 : 190} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--ctrl)">
                ▲ back
              </text>
            </>
          )}
          <text x={60} y={100} fontSize={11} fill="var(--ink-3)">
            {kind === 'queue' ? '← dequeue here' : '← push/pop front'}
          </text>
          <text x={740} y={100} fontSize={11} fill="var(--ink-3)" textAnchor="end">
            {kind === 'queue' ? 'enqueue here ←' : 'push/pop back →'}
          </text>
        </g>
      );
    }
    return null;
  };

  const drawNodes = () => {
    const items = fr.items ?? [];
    const n = items.length;
    const w = Math.min(110, 700 / Math.max(1, n));
    const x0 = 400 - (n * w) / 2;
    const cx = (i: number) => x0 + i * w + w / 2;
    const NY = 120, R = 22;
    const ptrs = fr.ptrs ?? {};
    const pnames = Object.keys(ptrs);
    const arrows: JSX.Element[] = [];
    if (fr.next) {
      fr.next.forEach((j, i) => {
        if (j === null) {
          if (i === 0 || i === n - 1) {
            // a reversed first node points left to null; the original tail points right to null
            const d = i === 0 && n > 1 ? -1 : 1;
            arrows.push(
              <g key={'n' + i}>
                <path d={`M${cx(i) + d * R} ${NY} h${d * 18}`} stroke="var(--ink-3)" strokeWidth={1.6} markerEnd="url(#lds-arr)" />
                <text x={cx(i) + d * (R + 36)} y={NY + 4} textAnchor="middle" fontSize={10.5} fill="var(--ink-3)">
                  null
                </text>
              </g>,
            );
          }
          return;
        }
        if (Math.abs(j - i) === 1) {
          const d = j > i ? 1 : -1;
          const y = NY + (d < 0 ? 8 : -8);
          arrows.push(<path key={i} d={`M${cx(i) + d * R} ${y} L${cx(j) - d * (R + 4)} ${y}`} stroke="var(--ink-2)" strokeWidth={1.8} markerEnd="url(#lds-arr)" />);
        } else {
          arrows.push(<path key={i} d={`M${cx(i)} ${NY - R} C${cx(i)} ${NY - 80}, ${cx(j)} ${NY - 80}, ${cx(j)} ${NY - R - 4}`} fill="none" stroke="var(--ctrl)" strokeWidth={1.8} markerEnd="url(#lds-arr)" />);
        }
      });
    } else {
      for (let i = 0; i < n - 1; i++) arrows.push(<path key={i} d={`M${cx(i) + R} ${NY} L${cx(i + 1) - R - 4} ${NY}`} stroke="var(--ink-2)" strokeWidth={1.8} markerEnd="url(#lds-arr)" />);
      if (n)
        arrows.push(
          <g key="tail">
            <path d={`M${cx(n - 1) + R} ${NY} h16`} stroke="var(--ink-3)" strokeWidth={1.6} markerEnd="url(#lds-arr)" />
            <text x={cx(n - 1) + R + 32} y={NY + 4} textAnchor="middle" fontSize={10.5} fill="var(--ink-3)">
              null
            </text>
          </g>,
        );
    }
    const at = new Map<number, string[]>();
    pnames.forEach((p) => {
      const v = ptrs[p];
      if (v !== null && v !== undefined) at.set(v, [...(at.get(v) ?? []), p]);
    });
    const nullPtrs = pnames.filter((p) => ptrs[p] === null);
    const headIdx = kind === 'linked-list' ? (n ? 0 : null) : kind === 'reverse-list' ? (last ? fr.head ?? null : 0) : 0;
    return (
      <g>
        {arrows}
        {items.map((v, i) => {
          const h = fr.hl === i;
          return (
            <g key={i}>
              <circle cx={cx(i)} cy={NY} r={R} fill={h ? `var(--${tone(fr.hlTone)}-soft)` : 'var(--surface)'} stroke={h ? `var(--${tone(fr.hlTone)})` : 'var(--border-strong)'} strokeWidth={h ? 2.4 : 1.4} />
              <text x={cx(i)} y={NY + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--ink)">
                {v}
              </text>
            </g>
          );
        })}
        {headIdx !== null && n > 0 && !(kind === 'reverse-list' && last) && (
          <text x={cx(headIdx)} y={NY - R - 8} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--accent)">
            head
          </text>
        )}
        {[...at.entries()].map(([i, names]) =>
          names.map((p, j) => (
            <text key={p} x={cx(i)} y={NY + R + 22 + j * 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={PTR_COLORS[pnames.indexOf(p) % PTR_COLORS.length]}>
              {j === 0 ? '▲ ' : ''}
              {p}
            </text>
          )),
        )}
        {nullPtrs.length > 0 && (
          <text x={20} y={NY + R + 22} fontSize={11.5} fill="var(--ink-3)">
            {nullPtrs.join(', ')} = null
          </text>
        )}
      </g>
    );
  };

  const drawSeq = () => {
    const input = fr.input ?? [];
    const n = input.length;
    const w = Math.min(60, 700 / Math.max(1, n));
    const x0 = 400 - (n * w) / 2;
    const st = fr.stack ?? [];
    return (
      <g>
        <text x={x0 - 10} y={78} textAnchor="end" fontSize={11} fill="var(--ink-3)">
          input
        </text>
        {input.map((v, i) => (
          <g key={i}>
            <text x={x0 + i * w + w / 2} y={50} textAnchor="middle" fontSize={9.5} fill="var(--ink-3)">
              {i}
            </text>
            <rect
              x={x0 + i * w + 3}
              y={56}
              width={w - 6}
              height={36}
              rx={6}
              fill={fr.i === i ? (fr.hlTone === 'bad' ? 'var(--bad-soft)' : 'var(--accent-soft)') : 'var(--surface)'}
              stroke={fr.i === i ? (fr.hlTone === 'bad' ? 'var(--bad)' : 'var(--accent)') : 'var(--border-strong)'}
              strokeWidth={fr.i === i ? 2.2 : 1.2}
            />
            <text x={x0 + i * w + w / 2} y={80} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--ink)">
              {v}
            </text>
          </g>
        ))}
        {fr.res && (
          <>
            <text x={x0 - 10} y={124} textAnchor="end" fontSize={11} fill="var(--ink-3)">
              next greater
            </text>
            {fr.res.map((v, i) => (
              <g key={i}>
                <rect x={x0 + i * w + 3} y={102} width={w - 6} height={32} rx={6} fill={v === null ? 'var(--surface-2)' : 'var(--res-soft)'} stroke={v === null ? 'var(--border)' : 'var(--res)'} />
                <text x={x0 + i * w + w / 2} y={123} textAnchor="middle" fontSize={13} fontWeight={600} fill={v === null ? 'var(--ink-3)' : 'var(--ink)'}>
                  {v === null ? '?' : v}
                </text>
              </g>
            ))}
          </>
        )}
        <text x={150} y={166} fontSize={11.5} fill="var(--ink-3)">
          stack (bottom → top)
        </text>
        <rect x={150} y={174} width={500} height={42} rx={8} fill="var(--surface-2)" stroke="var(--border)" />
        {st.map((v, i) => (
          <g key={i}>
            <rect x={158 + i * 48} y={180} width={42} height={30} rx={6} fill={i === st.length - 1 ? 'var(--ctrl-soft)' : 'var(--surface)'} stroke={i === st.length - 1 ? 'var(--ctrl)' : 'var(--border-strong)'} />
            <text x={179 + i * 48} y={200} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--ink)">
              {v}
            </text>
          </g>
        ))}
        {st.length === 0 && (
          <text x={400} y={200} textAnchor="middle" fontSize={11.5} fill="var(--ink-3)">
            (empty)
          </text>
        )}
      </g>
    );
  };

  const listKinds = kind === 'linked-list' || kind === 'reverse-list' || kind === 'fast-slow';
  const seqKinds = kind === 'monotonic-stack' || kind === 'valid-parens';
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 330" role="img" aria-label="Linear data structure">
        <defs>
          <marker id="lds-arr" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--ink-2)" />
          </marker>
        </defs>
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {LINEAR_LABEL[kind]} · step {idx + 1}/{frames.length}
        </text>
        {fr.out && (
          <text x={780} y={22} textAnchor="end" fontSize={12.5} fontWeight={700} fill="var(--ctrl)">
            {fr.out}
          </text>
        )}
        {listKinds ? drawNodes() : seqKinds ? drawSeq() : drawBoxes()}
        <text x={20} y={282} fontSize={13} fontWeight={700} fill={last ? (fr.hlTone === 'bad' ? 'var(--bad)' : 'var(--res)') : 'var(--accent)'}>
          {cut(fr.note, 112)}
        </text>
        {last && (
          <text x={20} y={308} fontSize={12} fill="var(--ink-2)">
            Complexity: {LINEAR_CX[kind]}
          </text>
        )}
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {LINEAR_KINDS.map((k) => (
            <button
              key={k}
              className={'btn' + (kind === k ? ' primary' : '')}
              onClick={() => {
                setKind(k);
                setUseScene(false);
              }}
            >
              {LINEAR_LABEL[k]}
            </button>
          ))}
          {kind === 'valid-parens' && (
            <label className="toggle">
              <input type="checkbox" checked={alt} onChange={(e) => setAlt(e.target.checked)} /> Try "([)]"
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Hash table ══════════════════════ */
const DEFAULT_KEYS = ['apple', 'banana', 'cherry', 'date', 'fig', 'grape', 'kiwi', 'lemon'];

export const charSum = (key: string) => [...key].reduce((s, c) => s + c.charCodeAt(0), 0);
export const hashOf = (key: string, buckets: number) => charSum(key) % buckets;

export interface HFrame {
  size: number;
  chains?: string[][];
  slots?: (string | null)[];
  key?: string;
  calc?: string;
  bucket?: number;
  probe?: number[];
  hit?: number; // index in chain (chaining) or slot (probing) currently compared
  inserted: string[];
  phase: 'insert' | 'resize' | 'lookup' | 'done';
  note: string;
  answer?: unknown;
}

export function hashTrace(keys: string[], buckets: number, method: string, resize: boolean, lookup?: string): HFrame[] {
  const F: HFrame[] = [];
  let size = Math.max(1, buckets);
  let chains: string[][] = Array.from({ length: size }, () => []);
  let slots: (string | null)[] = Array(size).fill(null);
  const inserted: string[] = [];
  const probing = method === 'probing';
  const calcOf = (k: string, m: number) => `sum("${k}") = ${charSum(k)} → ${charSum(k)} % ${m} = ${hashOf(k, m)}`;
  const snap = (f: Omit<HFrame, 'size' | 'chains' | 'slots' | 'inserted'>) =>
    F.push({ size, chains: probing ? undefined : chains.map((c) => [...c]), slots: probing ? [...slots] : undefined, inserted: [...inserted], ...f });
  const place = (k: string) => {
    // silent insert used for rehashing
    const h = hashOf(k, size);
    if (!probing) chains[h].push(k);
    else {
      let i = h;
      while (slots[i] !== null) i = (i + 1) % size;
      slots[i] = k;
    }
  };
  const grow = (why: string) => {
    const old = size;
    size *= 2;
    chains = Array.from({ length: size }, () => []);
    slots = Array(size).fill(null);
    snap({ phase: 'resize', note: `${why} Double ${old} → ${size} buckets and rehash every key (hash % ${size}).` });
    inserted.forEach(place);
    snap({ phase: 'resize', note: `Rehashed ${inserted.length} keys into ${size} buckets. Load factor is now ${(inserted.length / size).toFixed(2)}.` });
  };
  snap({ phase: 'insert', note: `An empty table with ${size} buckets. hash(key) = (sum of char codes) % ${size}.` });
  for (const k of keys) {
    if (inserted.includes(k)) {
      snap({ phase: 'insert', key: k, note: `"${k}" is already in the table, so skip it.` });
      continue;
    }
    if (probing && inserted.length >= size) grow('The table is full, so open addressing cannot place another key.');
    const h = hashOf(k, size);
    const calc = calcOf(k, size);
    if (!probing) {
      const coll = chains[h].length > 0;
      chains[h].push(k);
      inserted.push(k);
      snap({ phase: 'insert', key: k, calc, bucket: h, hit: chains[h].length - 1, note: coll ? `Collision! Bucket ${h} already holds ${chains[h].slice(0, -1).join(', ')}, so append "${k}" to its chain.` : `Bucket ${h} is empty: store "${k}" there.` });
    } else {
      const probe: number[] = [];
      let i = h;
      while (slots[i] !== null) {
        probe.push(i);
        snap({ phase: 'insert', key: k, calc, bucket: h, probe: [...probe], hit: i, note: `Slot ${i} is taken by "${slots[i]}": probe the next slot ${(i + 1) % size}.` });
        i = (i + 1) % size;
      }
      probe.push(i);
      slots[i] = k;
      inserted.push(k);
      snap({ phase: 'insert', key: k, calc, bucket: h, probe, hit: i, note: probe.length > 1 ? `Collision handled: "${k}" lands in slot ${i} after ${probe.length - 1} extra probe(s).` : `Slot ${i} is free: store "${k}" there.` });
    }
    const load = inserted.length / size;
    if (resize && load > 0.75) grow(`Load factor ${inserted.length}/${size} = ${load.toFixed(2)} > 0.75.`);
  }
  // lookup
  const target = lookup && lookup.length ? lookup : (() => {
    // prefer a key that collided so the lookup walks a chain / probe sequence
    if (!probing) {
      const c = chains.find((ch) => ch.length > 1);
      if (c) return c[c.length - 1];
    } else {
      const k = inserted.find((x) => slots[hashOf(x, size)] !== x);
      if (k) return k;
    }
    return inserted[inserted.length - 1] ?? 'apple';
  })();
  const h = hashOf(target, size);
  const calc = calcOf(target, size);
  snap({ phase: 'lookup', key: target, calc, bucket: h, note: `Lookup "${target}": hash it again → bucket ${h}. No scanning of the whole table.` });
  let found = false, steps = 0, where = -1;
  if (!probing) {
    const ch = chains[h];
    for (let j = 0; j < ch.length; j++) {
      steps++;
      const ok = ch[j] === target;
      snap({ phase: 'lookup', key: target, calc, bucket: h, hit: j, note: ok ? `Chain item ${j} is "${target}": found after ${steps} comparison(s).` : `Chain item ${j} is "${ch[j]}" ≠ "${target}": keep walking the chain.` });
      if (ok) {
        found = true;
        where = h;
        break;
      }
    }
  } else {
    const probe: number[] = [];
    let i = h;
    while (steps < size) {
      steps++;
      probe.push(i);
      if (slots[i] === null) {
        snap({ phase: 'lookup', key: target, calc, bucket: h, probe: [...probe], hit: i, note: `Slot ${i} is empty: "${target}" is not in the table.` });
        break;
      }
      const ok = slots[i] === target;
      snap({ phase: 'lookup', key: target, calc, bucket: h, probe: [...probe], hit: i, note: ok ? `Slot ${i} holds "${target}": found after ${steps} probe(s).` : `Slot ${i} holds "${slots[i]}" ≠ "${target}": try slot ${(i + 1) % size}.` });
      if (ok) {
        found = true;
        where = i;
        break;
      }
      i = (i + 1) % size;
    }
  }
  if (!found && !probing && chains[h].length === 0) snap({ phase: 'lookup', key: target, calc, bucket: h, note: `Bucket ${h} is empty: "${target}" is not in the table.` });
  const load = inserted.length / size;
  snap({
    phase: 'done',
    key: target,
    bucket: where >= 0 ? where : undefined,
    note: `${found ? `Found "${target}" in ${steps} step(s).` : `"${target}" not found.`} ${inserted.length} keys, ${size} buckets, load ${load.toFixed(2)}. Average O(1) insert/lookup; O(n) worst case if everything collides.`,
    answer: { found, steps, where, size, load, chains: probing ? undefined : chains.map((c) => [...c]), slots: probing ? [...slots] : undefined },
  });
  return F;
}

export function HashTableViz({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const sKeys = () => {
    const k = Array.isArray(scene.keys) ? (scene.keys as unknown[]).filter((x): x is string => typeof x === 'string') : [];
    return k.length ? k.slice(0, 16) : DEFAULT_KEYS;
  };
  const sB = () => {
    const b = num(scene.buckets, 8);
    return [4, 8, 16].includes(b) ? b : Math.max(2, Math.min(16, Math.round(b)));
  };
  const [keys, setKeys] = useState<string[]>(sKeys);
  const [buckets, setBuckets] = useState(sB);
  const [method, setMethod] = useState(str(scene.method, 'chaining') === 'probing' ? 'probing' : 'chaining');
  const [resize, setResize] = useState(bool(scene.resize, false));
  const [newKey, setNewKey] = useState('');
  const [lookup, setLookup] = useState(str(scene.lookup, ''));
  useEffect(() => {
    setKeys(sKeys());
    setBuckets(sB());
    setMethod(str(scene.method, 'chaining') === 'probing' ? 'probing' : 'chaining');
    setResize(bool(scene.resize, false));
    setLookup(str(scene.lookup, ''));
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [keys, buckets, method, resize, lookup]); // eslint-disable-line react-hooks/exhaustive-deps
  const frames = useMemo(() => hashTrace(keys, buckets, method, resize, lookup.trim() || undefined), [keys, buckets, method, resize, lookup]);
  const STEP = 0.9;
  const idx = frameAt(clock.t, frames.length, STEP);
  const fr = frames[idx];
  const last = idx === frames.length - 1;
  const size = fr.size;
  const rowH = Math.min(34, 290 / size);
  const RY = 44;
  const BX = 360;
  const addKey = () => {
    const k = newKey.trim();
    if (!k || keys.includes(k) || keys.length >= 16) return;
    setKeys([...keys, k]);
    setNewKey('');
  };
  const probing = method === 'probing';
  const loadNow = fr.inserted.length / size;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 400" role="img" aria-label="Hash table">
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {probing ? 'Open addressing (linear probing)' : 'Separate chaining'} · {size} buckets · load {fr.inserted.length}/{size} = {loadNow.toFixed(2)}
          {resize ? ' · auto-resize at > 0.75' : ''}
        </text>
        {/* key list */}
        <text x={20} y={46} fontSize={11} fontWeight={700} fill="var(--ink-2)">
          key → hash % {size}
        </text>
        {keys.map((k, i) => {
          const ins = fr.inserted.includes(k);
          const cur = fr.key === k;
          const y = 64 + i * Math.min(18, 250 / Math.max(1, keys.length));
          return (
            <text key={k} x={20} y={y} fontSize={11.5} fontWeight={cur ? 700 : 400} fill={cur ? 'var(--accent)' : ins ? 'var(--ink)' : 'var(--ink-3)'}>
              {cur ? '▸ ' : '  '}
              {cut(k, 10)} → {charSum(k)} % {size} = {hashOf(k, size)}
            </text>
          );
        })}
        {fr.calc && (
          <g>
            <rect x={20} y={318} width={320} height={26} rx={7} fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={30} y={335} fontSize={11} fill="var(--ink)">
              {cut(fr.calc, 50)}
            </text>
          </g>
        )}
        {/* buckets */}
        {Array.from({ length: size }, (_, b) => {
          const y = RY + b * rowH;
          const isB = fr.bucket === b;
          const inProbe = fr.probe?.includes(b);
          const slotVal = fr.slots?.[b];
          const cellW = probing ? 180 : 44;
          return (
            <g key={b}>
              <text x={BX - 8} y={y + rowH / 2 + 4} textAnchor="end" fontSize={Math.min(11, rowH - 4)} fill="var(--ink-3)">
                {b}
              </text>
              <rect
                x={BX}
                y={y + 2}
                width={cellW}
                height={rowH - 4}
                rx={4}
                fill={probing && fr.hit === b ? 'var(--accent-soft)' : inProbe ? 'var(--ctrl-soft)' : isB ? 'var(--req-soft)' : 'var(--surface-2)'}
                stroke={isB || inProbe ? (isB ? 'var(--req)' : 'var(--ctrl)') : 'var(--border)'}
                strokeWidth={isB || inProbe ? 2 : 1}
              />
              {probing && slotVal && (
                <text x={BX + 10} y={y + rowH / 2 + 4} fontSize={Math.min(12, rowH - 4)} fontWeight={600} fill="var(--ink)">
                  {slotVal} <tspan fill="var(--ink-3)">(h={hashOf(slotVal, size)})</tspan>
                </text>
              )}
              {!probing &&
                (fr.chains?.[b] ?? []).map((k, j) => {
                  const x = BX + 64 + j * 96;
                  const hit = isB && fr.hit === j;
                  return (
                    <g key={k}>
                      <path d={`M${j === 0 ? BX + cellW : x - 18} ${y + rowH / 2} H${x - 3}`} stroke="var(--ink-3)" strokeWidth={1.4} markerEnd="url(#ht-arr)" />
                      <rect x={x} y={y + 2} width={76} height={rowH - 4} rx={5} fill={hit ? 'var(--accent-soft)' : 'var(--surface)'} stroke={hit ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={hit ? 2 : 1.1} />
                      <text x={x + 38} y={y + rowH / 2 + 4} textAnchor="middle" fontSize={Math.min(12, rowH - 4)} fontWeight={600} fill="var(--ink)">
                        {cut(k, 9)}
                      </text>
                    </g>
                  );
                })}
            </g>
          );
        })}
        <defs>
          <marker id="ht-arr" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--ink-3)" />
          </marker>
        </defs>
        <text x={20} y={368} fontSize={13} fontWeight={700} fill={fr.phase === 'resize' ? 'var(--ctrl)' : last ? 'var(--res)' : 'var(--accent)'}>
          {cut(fr.note, 112)}
        </text>
        <text x={20} y={390} fontSize={11.5} fill="var(--ink-2)">
          {fr.phase === 'lookup' || last ? 'Lookup: hash → go straight to one bucket → compare a few keys.' : `Phase: ${fr.phase}`} · step {idx + 1}/{frames.length}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {(['chaining', 'probing'] as const).map((m) => (
            <button key={m} className={'btn' + (method === m ? ' primary' : '')} onClick={() => setMethod(m)}>
              {m === 'chaining' ? 'Chaining' : 'Linear probing'}
            </button>
          ))}
          {[4, 8, 16].map((b) => (
            <button key={b} className={'btn' + (buckets === b ? ' primary' : '')} onClick={() => setBuckets(b)}>
              {b} buckets
            </button>
          ))}
          <label className="toggle">
            <input type="checkbox" checked={resize} onChange={(e) => setResize(e.target.checked)} /> Resize at load &gt; 0.75
          </label>
        </div>
        <div className="widget-row">
          <label className="slider" style={{ flex: 0 }}>
            Add a key
            <span style={{ display: 'flex', gap: 6 }}>
              <input className="ipin" style={{ width: 150 }} value={newKey} onChange={(e) => setNewKey(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addKey()} spellCheck={false} />
              <button className="btn" onClick={addKey}>
                Add
              </button>
            </span>
          </label>
          <label className="slider" style={{ flex: 0 }}>
            Look up
            <input className="ipin" style={{ width: 150 }} value={lookup} placeholder="(auto)" onChange={(e) => setLookup(e.target.value)} spellCheck={false} />
          </label>
          <button className="btn" onClick={() => setKeys(DEFAULT_KEYS)}>
            Reset keys
          </button>
        </div>
      </div>
    </div>
  );
}
