import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { Packet, TopologyVisual, TopoScene, Tone, MiniTable } from '../content/types';
import { NodeIcon } from './icons';
import { Inline } from '../engine/Rich';
import { useClock } from '../engine/clock';
import { useCanvasLabels } from './CanvasFrame';

export const toneColor = (t: Tone = 'req') => `var(--${t})`;
export const toneSoft = (t: Tone = 'req') => `var(--${t}-soft)`;

const W = 800;
const H = 440;
const TILE_W = 64;
const TILE_H = 52;

function PacketAnim({ p, pts, cycle }: { p: Packet; pts: { x: number; y: number }[]; cycle: number }) {
  const speed = p.speed ?? 1.1;
  const delay = p.delay ?? 0;
  let points = pts;
  if (p.lost && pts.length >= 2) {
    const a = pts[pts.length - 2];
    const b = pts[pts.length - 1];
    points = [...pts.slice(0, -1), { x: a.x + (b.x - a.x) * 0.55, y: a.y + (b.y - a.y) * 0.55 }];
  }
  const { t } = useClock();
  const hops = points.length - 1;
  const end = delay + hops * speed;
  const T = Math.max(cycle, end + 0.9);
  const local = t % T; // loops forever, driven by the shared clock
  const linger = p.lost ? 0.8 : 0.35;
  if (local < delay || local > end + linger) return null;
  const progress = Math.min(hops, (local - delay) / speed);
  const i = Math.min(hops - 1, Math.floor(progress));
  const u = progress - i;
  const e = (1 - Math.cos(Math.PI * u)) / 2; // ease in/out within each hop
  const x = points[i].x + (points[i + 1].x - points[i].x) * e;
  const y = points[i].y + (points[i + 1].y - points[i].y) * e;
  const fadeIn = Math.min(1, (local - delay) / 0.15);
  const fadeOut = local > end ? 1 - (local - end) / linger : 1;
  const label = (p.lost ? '✕ ' : '') + p.label;
  const w = Math.max(34, label.length * 7.2 + 16);
  const tone: Tone = p.lost ? 'bad' : p.tone ?? 'req';
  return (
    <g className="pkt" transform={`translate(${x} ${y})`} opacity={Math.min(fadeIn, fadeOut)}>
      <rect x={-w / 2} y={-11} width={w} height={22} rx={11} fill={toneSoft(tone)} stroke={toneColor(tone)} />
      <text textAnchor="middle" y={4} fill={toneColor(tone)}>
        {label}
      </text>
    </g>
  );
}

function Table({ t, collapsed }: { t: MiniTable; collapsed: boolean }) {
  const [override, setOverride] = useState<boolean | null>(null);
  const open = override ?? !collapsed;
  const c = t.corner ?? 'tr';
  const style: any = {
    top: c[0] === 't' ? 10 : undefined,
    bottom: c[0] === 'b' ? 10 : undefined,
    left: c[1] === 'l' ? 10 : undefined,
    right: c[1] === 'r' ? 10 : undefined,
  };
  return (
    <motion.div className={'mtable' + (open ? '' : ' folded')} style={style} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
      <button className="mt-title" onClick={() => setOverride(!open)} aria-expanded={open} title={open ? 'Collapse this table' : 'Expand this table'}>
        <span>{t.title}</span>
        <span aria-hidden>{open ? '▾' : '▸'}</span>
      </button>
      {open && <table>
        <thead>
          <tr>
            {t.cols.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.rows.map((r, i) => (
            <tr key={i} className={t.hi?.includes(i) ? 'hi' : ''}>
              {r.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>}
    </motion.div>
  );
}

export function Topology({ visual, scene = {}, replayKey }: { visual: TopologyVisual; scene?: TopoScene; replayKey: number }) {
  const [info, setInfo] = useState<string | null>(null);
  const { collapsed, epoch } = useCanvasLabels();
  const [openNotes, setOpenNotes] = useState<Set<string>>(new Set());
  useEffect(() => setOpenNotes(new Set()), [epoch]);
  const toggleNote = (k: string) =>
    setOpenNotes((o) => {
      const n = new Set(o);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const byId = useMemo(() => Object.fromEntries(visual.nodes.map((n) => [n.id, n])), [visual]);
  const hidden = new Set(scene.hide ?? []);
  const active = new Set(scene.active ?? []);
  const dim = new Set(scene.dim ?? []);
  const hot = new Set((scene.hot ?? []).flatMap((h) => [h, h.split('-').reverse().join('-')]));

  const packets = (scene.packets ?? []).filter((p) => p.path.every((id) => byId[id] && !hidden.has(id)));
  const cycle = Math.max(0, ...packets.map((p) => (p.delay ?? 0) + (p.path.length - 1) * (p.speed ?? 1.1))) + 1.2;

  return (
    <div style={{ position: 'relative' }} onMouseLeave={() => setInfo(null)}>
      <svg className="svgwrap" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Network diagram">
        {(scene.zones ?? []).map((z, i) => (
          <motion.g key={'z' + i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <rect
              x={z.x}
              y={z.y}
              width={z.w}
              height={z.h}
              rx={16}
              fill={toneSoft(z.tone ?? 'ok')}
              stroke={toneColor(z.tone ?? 'ok')}
              strokeDasharray="6 5"
              strokeWidth={1.5}
              opacity={0.85}
            />
            <text x={z.x + 12} y={z.y + 18} fontSize={11.5} fontWeight={700} fill={toneColor(z.tone ?? 'ok')}>
              {z.label}
            </text>
          </motion.g>
        ))}
        {visual.links.map((l, i) => {
          const a = byId[l.from];
          const b = byId[l.to];
          if (!a || !b || hidden.has(a.id) || hidden.has(b.id)) return null;
          const isHot = hot.has(`${l.from}-${l.to}`);
          const faded = dim.has(a.id) || dim.has(b.id);
          return (
            <g key={'l' + i} opacity={faded ? 0.3 : 1}>
              <line
                className={'link-line' + (isHot ? ' hot' : '')}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                strokeDasharray={l.dashed ? '6 6' : undefined}
              />
              {l.label && (
                <text className="link-label" x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 8} textAnchor="middle">
                  {l.label}
                </text>
              )}
            </g>
          );
        })}
        {visual.nodes.map((n) =>
          hidden.has(n.id) ? null : (
            <motion.g
              key={n.id}
              className={'node' + (active.has(n.id) ? ' active' : '') + (dim.has(n.id) ? ' dim' : '')}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{ x: n.x, y: n.y }}
              onMouseEnter={() => n.info && setInfo(`**${n.label}** — ${n.info}`)}
              onClick={() => n.info && setInfo(`**${n.label}** — ${n.info}`)}
            >
              <rect className="node-glow" x={-TILE_W / 2 - 8} y={-TILE_H / 2 - 8} width={TILE_W + 16} height={TILE_H + 16} rx={18} />
              <rect className="node-tile" x={-TILE_W / 2} y={-TILE_H / 2} width={TILE_W} height={TILE_H} rx={12} />
              <NodeIcon kind={n.kind} />
              <text className="node-label" y={TILE_H / 2 + 16} textAnchor="middle">
                {n.label}
              </text>
              {n.sub && (
                <text className="node-sub" y={TILE_H / 2 + 30} textAnchor="middle">
                  {n.sub}
                </text>
              )}
            </motion.g>
          ),
        )}
        <g key={'p' + replayKey}>
          {packets.map((p, i) => (
            <PacketAnim key={i + p.label} p={p} pts={p.path.map((id) => ({ x: byId[id].x, y: byId[id].y - 4 }))} cycle={cycle} />
          ))}
        </g>
        {(scene.notes ?? []).map((note, i) => {
          const n = byId[note.at];
          if (!n || hidden.has(n.id)) return null;
          const pos = note.pos ?? 'top';
          const fw = 190;
          const fh = 90;
          let x = n.x - fw / 2;
          let y = n.y - TILE_H / 2 - 10 - fh;
          let justify = 'center';
          let align = 'flex-end';
          if (pos === 'bottom') {
            y = n.y + TILE_H / 2 + (n.sub ? 38 : 24);
            align = 'flex-start';
          } else if (pos === 'left') {
            x = n.x - TILE_W / 2 - 10 - fw;
            y = n.y - fh / 2;
            justify = 'flex-end';
            align = 'center';
          } else if (pos === 'right') {
            x = n.x + TILE_W / 2 + 10;
            y = n.y - fh / 2;
            justify = 'flex-start';
            align = 'center';
          }
          x = Math.max(4, Math.min(W - fw - 4, x));
          y = Math.max(2, Math.min(H - fh - 2, y));
          const nk = i + ':' + note.text;
          if (collapsed && !openNotes.has(nk)) {
            // folded: a small badge sitting where the card would attach, so the diagram stays visible
            const bx = pos === 'left' ? n.x - TILE_W / 2 - 30 : pos === 'right' ? n.x + TILE_W / 2 + 6 : n.x - 12;
            const by = pos === 'top' ? n.y - TILE_H / 2 - 30 : pos === 'bottom' ? n.y + TILE_H / 2 + (n.sub ? 36 : 22) : n.y - 12;
            const t = note.tone ?? 'req';
            return (
              <foreignObject key={'n' + nk} x={bx} y={by} width={24} height={24} style={{ overflow: 'visible' }}>
                <button
                  className="note-badge"
                  style={{ borderColor: toneColor(t), background: toneSoft(t), color: toneColor(t) }}
                  onClick={() => toggleNote(nk)}
                  aria-label={`Show note: ${note.text.split(String.fromCharCode(10)).join(' ')}`}
                  title="Show note"
                >
                  i
                </button>
              </foreignObject>
            );
          }
          return (
            <foreignObject key={'n' + nk} x={x} y={y} width={fw} height={fh} style={{ overflow: 'visible' }}>
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 }}
                style={{ display: 'flex', justifyContent: justify, alignItems: align, width: fw, height: fh }}
              >
                <div
                  className={'note-box' + (collapsed ? ' closable' : '')}
                  onClick={collapsed ? () => toggleNote(nk) : undefined}
                  title={collapsed ? 'Click to fold this note' : undefined}
                  style={note.tone ? { borderColor: toneColor(note.tone), background: toneSoft(note.tone), color: toneColor(note.tone) } : undefined}
                >
                  {note.text}
                </div>
              </motion.div>
            </foreignObject>
          );
        })}
      </svg>
      {(scene.tables ?? []).map((t, i) => (
        <Table key={epoch + ':' + i + t.title} t={t} collapsed={collapsed} />
      ))}
      {info && (
        <div className="node-info" onClick={() => setInfo(null)} title="Tap to dismiss">
          <Inline text={info} />
        </div>
      )}
    </div>
  );
}
