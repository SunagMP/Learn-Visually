/** High-level schema design (ER diagram) of the company database, highlighting the tables a query touches. */

interface T {
  name: string;
  x: number;
  y: number;
  cols: { n: string; k?: 'pk' | 'fk' }[];
}

const W = 800;
const ROW = 17;
const HEAD = 24;
const BOXW = 170;

const TABLES: T[] = [
  { name: 'departments', x: 20, y: 20, cols: [{ n: 'dept_id', k: 'pk' }, { n: 'name' }, { n: 'location' }] },
  {
    name: 'employees',
    x: 300,
    y: 20,
    cols: [{ n: 'emp_id', k: 'pk' }, { n: 'name' }, { n: 'email' }, { n: 'title' }, { n: 'dept_id', k: 'fk' }, { n: 'manager_id', k: 'fk' }, { n: 'salary' }, { n: 'hire_date' }],
  },
  { name: 'customers', x: 20, y: 215, cols: [{ n: 'customer_id', k: 'pk' }, { n: 'name' }, { n: 'email' }, { n: 'city' }, { n: 'signup_date' }] },
  { name: 'logins', x: 20, y: 345, cols: [{ n: 'user_id', k: 'fk' }, { n: 'login_date' }] },
  { name: 'orders', x: 300, y: 235, cols: [{ n: 'order_id', k: 'pk' }, { n: 'customer_id', k: 'fk' }, { n: 'order_date' }, { n: 'status' }] },
  { name: 'order_items', x: 570, y: 235, cols: [{ n: 'order_id', k: 'fk' }, { n: 'product_id', k: 'fk' }, { n: 'quantity' }, { n: 'unit_price' }] },
  { name: 'products', x: 570, y: 385, cols: [{ n: 'product_id', k: 'pk' }, { n: 'name' }, { n: 'category' }, { n: 'price' }] },
];

/** [from table, from col, to table, to col, label] — "many" side first */
const RELS: [string, string, string, string, string][] = [
  ['employees', 'dept_id', 'departments', 'dept_id', 'works in'],
  ['employees', 'manager_id', 'employees', 'emp_id', 'reports to'],
  ['orders', 'customer_id', 'customers', 'customer_id', 'placed by'],
  ['order_items', 'order_id', 'orders', 'order_id', 'belongs to'],
  ['order_items', 'product_id', 'products', 'product_id', 'is a'],
  ['logins', 'user_id', 'customers', 'customer_id', 'by'],
];

const byName = Object.fromEntries(TABLES.map((t) => [t.name, t]));
const height = (t: T) => HEAD + t.cols.length * ROW + 6;
const colY = (t: T, c: string) => t.y + HEAD + t.cols.findIndex((x) => x.n === c) * ROW + ROW / 2 + 2;

/** Names of company tables mentioned in a piece of SQL. */
export function tablesInSql(sql: string): string[] {
  const low = sql.toLowerCase();
  return TABLES.map((t) => t.name).filter((n) => new RegExp('(?<![a-z_])' + n + '(?![a-z_])').test(low));
}

function Rel({ r, on }: { r: (typeof RELS)[number]; on: boolean }) {
  const [a, ac, b, bc, label] = r;
  const A = byName[a];
  const B = byName[b];
  const stroke = on ? 'var(--accent)' : 'var(--border-strong)';
  const sw = on ? 2.4 : 1.4;
  let d: string;
  let lx: number;
  let ly: number;
  let ax: number;
  let bx: number;
  const ay = colY(A, ac);
  const by = colY(B, bc);
  if (a === b) {
    // self reference: loop out of the right edge
    ax = A.x + BOXW;
    bx = ax;
    d = `M${ax} ${ay} h26 V${by} h-26`;
    lx = ax + 30;
    ly = (ay + by) / 2;
  } else {
    const aRight = A.x + BOXW <= B.x;
    const aLeft = B.x + BOXW <= A.x;
    if (aRight) {
      ax = A.x + BOXW;
      bx = B.x;
    } else if (aLeft) {
      ax = A.x;
      bx = B.x + BOXW;
    } else {
      // stacked vertically
      ax = A.x + BOXW / 2;
      bx = B.x + BOXW / 2;
      const y1 = A.y < B.y ? A.y + height(A) : A.y;
      const y2 = A.y < B.y ? B.y : B.y + height(B);
      d = `M${ax} ${y1} V${y2}`;
      return (
        <g>
          <path d={d} fill="none" stroke={stroke} strokeWidth={sw} />
          <text x={ax + 6} y={(y1 + y2) / 2 + 4} className="er-rel" fill={stroke}>
            ∞ → 1 {label}
          </text>
        </g>
      );
    }
    const mid = (ax + bx) / 2;
    d = `M${ax} ${ay} H${mid} V${by} H${bx}`;
    lx = mid + 4;
    ly = (ay + by) / 2 - 4;
  }
  return (
    <g>
      <path d={d} fill="none" stroke={stroke} strokeWidth={sw} />
      <text x={lx} y={ly} className="er-rel" fill={stroke}>
        ∞ → 1 {label}
      </text>
    </g>
  );
}

export function SchemaDiagram({ used = [] }: { used?: string[] }) {
  const u = new Set(used);
  const any = u.size > 0;
  return (
    <div className="er-wrap">
      <svg viewBox={`0 0 ${W} 470`} className="svgwrap er-svg" role="img" aria-label="Company database schema">
        {RELS.map((r, i) => (
          <Rel key={i} r={r} on={u.has(r[0]) && u.has(r[2])} />
        ))}
        {TABLES.map((t) => {
          const on = u.has(t.name);
          return (
            <g key={t.name} opacity={any && !on ? 0.45 : 1}>
              <rect x={t.x} y={t.y} width={BOXW} height={height(t)} rx={9} className={'er-box' + (on ? ' on' : '')} />
              <path d={`M${t.x} ${t.y + HEAD} h${BOXW}`} className="er-line" />
              <text x={t.x + 10} y={t.y + 16} className="er-title">
                {t.name}
              </text>
              {t.cols.map((c, i) => (
                <text key={c.n} x={t.x + 10} y={t.y + HEAD + i * ROW + 13} className={'er-col' + (c.k ? ' ' + c.k : '')}>
                  {c.k === 'pk' ? '🔑 ' : c.k === 'fk' ? '↗ ' : '   '}
                  {c.n}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
      <div className="er-legend">
        <span>🔑 primary key</span>
        <span>↗ foreign key (points to the table named on the line)</span>
        <span>∞ → 1 many rows link to one row</span>
        {any && <span className="er-on">highlighted = tables this query uses</span>}
      </div>
    </div>
  );
}
