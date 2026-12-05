import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { StackScene, StackVisual, Tone } from '../content/types';
import { toneColor, toneSoft } from './Topology';
import { Inline } from '../engine/Rich';

const W = 800;
const H = 440;
const PALETTE: Tone[] = ['ctrl', 'req', 'ok', 'res', 'data', 'bad', 'ctrl'];

export function Stack({ visual, scene = {} }: { visual: StackVisual; scene?: StackScene }) {
  const [info, setInfo] = useState<string | null>(null);
  const n = visual.layers.length;
  const top = 26;
  const gap = 6;
  const lh = Math.min(52, (H - top - 20 - gap * (n - 1)) / n);
  const x0 = 40;
  const lw = 300;
  const active = new Set(scene.active ?? []);
  const anyActive = active.size > 0;
  const packet = scene.packet ?? [];
  const cmp = scene.showCompare ? visual.compare : undefined;

  return (
    <div style={{ position: 'relative' }} onMouseLeave={() => setInfo(null)}>
      <svg className="svgwrap" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Layer stack">
        {visual.layers.map((l, i) => {
          const y = top + i * (lh + gap);
          const tone = l.tone ?? PALETTE[i % PALETTE.length];
          const on = active.has(i);
          return (
            <motion.g
              key={l.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: anyActive && !on ? 0.45 : 1, x: on ? 12 : 0 }}
              transition={{ delay: i * 0.04 }}
              style={{ cursor: l.info ? 'pointer' : 'default' }}
              onMouseEnter={() => l.info && setInfo(`**${l.name}** — ${l.info}`)}
              onClick={() => l.info && setInfo(`**${l.name}** — ${l.info}`)}
            >
              <rect
                x={x0}
                y={y}
                width={lw}
                height={lh}
                rx={10}
                fill={toneSoft(tone)}
                stroke={toneColor(tone)}
                strokeWidth={on ? 2.6 : 1.3}
              />
              <text x={x0 + 14} y={y + lh / 2 + 5} fontSize={13} fontWeight={700} fill={toneColor(tone)}>
                {n - i}
              </text>
              <text x={x0 + 36} y={y + lh / 2 + (l.sub ? -2 : 5)} fontSize={13.5} fontWeight={700} fill="var(--ink)">
                {l.name}
              </text>
              {l.sub && (
                <text x={x0 + 36} y={y + lh / 2 + 13} fontSize={10.5} fill="var(--ink-3)">
                  {l.sub}
                </text>
              )}
              {l.pdu && (
                <text x={x0 + lw - 12} y={y + lh / 2 + 4} fontSize={11} textAnchor="end" fill={toneColor(tone)} fontWeight={600}>
                  {l.pdu}
                </text>
              )}
            </motion.g>
          );
        })}

        {scene.flow && (
          <motion.g key={scene.flow} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <line
              x1={x0 - 18}
              x2={x0 - 18}
              y1={scene.flow === 'down' ? top + 4 : H - 24}
              y2={scene.flow === 'down' ? H - 24 : top + 4}
              stroke="var(--accent)"
              strokeWidth={3}
              markerEnd="url(#stack-arrow)"
            />
            <defs>
              <marker id="stack-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
              </marker>
            </defs>
          </motion.g>
        )}

        {cmp && (
          <motion.g initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <text x={x0 + lw / 2} y={top - 8} textAnchor="middle" fontSize={11} fill="var(--ink-3)" fontWeight={700}>
              {cmp.leftTitle}
            </text>
            <text x={420 + 110} y={top - 8} textAnchor="middle" fontSize={11} fill="var(--ink-3)" fontWeight={700}>
              {cmp.title}
            </text>
            {(() => {
              let idx = 0;
              return cmp.layers.map((c, j) => {
                const y = top + idx * (lh + gap);
                const h = c.spans * lh + (c.spans - 1) * gap;
                idx += c.spans;
                const tone = c.tone ?? PALETTE[(j * 2) % PALETTE.length];
                return (
                  <g key={c.name}>
                    <path
                      d={`M${x0 + lw + 6} ${y + 4} C ${x0 + lw + 40} ${y + 4}, 380 ${y + h / 2}, 420 ${y + h / 2}`}
                      stroke="var(--border-strong)"
                      fill="none"
                      strokeDasharray="4 4"
                    />
                    <rect x={420} y={y} width={220} height={h} rx={10} fill={toneSoft(tone)} stroke={toneColor(tone)} strokeWidth={1.5} />
                    <text x={530} y={y + h / 2 + 5} textAnchor="middle" fontSize={13.5} fontWeight={700} fill="var(--ink)">
                      {c.name}
                    </text>
                  </g>
                );
              });
            })()}
          </motion.g>
        )}
      </svg>

      {packet.length > 0 && !cmp && (
        <div
          style={{
            position: 'absolute',
            left: '47%',
            right: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div className="section-title" style={{ margin: 0 }}>
            What goes on the wire
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            <AnimatePresence initial={false}>
              {packet.map((h, i) => (
                <motion.div
                  layout
                  key={h.label}
                  className="hdr"
                  initial={{ opacity: 0, scale: 0.6, y: -14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22, delay: i * 0.03 }}
                  style={{
                    background: toneSoft(h.tone ?? 'data'),
                    color: toneColor(h.tone ?? 'data'),
                    borderColor: toneColor(h.tone ?? 'data'),
                    flexGrow: /data|payload/i.test(h.label) ? 1 : 0,
                    textAlign: 'center',
                  }}
                >
                  {h.label}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
      {info && (
        <div className="node-info">
          <Inline text={info} />
        </div>
      )}
    </div>
  );
}
