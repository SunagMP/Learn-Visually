import { useEffect, useRef, useState } from 'react';
import type { CustomScene } from '../content/types';
import { useClock } from '../engine/clock';

const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

type AlertKind = 'errors' | 'latency' | 'cpu';
type AlertState = 'ok' | 'pending' | 'firing';
interface Sample {
  rps: number;
  err: number; // %
  p95: number; // ms
  cpu: number; // %
  mem: number; // %
  pending: number; // pods waiting
}

const N = 60; // samples on screen
const TICK = 0.5; // seconds of animation time per sample
const FOR_TICKS = 8; // "for: 5m" compressed to 8 samples (4 s)

const RULES: Record<AlertKind, { name: string; expr: string; threshold: number; unit: string; pick: (s: Sample) => number }> = {
  errors: {
    name: 'TaskBoardHighErrorRate',
    expr: 'sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 0.05',
    threshold: 5,
    unit: '%',
    pick: (s) => s.err,
  },
  latency: {
    name: 'TaskBoardSlowRequests',
    expr: 'histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m]))) > 0.5',
    threshold: 500,
    unit: ' ms',
    pick: (s) => s.p95,
  },
  cpu: {
    name: 'TaskBoardCPUHigh',
    expr: 'avg(rate(container_cpu_usage_seconds_total{container="taskboard-api"}[5m])) / avg(kube_pod_container_resource_requests{resource="cpu"}) > 0.9',
    threshold: 90,
    unit: '%',
    pick: (s) => s.cpu,
  },
};

export interface AlertModel {
  state: AlertState;
  /** consecutive samples over the threshold */
  over: number;
  /** samples since the alert started firing (-1 when not firing) */
  firingFor: number;
  paged: boolean;
  log: string[];
}
export const ALERT_START: AlertModel = { state: 'ok', over: 0, firingFor: -1, paged: false, log: [] };
const PAGE_AFTER = 3; // samples between FIRING and the page reaching on-call

/** Pure alert state machine: OK → PENDING (over threshold) → FIRING (after "for") → paged → RESOLVED. */
export function stepAlert(prev: AlertModel, fresh: Sample[], kind: AlertKind): AlertModel {
  const rule = RULES[kind];
  let { state, over, firingFor, paged, log } = prev;
  for (const s of fresh) {
    const bad = rule.pick(s) > rule.threshold;
    over = bad ? over + 1 : 0;
    if (bad && state === 'ok') {
      state = 'pending';
      log = [...log, `PENDING: ${rule.name} (waiting “for: 5m” to be sure it’s real)`];
    } else if (bad && state === 'pending' && over >= FOR_TICKS) {
      state = 'firing';
      firingFor = 0;
      log = [...log, `FIRING: ${rule.name} → Alertmanager`];
    } else if (!bad && state !== 'ok') {
      log = [...log, state === 'firing' ? `RESOLVED: ${rule.name} ✓ (on-call gets an “all clear”)` : 'back to OK: it was just a blip'];
      state = 'ok';
      firingFor = -1;
      paged = false;
    } else if (state === 'firing') {
      firingFor++;
      if (!paged && firingFor >= PAGE_AFTER) {
        paged = true;
        log = [...log, '📟 PagerDuty paged the on-call engineer · 💬 posted to the Teams channel #taskboard-alerts'];
      }
    }
  }
  return { state, over, firingFor, paged, log: log.slice(-3) };
}

export function makeSample(t: number, rps: number, errors: boolean, slowDb: boolean, cpuSpike: boolean): Sample {
  const wave = Math.sin(t / 3) * 0.06 + Math.sin(t * 1.7) * 0.03;
  const jitter = () => (Math.random() - 0.5) * 2;
  const r = Math.max(0, rps * (1 + wave) + jitter() * rps * 0.03);
  const cpu = Math.min(100, cpuSpike ? 94 + jitter() * 3 : 18 + r / 25 + jitter() * 3);
  return {
    rps: r,
    err: errors ? 9 + jitter() * 2 : Math.max(0, 0.4 + jitter() * 0.3),
    p95: slowDb ? 950 + jitter() * 120 : 110 + r / 18 + jitter() * 12,
    cpu,
    mem: 52 + r / 80 + jitter() * 2,
    pending: cpu > 88 ? Math.round(2 + Math.random() * 2) : 0,
  };
}

function Panel({
  x,
  y,
  title,
  values,
  max,
  unit,
  query,
  threshold,
  tone,
  fmt,
}: {
  x: number;
  y: number;
  title: string;
  values: number[];
  max: number;
  unit: string;
  query: string;
  threshold?: number;
  tone: string;
  fmt?: (v: number) => string;
}) {
  const W = 372;
  const H = 74;
  const top = y + 26;
  const px = (i: number) => x + 12 + (i / (N - 1)) * (W - 24);
  const py = (v: number) => top + H - Math.min(1, v / max) * H;
  const off = N - values.length;
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${px(i + off).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');
  const last = values[values.length - 1] ?? 0;
  const over = threshold !== undefined && last > threshold;
  const show = fmt ?? ((v: number) => v.toFixed(v < 10 ? 1 : 0));
  return (
    <g>
      <rect x={x} y={y} width={W} height={130} rx={10} fill="var(--surface)" stroke={over ? 'var(--bad)' : 'var(--border)'} strokeWidth={over ? 2 : 1} />
      <text x={x + 12} y={y + 18} fontSize={11.5} fontWeight={700} fill="var(--ink-2)">
        {title}
      </text>
      <text x={x + W - 12} y={y + 19} fontSize={15} fontWeight={700} textAnchor="end" fill={over ? 'var(--bad)' : `var(--${tone})`}>
        {show(last)}
        {unit}
      </text>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={x + 12} x2={x + W - 12} y1={top + H * f} y2={top + H * f} stroke="var(--border)" strokeDasharray="2 4" />
      ))}
      {threshold !== undefined && (
        <>
          <line x1={x + 12} x2={x + W - 12} y1={py(threshold)} y2={py(threshold)} stroke="var(--bad)" strokeDasharray="5 4" strokeWidth={1.3} />
          <text x={x + W - 14} y={py(threshold) - 3} fontSize={9.5} textAnchor="end" fill="var(--bad)">
            alert at {threshold}
            {unit}
          </text>
        </>
      )}
      <path d={`${d} L${px(N - 1)} ${top + H} L${px(off)} ${top + H} Z`} fill={`var(--${tone}-soft)`} opacity={0.7} />
      <path d={d} fill="none" stroke={over ? 'var(--bad)' : `var(--${tone})`} strokeWidth={2} strokeLinejoin="round" />
      <text x={x + 12} y={y + 122} fontSize={9.5} fill="var(--ink-3)">
        {query.length > 66 ? query.slice(0, 65) + '…' : query}
      </text>
    </g>
  );
}

export function MetricsDashboard({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [rps, setRps] = useState(num(scene.rps, 300));
  const [errors, setErrors] = useState(bool(scene.errors, false));
  const [slowDb, setSlowDb] = useState(bool(scene.slowDb, false));
  const [cpuSpike, setCpuSpike] = useState(bool(scene.cpuSpike, false));
  const [alert, setAlert] = useState<AlertKind>((str(scene.alert, 'errors') as AlertKind) || 'errors');
  const [view, setView] = useState(str(scene.view, 'red'));
  useEffect(() => {
    setRps(num(scene.rps, 300));
    setErrors(bool(scene.errors, false));
    setSlowDb(bool(scene.slowDb, false));
    setCpuSpike(bool(scene.cpuSpike, false));
    setAlert((str(scene.alert, 'errors') as AlertKind) || 'errors');
    setView(str(scene.view, 'red'));
  }, [scene]);

  const params = useRef({ rps, errors, slowDb, cpuSpike, alert });
  params.current = { rps, errors, slowDb, cpuSpike, alert };

  // seed with a calm history so the graphs are never empty
  const seed = () => Array.from({ length: N }, (_, i) => makeSample(i * TICK, params.current.rps, false, false, false));
  const [samples, setSamples] = useState<Sample[]>(seed);
  const [al, setAl] = useState<AlertModel>(ALERT_START);

  const tick = Math.floor(clock.t / TICK);
  const last = useRef(0);
  useEffect(() => {
    if (tick < last.current) {
      setSamples(seed());
      setAl(ALERT_START);
      last.current = 0;
      return;
    }
    const steps = Math.min(10, tick - last.current);
    last.current = tick;
    if (steps <= 0) return;
    const p = params.current;
    const fresh = Array.from({ length: steps }, (_, k) => makeSample((tick - steps + k) * TICK, p.rps, p.errors, p.slowDb, p.cpuSpike));
    setSamples((prev) => [...prev, ...fresh].slice(-N));
    setAl((prev) => stepAlert(prev, fresh, p.alert));
  }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setAl(ALERT_START), [alert]);

  const col = (k: keyof Sample) => samples.map((s) => s[k]);
  const rule = RULES[alert];
  const stateTone = al.state === 'firing' ? 'bad' : al.state === 'pending' ? 'data' : 'res';
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 400" role="img" aria-label="Live metrics dashboard">
        <text x={20} y={18} fontSize={11.5} fill="var(--ink-3)">
          Grafana · dashboard “TaskBoard API” · data source: Prometheus · last 30 s, refresh 0.5 s · view: {view === 'use' ? 'USE (Utilisation, Saturation, Errors)' : 'RED (Rate, Errors, Duration)'}
        </text>
        {view === 'use' ? (
          <>
            <Panel x={20} y={28} title="Node CPU utilisation" values={col('cpu').map((v) => v * 0.8)} max={100} unit="%" tone="req" threshold={alert === 'cpu' ? 72 : undefined} query="1 - avg(rate(node_cpu_seconds_total{mode='idle'}[5m]))" />
            <Panel x={408} y={28} title="Node memory used" values={col('mem')} max={100} unit="%" tone="ctrl" query="1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes" />
            <Panel x={20} y={166} title="Saturation: pending pods" values={col('pending')} max={6} unit="" tone="data" fmt={(v) => v.toFixed(0)} query="sum(kube_pod_status_phase{phase='Pending', namespace='taskboard'})" />
            <Panel x={408} y={166} title="Errors (5xx %)" values={col('err')} max={20} unit="%" tone="res" threshold={alert === 'errors' ? 5 : undefined} query="sum(rate(http_requests_total{status=~'5..'}[5m])) / sum(rate(…))" />
          </>
        ) : (
          <>
            <Panel x={20} y={28} title="Rate: requests / second" values={col('rps')} max={2200} unit="/s" tone="req" query="sum(rate(http_requests_total{app='taskboard-api'}[1m]))" />
            <Panel x={408} y={28} title="Errors: 5xx %" values={col('err')} max={20} unit="%" tone="res" threshold={alert === 'errors' ? 5 : undefined} query="sum(rate(http_requests_total{status=~'5..'}[5m])) / sum(rate(…))" />
            <Panel x={20} y={166} title="Duration: p95 latency" values={col('p95')} max={1400} unit=" ms" tone="ctrl" threshold={alert === 'latency' ? 500 : undefined} query="histogram_quantile(0.95, sum by (le) (rate(…_bucket[5m])))" />
            <Panel x={408} y={166} title="Pod CPU (vs request)" values={col('cpu')} max={100} unit="%" tone="data" threshold={alert === 'cpu' ? 90 : undefined} query="rate(container_cpu_usage_seconds_total{container='taskboard-api'}[5m])" />
          </>
        )}
        <rect x={20} y={306} width={760} height={86} rx={10} fill="var(--surface-2)" stroke={`var(--${stateTone})`} strokeWidth={al.state === 'ok' ? 1 : 2} />
        <text x={32} y={326} fontSize={12} fontWeight={700} fill="var(--ink)">
          Alert rule: {rule.name}
        </text>
        <rect x={672} y={313} width={96} height={20} rx={10} fill={`var(--${stateTone}-soft)`} stroke={`var(--${stateTone})`} />
        <text x={720} y={327} textAnchor="middle" fontSize={11} fontWeight={700} fill={`var(--${stateTone})`}>
          {al.state === 'ok' ? '● OK' : al.state === 'pending' ? '◐ PENDING' : '🔥 FIRING'}
        </text>
        <text x={32} y={343} fontSize={9.5} fill="var(--ink-3)">
          expr: {rule.expr.length > 120 ? rule.expr.slice(0, 118) + '…' : rule.expr} · for: 5m
        </text>
        {al.log.map((l, i) => (
          <text key={i} x={32} y={361 + i * 14} fontSize={11} fontWeight={i === al.log.length - 1 ? 700 : 500} fill={l.startsWith('FIRING') || l.startsWith('📟') ? 'var(--bad)' : l.startsWith('RESOLVED') ? 'var(--res)' : 'var(--ink-2)'}>
            {l}
          </text>
        ))}
        {al.log.length === 0 && (
          <text x={32} y={366} fontSize={11.5} fill="var(--ink-3)">
            All quiet. Try “Inject 5xx errors” or “Slow database” to see an alert fire.
          </text>
        )}
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          <label className="slider">
            Traffic: {rps} req/s
            <input type="range" min={0} max={2000} step={10} value={rps} onChange={(e) => setRps(+e.target.value)} />
          </label>
          <label className="toggle">
            <input type="checkbox" checked={errors} onChange={(e) => setErrors(e.target.checked)} /> Inject 5xx errors
          </label>
          <label className="toggle">
            <input type="checkbox" checked={slowDb} onChange={(e) => setSlowDb(e.target.checked)} /> Slow database
          </label>
          <label className="toggle">
            <input type="checkbox" checked={cpuSpike} onChange={(e) => setCpuSpike(e.target.checked)} /> CPU spike
          </label>
        </div>
        <div className="widget-row" style={{ marginTop: 8 }}>
          <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink-2)' }}>
            Alert on:
          </span>
          {(['errors', 'latency', 'cpu'] as AlertKind[]).map((a) => (
            <button key={a} className={'btn' + (alert === a ? ' primary' : '')} style={{ padding: '5px 12px' }} onClick={() => setAlert(a)}>
              {a === 'errors' ? 'Error rate' : a === 'latency' ? 'p95 latency' : 'CPU'}
            </button>
          ))}
          <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink-2)', marginLeft: 10 }}>
            View:
          </span>
          {(['red', 'use'] as const).map((v) => (
            <button key={v} className={'btn' + (view === v ? ' primary' : '')} style={{ padding: '5px 12px' }} onClick={() => setView(v)}>
              {v.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
