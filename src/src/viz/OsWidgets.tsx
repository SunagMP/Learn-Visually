import { useEffect, useMemo, useState } from 'react';
import type { CustomScene } from '../content/types';
import { clamp01, useClock } from '../engine/clock';

const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const PCOL = ['req', 'ctrl', 'data', 'ok', 'res', 'bad'];

/* ══════════════════════ CPU scheduling simulator ══════════════════════ */
type Algo = 'fcfs' | 'sjf' | 'srtf' | 'rr' | 'priority';
interface Proc {
  name: string;
  arrival: number;
  burst: number;
  priority?: number;
}
interface Seg {
  p: number; // index into procs, -1 = idle
  start: number;
  end: number;
}
const DEFAULT_PROCS: Proc[] = [
  { name: 'P1', arrival: 0, burst: 5, priority: 2 },
  { name: 'P2', arrival: 1, burst: 3, priority: 1 },
  { name: 'P3', arrival: 2, burst: 8, priority: 4 },
  { name: 'P4', arrival: 3, burst: 2, priority: 3 },
];

export function schedule(procs: Proc[], algo: Algo, q: number): Seg[] {
  const n = procs.length;
  const rem = procs.map((p) => p.burst);
  const done = Array(n).fill(false);
  const units: number[] = []; // which proc runs in each time unit
  let t = 0;
  const arrived = (i: number) => procs[i].arrival <= t && !done[i];
  const finishAll = () => done.every(Boolean);
  if (algo === 'rr') {
    const queue: number[] = [];
    const inQ = new Set<number>();
    const admit = () => procs.forEach((p, i) => p.arrival <= t && !done[i] && !inQ.has(i) && (queue.push(i), inQ.add(i)));
    admit();
    while (!finishAll() && t < 200) {
      if (!queue.length) {
        units.push(-1);
        t++;
        admit();
        continue;
      }
      const i = queue.shift()!;
      let slice = Math.min(q, rem[i]);
      while (slice-- > 0) {
        units.push(i);
        rem[i]--;
        t++;
        admit(); // newcomers arriving now queue before the preempted process
      }
      if (rem[i] === 0) {
        done[i] = true;
        inQ.delete(i);
      } else queue.push(i);
    }
  } else {
    let current = -1;
    while (!finishAll() && t < 200) {
      const ready = procs.map((_, i) => i).filter(arrived);
      if (!ready.length) {
        units.push(-1);
        t++;
        continue;
      }
      const preemptive = algo === 'srtf';
      if (current === -1 || preemptive || done[current]) {
        const key = (i: number) =>
          algo === 'fcfs' ? procs[i].arrival : algo === 'sjf' ? procs[i].burst : algo === 'srtf' ? rem[i] : procs[i].priority ?? 0;
        ready.sort((a, b) => key(a) - key(b) || procs[a].arrival - procs[b].arrival || a - b);
        current = ready[0];
      }
      units.push(current);
      rem[current]--;
      t++;
      if (rem[current] === 0) {
        done[current] = true;
        current = -1;
      }
    }
  }
  const segs: Seg[] = [];
  units.forEach((p, i) => {
    const last = segs[segs.length - 1];
    if (last && last.p === p) last.end = i + 1;
    else segs.push({ p, start: i, end: i + 1 });
  });
  return segs;
}

export function SchedulerSim({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const procs: Proc[] = Array.isArray(scene.procs) ? (scene.procs as Proc[]) : DEFAULT_PROCS;
  const [algo, setAlgo] = useState<Algo>(str(scene.algo, 'fcfs') as Algo);
  const [q, setQ] = useState(num(scene.quantum, 2));
  useEffect(() => {
    setAlgo(str(scene.algo, 'fcfs') as Algo);
    setQ(num(scene.quantum, 2));
  }, [scene]);
  useEffect(() => clock.restart(), [algo, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const segs = useMemo(() => schedule(procs, algo, q), [procs, algo, q]);
  const total = segs.length ? segs[segs.length - 1].end : 1;
  const UNIT = 0.55; // seconds per time unit
  const now = Math.min(total, clock.t / UNIT);
  const L = 70;
  const R = 780;
  const sx = (x: number) => L + (x / total) * (R - L);

  const stats = procs.map((p, i) => {
    const mine = segs.filter((s) => s.p === i);
    const completion = Math.max(...mine.map((s) => s.end));
    const firstRun = Math.min(...mine.map((s) => s.start));
    return { completion, turnaround: completion - p.arrival, waiting: completion - p.arrival - p.burst, response: firstRun - p.arrival };
  });
  const finished = now >= total;
  const avg = (k: 'waiting' | 'turnaround' | 'response') => (stats.reduce((a, s) => a + s[k], 0) / procs.length).toFixed(2);

  const running = segs.find((s) => s.start <= now && now < s.end);
  const remainingAt = (i: number) => procs[i].burst - segs.filter((s) => s.p === i).reduce((a, s) => a + Math.max(0, Math.min(s.end, now) - s.start), 0);
  const readyQ = procs
    .map((p, i) => i)
    .filter((i) => procs[i].arrival <= now && remainingAt(i) > 0.001 && running?.p !== i);

  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 300" role="img" aria-label="CPU scheduling Gantt chart">
        <text x={L} y={22} fontSize={12} fill="var(--ink-3)">
          Gantt chart: who uses the CPU, and when ({algo === 'rr' ? `Round Robin, quantum ${q}` : algo.toUpperCase()})
        </text>
        {segs.map((s, i) => {
          const vis = clamp01((now - s.start) / (s.end - s.start));
          if (vis <= 0) return null;
          const w = (sx(s.end) - sx(s.start)) * vis;
          const tone = s.p < 0 ? null : PCOL[s.p % PCOL.length];
          return (
            <g key={i}>
              <rect
                x={sx(s.start)}
                y={36}
                width={Math.max(0.01, w)}
                height={44}
                rx={4}
                fill={tone ? `var(--${tone}-soft)` : 'var(--surface-2)'}
                stroke={tone ? `var(--${tone})` : 'var(--border-strong)'}
                strokeDasharray={tone ? undefined : '4 3'}
                strokeWidth={1.6}
              />
              {vis > 0.5 && (
                <text x={sx(s.start) + w / 2} y={63} textAnchor="middle" fontSize={13} fontWeight={700} fill={tone ? `var(--${tone})` : 'var(--ink-3)'}>
                  {s.p < 0 ? 'idle' : procs[s.p].name}
                </text>
              )}
            </g>
          );
        })}
        {Array.from({ length: total + 1 }).map((_, i) => (
          <text key={i} x={sx(i)} y={96} textAnchor="middle" fontSize={10.5} fill="var(--ink-3)">
            {i}
          </text>
        ))}
        <line x1={sx(now)} x2={sx(now)} y1={30} y2={86} stroke="var(--accent)" strokeWidth={2.5} />
        {/* CPU and ready queue */}
        <text x={L} y={130} fontSize={12} fontWeight={700} fill="var(--ink)">
          CPU now:
        </text>
        <rect x={L + 64} y={114} width={70} height={26} rx={7} fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={L + 99} y={132} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--accent)">
          {finished ? 'done ✓' : running ? (running.p < 0 ? 'idle' : procs[running.p].name) : '—'}
        </text>
        <text x={L + 160} y={130} fontSize={12} fontWeight={700} fill="var(--ink)">
          Ready queue:
        </text>
        {readyQ.length === 0 && (
          <text x={L + 250} y={130} fontSize={12} fill="var(--ink-3)">
            (empty)
          </text>
        )}
        {readyQ.map((i, k) => (
          <g key={i} transform={`translate(${L + 250 + k * 62}, 114)`}>
            <rect width={54} height={26} rx={7} fill={`var(--${PCOL[i % PCOL.length]}-soft)`} stroke={`var(--${PCOL[i % PCOL.length]})`} />
            <text x={27} y={18} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={`var(--${PCOL[i % PCOL.length]})`}>
              {procs[i].name}
            </text>
          </g>
        ))}
        {/* table */}
        {['Process', 'Arrives', 'Needs', algo === 'priority' ? 'Priority' : '', 'Finishes', 'Waited', 'Turnaround'].map((h, j) => (
          <text key={h + j} x={L + j * 100} y={172} fontSize={11} fill="var(--ink-3)" fontWeight={700}>
            {h}
          </text>
        ))}
        {procs.map((p, i) => {
          const done = stats[i].completion <= now + 0.001;
          const cells = [p.name, String(p.arrival), String(p.burst), algo === 'priority' ? String(p.priority ?? '-') : '', done ? String(stats[i].completion) : '…', done ? String(stats[i].waiting) : '…', done ? String(stats[i].turnaround) : '…'];
          return cells.map((c, j) => (
            <text key={i + '-' + j} x={L + j * 100} y={192 + i * 19} fontSize={12} fontWeight={j === 0 ? 700 : 500} fill={j === 0 ? `var(--${PCOL[i % PCOL.length]})` : 'var(--ink)'}>
              {c}
            </text>
          ));
        })}
        <text x={L} y={292} fontSize={13} fontWeight={700} fill={finished ? 'var(--accent)' : 'var(--ink-3)'}>
          {finished ? `Average wait: ${avg('waiting')}   ·   Average turnaround: ${avg('turnaround')}   ·   Average response: ${avg('response')}` : `Time ${Math.floor(now)} of ${total}…`}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {(['fcfs', 'sjf', 'srtf', 'rr', 'priority'] as Algo[]).map((a) => (
            <button key={a} className={'btn' + (a === algo ? ' primary' : '')} onClick={() => setAlgo(a)}>
              {a === 'rr' ? 'Round Robin' : a === 'priority' ? 'Priority' : a.toUpperCase()}
            </button>
          ))}
          {algo === 'rr' && (
            <label className="slider" style={{ maxWidth: 200 }}>
              Time quantum: {q}
              <input type="range" min={1} max={4} value={q} onChange={(e) => setQ(+e.target.value)} />
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Page replacement ══════════════════════ */
type PAlgo = 'fifo' | 'lru' | 'opt';
interface PStep {
  ref: number;
  frames: (number | null)[];
  hit: boolean;
  slot: number; // frame that was used/filled
  evicted: number | null;
}
export function simulatePages(refs: number[], n: number, algo: PAlgo): PStep[] {
  const frames: (number | null)[] = Array(n).fill(null);
  const loadedAt: number[] = Array(n).fill(-1);
  const usedAt: number[] = Array(n).fill(-1);
  return refs.map((ref, t) => {
    const at = frames.indexOf(ref);
    if (at >= 0) {
      usedAt[at] = t;
      return { ref, frames: [...frames], hit: true, slot: at, evicted: null };
    }
    let slot = frames.indexOf(null);
    if (slot < 0) {
      if (algo === 'fifo') slot = loadedAt.indexOf(Math.min(...loadedAt));
      else if (algo === 'lru') slot = usedAt.indexOf(Math.min(...usedAt));
      else {
        const nextUse = frames.map((f) => {
          const k = refs.indexOf(f as number, t + 1);
          return k < 0 ? Infinity : k;
        });
        slot = nextUse.indexOf(Math.max(...nextUse));
      }
    }
    const evicted = frames[slot];
    frames[slot] = ref;
    loadedAt[slot] = t;
    usedAt[slot] = t;
    return { ref, frames: [...frames], hit: false, slot, evicted };
  });
}

export function PageReplacement({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const defRefs = Array.isArray(scene.refs) ? (scene.refs as number[]) : [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2];
  const [algo, setAlgo] = useState<PAlgo>(str(scene.algo, 'fifo') as PAlgo);
  const [n, setN] = useState(num(scene.frames, 3));
  const [refs, setRefs] = useState(defRefs);
  useEffect(() => {
    setAlgo(str(scene.algo, 'fifo') as PAlgo);
    setN(num(scene.frames, 3));
    setRefs(defRefs);
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [algo, n, refs]); // eslint-disable-line react-hooks/exhaustive-deps

  const steps = useMemo(() => simulatePages(refs, n, algo), [refs, n, algo]);
  const COL = 0.75;
  const shown = Math.min(steps.length, Math.floor(clock.t / COL) + 1);
  const faults = steps.slice(0, shown).filter((s) => !s.hit).length;
  const cw = Math.min(54, 700 / refs.length);
  const L = (800 - cw * refs.length) / 2 + 20;
  const rowH = 34;
  const top = 64;
  const H = top + n * rowH + 110;
  const cur = steps[shown - 1];

  return (
    <div>
      <svg className="svgwrap" viewBox={`0 0 800 ${H}`} role="img" aria-label="Page replacement simulation">
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {algo === 'fifo' ? 'FIFO: kick out the page that came in first' : algo === 'lru' ? 'LRU: kick out the page not used for the longest time' : 'Optimal: kick out the page needed furthest in the future'}
        </text>
        <text x={20} y={50} fontSize={11} fill="var(--ink-3)" fontWeight={700}>
          wants
        </text>
        {Array.from({ length: n }).map((_, r) => (
          <text key={r} x={20} y={top + r * rowH + 22} fontSize={11} fill="var(--ink-3)" fontWeight={700}>
            frame {r}
          </text>
        ))}
        {steps.map((s, c) => {
          if (c >= shown) return null;
          const x = L + c * cw;
          const isCur = c === shown - 1;
          return (
            <g key={c} opacity={isCur ? clamp01((clock.t - c * COL) / 0.25) : 1}>
              <rect x={x + 2} y={34} width={cw - 4} height={24} rx={6} fill={isCur ? 'var(--accent)' : 'var(--surface-2)'} />
              <text x={x + cw / 2} y={51} textAnchor="middle" fontSize={13} fontWeight={700} fill={isCur ? 'var(--accent-ink)' : 'var(--ink)'}>
                {s.ref}
              </text>
              {s.frames.map((f, r) => {
                const changed = r === s.slot;
                const tone = changed ? (s.hit ? 'res' : 'bad') : null;
                return (
                  <g key={r}>
                    <rect
                      x={x + 2}
                      y={top + r * rowH}
                      width={cw - 4}
                      height={rowH - 4}
                      rx={5}
                      fill={tone ? `var(--${tone}-soft)` : 'var(--surface)'}
                      stroke={tone ? `var(--${tone})` : 'var(--border)'}
                      strokeWidth={tone ? 2 : 1}
                    />
                    <text x={x + cw / 2} y={top + r * rowH + 20} textAnchor="middle" fontSize={13} fontWeight={changed ? 700 : 500} fill={f === null ? 'var(--ink-3)' : 'var(--ink)'}>
                      {f === null ? '·' : f}
                    </text>
                  </g>
                );
              })}
              <text x={x + cw / 2} y={top + n * rowH + 16} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={s.hit ? 'var(--res)' : 'var(--bad)'}>
                {s.hit ? 'hit' : 'fault'}
              </text>
            </g>
          );
        })}
        <text x={20} y={top + n * rowH + 52} fontSize={13.5} fontWeight={700} fill="var(--ink)">
          {cur
            ? cur.hit
              ? `Page ${cur.ref} is already in RAM: a hit, nothing to load.`
              : cur.evicted === null
                ? `Page ${cur.ref} is not in RAM: page fault. A frame is free, so load it there.`
                : `Page ${cur.ref} is not in RAM: page fault. RAM is full, so page ${cur.evicted} gets kicked out.`
            : ''}
        </text>
        <text x={20} y={top + n * rowH + 82} fontSize={13} fontWeight={700} fill="var(--accent)">
          Page faults: {faults} · Hits: {shown - faults} · Hit rate: {shown ? Math.round(((shown - faults) / shown) * 100) : 0}%
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {(['fifo', 'lru', 'opt'] as PAlgo[]).map((a) => (
            <button key={a} className={'btn' + (a === algo ? ' primary' : '')} onClick={() => setAlgo(a)}>
              {a === 'opt' ? 'Optimal' : a.toUpperCase()}
            </button>
          ))}
          <label className="slider" style={{ maxWidth: 200 }}>
            Frames in RAM: {n}
            <input type="range" min={1} max={5} value={n} onChange={(e) => setN(+e.target.value)} />
          </label>
          <button className="btn ghost" onClick={() => setRefs(Array.from({ length: 13 }, () => Math.floor(Math.random() * 6)))}>
            🎲 New random string
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Address translation ══════════════════════ */
const PAGE_TABLE = [5, 2, 7, 0, 3, 1, 6, 4]; // page → frame
const TLB_PAGES = [1, 3];
export function AddressTranslation({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [ps, setPs] = useState(num(scene.pageSize, 4096));
  const [va, setVa] = useState(num(scene.va, 20500));
  const [tlb, setTlb] = useState(bool(scene.tlb, false));
  const [fault, setFault] = useState(bool(scene.fault, false));
  useEffect(() => {
    setPs(num(scene.pageSize, 4096));
    setVa(num(scene.va, 20500));
    setTlb(bool(scene.tlb, false));
    setFault(bool(scene.fault, false));
  }, [scene]);
  useEffect(() => clock.restart(), [ps, va, tlb, fault]); // eslint-disable-line react-hooks/exhaustive-deps

  const maxVa = ps * 8 - 1;
  const v = Math.max(0, Math.min(maxVa, Math.floor(va) || 0));
  const page = Math.floor(v / ps);
  const offset = v % ps;
  const tlbHit = tlb && !fault && TLB_PAGES.includes(page);
  const frame = fault ? 6 : PAGE_TABLE[page];
  const pa = frame * ps + offset;
  const bits = Math.log2(ps);
  const t = clock.t;
  // phases (seconds): 0 split · 1 TLB · 2 page table · 3 fault handling · 4 result
  const tSplit = 0.2;
  const tTlb = 1.3;
  const tPt = tlb ? (tlbHit ? 99 : 2.5) : 1.3;
  const tFault = fault ? tPt + 1.3 : 99;
  const tDone = tlbHit ? 2.5 : fault ? tFault + 1.8 : tPt + 1.3;
  const on = (x: number) => clamp01((t - x) / 0.4);
  const hex = (x: number) => '0x' + x.toString(16).toUpperCase();

  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 330" role="img" aria-label="Virtual to physical address translation">
        {/* virtual address */}
        <g opacity={on(tSplit)}>
          <text x={20} y={26} fontSize={12} fontWeight={700} fill="var(--ink-3)">
            VIRTUAL ADDRESS (what the program uses)
          </text>
          <text x={20} y={52} fontSize={20} fontWeight={700} fill="var(--ink)">
            {v} <tspan fontSize={13} fill="var(--ink-3)">({hex(v)})</tspan>
          </text>
          <rect x={20} y={66} width={130} height={40} rx={8} fill="var(--req-soft)" stroke="var(--req)" strokeWidth={2} />
          <text x={85} y={84} textAnchor="middle" fontSize={11} fill="var(--req)" fontWeight={700}>
            page number
          </text>
          <text x={85} y={100} textAnchor="middle" fontSize={14} fill="var(--req)" fontWeight={700}>
            {page}
          </text>
          <rect x={154} y={66} width={150} height={40} rx={8} fill="var(--data-soft)" stroke="var(--data)" strokeWidth={2} />
          <text x={229} y={84} textAnchor="middle" fontSize={11} fill="var(--data)" fontWeight={700}>
            offset ({bits} bits)
          </text>
          <text x={229} y={100} textAnchor="middle" fontSize={14} fill="var(--data)" fontWeight={700}>
            {offset}
          </text>
          <text x={20} y={126} fontSize={11.5} fill="var(--ink-3)">
            page = {v} ÷ {ps} = {page} · offset = {v} mod {ps} = {offset}
          </text>
        </g>
        {/* TLB */}
        {tlb && (
          <g opacity={on(tTlb)}>
            <text x={350} y={26} fontSize={12} fontWeight={700} fill="var(--ink-3)">
              TLB (fast cache)
            </text>
            {TLB_PAGES.map((pg, i) => (
              <g key={pg}>
                <rect x={350} y={36 + i * 26} width={120} height={22} rx={5} fill={tlbHit && pg === page ? 'var(--res-soft)' : 'var(--surface-2)'} stroke={tlbHit && pg === page ? 'var(--res)' : 'var(--border)'} />
                <text x={360} y={51 + i * 26} fontSize={12} fill="var(--ink)">
                  page {pg} → frame {PAGE_TABLE[pg]}
                </text>
              </g>
            ))}
            <text x={350} y={104} fontSize={12.5} fontWeight={700} fill={tlbHit ? 'var(--res)' : 'var(--bad)'}>
              {tlbHit ? '✓ TLB hit: no page-table walk!' : '✕ TLB miss: check the page table'}
            </text>
          </g>
        )}
        {/* page table */}
        {!tlbHit && (
          <g opacity={on(tPt)}>
            <text x={350} y={140} fontSize={12} fontWeight={700} fill="var(--ink-3)">
              PAGE TABLE (kept by the OS)
            </text>
            {PAGE_TABLE.map((f, pg) => {
              const isMe = pg === page;
              const present = !(fault && isMe);
              const tone = isMe ? (present ? 'res' : 'bad') : null;
              return (
                <g key={pg}>
                  <rect
                    x={350 + (pg % 4) * 104}
                    y={150 + Math.floor(pg / 4) * 30}
                    width={98}
                    height={24}
                    rx={5}
                    fill={tone ? `var(--${tone}-soft)` : 'var(--surface)'}
                    stroke={tone ? `var(--${tone})` : 'var(--border)'}
                    strokeWidth={isMe ? 2 : 1}
                  />
                  <text x={358 + (pg % 4) * 104} y={166 + Math.floor(pg / 4) * 30} fontSize={11.5} fill="var(--ink)">
                    {pg} → {present ? `frame ${f}` : 'on disk'}
                  </text>
                </g>
              );
            })}
          </g>
        )}
        {fault && (
          <g opacity={on(tFault)}>
            <rect x={350} y={218} width={416} height={34} rx={8} fill="var(--bad-soft)" stroke="var(--bad)" />
            <text x={360} y={240} fontSize={12.5} fontWeight={700} fill="var(--bad)">
              Page fault! The OS loads page {page} from disk into frame {frame}, then retries.
            </text>
          </g>
        )}
        {/* result */}
        <g opacity={on(tDone)}>
          <text x={20} y={168} fontSize={12} fontWeight={700} fill="var(--ink-3)">
            PHYSICAL ADDRESS (real spot in RAM)
          </text>
          <rect x={20} y={178} width={130} height={40} rx={8} fill="var(--ok-soft)" stroke="var(--ok)" strokeWidth={2} />
          <text x={85} y={196} textAnchor="middle" fontSize={11} fill="var(--ok)" fontWeight={700}>
            frame number
          </text>
          <text x={85} y={212} textAnchor="middle" fontSize={14} fill="var(--ok)" fontWeight={700}>
            {frame}
          </text>
          <rect x={154} y={178} width={150} height={40} rx={8} fill="var(--data-soft)" stroke="var(--data)" strokeWidth={2} />
          <text x={229} y={196} textAnchor="middle" fontSize={11} fill="var(--data)" fontWeight={700}>
            same offset
          </text>
          <text x={229} y={212} textAnchor="middle" fontSize={14} fill="var(--data)" fontWeight={700}>
            {offset}
          </text>
          <text x={20} y={246} fontSize={20} fontWeight={700} fill="var(--ink)">
            {pa} <tspan fontSize={13} fill="var(--ink-3)">({hex(pa)})</tspan>
          </text>
          <text x={20} y={268} fontSize={11.5} fill="var(--ink-3)">
            physical = frame × page size + offset = {frame} × {ps} + {offset}
          </text>
        </g>
        <text x={20} y={312} fontSize={12.5} fontWeight={700} fill="var(--accent)">
          {t < tDone ? 'Translating…' : tlbHit ? 'Fast path: the TLB answered in about 1 ns.' : fault ? 'Slow path: the disk read took milliseconds, a million times slower than RAM.' : 'Done: the MMU did this in hardware, in nanoseconds.'}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          <label className="slider" style={{ flex: 0 }}>
            Virtual address (0–{maxVa})
            <input className="ipin" type="number" min={0} max={maxVa} value={va} onChange={(e) => setVa(+e.target.value)} />
          </label>
          <label className="slider" style={{ flex: 0 }}>
            Page size
            <select className="ipin" value={ps} onChange={(e) => setPs(+e.target.value)}>
              <option value={1024}>1 KB (1024)</option>
              <option value={4096}>4 KB (4096)</option>
            </select>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={tlb} onChange={(e) => setTlb(e.target.checked)} /> Use TLB
          </label>
          <label className="toggle">
            <input type="checkbox" checked={fault} onChange={(e) => setFault(e.target.checked)} /> Page not in RAM
          </label>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Race condition ══════════════════════ */
type Op = { th: 0 | 1 | -1; text: string; counter?: number; reg?: number; kind?: 'read' | 'write' | 'lock' | 'wait' | 'calc' };
const RACE: Op[] = [
  { th: 0, text: 'read counter → 0', reg: 0, kind: 'read' },
  { th: 1, text: 'read counter → 0', reg: 0, kind: 'read' },
  { th: 0, text: 'add 1 → 1', reg: 1, kind: 'calc' },
  { th: 1, text: 'add 1 → 1', reg: 1, kind: 'calc' },
  { th: 0, text: 'write 1', counter: 1, kind: 'write' },
  { th: 1, text: 'write 1 (overwrites!)', counter: 1, kind: 'write' },
];
const LOCKED: Op[] = [
  { th: 0, text: 'lock 🔒 (got it)', kind: 'lock' },
  { th: 1, text: 'lock? busy, wait…', kind: 'wait' },
  { th: 0, text: 'read counter → 0', reg: 0, kind: 'read' },
  { th: 0, text: 'add 1 → 1', reg: 1, kind: 'calc' },
  { th: 0, text: 'write 1, unlock 🔓', counter: 1, kind: 'write' },
  { th: 1, text: 'lock 🔒 (got it)', kind: 'lock' },
  { th: 1, text: 'read counter → 1', reg: 1, kind: 'read' },
  { th: 1, text: 'add 1 → 2', reg: 2, kind: 'calc' },
  { th: 1, text: 'write 2, unlock 🔓', counter: 2, kind: 'write' },
];
export function RaceCondition({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [mode, setMode] = useState<'race' | 'lock'>(str(scene.mode, 'race') === 'lock' ? 'lock' : 'race');
  useEffect(() => setMode(str(scene.mode, 'race') === 'lock' ? 'lock' : 'race'), [scene]);
  useEffect(() => clock.restart(), [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const ops = mode === 'race' ? RACE : LOCKED;
  const STEP = 1.0;
  const shown = Math.min(ops.length, Math.floor(clock.t / STEP));
  let counter = 0;
  const reg = [0, 0] as number[];
  const regSet = [false, false];
  ops.slice(0, shown).forEach((o) => {
    if (o.counter !== undefined) counter = o.counter;
    if (o.reg !== undefined && o.th >= 0) {
      reg[o.th] = o.reg;
      regSet[o.th] = true;
    }
  });
  const last = shown > 0 ? ops[shown - 1] : null;
  const finished = shown >= ops.length;
  const colX = [130, 670];
  const rowY = (i: number) => 60 + i * 26;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 330" role="img" aria-label="Race condition demo">
        {['Thread 1', 'Thread 2'].map((name, th) => (
          <g key={name}>
            <rect x={colX[th] - 110} y={14} width={220} height={30} rx={8} fill={`var(--${th ? 'ctrl' : 'req'}-soft)`} stroke={`var(--${th ? 'ctrl' : 'req'})`} />
            <text x={colX[th]} y={34} textAnchor="middle" fontSize={13} fontWeight={700} fill={`var(--${th ? 'ctrl' : 'req'})`}>
              {name} · my copy: {regSet[th] ? reg[th] : '–'}
            </text>
          </g>
        ))}
        {ops.slice(0, shown).map((o, i) => {
          const x = colX[o.th as number];
          const isLast = i === shown - 1;
          const tone = o.kind === 'write' ? 'data' : o.kind === 'lock' ? 'ok' : o.kind === 'wait' ? 'bad' : o.th ? 'ctrl' : 'req';
          return (
            <g key={i} opacity={isLast ? clamp01((clock.t - i * STEP - STEP) / 0.3 + 1) : 0.85}>
              <rect x={x - 105} y={rowY(i)} width={210} height={22} rx={6} fill={isLast ? `var(--${tone}-soft)` : 'var(--surface)'} stroke={`var(--${tone})`} strokeWidth={isLast ? 2 : 1} />
              <text x={x} y={rowY(i) + 15} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--ink)">
                {i + 1}. {o.text}
              </text>
              {isLast && (o.kind === 'read' || o.kind === 'write') && (
                <line
                  x1={o.kind === 'read' ? 400 : x + (o.th ? -105 : 105)}
                  y1={o.kind === 'read' ? 140 : rowY(i) + 11}
                  x2={o.kind === 'read' ? x + (o.th ? -105 : 105) : 400}
                  y2={o.kind === 'read' ? rowY(i) + 11 : 140}
                  stroke={`var(--${o.kind === 'read' ? 'req' : 'data'})`}
                  strokeWidth={2.5}
                  markerEnd="url(#rc-arrow)"
                />
              )}
            </g>
          );
        })}
        <defs>
          <marker id="rc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--ink-2)" />
          </marker>
        </defs>
        <rect x={340} y={112} width={120} height={60} rx={12} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={2} />
        <text x={400} y={132} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--ink-3)">
          SHARED counter
        </text>
        <text x={400} y={160} textAnchor="middle" fontSize={24} fontWeight={700} fill="var(--ink)">
          {counter}
        </text>
        <text x={400} y={312} textAnchor="middle" fontSize={14} fontWeight={700} fill={finished ? (counter === 2 ? 'var(--res)' : 'var(--bad)') : 'var(--ink-3)'}>
          {finished
            ? counter === 2
              ? 'Both updates counted: counter = 2 ✓ (the lock made them take turns)'
              : 'Expected 2, got 1 ✕: one update was lost!'
            : last
              ? `${last.th === 0 ? 'Thread 1' : 'Thread 2'}: ${last.text}`
              : 'Both threads want to do counter++ …'}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          <button className={'btn' + (mode === 'race' ? ' primary' : '')} onClick={() => setMode('race')}>
            No lock (race)
          </button>
          <button className={'btn' + (mode === 'lock' ? ' primary' : '')} onClick={() => setMode('lock')}>
            With a lock 🔒
          </button>
        </div>
      </div>
    </div>
  );
}
