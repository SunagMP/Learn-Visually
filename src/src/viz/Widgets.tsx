import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { CustomScene, CustomWidget } from '../content/types';
import { useClock, clamp01 } from '../engine/clock';
import { AddressTranslation, PageReplacement, RaceCondition, SchedulerSim } from './OsWidgets';
import { DockerLayers, PipelineRun, RolloutSim, ScalingSim } from './DevopsWidgets';
import { MetricsDashboard } from './MetricsDashboard';
import { IndexViz, IsolationViz, JoinViz, SqlExecOrder, WindowViz } from './SqlWidgets';
import { SqlPlayground } from './SqlPlayground';
import { ArrayPointers, BigOChart, HashTableViz, LinearDS, SortViz } from './DsaWidgetsA';
import { DPTable, GraphViz, RecursionTree, TreeViz } from './DsaWidgetsB';

const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

/* ───────────── Bandwidth vs latency pipe ───────────── */
function fmtTime(ms: number) {
  if (ms < 1000) return `${ms.toFixed(0)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
export function BandwidthPipe({ scene }: { scene: CustomScene }) {
  const [bw, setBw] = useState(num(scene.bandwidth, 50));
  const [lat, setLat] = useState(num(scene.latency, 40));
  const [size, setSize] = useState(num(scene.size, 2));
  useEffect(() => {
    setBw(num(scene.bandwidth, 50));
    setLat(num(scene.latency, 40));
    setSize(num(scene.size, 2));
  }, [scene]);
  const clock = useClock();
  const transfer = (size * 8 * 1000) / bw; // ms
  const total = lat + transfer;
  const pipeH = 14 + (Math.log10(bw) / 3) * 70; // 1..1000 Mbps
  const pipeLen = 220 + Math.min(1, lat / 300) * 300;
  const dots = Math.round(Math.min(16, 3 + bw / 30));
  const travel = 0.6 + lat / 120;
  const x0 = (800 - pipeLen) / 2;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 300" role="img" aria-label="Bandwidth and latency pipe">
        <text x={x0 - 14} y={150} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--ink)">
          Sender
        </text>
        <text x={x0 + pipeLen + 14} y={150} fontSize={13} fontWeight={700} fill="var(--ink)">
          Receiver
        </text>
        <motion.rect
          x={x0}
          animate={{ y: 145 - pipeH / 2, height: pipeH, width: pipeLen }}
          rx={pipeH / 2}
          fill="var(--req-soft)"
          stroke="var(--req)"
          strokeWidth={2}
        />
        {Array.from({ length: dots }).map((_, i) => {
          const u = (clock.t / travel + i / dots) % 1;
          return (
            <circle
              key={i}
              r={Math.max(3, pipeH / 7)}
              cy={145 + ((i % 3) - 1) * (pipeH / 4)}
              cx={x0 + 8 + u * (pipeLen - 16)}
              fill="var(--data)"
              opacity={Math.min(1, u * 8, (1 - u) * 8)}
            />
          );
        })}
        <line x1={x0} x2={x0 + pipeLen} y1={225} y2={225} stroke="var(--ink-3)" markerEnd="url(#bp-a)" markerStart="url(#bp-a)" />
        <defs>
          <marker id="bp-a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--ink-3)" />
          </marker>
        </defs>
        <text x={400} y={246} textAnchor="middle" fontSize={12} fill="var(--ink-2)">
          length = latency ({lat} ms one way)
        </text>
        <text x={400} y={145 - pipeH / 2 - 12} textAnchor="middle" fontSize={12} fill="var(--ink-2)">
          width = bandwidth ({bw} Mbps)
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          <label className="slider">
            Bandwidth: {bw} Mbps
            <input type="range" min={1} max={1000} value={bw} onChange={(e) => setBw(+e.target.value)} />
          </label>
          <label className="slider">
            Latency: {lat} ms
            <input type="range" min={1} max={300} value={lat} onChange={(e) => setLat(+e.target.value)} />
          </label>
          <label className="slider">
            File size: {size} MB
            <input type="range" min={0.01} max={100} step={0.01} value={size} onChange={(e) => setSize(+e.target.value)} />
          </label>
        </div>
        <div className="kv" style={{ marginTop: 10 }}>
          <div>
            <small>Latency part</small>
            <b>{fmtTime(lat)}</b>
          </div>
          <div>
            <small>Transfer part</small>
            <b>{fmtTime(transfer)}</b>
          </div>
          <div>
            <small>Total (approx.)</small>
            <b>{fmtTime(total)}</b>
          </div>
          <div>
            <small>Dominated by</small>
            <b>{lat > transfer ? 'Latency' : 'Bandwidth'}</b>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Subnet calculator / IP bits ───────────── */
const parseIp = (s: string) => {
  const p = s.trim().split('.');
  if (p.length !== 4) return null;
  const n = p.map((x) => (/^\d{1,3}$/.test(x) ? +x : NaN));
  if (n.some((x) => isNaN(x) || x > 255)) return null;
  return ((n[0] << 24) >>> 0) + (n[1] << 16) + (n[2] << 8) + n[3];
};
const ipStr = (v: number) => [24, 16, 8, 0].map((s) => (v >>> s) & 255).join('.');

export function SubnetCalc({ scene, showPrefix = true }: { scene: CustomScene; showPrefix?: boolean }) {
  const [ip, setIp] = useState(str(scene.ip, '192.168.10.77'));
  const [prefix, setPrefix] = useState(num(scene.prefix, 24));
  useEffect(() => {
    setIp(str(scene.ip, '192.168.10.77'));
    setPrefix(num(scene.prefix, 24));
  }, [scene]);
  const v = parseIp(ip);
  const usePrefix = showPrefix ? prefix : 32;
  const mask = usePrefix === 0 ? 0 : (0xffffffff << (32 - usePrefix)) >>> 0;
  const net = v === null ? 0 : (v & mask) >>> 0;
  const bcast = (net | (~mask >>> 0)) >>> 0;
  const hosts = usePrefix >= 31 ? (usePrefix === 32 ? 1 : 2) : 2 ** (32 - usePrefix) - 2;
  const bits = v === null ? [] : Array.from({ length: 32 }, (_, i) => (v >>> (31 - i)) & 1);
  const cls =
    v === null
      ? ''
      : (v >>> 24) === 10 || ((v >>> 20) & 0xfff) === 0xac1 || ((v >>> 16) & 0xffff) === 0xc0a8
        ? 'Private (RFC 1918)'
        : (v >>> 24) === 127
          ? 'Loopback'
          : ((v >>> 16) & 0xffff) === 0xa9fe
            ? 'Link-local'
            : 'Public';
  return (
    <div className="widget">
      <div className="widget-row">
        <label className="slider" style={{ flex: 0 }}>
          IPv4 address
          <input className="ipin" value={ip} onChange={(e) => setIp(e.target.value)} spellCheck={false} />
        </label>
        {showPrefix && (
          <label className="slider">
            Prefix length: /{prefix}
            <input type="range" min={8} max={32} value={prefix} onChange={(e) => setPrefix(+e.target.value)} />
          </label>
        )}
      </div>
      {v === null ? (
        <p className="muted">Type a valid address like 10.0.4.12</p>
      ) : (
        <>
          <div className="bits" aria-label="Address in binary">
            {[0, 1, 2, 3].map((o) => (
              <div key={o} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <div className="octet">
                  {bits.slice(o * 8, o * 8 + 8).map((b, i) => (
                    <motion.span
                      key={i}
                      layout
                      className={'bit ' + (o * 8 + i < usePrefix && showPrefix ? 'net' : showPrefix ? 'host' : 'net')}
                    >
                      {b}
                    </motion.span>
                  ))}
                </div>
                <span className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
                  {(v >>> (24 - o * 8)) & 255}
                </span>
              </div>
            ))}
          </div>
          {showPrefix ? (
            <>
              <div style={{ display: 'flex', gap: 14, fontSize: 12, marginBottom: 10 }} className="mono">
                <span>
                  <span className="bit net" style={{ display: 'inline-grid', width: 12, height: 12 }} /> network bits ({usePrefix})
                </span>
                <span>
                  <span className="bit host" style={{ display: 'inline-grid', width: 12, height: 12 }} /> host bits ({32 - usePrefix})
                </span>
              </div>
              <div className="kv">
                <div>
                  <small>Network</small>
                  <b>
                    {ipStr(net)}/{usePrefix}
                  </b>
                </div>
                <div>
                  <small>Subnet mask</small>
                  <b>{ipStr(mask)}</b>
                </div>
                <div>
                  <small>Broadcast</small>
                  <b>{ipStr(bcast)}</b>
                </div>
                <div>
                  <small>Usable hosts</small>
                  <b>{hosts.toLocaleString()}</b>
                </div>
                <div>
                  <small>First host</small>
                  <b>{usePrefix >= 31 ? ipStr(net) : ipStr(net + 1)}</b>
                </div>
                <div>
                  <small>Last host</small>
                  <b>{usePrefix >= 31 ? ipStr(bcast) : ipStr(bcast - 1)}</b>
                </div>
              </div>
            </>
          ) : (
            <div className="kv">
              <div>
                <small>Decimal</small>
                <b>{ip}</b>
              </div>
              <div>
                <small>As one 32-bit number</small>
                <b>{v.toLocaleString()}</b>
              </div>
              <div>
                <small>Hex</small>
                <b>0x{v.toString(16).padStart(8, '0').toUpperCase()}</b>
              </div>
              <div>
                <small>Type</small>
                <b>{cls}</b>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ───────────── Sliding window ───────────── */
type PktState = 'wait' | 'flight' | 'acked' | 'lost';
export function SlidingWindow({ scene }: { scene: CustomScene }) {
  const TOTAL = 12;
  const [win, setWin] = useState(num(scene.window, 4));
  const [lossOn, setLossOn] = useState(bool(scene.loss, false));
  const [st, setSt] = useState<{ s: PktState[]; age: number[]; lostOnce: boolean; log: string; t: number }>(() => init());
  function init() {
    return { s: Array(TOTAL).fill('wait') as PktState[], age: Array(TOTAL).fill(0), lostOnce: false, log: 'Ready', t: 0 };
  }
  useEffect(() => {
    setWin(num(scene.window, 4));
    setLossOn(bool(scene.loss, false));
    setSt(init());
  }, [scene]);
  const winRef = useRef(win);
  winRef.current = win;
  const lossRef = useRef(lossOn);
  lossRef.current = lossOn;

  // advance the simulation one tick every 0.75 s of (speed-scaled) animation time
  const clock = useClock();
  const tick = Math.floor(clock.t / 0.75);
  const lastTick = useRef(0);
  useEffect(() => {
    if (tick < lastTick.current) {
      setSt(init()); // clock restarted (Replay)
      lastTick.current = 0;
      return;
    }
    const n = tick - lastTick.current;
    lastTick.current = tick;
    if (n > 0) setSt((prev) => {
      let cur = prev;
      for (let k = 0; k < n; k++) cur = stepSim(cur);
      return cur;
    });
  }, [tick]);
  function stepSim(prev: typeof st): typeof st {
        const s = [...prev.s];
        const age = [...prev.age];
        let { lostOnce } = prev;
        let log = prev.log;
        for (let i = 0; i < TOTAL; i++) {
          if (s[i] === 'flight') {
            age[i]++;
            if (age[i] >= 3) {
              s[i] = 'acked';
              log = `ACK ${i + 1} received`;
            }
          } else if (s[i] === 'lost') {
            age[i]++;
            if (age[i] >= 5) {
              s[i] = 'flight';
              age[i] = 0;
              log = `Timeout! Retransmitting ${i + 1}`;
            }
          }
        }
        const base = s.findIndex((x) => x !== 'acked');
        if (base === -1) {
          return { ...prev, s, age, log: 'All 12 segments delivered ✓', t: prev.t + 1 };
        }
        for (let i = base; i < Math.min(TOTAL, base + winRef.current); i++) {
          if (s[i] === 'wait') {
            if (lossRef.current && !lostOnce && i === 4) {
              s[i] = 'lost';
              lostOnce = true;
              log = `Segment ${i + 1} lost on the wire`;
            } else {
              s[i] = 'flight';
              log = `Sent segment ${i + 1}`;
            }
            age[i] = 0;
            break; // one send per tick
          }
        }
        return { s, age, lostOnce, log, t: prev.t + 1 };
}

  const base = st.s.findIndex((x) => x !== 'acked');
  const b = base === -1 ? TOTAL : base;
  const bw = 52;
  const x0 = (800 - TOTAL * bw) / 2;
  const color = (s: PktState) =>
    s === 'acked' ? ['var(--res-soft)', 'var(--res)'] : s === 'flight' ? ['var(--req-soft)', 'var(--req)'] : s === 'lost' ? ['var(--bad-soft)', 'var(--bad)'] : ['var(--surface)', 'var(--border-strong)'];
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 260" role="img" aria-label="Sliding window">
        <text x={x0} y={34} fontSize={12} fill="var(--ink-3)">
          Sender’s byte stream (segments 1–12)
        </text>
        <motion.rect
          y={48}
          height={70}
          rx={10}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={3}
          animate={{ x: x0 + b * bw - 4, width: Math.min(win, TOTAL - b) * bw + 8 }}
          transition={{ type: 'spring', stiffness: 200, damping: 24 }}
        />
        {st.s.map((s, i) => {
          const [f, k] = color(s);
          return (
            <g key={i}>
              <rect x={x0 + i * bw + 4} y={56} width={bw - 8} height={54} rx={8} fill={f} stroke={k} strokeWidth={1.6} />
              <text x={x0 + i * bw + bw / 2} y={89} textAnchor="middle" fontSize={14} fontWeight={700} fill={k}>
                {i + 1}
              </text>
            </g>
          );
        })}
        <motion.text animate={{ x: x0 + b * bw }} y={140} fontSize={12} fill="var(--accent)" fontWeight={700}>
          ← window = {win} segments →
        </motion.text>
        {[
          ['var(--res)', 'acknowledged'],
          ['var(--req)', 'in flight'],
          ['var(--bad)', 'lost'],
          ['var(--border-strong)', 'not sent yet'],
        ].map(([c, l], i) => (
          <g key={l} transform={`translate(${x0 + i * 150}, 180)`}>
            <rect width={14} height={14} rx={3} fill="none" stroke={c} strokeWidth={2} />
            <text x={20} y={12} fontSize={12} fill="var(--ink-2)">
              {l}
            </text>
          </g>
        ))}
        <text x={400} y={235} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--ink)">
          {st.log}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          <label className="slider">
            Window size: {win}
            <input type="range" min={1} max={8} value={win} onChange={(e) => setWin(+e.target.value)} />
          </label>
          <label className="toggle">
            <input type="checkbox" checked={lossOn} onChange={(e) => setLossOn(e.target.checked)} /> Lose segment 5
          </label>
          <button className="btn" onClick={() => clock.restart()}>
            ↻ Restart
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Congestion window chart ───────────── */
export function CwndChart({ scene }: { scene: CustomScene }) {
  const series = useMemo(() => {
    const pts: { r: number; c: number; ev?: string }[] = [];
    let c = 1;
    let ss = 32;
    for (let r = 0; r <= 30; r++) {
      let ev: string | undefined;
      if (r === 13) {
        ev = '3 dup ACKs';
        ss = Math.floor(c / 2);
        c = ss;
      } else if (r === 22) {
        ev = 'timeout';
        ss = Math.floor(c / 2);
        c = 1;
      }
      pts.push({ r, c, ev });
      if (ev) continue;
      c = c < ss ? Math.min(c * 2, ss) : c + 2;
    }
    return pts;
  }, []);
  const upTo = Math.min(num(scene.upTo, 30), 30);
  const draw = clamp01(useClock().t / 2.4);
  const W = 800;
  const H = 330;
  const L = 60;
  const B = 280;
  const sx = (r: number) => L + (r / 30) * (W - L - 30);
  const max = 50;
  const sy = (c: number) => B - (c / max) * (B - 30);
  const shown = series.filter((p) => p.r <= upTo);
  const d = shown.map((p, i) => `${i ? 'L' : 'M'}${sx(p.r)} ${sy(p.c)}`).join(' ');
  return (
    <svg className="svgwrap" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Congestion window over time">
      {[0, 10, 20, 30, 40, 50].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - 30} y1={sy(v)} y2={sy(v)} stroke="var(--border)" />
          <text x={L - 8} y={sy(v) + 4} textAnchor="end" fontSize={11} fill="var(--ink-3)">
            {v}
          </text>
        </g>
      ))}
      <text x={18} y={150} fontSize={11.5} fill="var(--ink-2)" transform="rotate(-90 18 150)" textAnchor="middle">
        cwnd (segments)
      </text>
      <text x={(W + L) / 2} y={318} textAnchor="middle" fontSize={11.5} fill="var(--ink-2)">
        time (round trips)
      </text>
      <line x1={L} x2={W - 30} y1={sy(32)} y2={sy(32)} stroke="var(--data)" strokeDasharray="5 5" />
      <text x={W - 34} y={sy(32) - 6} textAnchor="end" fontSize={11} fill="var(--data)">
        initial ssthresh
      </text>
      <rect x={sx(0)} y={30} width={sx(6) - sx(0)} height={B - 30} fill="var(--req-soft)" opacity={0.5} />
      <text x={sx(3)} y={46} textAnchor="middle" fontSize={11} fill="var(--req)" fontWeight={700}>
        slow start
      </text>
      {upTo > 6 && (
        <text x={sx(9.5)} y={46} textAnchor="middle" fontSize={11} fill="var(--ok)" fontWeight={700}>
          congestion avoidance
        </text>
      )}
      <path
        d={d}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={3}
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - draw}
      />
      {draw >= 1 && shown
        .filter((p) => p.ev)
        .map((p) => (
          <g key={p.r}>
            <circle cx={sx(p.r)} cy={sy(p.c)} r={5} fill="var(--bad)" />
            <text x={sx(p.r) + 8} y={sy(p.c) - 10} fontSize={11.5} fill="var(--bad)" fontWeight={700}>
              {p.ev} → {p.ev === 'timeout' ? 'cwnd = 1' : 'cwnd ÷ 2'}
            </text>
          </g>
        ))}
    </svg>
  );
}

/* ───────────── Head-of-line blocking ───────────── */
type Mode = 'h1' | 'h2' | 'h3';
export function HolBlocking({ scene }: { scene: CustomScene }) {
  const [mode, setMode] = useState<Mode>((str(scene.mode, 'h1') as Mode) || 'h1');
  const [loss, setLoss] = useState(bool(scene.loss, false));
  const clock = useClock();
  const SLOT_T = 0.45; // seconds of animation per time slot
  const seen = (slotT: number, dur = 0.25) => clamp01((clock.t - slotT * SLOT_T) / dur);
  useEffect(() => {
    setMode((str(scene.mode, 'h1') as Mode) || 'h1');
    setLoss(bool(scene.loss, false));
  }, [scene]);
  useEffect(() => clock.restart(), [mode, loss]);
  const streams = [
    { name: 'index.html', tone: 'req' },
    { name: 'style.css', tone: 'ctrl' },
    { name: 'app.js', tone: 'data' },
  ];
  // schedule: [stream, slot, lost?]
  const frames: { s: number; t: number; lost?: boolean; retx?: boolean }[] = [];
  const LOSS_AT = 1; // the 2nd frame sent is lost
  if (mode === 'h1') {
    let t = 0;
    for (let s = 0; s < 3; s++)
      for (let f = 0; f < 3; f++) {
        const idx = s * 3 + f;
        if (loss && idx === LOSS_AT) {
          frames.push({ s, t, lost: true });
          t += 2;
          frames.push({ s, t, retx: true });
        } else frames.push({ s, t });
        t++;
      }
  } else if (!loss) {
    for (let i = 0; i < 9; i++) frames.push({ s: i % 3, t: i });
  } else if (mode === 'h2') {
    // frame 1 lost → TCP holds back EVERYTHING after it until the retransmission at t3
    frames.push({ s: 0, t: 0 }, { s: 1, t: 1, lost: true }, { s: 1, t: 3, retx: true });
    for (let i = 2; i < 9; i++) frames.push({ s: i % 3, t: i + 2 });
  } else {
    // QUIC: only stream 1 waits; streams 0 and 2 keep flowing
    frames.push({ s: 0, t: 0 }, { s: 1, t: 1, lost: true }, { s: 2, t: 2 }, { s: 0, t: 3 }, { s: 1, t: 4, retx: true });
    for (let i = 4; i < 9; i++) frames.push({ s: i % 3, t: i + 1 });
  }
  const stallBand = loss && mode !== 'h3' ? (mode === 'h1' ? [2, 3] : [2, 3]) : null;
  const finish = streams.map((_, s) => Math.max(...frames.filter((f) => f.s === s).map((f) => f.t)) + 1);
  const slot = 56;
  const L = 130;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 270" role="img" aria-label="Head-of-line blocking comparison">
        <text x={L} y={24} fontSize={12} fill="var(--ink-3)">
          {mode === 'h1'
            ? 'HTTP/1.1 — one connection, responses strictly one after another'
            : mode === 'h2'
              ? 'HTTP/2 — streams interleaved on ONE TCP connection'
              : 'HTTP/3 — independent streams over QUIC (UDP)'}
        </text>
        {streams.map((st, s) => (
          <g key={st.name}>
            <text x={L - 12} y={70 + s * 60} textAnchor="end" fontSize={12.5} fontWeight={700} fill="var(--ink)">
              {st.name}
            </text>
            <line x1={L} x2={780} y1={65 + s * 60} y2={65 + s * 60} stroke="var(--border)" />
            <text x={L + finish[s] * slot + 6} y={70 + s * 60} fontSize={11} fill="var(--ink-3)">
              done @ t{finish[s]}
            </text>
          </g>
        ))}
        <g>
          {stallBand && (
            <g opacity={seen(2, 0.4)}>
              <rect
                x={L + stallBand[0] * slot}
                y={40}
                width={(stallBand[1] - stallBand[0]) * slot}
                height={170}
                fill="var(--bad-soft)"
                opacity={0.7}
                rx={6}
              />
              <text x={L + stallBand[0] * slot + 4} y={222} fontSize={10.5} fill="var(--bad)" fontWeight={700}>
                {mode === 'h2' ? 'all streams blocked' : 'waiting'}
              </text>
            </g>
          )}
          {frames.map((f, i) => (
            <rect
              key={i}
              x={L + f.t * slot + 3}
              y={50 + f.s * 60}
              width={Math.max(0.01, (slot - 6) * seen(f.t))}
              opacity={seen(f.t)}
              height={30}
              rx={7}
              fill={f.lost ? 'var(--bad-soft)' : `var(--${streams[f.s].tone}-soft)`}
              stroke={f.lost ? 'var(--bad)' : `var(--${streams[f.s].tone})`}
              strokeWidth={f.retx ? 2.6 : 1.5}
              strokeDasharray={f.retx ? '4 3' : undefined}
            />
          ))}
          {frames
            .filter((f) => f.lost || f.retx)
            .map((f, i) => (
              <text
                key={'t' + i}
                opacity={seen(f.t + 0.3)}
                x={L + f.t * slot + slot / 2}
                y={70 + f.s * 60}
                textAnchor="middle"
                fontSize={12}
                fontWeight={700}
                fill={f.lost ? 'var(--bad)' : 'var(--ink)'}
              >
                {f.lost ? '✕ lost' : 'resend'}
              </text>
            ))}
        </g>
        <text x={L} y={245} fontSize={12.5} fontWeight={700} fill="var(--ink)">
          Page ready at t{Math.max(...finish)}
          {loss && mode === 'h2' ? ' — one lost TCP packet stalled every stream' : ''}
          {loss && mode === 'h3' ? ' — only the stream that lost a packet waited' : ''}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {(['h1', 'h2', 'h3'] as Mode[]).map((m) => (
            <button key={m} className={'btn' + (m === mode ? ' primary' : '')} onClick={() => setMode(m)}>
              {m === 'h1' ? 'HTTP/1.1' : m === 'h2' ? 'HTTP/2' : 'HTTP/3'}
            </button>
          ))}
          <label className="toggle">
            <input type="checkbox" checked={loss} onChange={(e) => setLoss(e.target.checked)} /> Lose one packet
          </label>
        </div>
      </div>
    </div>
  );
}

export function Widget({ widget, scene }: { widget: CustomWidget; scene: CustomScene }) {
  switch (widget) {
    case 'BandwidthPipe':
      return <BandwidthPipe scene={scene} />;
    case 'SubnetCalc':
      return <SubnetCalc scene={scene} />;
    case 'IpBits':
      return <SubnetCalc scene={scene} showPrefix={false} />;
    case 'SlidingWindow':
      return <SlidingWindow scene={scene} />;
    case 'CwndChart':
      return <CwndChart scene={scene} />;
    case 'HolBlocking':
      return <HolBlocking scene={scene} />;
    case 'SchedulerSim':
      return <SchedulerSim scene={scene} />;
    case 'PageReplacement':
      return <PageReplacement scene={scene} />;
    case 'AddressTranslation':
      return <AddressTranslation scene={scene} />;
    case 'RaceCondition':
      return <RaceCondition scene={scene} />;
    case 'PipelineRun':
      return <PipelineRun scene={scene} />;
    case 'RolloutSim':
      return <RolloutSim scene={scene} />;
    case 'ScalingSim':
      return <ScalingSim scene={scene} />;
    case 'DockerLayers':
      return <DockerLayers scene={scene} />;
    case 'MetricsDashboard':
      return <MetricsDashboard scene={scene} />;
    case 'SqlPlayground':
      return <SqlPlayground scene={scene} />;
    case 'SqlExecOrder':
      return <SqlExecOrder scene={scene} />;
    case 'JoinViz':
      return <JoinViz scene={scene} />;
    case 'IndexViz':
      return <IndexViz scene={scene} />;
    case 'WindowViz':
      return <WindowViz scene={scene} />;
    case 'IsolationViz':
      return <IsolationViz scene={scene} />;
    case 'BigOChart':
      return <BigOChart scene={scene} />;
    case 'ArrayPointers':
      return <ArrayPointers scene={scene} />;
    case 'SortViz':
      return <SortViz scene={scene} />;
    case 'LinearDS':
      return <LinearDS scene={scene} />;
    case 'HashTableViz':
      return <HashTableViz scene={scene} />;
    case 'TreeViz':
      return <TreeViz scene={scene} />;
    case 'GraphViz':
      return <GraphViz scene={scene} />;
    case 'DPTable':
      return <DPTable scene={scene} />;
    case 'RecursionTree':
      return <RecursionTree scene={scene} />;
  }
}
