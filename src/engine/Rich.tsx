import { createContext, Fragment, useContext, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { glossaries, abbrRegexes, type SubjectId } from '../content';

/** Which subject's glossary tooltips should use (set once near the app root). */
export const GlossarySubject = createContext<SubjectId>('networking');

/** Hover/focus tooltip for an abbreviation. */
export function Abbr({ k, children }: { k: string; children?: ReactNode }) {
  const g = glossaries[useContext(GlossarySubject)][k];
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  if (!g) return <>{children ?? k}</>;
  const show = (e: React.MouseEvent | React.FocusEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = Math.min(Math.max(8, r.left), window.innerWidth - 310);
    const below = r.top < 140;
    setPos({ x, y: below ? r.bottom + 6 : r.top - 6, below });
  };
  return (
    <span
      className="abbr"
      tabIndex={0}
      onMouseEnter={show}
      onFocus={show}
      onMouseLeave={() => setPos(null)}
      onBlur={() => setPos(null)}
      aria-label={`${k}: ${g.full}`}
    >
      {children ?? k}
      {pos &&
        createPortal(
          <span
            className="abbr-tip"
            style={{ left: pos.x, top: pos.y, transform: pos.below ? undefined : 'translateY(-100%)' }}
          >
            <b>
              {k} — {g.full}
            </b>
            <span>{g.desc}</span>
          </span>,
          document.body,
        )}
    </span>
  );
}

/** Render inline markup: **bold**, `code`, and auto-tooltip abbreviations (first use per block). */
export function Inline({ text, seen }: { text: string; seen?: Set<string> }) {
  const abbrRegex = abbrRegexes[useContext(GlossarySubject)];
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|(?<![\w*])\*[^*\s][^*]*?\*(?![\w*]))/g;
  let i = 0;
  let key = 0;
  const pushAbbr = (chunk: string) => {
    let last = 0;
    const ar = new RegExp(abbrRegex.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = ar.exec(chunk))) {
      const term = m[1];
      if (seen && seen.has(term)) continue;
      seen?.add(term);
      out.push(chunk.slice(last, m.index));
      out.push(<Abbr key={'a' + key++} k={term} />);
      last = m.index + term.length;
    }
    out.push(chunk.slice(last));
  };
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    pushAbbr(text.slice(i, m.index));
    const tok = m[0];
    if (tok.startsWith('**'))
      out.push(
        <strong key={'b' + key++}>
          <Inline text={tok.slice(2, -2)} seen={seen} />
        </strong>,
      );
    else if (tok.startsWith('`')) out.push(<code key={'c' + key++}>{tok.slice(1, -1)}</code>);
    else
      out.push(
        <em key={'e' + key++}>
          <Inline text={tok.slice(1, -1)} seen={seen} />
        </em>,
      );
    i = m.index + tok.length;
  }
  pushAbbr(text.slice(i));
  return <>{out.map((n, j) => (typeof n === 'string' ? <Fragment key={'s' + j}>{n}</Fragment> : n))}</>;
}

const LANG_LABEL: Record<string, string> = { python: 'Python', py: 'Python', cpp: 'C++', 'c++': 'C++', java: 'Java', js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', sql: 'SQL', go: 'Go' };
const LANG_KEY = 'pp:codelang';

function parseFence(b: string) {
  const body = b.slice(3, -3);
  const nl = body.indexOf('\n');
  const lang = nl > 0 ? body.slice(0, nl).trim().toLowerCase() : '';
  const code = (nl >= 0 ? body.slice(nl + 1) : body).replace(/\n$/, '');
  return { lang, code };
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  return (
    <pre className="codeblock" data-lang={lang || undefined}>
      <code>{code}</code>
    </pre>
  );
}

/** Consecutive code blocks in different languages (e.g. Python + C++) become one tabbed box; the choice is remembered. */
function CodeTabs({ blocks }: { blocks: { lang: string; code: string }[] }) {
  const [pref, setPref] = useState<string>(() => {
    try {
      return localStorage.getItem(LANG_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const label = (l: string) => LANG_LABEL[l] ?? (l || 'code');
  const idx = Math.max(0, blocks.findIndex((b) => label(b.lang) === pref));
  const pick = (l: string) => {
    setPref(label(l));
    try {
      localStorage.setItem(LANG_KEY, label(l));
    } catch {
      /* ignore */
    }
  };
  return (
    <div className="codetabs">
      <div className="codetabs-bar" role="tablist">
        {blocks.map((b, i) => (
          <button key={i} role="tab" aria-selected={i === idx} className={'codetab' + (i === idx ? ' on' : '')} onClick={() => pick(b.lang)}>
            {label(b.lang)}
          </button>
        ))}
      </div>
      <CodeBlock lang="" code={blocks[idx].code} />
    </div>
  );
}

/** Render a block of text: paragraphs (blank line) and "- " bullet lists. */
export function Rich({ text, className = 'prose' }: { text: string; className?: string }) {
  const seen = new Set<string>();
  // fenced code blocks (```yaml … ```) are kept whole, even if they contain blank lines
  const parts = text.trim().split(/(```[\s\S]*?```)/g);
  const raw: string[] = [];
  for (const p of parts) {
    if (p.startsWith('```')) raw.push(p);
    else raw.push(...p.split(/\n\s*\n/).filter((b) => b.trim()));
  }
  // group runs of adjacent code blocks with different languages into tab groups
  type Block = string | { lang: string; code: string }[];
  const blocks: Block[] = [];
  for (const b of raw) {
    if (b.startsWith('```')) {
      const f = parseFence(b);
      const prev = blocks[blocks.length - 1];
      if (Array.isArray(prev) && f.lang && !prev.some((x) => x.lang === f.lang)) prev.push(f);
      else blocks.push([f]);
    } else blocks.push(b);
  }
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        if (Array.isArray(b)) {
          return b.length > 1 ? <CodeTabs key={i} blocks={b} /> : <CodeBlock key={i} lang={b[0].lang} code={b[0].code} />;
        }
        const lines = b.split('\n').filter((l) => l.trim());
        if (lines.length && lines.every((l) => l.trim().startsWith('- '))) {
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l.trim().slice(2)} seen={seen} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i}>
            <Inline text={lines.join(' ')} seen={seen} />
          </p>
        );
      })}
    </div>
  );
}
