import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useParams } from 'react-router-dom';
import { subjectById, subjects, useSubjectContent, type Subject } from '../content';
import { AddressTranslation, PageReplacement, RaceCondition, SchedulerSim } from '../viz/OsWidgets';
import { DockerLayers, PipelineRun, RolloutSim, ScalingSim } from '../viz/DevopsWidgets';
import { MetricsDashboard } from '../viz/MetricsDashboard';
import { SqlExercises, SqlPlayground } from '../viz/SqlPlayground';
import { JoinViz, SqlExecOrder, WindowViz } from '../viz/SqlWidgets';
import { ArrayPointers, BigOChart, SortViz } from '../viz/DsaWidgetsA';
import { DPTable, GraphViz } from '../viz/DsaWidgetsB';
import { PatternFinder } from './PatternFinder';
import { CapacityCalc } from './CapacityCalc';
import { ClockProvider } from '../engine/clock';
import type { MCQ, Tone } from '../content/types';
import { Quiz } from '../engine/Quiz';
import { SubnetCalc } from '../viz/Widgets';
import { PORTS } from '../data/cheats';
import { useProgress } from '../engine/storage';

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/* ───────── Packet builder game ───────── */
const SCENARIOS: { prompt: string; pieces: { label: string; tone: Tone }[]; why: string }[] = [
  {
    prompt: 'Your browser sends an HTTPS request to a server over Ethernet. Build the frame as it appears on the wire — outermost first.',
    pieces: [
      { label: 'Ethernet header', tone: 'res' },
      { label: 'IPv4 header', tone: 'ok' },
      { label: 'TCP header', tone: 'req' },
      { label: 'TLS record', tone: 'ctrl' },
      { label: 'HTTP request', tone: 'data' },
      { label: 'Ethernet FCS', tone: 'res' },
    ],
    why: 'Each layer wraps the one above: Ethernet (L2) carries IP (L3), which carries TCP (L4), which carries encrypted TLS records holding the HTTP message. The FCS checksum trails the frame.',
  },
  {
    prompt: 'Your laptop on Wi-Fi asks a DNS server for an address. Build the frame — outermost first.',
    pieces: [
      { label: '802.11 (Wi-Fi) header', tone: 'res' },
      { label: 'IPv4 header', tone: 'ok' },
      { label: 'UDP header', tone: 'req' },
      { label: 'DNS query', tone: 'data' },
      { label: 'FCS', tone: 'res' },
    ],
    why: 'Classic DNS runs over UDP port 53 — no handshake, just one small datagram inside an IP packet inside a Wi-Fi frame.',
  },
  {
    prompt: 'A remote employee’s laptop sends an HTTP request to an internal app through an IPsec VPN tunnel (tunnel mode). Outermost first.',
    pieces: [
      { label: 'Ethernet header', tone: 'res' },
      { label: 'Outer IP header (public)', tone: 'ok' },
      { label: 'ESP header', tone: 'bad' },
      { label: 'Inner IP header (private)', tone: 'ok' },
      { label: 'TCP header', tone: 'req' },
      { label: 'HTTP request', tone: 'data' },
      { label: 'ESP trailer', tone: 'bad' },
      { label: 'Ethernet FCS', tone: 'res' },
    ],
    why: 'In tunnel mode the whole original packet (inner private IP + TCP + data) is encrypted inside ESP, and a new public IP header gets it across the Internet to the VPN gateway.',
  },
];

function PacketBuilder() {
  const [si, setSi] = useState(0);
  const sc = SCENARIOS[si];
  const [pool, setPool] = useState(() => shuffle(sc.pieces));
  const [built, setBuilt] = useState<typeof sc.pieces>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const load = (i: number) => {
    setSi(i);
    setPool(shuffle(SCENARIOS[i].pieces));
    setBuilt([]);
    setChecked(null);
  };
  const ok = built.length === sc.pieces.length && built.every((b, i) => b.label === sc.pieces[i].label);
  return (
    <div className="card widget">
      <div className="tabs" style={{ marginTop: 0 }}>
        {SCENARIOS.map((_, i) => (
          <button key={i} className={'tab' + (i === si ? ' active' : '')} onClick={() => load(i)}>
            Scenario {i + 1}
          </button>
        ))}
      </div>
      <p style={{ marginTop: 0 }}>{sc.prompt}</p>
      <div className="section-title">Pieces — click to add</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 40 }}>
        {pool.map((p) => (
          <motion.button
            layout
            key={p.label}
            className="hdr"
            style={{ background: `var(--${p.tone}-soft)`, color: `var(--${p.tone})`, borderColor: `var(--${p.tone})`, cursor: 'pointer' }}
            onClick={() => {
              setPool((x) => x.filter((y) => y !== p));
              setBuilt((b) => [...b, p]);
              setChecked(null);
            }}
          >
            {p.label}
          </motion.button>
        ))}
      </div>
      <div className="section-title" style={{ marginTop: 12 }}>
        Your frame (click a piece to remove it)
      </div>
      <div className="game-slots">
        {built.length === 0 && <span className="muted">outermost ← … → trailer</span>}
        {built.map((p, i) => (
          <motion.button
            layout
            key={p.label}
            className="hdr"
            style={{
              background: `var(--${p.tone}-soft)`,
              color: `var(--${p.tone})`,
              borderColor: checked === null ? `var(--${p.tone})` : sc.pieces[i]?.label === p.label ? 'var(--res)' : 'var(--bad)',
              borderWidth: checked === null ? 1.5 : 2.5,
              cursor: 'pointer',
            }}
            onClick={() => {
              setBuilt((b) => b.filter((y) => y !== p));
              setPool((x) => [...x, p]);
              setChecked(null);
            }}
          >
            {p.label}
          </motion.button>
        ))}
      </div>
      <div className="widget-row">
        <button className="btn primary" disabled={built.length !== sc.pieces.length} onClick={() => setChecked(ok)}>
          Check
        </button>
        <button className="btn ghost" onClick={() => load(si)}>
          Reset
        </button>
        {checked !== null && (
          <b style={{ color: checked ? 'var(--res)' : 'var(--bad)' }}>
            {checked ? '✓ Correct encapsulation!' : '✕ Not quite — red pieces are in the wrong place.'}
          </b>
        )}
      </div>
      {checked && <div className="explain">{sc.why}</div>}
    </div>
  );
}

/* ───────── Port flashcards ───────── */
function PortDrill() {
  const [seed, setSeed] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const card = useMemo(() => {
    const pool = PORTS.filter((p) => !p[0].includes('/'));
    const ans = pool[Math.floor(Math.random() * pool.length)];
    const opts = shuffle([ans, ...shuffle(pool.filter((p) => p !== ans)).slice(0, 3)]);
    return { ans, opts };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);
  return (
    <div className="card widget">
      <div className="stepcard-top">
        <span>WHICH PORT?</span>
        <span className="chip t-res">
          {score.right}/{score.total}
        </span>
      </div>
      <div className="quiz-q">
        Default port for <b>{card.ans[2]}</b>? <span className="muted" style={{ fontWeight: 400 }}>({card.ans[3]})</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
        {card.opts.map((o) => (
          <button
            key={o[0]}
            className={'opt' + (picked === null ? '' : o === card.ans ? ' correct' : picked === o[0] ? ' wrong' : '')}
            disabled={picked !== null}
            style={{ justifyContent: 'center', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 18 }}
            onClick={() => {
              setPicked(o[0]);
              setScore((s) => ({ right: s.right + (o === card.ans ? 1 : 0), total: s.total + 1 }));
            }}
          >
            {o[0]}
          </button>
        ))}
      </div>
      {picked !== null && (
        <button
          className="btn primary"
          style={{ marginTop: 10 }}
          onClick={() => {
            setPicked(null);
            setSeed((s) => s + 1);
          }}
        >
          Next card →
        </button>
      )}
    </div>
  );
}

/* ───────── Mixed drill ───────── */
function MixedDrill({ subject }: { subject: Subject }) {
  const p = useProgress();
  const [onlyDone, setOnlyDone] = useState(false);
  const [seed, setSeed] = useState(0);
  const full = useSubjectContent(subject.id);
  const qs = useMemo<MCQ[]>(() => {
    const pool = (full ?? [])
      .filter((c) => !onlyDone || c.lessons.some((l) => p.done[l.id]))
      .flatMap((c) => c.quiz);
    return shuffle(pool).slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, onlyDone, subject, full]);
  return (
    <div>
      <div className="widget-row" style={{ marginBottom: 10 }}>
        <label className="toggle">
          <input type="checkbox" checked={onlyDone} onChange={(e) => setOnlyDone(e.target.checked)} /> Only chapters I’ve started
        </label>
        <button className="btn ghost" onClick={() => setSeed((s) => s + 1)}>
          ↻ New set
        </button>
      </div>
      {qs.length ? (
        <Quiz key={subject.id + seed + String(onlyDone)} title={`${subject.short} mixed drill`} questions={qs} />
      ) : (
        <div className="card quiz muted">No quiz questions yet. Start a chapter first.</div>
      )}
    </div>
  );
}

/* ───────── chmod calculator (OS) ───────── */
function ChmodCalc() {
  const who = ['Owner', 'Group', 'Others'];
  const perms = ['read', 'write', 'execute'];
  const [bits, setBits] = useState<boolean[][]>([
    [true, true, true],
    [true, false, true],
    [true, false, true],
  ]);
  const digit = (r: boolean[]) => (r[0] ? 4 : 0) + (r[1] ? 2 : 0) + (r[2] ? 1 : 0);
  const sym = bits.map((r) => (r[0] ? 'r' : '-') + (r[1] ? 'w' : '-') + (r[2] ? 'x' : '-')).join('');
  const octal = bits.map(digit).join('');
  const meaning: Record<string, string> = {
    '755': 'programs & scripts',
    '644': 'normal files',
    '600': 'private files / SSH keys',
    '700': 'owner-only folder',
    '777': 'anyone can do anything ⚠',
  };
  return (
    <div className="card widget">
      <p style={{ marginTop: 0 }}>
        Tick who may do what with a file. Each group becomes one digit: <b>read = 4</b>, <b>write = 2</b>, <b>execute = 1</b>, added together.
      </p>
      <table className="tbl" style={{ maxWidth: 480 }}>
        <thead>
          <tr>
            <th></th>
            {perms.map((p) => (
              <th key={p}>{p}</th>
            ))}
            <th>digit</th>
          </tr>
        </thead>
        <tbody>
          {bits.map((r, i) => (
            <tr key={i}>
              <td>{who[i]}</td>
              {r.map((b, j) => (
                <td key={j}>
                  <input
                    type="checkbox"
                    checked={b}
                    aria-label={`${who[i]} ${perms[j]}`}
                    onChange={() => setBits((x) => x.map((row, a) => row.map((v, c) => (a === i && c === j ? !v : v))))}
                    style={{ accentColor: 'var(--accent)', width: 18, height: 18 }}
                  />
                </td>
              ))}
              <td className="mono">{digit(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="kv" style={{ marginTop: 12 }}>
        <div>
          <small>Command</small>
          <b>chmod {octal} file</b>
        </div>
        <div>
          <small>ls -l shows</small>
          <b>-{sym}</b>
        </div>
        <div>
          <small>Typical use</small>
          <b>{meaning[octal] ?? 'custom'}</b>
        </div>
      </div>
    </div>
  );
}

/** A simulator with its own play/pause/replay bar. */
function Sim({ children }: { children: React.ReactNode }) {
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(true);
  return (
    <div className="card stage">
      <div className="anim-bar">
        <button className="ctl" onClick={() => setPlaying((p) => !p)}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button className="ctl" onClick={() => setK((x) => x + 1)}>
          ↻ Replay
        </button>
      </div>
      <div className="stage-canvas">
        <ClockProvider playing={playing} speed={1} resetKey={k}>
          {children}
        </ClockProvider>
      </div>
    </div>
  );
}

const NET_TABS: [string, string][] = [
  ['drill', 'Mixed MCQ drill'],
  ['subnet', 'Subnet calculator'],
  ['packet', 'Build the packet'],
  ['ports', 'Port flashcards'],
];
const SD_TABS: [string, string][] = [
  ['drill', 'Mixed MCQ drill'],
  ['capacity', 'Capacity estimator'],
];
const OS_TABS: [string, string][] = [
  ['drill', 'Mixed MCQ drill'],
  ['sched', 'CPU scheduler'],
  ['pages', 'Page replacement'],
  ['addr', 'Address translation'],
  ['race', 'Race condition'],
  ['chmod', 'chmod calculator'],
];

const DV_TABS: [string, string][] = [
  ['drill', 'Mixed MCQ drill'],
  ['journey', 'Order the journey'],
  ['pipeline', 'CI/CD pipeline'],
  ['docker', 'Docker layers'],
  ['rollout', 'Release strategies'],
  ['scaling', 'Autoscaling'],
  ['metrics', 'Live dashboard & alerts'],
];

const PLAYGROUND_START = {
  sql: `SELECT d.name AS department, COUNT(e.emp_id) AS people, ROUND(AVG(e.salary)) AS avg_salary
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
GROUP BY d.name
ORDER BY people DESC;`,
};
const SQL_TABS: [string, string][] = [
  ['exercises', 'Interview exercises'],
  ['playground', 'SQL playground'],
  ['drill', 'Mixed MCQ drill'],
  ['joins', 'Join visualiser'],
  ['windows', 'Window functions'],
  ['order', 'Execution order'],
];
const DSA_TABS: [string, string][] = [
  ['finder', 'Pattern Finder'],
  ['drill', 'Mixed MCQ drill'],
  ['arrays', 'Pointers & windows'],
  ['sorting', 'Sorting'],
  ['graphs', 'Graph algorithms'],
  ['dp', 'DP tables'],
  ['bigo', 'Big-O growth'],
];

/* ───────── Order the journey (DevOps) ───────── */
const JOURNEY = [
  'Write code on a feature branch',
  'git push to GitHub',
  'Open a pull request',
  'CI: lint + unit tests',
  'Code review & merge to main',
  'Build the Docker image',
  'Scan & push the image to ACR',
  'Run DB migrations',
  'Deploy to AKS (Helm / Argo CD)',
  'Watch dashboards & alerts',
];
function JourneyGame() {
  const [pool, setPool] = useState(() => shuffle(JOURNEY));
  const [built, setBuilt] = useState<string[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const reset = () => {
    setPool(shuffle(JOURNEY));
    setBuilt([]);
    setChecked(null);
  };
  return (
    <div className="card widget">
      <p style={{ marginTop: 0 }}>
        A developer adds “due dates” to <b>TaskBoard</b>. Put the steps in the order they happen, from laptop to users. Click a card to add it; click again to remove it.
      </p>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 40 }}>
        {pool.map((p) => (
          <button
            key={p}
            className="hdr"
            style={{ background: 'var(--surface-2)', borderColor: 'var(--border-strong)', color: 'var(--ink)', cursor: 'pointer' }}
            onClick={() => {
              setPool((x) => x.filter((y) => y !== p));
              setBuilt((b) => [...b, p]);
              setChecked(null);
            }}
          >
            {p}
          </button>
        ))}
      </div>
      <ol style={{ margin: '12px 0', paddingLeft: 22 }}>
        {built.map((p, i) => (
          <li key={p} style={{ marginBottom: 4 }}>
            <button
              className="hdr"
              style={{
                cursor: 'pointer',
                background: checked === null ? 'var(--accent-soft)' : JOURNEY[i] === p ? 'var(--res-soft)' : 'var(--bad-soft)',
                borderColor: checked === null ? 'var(--accent)' : JOURNEY[i] === p ? 'var(--res)' : 'var(--bad)',
                color: 'var(--ink)',
              }}
              onClick={() => {
                setBuilt((b) => b.filter((y) => y !== p));
                setPool((x) => [...x, p]);
                setChecked(null);
              }}
            >
              {p}
            </button>
          </li>
        ))}
      </ol>
      <div className="widget-row">
        <button className="btn primary" disabled={built.length !== JOURNEY.length} onClick={() => setChecked(built.every((b, i) => b === JOURNEY[i]))}>
          Check
        </button>
        <button className="btn ghost" onClick={reset}>
          Reset
        </button>
        {checked !== null && (
          <b style={{ color: checked ? 'var(--res)' : 'var(--bad)' }}>
            {checked ? '✓ Perfect! That’s the whole CI/CD journey.' : '✕ Not quite. Red cards are out of place.'}
          </b>
        )}
      </div>
      {checked && (
        <div className="explain">
          CI checks the code before it can merge. After the merge, CD builds an image tagged with the commit SHA, pushes it to ACR, migrates the database and
          rolls the new version out on AKS. Monitoring tells you it really works.
        </div>
      )}
    </div>
  );
}

export function Practice() {
  const { subject: sid = '' } = useParams();
  const subject = subjectById(sid) ?? subjects[0];
  const isOs = subject.id === 'os';
  const isDv = subject.id === 'devops';
  const isNet = subject.id === 'networking';
  const isSql = subject.id === 'sql';
  const isDsa = subject.id === 'dsa';
  const isSd = subject.id === 'sysdesign';
  const tabs = isSd ? SD_TABS : isOs ? OS_TABS : isDv ? DV_TABS : isSql ? SQL_TABS : isDsa ? DSA_TABS : NET_TABS;
  const firstTab = tabs[0][0];
  const [tab, setTab] = useState(firstTab);
  useEffect(() => setTab(firstTab), [subject.id, firstTab]);
  return (
    <div className="page">
      <div className="page-head">
        <div className="crumb">
          {subject.icon} {subject.title.toUpperCase()}
        </div>
        <h1>Practice</h1>
        <p>
          {isSd
            ? 'Test yourself with a random drill across all chapters, and practise the back-of-the-envelope arithmetic every design interview starts with.'
            : isOs
            ? 'Play with the ideas: a CPU scheduler, page replacement, address translation, a race condition and a chmod calculator, plus a random quiz drill.'
            : isSql
              ? 'Practise on a real PostgreSQL running in your browser: 24 interview exercises that check your answer, a free playground, and visualisers for joins, window functions and execution order.'
              : isDsa
                ? 'Find the right pattern for any problem with the Pattern Finder, then play with pointers & windows, sorting, graph algorithms, DP tables and Big-O growth.'
                : isDv
              ? 'Try it yourself: put the release journey in order, run (and break) a CI/CD pipeline, watch Docker’s build cache, compare release strategies, autoscale TaskBoard and watch a Prometheus alert fire on a live Grafana-style dashboard.'
              : 'Hands-on tools to lock in what you’ve learned: a random drill across all chapters, a live subnet calculator, an encapsulation puzzle and port flashcards.'}
        </p>
      </div>
      <div className="tabs">
        {tabs.map(([k, l]) => (
          <button key={k} className={'tab' + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'drill' && <MixedDrill subject={subject} />}
      {isOs && tab === 'sched' && (
        <Sim>
          <SchedulerSim scene={{ algo: 'rr', quantum: 2 }} />
        </Sim>
      )}
      {isOs && tab === 'pages' && (
        <Sim>
          <PageReplacement scene={{ algo: 'lru', frames: 3 }} />
        </Sim>
      )}
      {isOs && tab === 'addr' && (
        <Sim>
          <AddressTranslation scene={{ va: 20500, pageSize: 4096, tlb: true }} />
        </Sim>
      )}
      {isOs && tab === 'race' && (
        <Sim>
          <RaceCondition scene={{ mode: 'race' }} />
        </Sim>
      )}
      {isOs && tab === 'chmod' && <ChmodCalc />}
      {isDv && tab === 'journey' && <JourneyGame />}
      {isDv && tab === 'pipeline' && (
        <Sim>
          <PipelineRun scene={{}} />
        </Sim>
      )}
      {isDv && tab === 'docker' && (
        <Sim>
          <DockerLayers scene={{ change: 'code' }} />
        </Sim>
      )}
      {isDv && tab === 'rollout' && (
        <Sim>
          <RolloutSim scene={{ strategy: 'canary' }} />
        </Sim>
      )}
      {isDv && tab === 'metrics' && (
        <Sim>
          <MetricsDashboard scene={{}} />
        </Sim>
      )}
      {isDv && tab === 'scaling' && (
        <Sim>
          <ScalingSim scene={{ rps: 400 }} />
        </Sim>
      )}
      {isSql && tab === 'exercises' && <SqlExercises />}
      {isSql && tab === 'playground' && (
        <div className="card">
          <SqlPlayground scene={PLAYGROUND_START} />
        </div>
      )}
      {isSql && tab === 'joins' && (
        <Sim>
          <JoinViz scene={{ type: 'left' }} />
        </Sim>
      )}
      {isSql && tab === 'windows' && (
        <Sim>
          <WindowViz scene={{ fn: 'rank', partition: true }} />
        </Sim>
      )}
      {isSql && tab === 'order' && (
        <Sim>
          <SqlExecOrder scene={{ query: 'having' }} />
        </Sim>
      )}
      {isDsa && tab === 'finder' && <PatternFinder />}
      {isDsa && tab === 'arrays' && (
        <Sim>
          <ArrayPointers scene={{ mode: 'sliding-variable' }} />
        </Sim>
      )}
      {isDsa && tab === 'sorting' && (
        <Sim>
          <SortViz scene={{ algo: 'merge' }} />
        </Sim>
      )}
      {isDsa && tab === 'graphs' && (
        <Sim>
          <GraphViz scene={{ algo: 'dijkstra' }} />
        </Sim>
      )}
      {isDsa && tab === 'dp' && (
        <Sim>
          <DPTable scene={{ problem: 'lcs' }} />
        </Sim>
      )}
      {isDsa && tab === 'bigo' && (
        <Sim>
          <BigOChart scene={{}} />
        </Sim>
      )}
      {isSd && tab === 'capacity' && <CapacityCalc />}
      {isNet && tab === 'subnet' && (
        <div className="card">
          <SubnetCalc scene={{ ip: '172.16.45.130', prefix: 26 }} />
          <div className="widget" style={{ paddingTop: 0 }}>
            <div className="explain">
              Try: what is the broadcast address of <b>10.1.2.200/27</b>? How many hosts fit in a <b>/22</b>? Which /26 block does <b>192.168.1.77</b> live in?
            </div>
          </div>
        </div>
      )}
      {isNet && tab === 'packet' && <PacketBuilder />}
      {isNet && tab === 'ports' && <PortDrill />}
    </div>
  );
}
