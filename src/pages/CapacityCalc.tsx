import { useState } from 'react';

const fmt = (n: number) => {
  if (!isFinite(n)) return '—';
  const units: [number, string][] = [[1e15, 'P'], [1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'K']];
  for (const [v, u] of units) if (Math.abs(n) >= v) return (n / v).toFixed(n / v >= 100 ? 0 : 1) + u;
  return n.toFixed(n < 10 ? 2 : 0);
};
const bytes = (n: number) => fmt(n) + 'B';

function Num({ label, value, set, hint }: { label: string; value: number; set: (n: number) => void; hint?: string }) {
  return (
    <label className="cc-field">
      <span>{label}</span>
      <input type="number" min={0} value={value} onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))} />
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}

/** Back-of-the-envelope capacity estimator: users → QPS, storage, bandwidth, servers. */
export function CapacityCalc() {
  const [dau, setDau] = useState(10_000_000);
  const [reqPerUser, setReqPerUser] = useState(20);
  const [readWrite, setReadWrite] = useState(10);
  const [peak, setPeak] = useState(3);
  const [objKb, setObjKb] = useState(2);
  const [years, setYears] = useState(5);
  const [rps, setRps] = useState(1000);
  const [repl, setRepl] = useState(3);

  const total = dau * reqPerUser;
  const avgQps = total / 86400;
  const peakQps = avgQps * peak;
  const writeFrac = 1 / (readWrite + 1);
  const writeQps = avgQps * writeFrac;
  const readQps = avgQps - writeQps;
  const perDay = total * writeFrac * objKb * 1000;
  const store = perDay * 365 * years * repl;
  const bw = peakQps * objKb * 1000 * 8;
  const servers = Math.ceil(peakQps / Math.max(1, rps));

  const rows: [string, string, string][] = [
    ['Requests per day', fmt(total), `${fmt(dau)} users × ${reqPerUser}`],
    ['Average QPS', fmt(avgQps), 'requests/day ÷ 86,400 s'],
    ['Peak QPS', fmt(peakQps), `average × ${peak}`],
    ['Read QPS / Write QPS', `${fmt(readQps)} / ${fmt(writeQps)}`, `read:write = ${readWrite}:1`],
    ['New data per day', bytes(perDay), 'writes/day × object size'],
    [`Storage for ${years} years (×${repl} copies)`, bytes(store), 'per day × 365 × years × replicas'],
    ['Peak bandwidth', fmt(bw) + 'bit/s', 'peak QPS × object size × 8'],
    ['App servers at peak', fmt(servers), `peak QPS ÷ ${rps} req/s per server`],
  ];
  return (
    <div className="card" style={{ padding: 16 }}>
      <h3 style={{ marginTop: 0 }}>Back-of-the-envelope capacity estimator</h3>
      <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
        Change the assumptions and watch the numbers move. In an interview, say the assumptions out loud, then do this arithmetic on the whiteboard with round numbers (a day ≈ 100,000 seconds).
      </p>
      <div className="cc-grid">
        <Num label="Daily active users" value={dau} set={setDau} />
        <Num label="Requests / user / day" value={reqPerUser} set={setReqPerUser} />
        <Num label="Reads per write" value={readWrite} set={setReadWrite} hint="e.g. 10 = 10 reads for each write" />
        <Num label="Peak ÷ average" value={peak} set={setPeak} />
        <Num label="Object size (KB)" value={objKb} set={setObjKb} />
        <Num label="Keep data (years)" value={years} set={setYears} />
        <Num label="Replicas" value={repl} set={setRepl} />
        <Num label="One server handles (req/s)" value={rps} set={setRps} />
      </div>
      <table className="tbl cc-out">
        <tbody>
          {rows.map(([a, b, c]) => (
            <tr key={a}>
              <td>{a}</td>
              <td>
                <b>{b}</b>
              </td>
              <td className="muted">{c}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
