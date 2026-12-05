import { useClock, clamp01 } from '../engine/clock';

const ease = (u: number) => (1 - Math.cos(Math.PI * u)) / 2;
import type { SequenceScene, SequenceVisual } from '../content/types';
import { NodeIcon } from './icons';
import { toneColor, toneSoft } from './Topology';

const TOP = 92;
const ROW = 54;

export function Sequence({ visual, scene, replayKey }: { visual: SequenceVisual; scene?: SequenceScene; replayKey: number }) {
  const upTo = Math.min(scene?.upTo ?? visual.messages.length, visual.messages.length);
  const hi = new Set(scene?.hi ?? []);
  const clock = useClock();
  const n = visual.actors.length;
  // narrower canvas for few actors so text stays readable
  const W = Math.max(580, n * 200);
  const colW = W / n;
  const xOf = (id: string) => {
    const i = visual.actors.findIndex((a) => a.id === id);
    return colW * (i + 0.5);
  };
  const H = Math.max(360, TOP + visual.messages.length * ROW + 30);

  return (
    <svg className="svgwrap" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sequence diagram">
      <defs>
        {(['req', 'res', 'ctrl', 'data', 'bad', 'ok'] as const).map((t) => (
          <marker key={t} id={`arr-${t}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={toneColor(t)} />
          </marker>
        ))}
      </defs>
      {visual.actors.map((a, i) => {
        const x = colW * (i + 0.5);
        return (
          <g key={a.id}>
            <line x1={x} x2={x} y1={TOP - 14} y2={H - 10} stroke="var(--border-strong)" strokeDasharray="4 6" strokeWidth={1.5} />
            <g className="node" style={{ transform: `translate(${x}px, 38px)` }}>
              <rect className="node-tile" x={-58} y={-26} width={116} height={52} rx={12} />
              {a.kind ? (
                <g transform="translate(-34,0) scale(0.85)">
                  <NodeIcon kind={a.kind} />
                </g>
              ) : null}
              <text className="node-label" x={a.kind ? 12 : 0} y={5} textAnchor="middle">
                {a.label}
              </text>
            </g>
          </g>
        );
      })}
      <g key={replayKey}>
        {visual.messages.slice(0, upTo).map((m, i) => {
          const y = TOP + 18 + i * ROW;
          const x1 = xOf(m.from);
          const x2 = xOf(m.to);
          const tone = m.lost ? 'bad' : m.tone ?? 'req';
          const isNew = i === upTo - 1;
          const emph = hi.has(i) || isNew;
          // the newest message animates in, driven by the shared clock
          const draw = isNew ? ease(clamp01(clock.t / 1.2)) : 1;
          const labelOp = isNew ? clamp01((clock.t - 0.3) / 0.4) : 1;
          if (m.note) {
            const l = Math.min(x1, x2) - 50;
            const r = Math.max(x1, x2) + 50;
            return (
              <g key={i} opacity={isNew ? clamp01(clock.t / 0.5) : 1}>
                <rect x={l} y={y - 14} width={r - l} height={30} rx={8} fill={toneSoft(tone)} stroke={toneColor(tone)} strokeDasharray="5 4" />
                <text x={(l + r) / 2} y={y + 5} textAnchor="middle" fontSize={12} fontWeight={600} fill={toneColor(tone)}>
                  {m.label}
                </text>
              </g>
            );
          }
          const xe = m.lost ? x1 + (x2 - x1) * 0.6 : x2;
          const dir = x2 > x1 ? 1 : -1;
          const xEnd = x1 + (xe - dir * 2 - x1) * draw;
          return (
            <g key={i} opacity={emph ? 1 : 0.62}>
              {draw > 0.02 && (
                <line
                  x1={x1}
                  y1={y}
                  x2={xEnd}
                  y2={y + 14 * draw}
                  stroke={toneColor(tone)}
                  strokeWidth={emph ? 2.6 : 2}
                  markerEnd={m.lost ? undefined : `url(#arr-${tone})`}
                />
              )}
              {m.lost && draw >= 1 && (
                <text x={xe} y={y + 19} textAnchor="middle" fontSize={18} fontWeight={700} fill="var(--bad)">
                  ✕
                </text>
              )}
              <g opacity={labelOp}>
                <rect
                  x={(x1 + xe) / 2 - (m.label.length * 7.4 + 14) / 2}
                  y={y - 15}
                  width={m.label.length * 7.4 + 14}
                  height={19}
                  rx={9}
                  fill={toneSoft(tone)}
                />
                <text x={(x1 + xe) / 2} y={y - 1.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={toneColor(tone)}>
                  {m.label}
                </text>
                {m.detail && (
                  <text x={(x1 + xe) / 2} y={y + 30} textAnchor="middle" fontSize={10.5} fill="var(--ink-3)">
                    {m.detail}
                  </text>
                )}
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
