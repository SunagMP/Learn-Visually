import { useEffect, useRef, useState } from 'react';
import type { CustomScene } from '../content/types';
import { clamp01, useClock } from '../engine/clock';

const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

/* ══════════════════════ CI/CD pipeline run ══════════════════════ */
const DEFAULT_STAGES = ['Checkout', 'Install', 'Lint', 'Unit tests', 'Build image', 'Scan image', 'Push to ACR', 'Deploy to AKS', 'Smoke test'];
const SHA = '3f2a1c9';
const LOGS: Record<string, [string, string?]> = {
  Checkout: [`actions/checkout@v4 → cloned taskboard @ ${SHA}`],
  Install: ['npm ci → added 412 packages in 9s'],
  Lint: ['eslint . → 0 problems'],
  'Unit tests': ['jest → 48 passed, 0 failed', 'jest → ✕ 1 failed: POST /api/tasks should return 201 (got 500)'],
  'Integration tests': ['jest --integration (postgres:16 service) → 12 passed', 'integration → ✕ cannot connect to postgres:5432'],
  'Build image': [`docker build -t taskboard-api:${SHA} ./api → 7 layers, 162 MB`],
  'Scan image': ['trivy image taskboard-api → 0 HIGH / 0 CRITICAL', 'trivy → ✕ 2 CRITICAL vulnerabilities (openssl) – gate failed'],
  'Push to ACR': [`docker push taskboardacr.azurecr.io/taskboard-api:${SHA}`],
  'Deploy to staging': [`helm upgrade --install taskboard ./helm/taskboard -n taskboard-staging --set image.tag=${SHA}`],
  'Run migrations': ['kubectl apply -f migrate-job.yaml → 002_add_due_date applied'],
  Approval: ['⏸ waiting for approval… ✓ approved by release manager'],
  'Deploy to AKS': [`helm upgrade --install taskboard ./helm/taskboard -n taskboard --set image.tag=${SHA}`, 'helm → ✕ timed out waiting for pods to become Ready'],
  'Deploy to prod': [`helm upgrade --install taskboard ./helm/taskboard -n taskboard --set image.tag=${SHA}`],
  'Smoke test': ['curl https://taskboard.example.com/healthz → 200 OK', 'curl /healthz → ✕ 503 Service Unavailable'],
  'Terraform plan': ['terraform plan → 2 to add, 0 to change, 0 to destroy'],
  'Terraform apply': ['terraform apply → Apply complete! Resources: 2 added'],
  'Update manifest': [`git commit -m "taskboard-api → ${SHA}" (config repo) → Argo CD will sync`],
};
const YAML: Record<string, string[]> = {
  github: [
    '# .github/workflows/ci.yml  (GitHub Actions)',
    'on: [push, pull_request]',
    'jobs:',
    '  build:',
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - uses: actions/checkout@v4',
    '      - run: npm ci && npm test',
    '      - run: docker build -t taskboard-api:${{ github.sha }} ./api',
  ],
  azdo: [
    '# azure-pipelines.yml  (Azure DevOps)',
    'trigger: [main]',
    'pool: { vmImage: ubuntu-latest }',
    'stages:',
    '- stage: Build',
    '  jobs:',
    '  - job: Test',
    '    steps:',
    '    - script: npm ci && npm test',
  ],
  jenkins: [
    '// Jenkinsfile  (Jenkins)',
    'pipeline {',
    '  agent any',
    '  stages {',
    "    stage('Test')  { steps { sh 'npm ci && npm test' } }",
    "    stage('Build') { steps { sh 'docker build -t taskboard-api .' } }",
    '  }',
    '}',
  ],
};
const TOOL_NAME: Record<string, string> = { github: 'GitHub Actions · ubuntu-latest runner', azdo: 'Azure DevOps · Microsoft-hosted agent', jenkins: 'Jenkins · self-hosted agent' };

export function PipelineRun({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const stages = Array.isArray(scene.stages) ? (scene.stages as string[]) : DEFAULT_STAGES;
  const [tool, setTool] = useState(str(scene.tool, 'github'));
  const [failAt, setFailAt] = useState<string | null>(typeof scene.failAt === 'string' ? (scene.failAt as string) : null);
  useEffect(() => {
    setTool(str(scene.tool, 'github'));
    setFailAt(typeof scene.failAt === 'string' ? (scene.failAt as string) : null);
  }, [scene]);
  useEffect(() => clock.restart(), [tool, failAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const upTo = Math.min(stages.length, num(scene.upTo, stages.length));
  const STAGE_T = 1.1;
  const failIdx = failAt ? stages.indexOf(failAt) : -1;
  const lastIdx = failIdx >= 0 ? Math.min(failIdx, upTo - 1) : upTo - 1;
  const cur = Math.floor(clock.t / STAGE_T);
  const status = (i: number) => {
    if (i > lastIdx) return failIdx >= 0 && i > failIdx ? (cur > lastIdx ? 'skipped' : 'queued') : 'queued';
    if (cur < i) return 'queued';
    if (cur === i) return 'running';
    return i === failIdx ? 'failed' : 'success';
  };
  const done = cur > lastIdx;
  const failed = done && failIdx >= 0 && failIdx <= lastIdx;
  const n = stages.length;
  const gap = 6;
  const w = (760 - gap * (n - 1)) / n;
  const COL: Record<string, [string, string]> = {
    queued: ['var(--surface)', 'var(--border-strong)'],
    running: ['var(--req-soft)', 'var(--req)'],
    success: ['var(--res-soft)', 'var(--res)'],
    failed: ['var(--bad-soft)', 'var(--bad)'],
    skipped: ['var(--surface-2)', 'var(--border)'],
  };
  const ICON: Record<string, string> = { queued: '○', running: '◔', success: '✓', failed: '✕', skipped: '–' };
  const logs = stages.slice(0, Math.min(cur, lastIdx) + 1).map((s, i) => {
    const pair = LOGS[s] ?? [`${s.toLowerCase()} → done`, `${s.toLowerCase()} → ✕ failed`];
    if (i === cur && !done) return `▸ ${s}…`;
    return `${i === failIdx ? '✕' : '✓'} ${s}: ${i === failIdx ? pair[1] ?? pair[0] + ' ✕' : pair[0]}`;
  });
  const yaml = YAML[tool] ?? YAML.github;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 330" role="img" aria-label="Pipeline run">
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          Trigger: push to main · commit {SHA} · {TOOL_NAME[tool] ?? TOOL_NAME.github}
        </text>
        {stages.map((s, i) => {
          const st = status(i);
          const [f, k] = COL[st];
          const x = 20 + i * (w + gap);
          const prog = st === 'running' ? clamp01((clock.t - i * STAGE_T) / STAGE_T) : 0;
          return (
            <g key={s + i}>
              <rect x={x} y={34} width={w} height={58} rx={8} fill={f} stroke={k} strokeWidth={st === 'running' ? 2.4 : 1.4} opacity={st === 'skipped' ? 0.55 : 1} />
              {st === 'running' && <rect x={x} y={86} width={w * prog} height={6} rx={3} fill="var(--req)" />}
              <text x={x + w / 2} y={56} textAnchor="middle" fontSize={15} fontWeight={700} fill={k}>
                {ICON[st]}
              </text>
              <text x={x + w / 2} y={76} textAnchor="middle" fontSize={w < 80 ? 9.5 : 10.5} fontWeight={600} fill="var(--ink)">
                {s.length > 14 && w < 90 ? s.slice(0, 12) + '…' : s}
              </text>
              {i < n - 1 && <path d={`M${x + w} 63 h${gap}`} stroke="var(--border-strong)" strokeWidth={2} />}
            </g>
          );
        })}
        <rect x={20} y={104} width={430} height={200} rx={10} fill="var(--ink)" opacity={0.92} />
        <text x={32} y={122} fontSize={10.5} fill="var(--bg)" opacity={0.6}>
          build log
        </text>
        {logs.slice(-9).map((l, i) => (
          <text key={i} x={32} y={142 + i * 18} fontSize={10.5} fill={l.startsWith('✕') ? '#ff8a8a' : l.startsWith('▸') ? '#9cc3ff' : '#b8f0c8'}>
            {l.length > 72 ? l.slice(0, 70) + '…' : l}
          </text>
        ))}
        <rect x={462} y={104} width={318} height={200} rx={10} fill="var(--surface-2)" stroke="var(--border)" />
        {yaml.map((l, i) => (
          <text key={i} x={474} y={124 + i * 19} fontSize={10.5} fill={l.startsWith('#') || l.startsWith('//') ? 'var(--ink-3)' : 'var(--ink)'}>
            {l.length > 50 ? l.slice(0, 49) + '…' : l}
          </text>
        ))}
        <text x={20} y={324} fontSize={13} fontWeight={700} fill={done ? (failed ? 'var(--bad)' : 'var(--res)') : 'var(--ink-3)'}>
          {upTo === 0
            ? '⏳ Pipeline ready. Waiting for a developer to push code…'
            : done
            ? failed
              ? `✕ Pipeline failed at “${stages[failIdx]}”. Later stages were skipped, so nothing broken gets deployed.`
              : upTo < n
                ? `✓ ${upTo} stages passed.`
                : stages.some((s) => /deploy|smoke/i.test(s))
                  ? '✓ All green! The new version is live.'
                  : '✓ All checks passed. The image is built and ready to deploy.'
            : `Running: ${stages[Math.min(cur, lastIdx)]}…`}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {(['github', 'azdo', 'jenkins'] as const).map((t) => (
            <button key={t} className={'btn' + (tool === t ? ' primary' : '')} onClick={() => setTool(t)}>
              {t === 'github' ? 'GitHub Actions' : t === 'azdo' ? 'Azure DevOps' : 'Jenkins'}
            </button>
          ))}
          <label className="toggle">
            <input
              type="checkbox"
              checked={failAt !== null}
              onChange={(e) => setFailAt(e.target.checked ? (stages.includes('Unit tests') ? 'Unit tests' : stages[Math.floor(stages.length / 2)]) : null)}
            />{' '}
            Break something
          </label>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Deployment strategies ══════════════════════ */
type PodS = 'v1' | 'v2' | 'v1s' | 'v2s' | 'v1x' | 'v2x';
interface Frame {
  pods: PodS[];
  v2: number; // % of traffic to v2
  down?: boolean;
  err?: number; // % of requests failing
  note: string;
}
export function rolloutFrames(strategy: string, n: number, bad: boolean): Frame[] {
  const rep = (s: PodS, k: number) => Array(Math.max(0, k)).fill(s) as PodS[];
  const F: Frame[] = [{ pods: rep('v1', n), v2: 0, note: `Running v1 on ${n} pods. Time to ship v2.` }];
  if (strategy === 'recreate') {
    F.push({ pods: rep('v1x', n), v2: 0, down: true, note: 'Recreate: stop ALL v1 pods first…' });
    F.push({ pods: [], v2: 0, down: true, note: 'Downtime! No pods are running, so users get errors.' });
    F.push({ pods: rep('v2s', n), v2: 0, down: true, note: 'Starting v2 pods…' });
    if (!bad) F.push({ pods: rep('v2', n), v2: 100, note: 'v2 is up. Simple, but users saw an outage.' });
    else {
      F.push({ pods: rep('v2', n), v2: 100, err: 100, note: 'v2 is buggy: every request fails!' });
      F.push({ pods: rep('v2x', n), v2: 0, down: true, note: 'Roll back: stop v2… (more downtime)' });
      F.push({ pods: rep('v1s', n), v2: 0, down: true, note: 'Starting v1 again…' });
      F.push({ pods: rep('v1', n), v2: 0, note: 'Back on v1, after two outages.' });
    }
  } else if (strategy === 'rolling') {
    for (let i = 1; i <= n; i++) {
      F.push({ pods: [...rep('v2', i - 1), 'v2s', ...rep('v1', n - i + 1)], v2: ((i - 1) / n) * 100, note: `Start 1 new v2 pod (maxSurge: 1)…` });
      if (bad && i === 1) {
        F.push({ pods: ['v2', ...rep('v1', n - 1)], v2: 100 / n, err: 100 / n, note: 'The new v2 pod returns errors! The rollout is paused.' });
        F.push({ pods: ['v2x', ...rep('v1', n - 1)], v2: 0, note: 'kubectl rollout undo → remove the v2 pod.' });
        F.push({ pods: rep('v1', n), v2: 0, note: 'Rolled back. Only ~1 in 4 requests failed, briefly.' });
        return F;
      }
      F.push({ pods: [...rep('v2', i), 'v1x', ...rep('v1', n - i)], v2: (i / n) * 100, note: `v2 pod is Ready → retire one v1 pod (maxUnavailable: 0).` });
    }
    F.push({ pods: rep('v2', n), v2: 100, note: 'All pods are v2 with zero downtime. This is the Kubernetes default.' });
  } else if (strategy === 'bluegreen') {
    F.push({ pods: [...rep('v1', n), ...rep('v2s', n)], v2: 0, note: 'Start a full GREEN copy (v2) next to BLUE (v1). Users stay on blue.' });
    F.push({ pods: [...rep('v1', n), ...rep('v2', n)], v2: 0, note: 'Green is ready and tested privately.' });
    F.push({ pods: [...rep('v1', n), ...rep('v2', n)], v2: 100, err: bad ? 100 : 0, note: bad ? 'Switched traffic to green… but v2 is failing!' : 'Flip the switch: 100% of traffic goes to green.' });
    if (bad) {
      F.push({ pods: [...rep('v1', n), ...rep('v2', n)], v2: 0, note: 'Flip back to blue instantly. That’s the beauty of blue-green.' });
      F.push({ pods: [...rep('v1', n), ...rep('v2x', n)], v2: 0, note: 'Remove the broken green pods.' });
      F.push({ pods: rep('v1', n), v2: 0, note: 'Safe on v1. It costs double the pods during a release.' });
    } else {
      F.push({ pods: [...rep('v1x', n), ...rep('v2', n)], v2: 100, note: 'Keep blue briefly for a quick rollback, then remove it.' });
      F.push({ pods: rep('v2', n), v2: 100, note: 'Done: instant switch, zero downtime.' });
    }
  } else {
    // canary
    F.push({ pods: [...rep('v1', n), 'v2s'], v2: 0, note: 'Start ONE canary pod running v2.' });
    F.push({ pods: [...rep('v1', n), 'v2'], v2: 10, err: bad ? 10 : 0, note: bad ? '10% of users hit v2, and the error rate jumps!' : 'Send 10% of users to the canary. Watch the error rate…' });
    if (bad) {
      F.push({ pods: [...rep('v1', n), 'v2x'], v2: 0, note: 'Error rate above the threshold → abort the canary automatically.' });
      F.push({ pods: rep('v1', n), v2: 0, note: 'Only 10% of users saw errors, for a moment.' });
      return F;
    }
    F.push({ pods: [...rep('v1', n - 1), 'v2', 'v2'], v2: 25, note: 'Healthy → 25%.' });
    F.push({ pods: [...rep('v1', n - 2), ...rep('v2', 2)], v2: 50, note: 'Still healthy → 50%.' });
    F.push({ pods: rep('v2', n), v2: 100, note: '100% on v2. A careful, data-driven rollout.' });
  }
  return F;
}

export function RolloutSim({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [strategy, setStrategy] = useState(str(scene.strategy, 'rolling'));
  const [bad, setBad] = useState(bool(scene.bad, false));
  const n = Math.max(2, Math.min(6, num(scene.replicas, 4)));
  useEffect(() => {
    setStrategy(str(scene.strategy, 'rolling'));
    setBad(bool(scene.bad, false));
  }, [scene]);
  useEffect(() => clock.restart(), [strategy, bad]); // eslint-disable-line react-hooks/exhaustive-deps
  const frames = rolloutFrames(strategy, n, bad);
  const FT = 1.5;
  const k = Math.min(frames.length - 1, Math.floor(clock.t / FT));
  const fr = frames[k];
  const pw = 74;
  const total = fr.pods.length;
  const x0 = 400 - (total * (pw + 10) - 10) / 2;
  const podStyle = (p: PodS): [string, string, string, number] => {
    const v = p.startsWith('v1') ? 'req' : 'ctrl';
    const state = p.endsWith('s') ? 'starting' : p.endsWith('x') ? 'stopping' : 'ready';
    return [`var(--${v}-soft)`, `var(--${v})`, state, state === 'stopping' ? 0.4 : 1];
  };
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 320" role="img" aria-label="Deployment strategy simulation">
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {strategy === 'recreate' ? 'Recreate' : strategy === 'rolling' ? 'Rolling update' : strategy === 'bluegreen' ? 'Blue-green' : 'Canary'} deployment of
          taskboard-api · step {k + 1}/{frames.length}
        </text>
        {/* users → traffic split */}
        <text x={20} y={56} fontSize={12.5} fontWeight={700} fill="var(--ink)">
          Users →
        </text>
        <rect x={90} y={42} width={600} height={22} rx={11} fill="var(--surface-2)" stroke="var(--border)" />
        {fr.down ? (
          <text x={390} y={58} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--bad)">
            503 Service Unavailable: nobody is home
          </text>
        ) : (
          <>
            <rect x={90} y={42} width={6 * (100 - fr.v2)} height={22} rx={11} fill="var(--req-soft)" stroke="var(--req)" />
            {fr.v2 > 0 && <rect x={90 + 6 * (100 - fr.v2)} y={42} width={6 * fr.v2} height={22} rx={11} fill="var(--ctrl-soft)" stroke="var(--ctrl)" />}
            {fr.v2 < 100 && (
              <text x={90 + 3 * (100 - fr.v2)} y={58} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="var(--req)">
                v1 {Math.round(100 - fr.v2)}%
              </text>
            )}
            {fr.v2 > 0 && (
              <text x={90 + 6 * (100 - fr.v2) + 3 * fr.v2} y={58} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="var(--ctrl)">
                v2 {Math.round(fr.v2)}%
              </text>
            )}
          </>
        )}
        <text x={700} y={58} fontSize={12} fontWeight={700} fill={fr.err || fr.down ? 'var(--bad)' : 'var(--res)'}>
          {fr.down ? 'errors 100%' : `errors ${Math.round(fr.err ?? 0)}%`}
        </text>
        {/* pods */}
        {fr.pods.map((p, i) => {
          const [f, s, state, op] = podStyle(p);
          const x = x0 + i * (pw + 10);
          return (
            <g key={i + p} opacity={op}>
              <rect x={x} y={110} width={pw} height={74} rx={12} fill={f} stroke={s} strokeWidth={2} strokeDasharray={state === 'starting' ? '5 4' : undefined} />
              <text x={x + pw / 2} y={140} textAnchor="middle" fontSize={16} fontWeight={700} fill={s}>
                {p.slice(0, 2)}
              </text>
              <text x={x + pw / 2} y={162} textAnchor="middle" fontSize={10.5} fill="var(--ink-2)">
                {state}
              </text>
              {fr.err && p === 'v2' ? (
                <text x={x + pw / 2} y={200} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--bad)">
                  500s!
                </text>
              ) : null}
            </g>
          );
        })}
        {total === 0 && (
          <text x={400} y={152} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--bad)">
            (no pods running)
          </text>
        )}
        <g transform="translate(20, 236)">
          <rect width={12} height={12} rx={3} fill="var(--req-soft)" stroke="var(--req)" />
          <text x={18} y={11} fontSize={11.5} fill="var(--ink-2)">
            v1 (current)
          </text>
          <rect x={110} width={12} height={12} rx={3} fill="var(--ctrl-soft)" stroke="var(--ctrl)" />
          <text x={128} y={11} fontSize={11.5} fill="var(--ink-2)">
            v2 (new{bad ? ', buggy' : ''})
          </text>
          <rect x={250} width={12} height={12} rx={3} fill="none" stroke="var(--ink-3)" strokeDasharray="3 2" />
          <text x={268} y={11} fontSize={11.5} fill="var(--ink-2)">
            starting
          </text>
        </g>
        <text x={20} y={290} fontSize={14} fontWeight={700} fill={fr.err || fr.down ? 'var(--bad)' : 'var(--ink)'}>
          {fr.note}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {(['recreate', 'rolling', 'bluegreen', 'canary'] as const).map((s) => (
            <button key={s} className={'btn' + (strategy === s ? ' primary' : '')} onClick={() => setStrategy(s)}>
              {s === 'recreate' ? 'Recreate' : s === 'rolling' ? 'Rolling' : s === 'bluegreen' ? 'Blue-green' : 'Canary'}
            </button>
          ))}
          <label className="toggle">
            <input type="checkbox" checked={bad} onChange={(e) => setBad(e.target.checked)} /> Ship a buggy v2
          </label>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Autoscaling ══════════════════════ */
interface ScaleState {
  pods: { ready: boolean; age: number }[];
  nodes: { ready: boolean; age: number }[];
  log: string;
  cooldown: number;
}
export function ScalingSim({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const minPods = num(scene.minPods, 2);
  const maxPods = num(scene.maxPods, 10);
  const target = num(scene.targetCpu, 70);
  const perNode = num(scene.podsPerNode, 4);
  const startNodes = num(scene.nodes, 2);
  const [rps, setRps] = useState(num(scene.rps, 200));
  const init = (): ScaleState => ({
    pods: Array.from({ length: minPods }, () => ({ ready: true, age: 9 })),
    nodes: Array.from({ length: startNodes }, () => ({ ready: true, age: 99 })),
    log: 'Steady.',
    cooldown: 0,
  });
  const [st, setSt] = useState<ScaleState>(init);
  useEffect(() => {
    setRps(num(scene.rps, 200));
    setSt(init());
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  const PER_POD = 150; // rps that would make one pod hit 100% CPU
  const readyPods = st.pods.filter((p) => p.ready).length;
  const cpu = Math.min(100, Math.round((rps / Math.max(1, readyPods) / PER_POD) * 100));
  const rpsRef = useRef(rps);
  rpsRef.current = rps;

  const tick = Math.floor(clock.t / 0.6);
  const last = useRef(0);
  useEffect(() => {
    if (tick < last.current) {
      setSt(init());
      last.current = 0;
      return;
    }
    const steps = tick - last.current;
    last.current = tick;
    for (let s = 0; s < steps; s++)
      setSt((prev) => {
        const pods = prev.pods.map((p) => ({ ...p, age: p.age + 1 }));
        const nodes = prev.nodes.map((n) => ({ ...n, age: n.age + 1 }));
        let log = prev.log;
        let cooldown = Math.max(0, prev.cooldown - 1);
        const capacity = nodes.filter((n) => n.ready).length * perNode;
        // pods start when they fit on a ready node
        pods.forEach((p, i) => {
          if (!p.ready && i < capacity && p.age >= 3) p.ready = true;
          if (i >= capacity) p.age = 0;
        });
        nodes.forEach((n) => {
          if (!n.ready && n.age >= 6) {
            n.ready = true;
            log = 'Cluster autoscaler: new node joined the pool ✓';
          }
        });
        const ready = pods.filter((p) => p.ready).length;
        const curCpu = (rpsRef.current / Math.max(1, ready) / PER_POD) * 100;
        const desired = Math.max(minPods, Math.min(maxPods, Math.ceil((ready * curCpu) / target) || minPods));
        if (cooldown === 0) {
          if (desired > pods.length) {
            const add = desired - pods.length;
            for (let i = 0; i < add; i++) pods.push({ ready: false, age: 0 });
            log = `HPA: CPU ${Math.round(curCpu)}% > ${target}% → scale to ${desired} pods`;
            cooldown = 2;
          } else if (desired < pods.length && curCpu < target * 0.6) {
            pods.pop();
            log = `HPA: CPU only ${Math.round(curCpu)}% → scale in to ${pods.length} pods`;
            cooldown = 4;
          }
        }
        const pending = pods.length - nodes.filter((n) => n.ready).length * perNode;
        if (pending > 0 && !nodes.some((n) => !n.ready) && nodes.length < 5) {
          nodes.push({ ready: false, age: 0 });
          log = `${pending} pod(s) Pending: no room → cluster autoscaler adds a node`;
        } else if (pending <= -perNode && nodes.length > startNodes && !nodes.some((n) => !n.ready)) {
          nodes.pop();
          log = 'Cluster autoscaler: a node is empty → removed (saves money)';
        }
        return { pods, nodes, log, cooldown };
      });
  }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const nodeW = 140;
  const nx0 = 400 - (st.nodes.length * (nodeW + 12) - 12) / 2;
  const capacity = st.nodes.filter((n) => n.ready).length * perNode;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 320" role="img" aria-label="Autoscaling simulation">
        <text x={20} y={24} fontSize={12.5} fontWeight={700} fill="var(--ink)">
          Traffic: {rps} req/s
        </text>
        <text x={200} y={24} fontSize={12.5} fontWeight={700} fill="var(--ink)">
          Avg CPU per pod:
        </text>
        <rect x={320} y={12} width={300} height={16} rx={8} fill="var(--surface-2)" stroke="var(--border)" />
        <rect x={320} y={12} width={3 * cpu} height={16} rx={8} fill={cpu > target ? 'var(--bad)' : 'var(--res)'} opacity={0.75} />
        <line x1={320 + 3 * target} x2={320 + 3 * target} y1={8} y2={32} stroke="var(--ink)" strokeDasharray="3 2" />
        <text x={320 + 3 * target} y={44} textAnchor="middle" fontSize={10} fill="var(--ink-3)">
          target {target}%
        </text>
        <text x={630} y={25} fontSize={12.5} fontWeight={700} fill={cpu > target ? 'var(--bad)' : 'var(--res)'}>
          {cpu}%
        </text>
        {st.nodes.map((n, i) => {
          const x = nx0 + i * (nodeW + 12);
          return (
            <g key={i} opacity={n.ready ? 1 : 0.55}>
              <rect x={x} y={62} width={nodeW} height={150} rx={12} fill="var(--surface)" stroke={n.ready ? 'var(--ink-3)' : 'var(--data)'} strokeDasharray={n.ready ? undefined : '6 4'} strokeWidth={1.6} />
              <text x={x + 10} y={80} fontSize={11} fontWeight={700} fill="var(--ink-2)">
                node {i + 1} {n.ready ? '' : '(booting…)'}
              </text>
              {Array.from({ length: perNode }).map((_, s) => {
                const pi = i * perNode + s;
                const p = n.ready ? st.pods[pi] : undefined;
                const px = x + 12 + (s % 2) * 62;
                const py = 92 + Math.floor(s / 2) * 56;
                return p ? (
                  <g key={s}>
                    <rect x={px} y={py} width={54} height={46} rx={9} fill={p.ready ? 'var(--ctrl-soft)' : 'var(--surface-2)'} stroke="var(--ctrl)" strokeDasharray={p.ready ? undefined : '4 3'} />
                    <text x={px + 27} y={py + 20} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--ctrl)">
                      api pod
                    </text>
                    <text x={px + 27} y={py + 35} textAnchor="middle" fontSize={9.5} fill="var(--ink-3)">
                      {p.ready ? 'Ready' : 'starting'}
                    </text>
                  </g>
                ) : (
                  <rect key={s} x={px} y={py} width={54} height={46} rx={9} fill="none" stroke="var(--border)" strokeDasharray="2 4" />
                );
              })}
            </g>
          );
        })}
        {st.pods.length > capacity && (
          <text x={400} y={232} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--data)">
            ⏳ {st.pods.length - capacity} pod(s) Pending: waiting for a node
          </text>
        )}
        <text x={20} y={262} fontSize={11.5} fill="var(--ink-3)">
          HPA: min {minPods}, max {maxPods}, target {target}% CPU · desired = ceil(pods × CPU ÷ target) · {st.pods.length} pods on {st.nodes.length} nodes
        </text>
        <text x={20} y={292} fontSize={14} fontWeight={700} fill="var(--accent)">
          {st.log}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          <label className="slider">
            Traffic: {rps} requests/second
            <input type="range" min={0} max={2000} step={10} value={rps} onChange={(e) => setRps(+e.target.value)} />
          </label>
          <button className="btn" onClick={() => setRps(50)}>
            🌙 Quiet night
          </button>
          <button className="btn" onClick={() => setRps(400)}>
            ☀ Normal day
          </button>
          <button className="btn" onClick={() => setRps(1600)}>
            🔥 Big sale
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ Docker layers & build cache ══════════════════════ */
interface Line {
  text: string;
  kind: 'base' | 'meta' | 'deps-manifest' | 'deps' | 'code' | 'build' | 'copy-from';
  size: number; // MB
  secs: number; // seconds when not cached
}
function dockerfile(order: string, multistage: boolean): Line[] {
  const base: Line = { text: 'FROM node:20-alpine', kind: 'base', size: 135, secs: 8 };
  const wd: Line = { text: 'WORKDIR /app', kind: 'meta', size: 0, secs: 0.1 };
  const pkg: Line = { text: 'COPY package*.json ./', kind: 'deps-manifest', size: 0.3, secs: 0.2 };
  const ci: Line = { text: 'RUN npm ci --omit=dev', kind: 'deps', size: 42, secs: 25 };
  const code: Line = { text: 'COPY . .', kind: 'code', size: 2, secs: 0.6 };
  const tail: Line[] = [
    { text: 'USER node', kind: 'meta', size: 0, secs: 0.1 },
    { text: 'EXPOSE 3000', kind: 'meta', size: 0, secs: 0.1 },
    { text: 'CMD ["node", "server.js"]', kind: 'meta', size: 0, secs: 0.1 },
  ];
  if (multistage)
    return [
      { text: 'FROM node:20 AS build', kind: 'base', size: 0, secs: 10 },
      wd,
      pkg,
      { text: 'RUN npm ci', kind: 'deps', size: 0, secs: 30 },
      code,
      { text: 'RUN npm run build', kind: 'build', size: 0, secs: 12 },
      { text: 'FROM node:20-alpine', kind: 'base', size: 135, secs: 6 },
      wd,
      pkg,
      ci,
      { text: 'COPY --from=build /app/dist ./dist', kind: 'copy-from', size: 1.5, secs: 0.4 },
      ...tail,
    ];
  return order === 'bad' ? [base, wd, code, ci, ...tail] : [base, wd, pkg, ci, code, ...tail];
}
export function DockerLayers({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const [change, setChange] = useState(str(scene.change, 'code'));
  const [order, setOrder] = useState(str(scene.order, 'good'));
  const [multi, setMulti] = useState(bool(scene.multistage, false));
  useEffect(() => {
    setChange(str(scene.change, 'code'));
    setOrder(str(scene.order, 'good'));
    setMulti(bool(scene.multistage, false));
  }, [scene]);
  useEffect(() => clock.restart(), [change, order, multi]); // eslint-disable-line react-hooks/exhaustive-deps
  const lines = dockerfile(order, multi);
  // which line is the first one whose inputs changed → it and every later line in that stage rebuild
  const touches = (l: Line) =>
    change === 'base' ? l.kind === 'base' : change === 'deps' ? l.kind === 'deps-manifest' || (order === 'bad' && l.kind === 'code') : change === 'code' ? l.kind === 'code' : false;
  // Cache rule: inside each build stage (each FROM starts one), the first changed line
  // and every line after it are rebuilt. COPY --from rebuilds if the earlier stage changed.
  let dirty = false;
  let prevStageDirty = false;
  const status = lines.map((l, i) => {
    if (l.kind === 'base' && i > 0) {
      prevStageDirty = prevStageDirty || dirty;
      dirty = false;
    }
    if (touches(l)) dirty = true;
    if (l.kind === 'copy-from' && prevStageDirty) dirty = true;
    return dirty ? 'run' : 'cached';
  });
  const STEP = 0.55;
  const shown = Math.min(lines.length, Math.floor(clock.t / STEP) + 1);
  const totalSecs = lines.reduce((a, l, i) => a + (status[i] === 'run' ? l.secs : 0.05), 0);
  const finalLines = multi ? lines.slice(lines.findIndex((l, i) => i > 0 && l.kind === 'base')) : lines;
  const size = finalLines.reduce((a, l) => a + l.size, 0);
  const cachedCount = status.filter((s) => s === 'cached').length;
  const layerLines = finalLines.filter((l) => l.size > 0);
  let y = 300;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 340" role="img" aria-label="Docker build layers">
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          api/Dockerfile {multi ? '(multi-stage)' : order === 'bad' ? '(bad order: code copied before npm ci)' : '(good order)'} · change: {change === 'none' ? 'nothing' : change === 'code' ? 'edited server.js' : change === 'deps' ? 'added a package to package.json' : 'new base image'}
        </text>
        {lines.map((l, i) => {
          if (i >= shown) return null;
          const s = status[i];
          const yy = 40 + i * (multi ? 19.5 : 30);
          return (
            <g key={i}>
              <text x={20} y={yy + 12} fontSize={multi ? 11 : 12.5} fill="var(--ink)">
                {l.text}
              </text>
              <rect x={330} y={yy} width={70} height={multi ? 15 : 18} rx={5} fill={s === 'cached' ? 'var(--res-soft)' : 'var(--data-soft)'} stroke={s === 'cached' ? 'var(--res)' : 'var(--data)'} />
              <text x={365} y={yy + (multi ? 11 : 13)} textAnchor="middle" fontSize={10} fontWeight={700} fill={s === 'cached' ? 'var(--res)' : 'var(--data)'}>
                {s === 'cached' ? 'CACHED' : `RUN ${l.secs >= 1 ? l.secs + 's' : ''}`}
              </text>
            </g>
          );
        })}
        <text x={480} y={34} fontSize={11.5} fontWeight={700} fill="var(--ink-3)">
          FINAL IMAGE LAYERS (bottom = first)
        </text>
        {layerLines.map((l) => {
          const h = Math.max(16, Math.min(90, l.size * 0.55 + 12));
          y -= h + 4;
          const i = lines.lastIndexOf(l);
          const s = status[i];
          return (
            <g key={l.text} opacity={i < shown ? 1 : 0.15}>
              <rect x={480} y={y} width={290} height={h} rx={6} fill={s === 'cached' ? 'var(--req-soft)' : 'var(--data-soft)'} stroke={s === 'cached' ? 'var(--req)' : 'var(--data)'} />
              <text x={490} y={y + h / 2 + 4} fontSize={11} fill="var(--ink)">
                {l.text.length > 30 ? l.text.slice(0, 29) + '…' : l.text} · {l.size} MB
              </text>
            </g>
          );
        })}
        <text x={20} y={330} fontSize={13.5} fontWeight={700} fill={shown >= lines.length ? 'var(--accent)' : 'var(--ink-3)'}>
          {shown >= lines.length
            ? `Build ≈ ${totalSecs.toFixed(1)}s · ${cachedCount}/${lines.length} steps from cache · image ≈ ${Math.round(size)} MB${multi ? ' (build tools left behind)' : ''}`
            : 'Building…'}
        </text>
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {(['none', 'code', 'deps', 'base'] as const).map((c) => (
            <button key={c} className={'btn' + (change === c ? ' primary' : '')} onClick={() => setChange(c)}>
              {c === 'none' ? 'No change' : c === 'code' ? 'Edit code' : c === 'deps' ? 'Add a package' : 'New base image'}
            </button>
          ))}
          <label className="toggle">
            <input type="checkbox" checked={order === 'bad'} disabled={multi} onChange={(e) => setOrder(e.target.checked ? 'bad' : 'good')} /> Bad line order
          </label>
          <label className="toggle">
            <input type="checkbox" checked={multi} onChange={(e) => setMulti(e.target.checked)} /> Multi-stage
          </label>
        </div>
      </div>
    </div>
  );
}
