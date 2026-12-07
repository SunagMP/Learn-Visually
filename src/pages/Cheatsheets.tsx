import { useParams } from 'react-router-dom';
import { CIDR, COMMANDS, HTTP_CODES, OSI, PORTS, SPECIAL_IPS, TCP_STATES, WHICH } from '../data/cheats';
import { DEADLOCK, LATENCY, OS_COMMANDS, PERMS, PROC_STATES, SCHEDULERS, SIGNALS, SYNC } from '../data/osCheats';
import { CLI, K8S_OBJECTS, KUBECTL, OBS_TOOLS, PIPELINE_MAP, PROMQL, SCALE_TOOLS, STRATEGIES, TOOLS, TROUBLE } from '../data/devopsCheats';
import { CONSTRAINTS, DS_OPS, PATTERN_MAP, SORTS, SQL_DIALECTS, SQL_INDEX_TIPS, SQL_INTERVIEW, SQL_ISOLATION, SQL_JOINS, SQL_ORDER, SQL_WINDOWS, STL } from '../data/sqlDsaCheats';
import { SD_CACHING, SD_CAP, SD_LATENCY, SD_NINES, SD_PATTERNS, SD_STORAGE } from '../data/sdCheats';
import { Inline } from '../engine/Rich';
import { subjectById, subjects } from '../content';

function Sheet({ title, head, rows, wide }: { title: string; head: string[]; rows: string[][]; wide?: boolean }) {
  return (
    <section className="card sheet" style={wide ? { gridColumn: '1 / -1' } : undefined}>
      <h3>{title}</h3>
      <table className="tbl">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{j === 0 ? c : <Inline text={c} />}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function Cheatsheets() {
  const { subject: sid = '' } = useParams();
  const subject = subjectById(sid) ?? subjects[0];
  const isOs = subject.id === 'os';
  const isDv = subject.id === 'devops';
  const isSql = subject.id === 'sql';
  const isDsa = subject.id === 'dsa';
  const isSd = subject.id === 'sysdesign';
  return (
    <div className="page">
      <div className="page-head">
        <div className="crumb">
          {subject.icon} {subject.title.toUpperCase()}
        </div>
        <h1>Cheatsheets</h1>
        <p>
          {isSd
            ? 'Latency numbers, the nines of availability, which database to pick, caching strategies and the problem → technique map for design interviews.'
            : isSql
            ? 'Execution order, joins, window functions, isolation levels, index rules, dialect differences and the classic interview queries, all on the company database.'
            : isDsa
            ? 'Complexities of every data structure and sort, constraints → target complexity, the pattern map (clue → pattern → problems) and Python ↔ C++ equivalents.'
            : isDv
            ? 'Where every tool fits (CI/CD, monitoring, scaling), Kubernetes objects, PromQL, the commands to deploy TaskBoard to AKS, release strategies and how to fix the usual errors.'
            : isOs
            ? 'The tables you keep looking up: process states, schedulers, signals, permissions, memory speeds and the commands to inspect a running system.'
            : 'The tables you keep looking up: ports, layers, status codes, subnet sizes and the commands to debug with.'}{' '}
          Hover abbreviations for their meaning.
        </p>
      </div>
      {isSd ? (
        <div className="sheet-grid">
          <Sheet title="Latency numbers to know" head={['Operation', 'Time', 'Note']} rows={SD_LATENCY} />
          <Sheet title="Availability: the nines" head={['Target', 'Down / year', 'Down / month', 'Typical for']} rows={SD_NINES} />
          <Sheet title="Which store for which job?" head={['Type', 'Good for', 'Watch out']} rows={SD_STORAGE} wide />
          <Sheet title="Caching strategies" head={['Strategy', 'How', 'Trade-off']} rows={SD_CACHING} wide />
          <Sheet title="Problem → technique" head={['If you see…', 'Reach for']} rows={SD_PATTERNS} />
          <Sheet title="CAP in one table" head={['Choice', 'Behaviour', 'Examples']} rows={SD_CAP} />
        </div>
      ) : isSql ? (
        <div className="sheet-grid">
          <Sheet title="The order SQL runs your query" head={['#', 'Clause', 'What happens']} rows={SQL_ORDER} />
          <Sheet title="Joins" head={['Join', 'Returns', 'Company DB example']} rows={SQL_JOINS} />
          <Sheet title="Window functions" head={['Function', 'Gives', 'Use it for']} rows={SQL_WINDOWS} wide />
          <Sheet title="Isolation levels (PostgreSQL)" head={['Level', 'Dirty read', 'Non-repeatable', 'Phantom', 'Notes']} rows={SQL_ISOLATION} wide />
          <Sheet title="Index rules of thumb" head={['Index', 'Helps / hurts']} rows={SQL_INDEX_TIPS} />
          <Sheet title="Dialect differences" head={['Task', 'PostgreSQL', 'MySQL', 'SQL Server']} rows={SQL_DIALECTS} />
          <Sheet title="Interview query patterns" head={['Problem', 'Core idea']} rows={SQL_INTERVIEW} wide />
        </div>
      ) : isDsa ? (
        <div className="sheet-grid">
          <Sheet title="Pattern map: clue → pattern → classic problems" head={['If the problem says…', 'Reach for', 'Practise on']} rows={PATTERN_MAP} wide />
          <Sheet title="Data structure operations" head={['Structure', 'Access', 'Search', 'Insert', 'Delete']} rows={DS_OPS} wide />
          <Sheet title="Sorting algorithms" head={['Algorithm', 'Average', 'Worst', 'Space', 'Stable?']} rows={SORTS} wide />
          <Sheet title="Constraints → target complexity" head={['Input size', 'Aim for', 'Typical techniques']} rows={CONSTRAINTS} />
          <Sheet title="Python ↔ C++ toolbox" head={['Need', 'Python', 'C++']} rows={STL} />
        </div>
      ) : isDv ? (
        <div className="sheet-grid">
          <Sheet title="Which tool does what? (TaskBoard’s journey)" head={['Stage', 'Tools', 'Job']} rows={PIPELINE_MAP} wide />
          <Sheet title="CI/CD tools compared" head={['Tool', 'Pipeline file', 'Runs on', 'Pick it when']} rows={TOOLS} wide />
          <Sheet title="Kubernetes objects" head={['Object', 'What it is', 'TaskBoard example']} rows={K8S_OBJECTS} />
          <Sheet title="Release strategies" head={['Strategy', 'How', 'Good', 'Watch out']} rows={STRATEGIES} />
          <Sheet title="kubectl essentials" head={['Command', 'Does']} rows={KUBECTL} />
          <Sheet title="Git, Docker, Azure & Helm" head={['Command', 'Does']} rows={CLI} />
          <Sheet title="Monitoring & observability tools" head={['Tool', 'Category', 'What it does', 'Where it runs']} rows={OBS_TOOLS} wide />
          <Sheet title="Scaling & reliability tools" head={['Tool', 'What it does', 'TaskBoard example']} rows={SCALE_TOOLS} wide />
          <Sheet title="PromQL you’ll actually use" head={['Query', 'Gives you']} rows={PROMQL} wide />
          <Sheet title="When a deploy goes wrong" head={['Symptom', 'Likely cause', 'Fix']} rows={TROUBLE} wide />
        </div>
      ) : isOs ? (
        <div className="sheet-grid">
          <Sheet title="Process states" head={['State', 'Meaning']} rows={PROC_STATES} />
          <Sheet title="How slow is each kind of memory? (if 1 ns were 1 second)" head={['Where', 'Real time', 'Human scale']} rows={LATENCY} />
          <Sheet title="CPU scheduling algorithms" head={['Algorithm', 'Preemptive?', 'Good at', 'Watch out']} rows={SCHEDULERS} wide />
          <Sheet title="Synchronization tools" head={['Tool', 'What it does', 'Use it for']} rows={SYNC} />
          <Sheet title="Deadlock: the 4 conditions & how to break them" head={['Condition', 'Means', 'Break it by']} rows={DEADLOCK} />
          <Sheet title="Common signals" head={['Signal', 'Sent by', 'Meaning']} rows={SIGNALS} />
          <Sheet title="File permissions (chmod)" head={['Octal', 'ls -l', 'Typical use']} rows={PERMS} />
          <Sheet title="Inspecting a system" head={['Task', 'Windows', 'Linux / macOS']} rows={OS_COMMANDS} wide />
        </div>
      ) : (
        <div className="sheet-grid">
          <Sheet title="OSI model at a glance" head={['#', 'Layer', 'PDU', 'Examples', 'Devices']} rows={OSI} wide />
          <Sheet title="Common ports" head={['Port', 'Proto', 'Service', 'Use']} rows={PORTS} />
          <Sheet title="HTTP status codes" head={['Code', 'Name', 'Meaning']} rows={HTTP_CODES} />
          <Sheet title="CIDR quick reference" head={['Prefix', 'Mask', 'Usable hosts']} rows={CIDR} />
          <Sheet title="Special IP ranges" head={['Range', 'Meaning']} rows={SPECIAL_IPS} />
          <Sheet title="TCP connection states" head={['State', 'Meaning']} rows={TCP_STATES} />
          <Sheet title="Which protocol when?" head={['Need', 'Pick', 'Why']} rows={WHICH} />
          <Sheet title="Debugging commands" head={['Task', 'Windows', 'Linux / macOS']} rows={COMMANDS} wide />
        </div>
      )}
      {subject.id === 'networking' && (
        <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
          * TLS, RPC and ARP don’t fit neatly into one OSI layer. The models are vocabulary, not law.
        </p>
      )}
    </div>
  );
}
