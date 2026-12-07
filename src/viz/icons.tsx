import type { NodeKind } from '../content/types';

/** Line icons drawn around (0,0) within roughly ±14 units. */
export function NodeIcon({ kind }: { kind: NodeKind }) {
  switch (kind) {
    case 'laptop':
      return (
        <g className="node-ico">
          <rect x={-11} y={-11} width={22} height={15} rx={2} />
          <path d="M-15 8 h30 l-3 4 h-24 z" />
        </g>
      );
    case 'phone':
      return (
        <g className="node-ico">
          <rect x={-7} y={-13} width={14} height={26} rx={3} />
          <path d="M-2 9 h4" />
        </g>
      );
    case 'host':
      return (
        <g className="node-ico">
          <rect x={-13} y={-12} width={26} height={17} rx={2} />
          <path d="M0 5 v5 M-6 11 h12" />
        </g>
      );
    case 'server':
      return (
        <g className="node-ico">
          <rect x={-11} y={-13} width={22} height={7.5} rx={1.5} />
          <rect x={-11} y={-3.7} width={22} height={7.5} rx={1.5} />
          <rect x={-11} y={5.6} width={22} height={7.5} rx={1.5} />
          <path d="M-7 -9.2 h0.1 M-7 0 h0.1 M-7 9.4 h0.1 M2 -9.2 h5 M2 0 h5 M2 9.4 h5" strokeWidth={2.2} />
        </g>
      );
    case 'router':
      return (
        <g className="node-ico">
          <circle r={13} />
          <path d="M-8 -3 h8 l-3 -3 M8 3 h-8 l3 3 M-3 8 v-6 M3 -8 v6" />
        </g>
      );
    case 'switch':
      return (
        <g className="node-ico">
          <rect x={-14} y={-8} width={28} height={16} rx={3} />
          <path d="M-9 -2 h14 l-3 -3 M9 2 h-14 l3 3" />
        </g>
      );
    case 'hub':
      return (
        <g className="node-ico">
          <rect x={-14} y={-7} width={28} height={14} rx={3} />
          <path d="M-8 0 h0.1 M-3 0 h0.1 M2 0 h0.1 M7 0 h0.1" strokeWidth={3} />
        </g>
      );
    case 'ap':
      return (
        <g className="node-ico">
          <path d="M-11 -3 a15 15 0 0 1 22 0 M-7 1 a9 9 0 0 1 14 0 M-3 5 a3.5 3.5 0 0 1 6 0" />
          <rect x={-9} y={8} width={18} height={5} rx={1.5} />
        </g>
      );
    case 'dns':
      return (
        <g className="node-ico">
          <circle r={12} />
          <ellipse rx={5} ry={12} />
          <path d="M-12 0 h24 M-10 -6 h20 M-10 6 h20" />
        </g>
      );
    case 'cloud':
      return (
        <g className="node-ico">
          <path d="M-9 8 h19 a6 6 0 0 0 0 -12 a8 8 0 0 0 -15 -2 a6 6 0 0 0 -4 14 z" />
        </g>
      );
    case 'firewall':
      return (
        <g className="node-ico">
          <rect x={-13} y={-11} width={26} height={22} rx={2} />
          <path d="M-13 -3.7 h26 M-13 3.7 h26 M-4 -11 v7.3 M5 -11 v7.3 M0 -3.7 v7.4 M-8 -3.7 v7.4 M8 -3.7 v7.4 M-4 3.7 v7.3 M5 3.7 v7.3" />
        </g>
      );
    case 'lb':
      return (
        <g className="node-ico">
          <circle cx={-8} cy={0} r={3.5} />
          <path d="M-4.5 0 C2 0 2 -9 9 -9 M-4.5 0 h13.5 M-4.5 0 C2 0 2 9 9 9" />
          <path d="M7 -11 l3 2 l-3 2 M7 -2 l3 2 l-3 2 M7 7 l3 2 l-3 2" />
        </g>
      );
    case 'db':
      return (
        <g className="node-ico">
          <ellipse cy={-9} rx={11} ry={4} />
          <path d="M-11 -9 v18 a11 4 0 0 0 22 0 v-18 M-11 0 a11 4 0 0 0 22 0" />
        </g>
      );
    case 'cdn':
      return (
        <g className="node-ico">
          <circle r={11} />
          <path d="M-11 0 h22 M0 -11 a16 16 0 0 1 0 22 M0 -11 a16 16 0 0 0 0 22" />
          <circle cx={9} cy={-9} r={2.6} fill="currentColor" />
          <circle cx={-9} cy={9} r={2.6} />
        </g>
      );
    case 'container':
      return (
        <g className="node-ico">
          <path d="M0 -13 l12 6 v14 l-12 6 l-12 -6 v-14 z M-12 -7 l12 6 l12 -6 M0 -1 v14" />
        </g>
      );
    case 'attacker':
      return (
        <g className="node-ico" style={{ stroke: 'var(--bad)' }}>
          <circle cy={-3} r={8} />
          <path d="M-13 -5 h26 M-8 -6 l3 -8 h10 l3 8 M-11 13 a11 9 0 0 1 22 0" />
          <path d="M-5 -1 l3 2 M5 -1 l-3 2" />
        </g>
      );
    case 'isp':
      return (
        <g className="node-ico">
          <path d="M0 -6 v19 M-7 13 l7 -19 l7 19 M-4 5 h8" />
          <path d="M-7 -11 a9 9 0 0 0 0 10 M7 -11 a9 9 0 0 1 0 10 M-11 -14 a14 14 0 0 0 0 16 M11 -14 a14 14 0 0 1 0 16" />
        </g>
      );
    case 'cert':
      return (
        <g className="node-ico">
          <path d="M-11 -13 h16 l6 6 v20 h-22 z M5 -13 v6 h6" />
          <path d="M-7 -6 h8 M-7 -1 h12" />
          <circle cx={1} cy={7} r={3.5} />
          <path d="M-1 10 l-2 5 M3 10 l2 5" />
        </g>
      );
    /* ───── operating-systems kinds ───── */
    case 'cpu':
      return (
        <g className="node-ico">
          <rect x={-9} y={-9} width={18} height={18} rx={2} />
          <rect x={-4} y={-4} width={8} height={8} rx={1} />
          <path d="M-5 -9 v-4 M0 -9 v-4 M5 -9 v-4 M-5 9 v4 M0 9 v4 M5 9 v4 M-9 -5 h-4 M-9 0 h-4 M-9 5 h-4 M9 -5 h4 M9 0 h4 M9 5 h4" />
        </g>
      );
    case 'ram':
      return (
        <g className="node-ico">
          <rect x={-14} y={-7} width={28} height={12} rx={1.5} />
          <rect x={-11} y={-4} width={4} height={6} />
          <rect x={-4} y={-4} width={4} height={6} />
          <rect x={3} y={-4} width={4} height={6} />
          <path d="M-12 5 v4 M-8 5 v4 M-4 5 v4 M0 5 v4 M4 5 v4 M8 5 v4 M12 5 v4" />
        </g>
      );
    case 'disk':
      return (
        <g className="node-ico">
          <rect x={-13} y={-11} width={26} height={22} rx={3} />
          <circle cx={-1} cy={-1} r={6.5} />
          <circle cx={-1} cy={-1} r={1.5} />
          <path d="M5 8 l5 -2" />
        </g>
      );
    case 'process':
      return (
        <g className="node-ico">
          <rect x={-13} y={-11} width={26} height={22} rx={4} />
          <path d="M-13 -5 h26" />
          <path d="M-8 1 l4 3 l-4 3 M0 7 h6" />
        </g>
      );
    case 'thread':
      return (
        <g className="node-ico">
          <path d="M-12 -10 C -2 -10, -6 0, 4 0 S 10 10, 12 10" />
          <path d="M-12 0 C -4 0, -4 -10, 6 -10" />
          <path d="M-12 10 C -2 10, -2 0, 8 2" />
        </g>
      );
    case 'kernel':
      return (
        <g className="node-ico">
          <circle r={12} />
          <circle r={4.5} />
          <path d="M0 -12 v5 M0 7 v5 M-12 0 h5 M7 0 h5 M-8.5 -8.5 l3.5 3.5 M5 5 l3.5 3.5 M8.5 -8.5 l-3.5 3.5 M-5 5 l-3.5 3.5" />
        </g>
      );
    case 'file':
      return (
        <g className="node-ico">
          <path d="M-9 -13 h12 l6 6 v20 h-18 z M3 -13 v6 h6" />
          <path d="M-5 -1 h10 M-5 4 h10 M-5 9 h6" />
        </g>
      );
    case 'lock':
      return (
        <g className="node-ico">
          <rect x={-10} y={-3} width={20} height={15} rx={2.5} />
          <path d="M-6 -3 v-4 a6 6 0 0 1 12 0 v4" />
          <path d="M0 3 v4" strokeWidth={2.4} />
        </g>
      );
    case 'app':
      return (
        <g className="node-ico">
          <rect x={-13} y={-11} width={26} height={22} rx={4} />
          <path d="M-13 -5 h26" />
          <circle cx={-9} cy={-8} r={0.8} />
          <circle cx={-6} cy={-8} r={0.8} />
          <rect x={-8} y={-1} width={7} height={7} rx={1} />
          <path d="M2 0 h6 M2 4 h5" />
        </g>
      );
    case 'user':
      return (
        <g className="node-ico">
          <circle cy={-5} r={6} />
          <path d="M-11 12 a11 9 0 0 1 22 0" />
        </g>
      );
    case 'clock':
      return (
        <g className="node-ico">
          <circle r={12} />
          <path d="M0 -7 v7 l5 4" />
        </g>
      );
    case 'queue':
      return (
        <g className="node-ico">
          <rect x={-14} y={-6} width={7} height={12} rx={1.5} />
          <rect x={-5} y={-6} width={7} height={12} rx={1.5} />
          <rect x={4} y={-6} width={7} height={12} rx={1.5} />
          <path d="M12 0 h3 l-2 -2 M15 0 l-2 2" />
        </g>
      );
    case 'keyboard':
      return (
        <g className="node-ico">
          <rect x={-14} y={-8} width={28} height={16} rx={2.5} />
          <path d="M-10 -3 h0.1 M-5 -3 h0.1 M0 -3 h0.1 M5 -3 h0.1 M10 -3 h0.1 M-10 1 h0.1 M10 1 h0.1 M-6 4 h12" strokeWidth={2.2} />
        </g>
      );
    case 'gpu':
      return (
        <g className="node-ico">
          <rect x={-14} y={-8} width={28} height={14} rx={2} />
          <circle cx={-5} cy={-1} r={4} />
          <circle cx={6} cy={-1} r={4} />
          <path d="M-12 6 v4 M-6 6 v4 M0 6 v4 M6 6 v4" />
        </g>
      );
    case 'vm':
      return (
        <g className="node-ico">
          <rect x={-14} y={-11} width={22} height={16} rx={2} />
          <rect x={-8} y={-5} width={22} height={16} rx={2} />
          <path d="M-4 1 h14 M-4 5 h10" />
        </g>
      );
    /* ───── devops kinds ───── */
    case 'git':
      return (
        <g className="node-ico">
          <circle cx={-7} cy={-9} r={3} />
          <circle cx={-7} cy={9} r={3} />
          <circle cx={8} cy={-2} r={3} />
          <path d="M-7 -6 v12 M-7 -1 C -7 -2, 0 -2, 5 -2" />
        </g>
      );
    case 'pipeline':
      return (
        <g className="node-ico">
          <rect x={-14} y={-5} width={8} height={10} rx={2} />
          <rect x={-4} y={-5} width={8} height={10} rx={2} />
          <rect x={6} y={-5} width={8} height={10} rx={2} />
          <path d="M-6 0 h2 M4 0 h2" />
          <path d="M-10 -9 l-3 -3 M10 9 l3 3" />
        </g>
      );
    case 'image':
      return (
        <g className="node-ico">
          <path d="M-12 -4 l12 -6 l12 6 l-12 6 z" />
          <path d="M-12 1 l12 6 l12 -6" />
          <path d="M-12 6 l12 6 l12 -6" />
        </g>
      );
    case 'registry':
      return (
        <g className="node-ico">
          <rect x={-13} y={-12} width={26} height={24} rx={3} />
          <path d="M-13 -4 h26 M-13 4 h26" />
          <path d="M-8 -8 h4 M-8 0 h4 M-8 8 h4" strokeWidth={2.2} />
        </g>
      );
    case 'k8s':
      return (
        <g className="node-ico">
          <path d="M0 -13 l11 5 l3 12 l-8 9 h-12 l-8 -9 l3 -12 z" />
          <circle r={3.5} />
          <path d="M0 -3.5 v-7 M3.3 -1 l6 -3 M2 3 l5 6 M-2 3 l-5 6 M-3.3 -1 l-6 -3" />
        </g>
      );
    case 'pod':
      return (
        <g className="node-ico">
          <path d="M0 -12 l11 6 v12 l-11 6 l-11 -6 v-12 z" />
          <rect x={-5} y={-4} width={10} height={9} rx={1.5} />
        </g>
      );
    case 'helm':
      return (
        <g className="node-ico">
          <circle r={8} />
          <circle r={2.5} />
          <path d="M0 -8 v-5 M0 8 v5 M-8 0 h-5 M8 0 h5 M-5.7 -5.7 l-3.5 -3.5 M5.7 5.7 l3.5 3.5 M5.7 -5.7 l3.5 -3.5 M-5.7 5.7 l-3.5 3.5" />
        </g>
      );
    case 'vault':
      return (
        <g className="node-ico">
          <rect x={-13} y={-11} width={26} height={22} rx={3} />
          <circle cx={-1} r={6} />
          <path d="M-1 -3 v6 M-4 0 h6 M9 -5 v10" />
        </g>
      );
    case 'monitor':
      return (
        <g className="node-ico">
          <rect x={-13} y={-11} width={26} height={19} rx={2} />
          <path d="M-9 3 l5 -5 l4 3 l6 -8" />
          <path d="M0 8 v4 M-6 12 h12" />
        </g>
      );
    case 'test':
      return (
        <g className="node-ico">
          <path d="M-9 -13 h18 v26 h-18 z" />
          <path d="M-5 -6 l2 2 l4 -4 M-5 3 l2 2 l4 -4" />
          <path d="M3 -5 h3 M3 4 h3" />
        </g>
      );
    case 'code':
      return (
        <g className="node-ico">
          <path d="M-6 -8 l-8 8 l8 8 M6 -8 l8 8 l-8 8 M3 -12 l-6 24" />
        </g>
      );
    case 'browser':
      return (
        <g className="node-ico">
          <rect x={-14} y={-11} width={28} height={22} rx={3} />
          <path d="M-14 -5 h28" />
          <circle cx={-10} cy={-8} r={0.8} />
          <circle cx={-7} cy={-8} r={0.8} />
          <path d="M-9 1 h18 M-9 5 h12" />
        </g>
      );
    case 'gateway':
      return (
        <g className="node-ico">
          <path d="M-13 12 v-14 a13 11 0 0 1 26 0 v14" />
          <path d="M-6 12 v-8 a6 6 0 0 1 12 0 v8" />
          <path d="M-16 12 h32" />
        </g>
      );
    /* ───── sql / dsa kinds ───── */
    case 'table':
      return (
        <g className="node-ico">
          <rect x={-14} y={-11} width={28} height={22} rx={2.5} />
          <path d="M-14 -4 h28 M-14 3 h28 M-5 -11 v22 M5 -11 v22" />
        </g>
      );
    case 'index':
      return (
        <g className="node-ico">
          <rect x={-5} y={-13} width={10} height={7} rx={1.5} />
          <rect x={-14} y={4} width={9} height={7} rx={1.5} />
          <rect x={-4.5} y={4} width={9} height={7} rx={1.5} />
          <rect x={5} y={4} width={9} height={7} rx={1.5} />
          <path d="M0 -6 v4 M-9.5 -2 h19 M-9.5 -2 v6 M0 -2 v6 M9.5 -2 v6" />
        </g>
      );
    case 'query':
      return (
        <g className="node-ico">
          <circle cx={-3} cy={-3} r={8} />
          <path d="M3 3 l9 9" strokeWidth={2.6} />
          <path d="M-7 -5 h8 M-7 -1 h5" />
        </g>
      );
    case 'idea':
      return (
        <g className="node-ico">
          <path d="M-6 6 a9 9 0 1 1 12 0 v3 h-12 z" />
          <path d="M-4 12 h8 M-2 15 h4 M0 -4 v6 M-3 -1 l3 3 l3 -3" />
        </g>
      );
    case 'cache':
      return (
        <g className="node-ico">
          <path d="M3 -13 L-8 2 h8 l-3 11 L10 -4 h-8 z" />
        </g>
      );
    default:
      return <circle className="node-ico" r={11} />;
  }
}
