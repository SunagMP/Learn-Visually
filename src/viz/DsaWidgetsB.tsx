import { useEffect, useMemo, useState } from 'react';
import type { CustomScene } from '../content/types';
import { useClock } from '../engine/clock';

/* ══════════════════════ shared helpers ══════════════════════ */
const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const TONES = ['ok', 'req', 'ctrl', 'res', 'data', 'bad'];

/** Parse "1, 2, 3" into numbers (ignores blanks and junk). */
const parseNums = (s: string) =>
  s
    .split(/[,\s]+/)
    .filter((t) => t.trim() !== '')
    .map(Number)
    .filter((x) => Number.isFinite(x));
const parseWords = (s: string) =>
  s
    .split(/[,\s]+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
const listText = (v: unknown): string | null =>
  Array.isArray(v) ? v.map(String).join(', ') : typeof v === 'string' ? v : typeof v === 'number' ? String(v) : null;

function wrap(s: string, max = 104): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of s.split(' ')) {
    if (line && (line + ' ' + w).length > max) {
      out.push(line);
      line = w;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) out.push(line);
  return out;
}

/** Explanation box at the bottom of every widget: the frame's note plus, at the end, the answer + complexity. */
function NoteBar({ y, note, final }: { y: number; note: string; final?: string | null }) {
  const lines = wrap(note).slice(0, final ? 2 : 3);
  return (
    <g>
      <rect x={14} y={y} width={772} height={56} rx={8} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.2} />
      {lines.map((l, i) => (
        <text key={i} x={26} y={y + 17 + i * 16} fontSize={12} fontWeight={600} fill="var(--ink)">
          {l}
        </text>
      ))}
      {final && (
        <text x={26} y={y + 17 + lines.length * 16} fontSize={12} fontWeight={700} fill="var(--accent)">
          {final.length > 104 ? final.slice(0, 103) + '…' : final}
        </text>
      )}
    </g>
  );
}

/** A labelled row of small boxes (queue, stack, visit order…). */
function Chips({ x, y, label, items, tone = 'req', maxW }: { x: number; y: number; label: string; items: string[]; tone?: string; maxW?: number }) {
  const room = maxW ?? 786 - x;
  const lw = label.length * 7 + 12;
  const cw = Math.max(26, Math.max(0, ...items.map((s) => s.length)) * 7 + 12);
  const fit = Math.max(1, Math.floor((room - lw - 30) / (cw + 4)));
  const shown = items.length > fit ? items.slice(0, fit) : items;
  return (
    <g>
      <text x={x} y={y + 15} fontSize={11.5} fontWeight={700} fill="var(--ink-2)">
        {label}
      </text>
      {items.length === 0 && (
        <text x={x + lw} y={y + 15} fontSize={11.5} fill="var(--ink-3)">
          (empty)
        </text>
      )}
      {shown.map((it, i) => (
        <g key={i} transform={`translate(${x + lw + i * (cw + 4)},${y})`}>
          <rect width={cw} height={22} rx={5} fill={`var(--${tone}-soft)`} stroke={`var(--${tone})`} />
          <text x={cw / 2} y={15} textAnchor="middle" fontSize={11} fontWeight={700} fill={`var(--${tone})`}>
            {it}
          </text>
        </g>
      ))}
      {items.length > shown.length && (
        <text x={x + lw + shown.length * (cw + 4) + 2} y={y + 15} fontSize={11.5} fill="var(--ink-3)">
          …+{items.length - shown.length}
        </text>
      )}
    </g>
  );
}

function Arrowheads() {
  return (
    <defs>
      <marker id="dsab-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--ink-3)" />
      </marker>
      <marker id="dsab-arrow-ctrl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--ctrl)" />
      </marker>
    </defs>
  );
}

/** Tidy tree layout by leaves: x in [0,1] (leaf slots weighted), depth = level. */
function leafLayout(nodes: { id: number; parent: number | null }[], weight: (id: number) => number = () => 1) {
  const kids = new Map<number, number[]>();
  const roots: number[] = [];
  for (const n of nodes) {
    if (n.parent === null) roots.push(n.id);
    else {
      if (!kids.has(n.parent)) kids.set(n.parent, []);
      kids.get(n.parent)!.push(n.id);
    }
  }
  const pos: Record<number, { x: number; depth: number }> = {};
  let cursor = 0;
  let maxDepth = 0;
  const go = (id: number, d: number) => {
    maxDepth = Math.max(maxDepth, d);
    const ch = kids.get(id) ?? [];
    if (!ch.length) {
      const w = weight(id);
      pos[id] = { x: cursor + w / 2, depth: d };
      cursor += w;
      return;
    }
    ch.forEach((c) => go(c, d + 1));
    pos[id] = { x: (pos[ch[0]].x + pos[ch[ch.length - 1]].x) / 2, depth: d };
  };
  roots.forEach((r) => go(r, 0));
  for (const k of Object.keys(pos)) pos[+k].x /= cursor || 1;
  return { pos, maxDepth };
}

/* ══════════════════════ TreeViz ══════════════════════ */
export type TreeMode = 'bst-insert' | 'bst-search' | 'inorder' | 'preorder' | 'postorder' | 'level-order' | 'heap-push' | 'heap-pop' | 'trie';
export interface TNode {
  id: number;
  label: string;
  x: number; // 0..1
  depth: number;
  parent: number | null;
  end?: boolean; // trie: a word ends here
}
export interface TreeFrame {
  nodes: TNode[];
  path: number[]; // highlighted comparison path
  cur: number | null;
  done: number[]; // visited / output nodes
  out: string[];
  outLabel: string;
  aux: string[];
  auxLabel: string;
  arr?: number[];
  arrHl?: number[];
  vars: string;
  note: string;
  final?: string;
}
const tf = (p: Partial<TreeFrame> & { note: string }): TreeFrame => ({
  nodes: [],
  path: [],
  cur: null,
  done: [],
  out: [],
  outLabel: '',
  aux: [],
  auxLabel: '',
  vars: '',
  ...p,
});

interface BNode {
  v: number;
  l: number;
  r: number;
  parent: number | null;
}
/** Build a BST by inserting values in order (duplicates skipped). Node ids = insertion order. */
function buildBst(values: number[]): BNode[] {
  const ns: BNode[] = [];
  for (const v of values) {
    if (!ns.length) {
      ns.push({ v, l: -1, r: -1, parent: null });
      continue;
    }
    let i = 0;
    for (;;) {
      const n = ns[i];
      if (v === n.v) break;
      const side = v < n.v ? 'l' : 'r';
      if (n[side] === -1) {
        n[side] = ns.length;
        ns.push({ v, l: -1, r: -1, parent: i });
        break;
      }
      i = n[side];
    }
  }
  return ns;
}
/** BST layout: x = inorder rank (keeps left/right visible), y = depth. */
function bstNodes(ns: BNode[]): TNode[] {
  const rank: number[] = [];
  const depth: number[] = [];
  let k = 0;
  const go = (i: number, d: number) => {
    if (i < 0) return;
    go(ns[i].l, d + 1);
    rank[i] = k++;
    depth[i] = d;
    go(ns[i].r, d + 1);
  };
  if (ns.length) go(0, 0);
  return ns.map((n, i) => ({ id: i, label: String(n.v), x: (rank[i] + 0.5) / ns.length, depth: depth[i], parent: n.parent }));
}
const bstHeight = (ns: TNode[]) => (ns.length ? Math.max(...ns.map((n) => n.depth)) + 1 : 0);

export function bstInsertTrace(values: number[]): TreeFrame[] {
  const ns = buildBst(values);
  const all = bstNodes(ns);
  const frames: TreeFrame[] = [];
  let vis = 0;
  const inserted: string[] = [];
  const push = (k: number, p: Partial<TreeFrame> & { note: string }) =>
    frames.push(
      tf({
        nodes: all.slice(0, vis),
        out: [...inserted],
        outLabel: 'Inserted',
        aux: values.slice(k + 1).map(String),
        auxLabel: 'Still to insert',
        vars: `nodes = ${vis} · height = ${bstHeight(all.slice(0, vis))}`,
        ...p,
      }),
    );
  push(-1, { note: 'Start with an empty tree. Each new value walks down from the root: smaller goes left, bigger goes right.' });
  values.forEach((v, k) => {
    if (vis === 0) {
      vis = 1;
      inserted.push(String(v));
      push(k, { cur: 0, path: [0], note: `The tree is empty, so ${v} becomes the root.` });
      return;
    }
    const path: number[] = [];
    let i = 0;
    for (;;) {
      path.push(i);
      const n = ns[i];
      if (v === n.v) {
        push(k, { cur: i, path: [...path], note: `${v} = ${n.v}: it is already in the tree, so skip it (a BST keeps unique keys).` });
        break;
      }
      const left = v < n.v;
      const next = left ? n.l : n.r;
      push(k - 1, { cur: i, path: [...path], note: `Inserting ${v}: ${v} ${left ? '<' : '>'} ${n.v}, so go ${left ? 'left' : 'right'}.` });
      if (next === vis) {
        vis++;
        inserted.push(String(v));
        push(k, { cur: next, path: [...path, next], note: `The ${left ? 'left' : 'right'} spot under ${n.v} is empty, so ${v} goes there.` });
        break;
      }
      i = next;
    }
  });
  const sorted = [...new Set(values)].sort((a, b) => a - b).map(String);
  push(values.length, {
    out: sorted,
    outLabel: 'Inorder (sorted)',
    done: all.map((n) => n.id),
    note: `All values inserted. Reading the tree left-to-right (inorder) gives them in sorted order.`,
    final: `BST with ${vis} nodes, height ${bstHeight(all)} · insert/search O(h): O(log n) if balanced, O(n) worst · Space O(n)`,
  });
  return frames;
}

export function bstSearchTrace(values: number[], target: number): TreeFrame[] {
  const ns = buildBst(values);
  const nodes = bstNodes(ns);
  const frames: TreeFrame[] = [];
  const path: number[] = [];
  const push = (p: Partial<TreeFrame> & { note: string }) =>
    frames.push(tf({ nodes, path: [...path], out: path.map((i) => String(ns[i].v)), outLabel: 'Path', vars: `target = ${target} · comparisons = ${path.length}`, ...p }));
  push({ note: `Search for ${target}: start at the root and throw away half the tree at every step.` });
  if (!ns.length) {
    push({ note: 'The tree is empty, so the target is not found.', final: 'Not found · Time O(h) · Space O(1)' });
    return frames;
  }
  let i = 0;
  for (;;) {
    path.push(i);
    const n = ns[i];
    if (target === n.v) {
      push({ cur: i, done: [...path], note: `${target} = ${n.v}: found it after ${path.length} comparison${path.length > 1 ? 's' : ''}!`, final: `Found ${target} via ${path.map((j) => ns[j].v).join(' → ')} · Time O(h) = O(log n) balanced · Space O(1) iterative` });
      break;
    }
    const left = target < n.v;
    const next = left ? n.l : n.r;
    if (next === -1) {
      push({ cur: i, note: `${target} ${left ? '<' : '>'} ${n.v}, but there is no ${left ? 'left' : 'right'} child, so ${target} is not in the tree.`, final: `Not found (${path.length} comparisons) · Time O(h) · Space O(1)` });
      break;
    }
    push({ cur: i, note: `${target} ${left ? '<' : '>'} ${n.v}, so the answer can only be in the ${left ? 'left' : 'right'} subtree. Go ${left ? 'left' : 'right'}.` });
    i = next;
  }
  return frames;
}

export function traversalTrace(values: number[], kind: 'inorder' | 'preorder' | 'postorder' | 'level-order'): TreeFrame[] {
  const ns = buildBst(values);
  const nodes = bstNodes(ns);
  const frames: TreeFrame[] = [];
  const out: string[] = [];
  const done: number[] = [];
  const name = { inorder: 'Inorder (left, node, right)', preorder: 'Preorder (node, left, right)', postorder: 'Postorder (left, right, node)', 'level-order': 'Level order (row by row)' }[kind];
  if (!ns.length) return [tf({ note: 'The tree is empty.', final: 'Nothing to visit' })];
  if (kind === 'level-order') {
    const q = [0];
    const push = (p: Partial<TreeFrame> & { note: string }) =>
      frames.push(tf({ nodes, out: [...out], outLabel: 'Visit order', done: [...done], aux: q.map((i) => String(ns[i].v)), auxLabel: 'Queue (front →)', vars: name, ...p }));
    push({ note: 'Level order uses a queue: put the root in, then repeatedly take the front node and add its children at the back.' });
    while (q.length) {
      const u = q.shift()!;
      out.push(String(ns[u].v));
      done.push(u);
      const kids = [ns[u].l, ns[u].r].filter((c) => c >= 0);
      kids.forEach((c) => q.push(c));
      push({ cur: u, note: `Dequeue ${ns[u].v} and visit it. ${kids.length ? `Enqueue its children ${kids.map((c) => ns[c].v).join(', ')}.` : 'It has no children.'}` });
    }
    push({ note: `Queue empty. Level order: ${out.join(', ')}.`, final: `${out.join(', ')} · Time O(n) · Space O(w), w = widest level` });
    return frames;
  }
  type Item = { id: number; visit: boolean };
  const stack: Item[] = [{ id: 0, visit: false }];
  const push = (p: Partial<TreeFrame> & { note: string }) =>
    frames.push(
      tf({
        nodes,
        out: [...out],
        outLabel: 'Visit order',
        done: [...done],
        aux: stack.map((s) => (s.visit ? '▸' : '') + ns[s.id].v),
        auxLabel: 'Stack (top = right, ▸ = visit next)',
        vars: name,
        ...p,
      }),
    );
  push({ note: `${name}. A stack replaces recursion: pop a node, then push its parts in reverse so they pop in the right order.` });
  while (stack.length) {
    const it = stack.pop()!;
    const n = ns[it.id];
    if (it.visit) {
      out.push(String(n.v));
      done.push(it.id);
      push({ cur: it.id, note: `Pop ▸${n.v}: its turn has come, so visit ${n.v} (output it).` });
      continue;
    }
    const L: Item[] = n.l >= 0 ? [{ id: n.l, visit: false }] : [];
    const R: Item[] = n.r >= 0 ? [{ id: n.r, visit: false }] : [];
    const me: Item[] = [{ id: it.id, visit: true }];
    // push in reverse of the desired visiting order
    const seq = kind === 'preorder' ? [...R, ...L, ...me] : kind === 'inorder' ? [...R, ...me, ...L] : [...me, ...R, ...L];
    stack.push(...seq);
    const order = kind === 'preorder' ? 'node, left, right' : kind === 'inorder' ? 'left, node, right' : 'left, right, node';
    push({ cur: it.id, note: `Pop ${n.v} and expand it: push its pieces so they come off as ${order}.` });
  }
  push({ note: `Stack empty. ${name}: ${out.join(', ')}.`, final: `${out.join(', ')} · Time O(n) · Space O(h) for the stack` });
  return frames;
}

function heapNodes(arr: number[]): TNode[] {
  return arr.map((v, i) => {
    const d = Math.floor(Math.log2(i + 1) + 1e-9);
    const pos = i + 1 - 2 ** d;
    return { id: i, label: String(v), x: (pos + 0.5) / 2 ** d, depth: d, parent: i ? (i - 1) >> 1 : null };
  });
}

export function heapPushTrace(values: number[]): TreeFrame[] {
  const arr: number[] = [];
  const frames: TreeFrame[] = [];
  const push = (k: number, p: Partial<TreeFrame> & { note: string }) =>
    frames.push(tf({ nodes: heapNodes(arr), arr: [...arr], aux: values.slice(k + 1).map(String), auxLabel: 'To push', vars: `size = ${arr.length} · parent(i) = (i−1)/2 · children = 2i+1, 2i+2`, ...p }));
  push(-1, { note: 'A min-heap keeps every parent ≤ its children, stored level by level in an array. The minimum is always at index 0.' });
  values.forEach((v, k) => {
    arr.push(v);
    let i = arr.length - 1;
    push(k, { cur: i, arrHl: [i], note: `Push ${v}: append it at the end (index ${i}), then sift it up.` });
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (arr[i] < arr[p]) {
        push(k, { cur: i, path: [i, p], arrHl: [i, p], note: `${arr[i]} < parent ${arr[p]}: swap them (index ${i} ↔ ${p}).` });
        [arr[i], arr[p]] = [arr[p], arr[i]];
        i = p;
      } else {
        push(k, { cur: i, path: [i, p], arrHl: [i, p], note: `${arr[i]} ≥ parent ${arr[p]}: heap order holds, stop.` });
        break;
      }
    }
    if (i === 0) push(k, { cur: 0, arrHl: [0], note: `${arr[0]} reached the root: it is the new minimum.` });
  });
  push(values.length, { done: arr.map((_, i) => i), note: `All pushed. The heap array is [${arr.join(', ')}] and the minimum ${arr[0]} sits at the root.`, final: `Heap [${arr.join(', ')}] · push O(log n) · peek min O(1) · Space O(n)` });
  return frames;
}

export function heapPopTrace(heap: number[]): TreeFrame[] {
  // make sure the input is a valid min-heap (sorted arrays are heaps)
  const ok = heap.every((v, i) => i === 0 || heap[(i - 1) >> 1] <= v);
  const arr = ok ? [...heap] : [...heap].sort((a, b) => a - b);
  const frames: TreeFrame[] = [];
  const out: string[] = [];
  const push = (p: Partial<TreeFrame> & { note: string }) =>
    frames.push(tf({ nodes: heapNodes(arr), arr: [...arr], out: [...out], outLabel: 'Popped', vars: `size = ${arr.length} · children of i: 2i+1, 2i+2`, ...p }));
  if (!arr.length) return [tf({ note: 'The heap is empty: nothing to pop.', final: 'Empty heap' })];
  push({ cur: 0, arrHl: [0], note: `Pop the minimum: it is always the root, ${arr[0]}.` });
  const min = arr[0];
  const last = arr.pop()!;
  out.push(String(min));
  if (arr.length) {
    arr[0] = last;
    push({ cur: 0, arrHl: [0], note: `Remove ${min}, move the last element ${last} to the root, then sift it down.` });
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      if (l >= arr.length) {
        push({ cur: i, arrHl: [i], note: `${arr[i]} has no children: stop.` });
        break;
      }
      const c = r < arr.length && arr[r] < arr[l] ? r : l;
      const kids = [l, r].filter((x) => x < arr.length);
      if (arr[c] < arr[i]) {
        push({ cur: i, path: [i, c], arrHl: [i, ...kids], note: `Smaller child of ${arr[i]} is ${arr[c]} (${kids.map((x) => arr[x]).join(' vs ')}), and it is smaller, so swap.` });
        [arr[i], arr[c]] = [arr[c], arr[i]];
        i = c;
      } else {
        push({ cur: i, path: [i, c], arrHl: [i, ...kids], note: `${arr[i]} ≤ its smaller child ${arr[c]}: heap order holds, stop.` });
        break;
      }
    }
  }
  push({ done: arr.map((_, i) => i), note: `Popped ${min}. The heap is now [${arr.join(', ')}] with ${arr.length ? arr[0] : 'nothing'} on top.`, final: `Popped ${min} → heap [${arr.join(', ')}] · pop O(log n) · Space O(1) extra` });
  return frames;
}

export function trieTrace(words: string[], searches: string[]): TreeFrame[] {
  type TR = { id: number; ch: string; parent: number | null; kids: Map<string, number>; end: boolean };
  const trie: TR[] = [{ id: 0, ch: '•', parent: null, kids: new Map(), end: false }];
  type Ev = { vis: number; ends: number[]; path: number[]; cur: number | null; out: string[]; aux: string[]; auxLabel: string; note: string; done?: number[]; final?: string };
  const evs: Ev[] = [];
  const out: string[] = [];
  const ends = () => trie.filter((t) => t.end).map((t) => t.id);
  const ev = (p: Omit<Ev, 'vis' | 'ends' | 'out'>) => evs.push({ vis: trie.length, ends: ends(), out: [...out], ...p });
  ev({ path: [], cur: 0, aux: words, auxLabel: 'Words to insert', note: 'A trie stores words letter by letter; words that share a prefix share the same path from the root.' });
  words.forEach((w, wi) => {
    const rest = words.slice(wi + 1);
    let cur = 0;
    const path = [0];
    for (const ch of w) {
      const nx = trie[cur].kids.get(ch);
      if (nx !== undefined) {
        cur = nx;
        path.push(cur);
        ev({ path: [...path], cur, aux: rest, auxLabel: 'Words to insert', note: `Insert "${w}": '${ch}' already exists under this node, so follow it (shared prefix).` });
      } else {
        const id = trie.length;
        trie.push({ id, ch, parent: cur, kids: new Map(), end: false });
        trie[cur].kids.set(ch, id);
        cur = id;
        path.push(cur);
        ev({ path: [...path], cur, aux: rest, auxLabel: 'Words to insert', note: `Insert "${w}": no '${ch}' child yet, so create a new node for '${ch}'.` });
      }
    }
    trie[cur].end = true;
    out.push(w);
    ev({ path: [...path], cur, aux: rest, auxLabel: 'Words to insert', note: `Mark the last node of "${w}" as end-of-word (double ring).` });
  });
  const results: string[] = [];
  searches.forEach((s, si) => {
    const rest = searches.slice(si + 1);
    let cur = 0;
    const path = [0];
    let missing = false;
    for (const ch of s) {
      const nx = trie[cur].kids.get(ch);
      if (nx === undefined) {
        missing = true;
        results.push(`${s}: not found`);
        ev({ path: [...path], cur, aux: rest, auxLabel: 'Searches left', note: `Search "${s}": there is no '${ch}' child here, so "${s}" is not in the trie.` });
        break;
      }
      cur = nx;
      path.push(cur);
      ev({ path: [...path], cur, aux: rest, auxLabel: 'Searches left', note: `Search "${s}": follow '${ch}'.` });
    }
    if (!missing) {
      const found = trie[cur].end;
      results.push(`${s}: ${found ? 'found' : 'prefix only'}`);
      ev({
        path: [...path],
        cur,
        done: found ? [cur] : [],
        aux: rest,
        auxLabel: 'Searches left',
        note: found ? `All letters of "${s}" matched and the last node is marked end-of-word: "${s}" is found.` : `The path "${s}" exists but its last node is not an end-of-word: "${s}" is only a prefix (startsWith = true, search = false).`,
      });
    }
  });
  const { pos } = leafLayout(trie.map((t) => ({ id: t.id, parent: t.parent })));
  const allNodes: TNode[] = trie.map((t) => ({ id: t.id, label: t.ch, x: pos[t.id].x, depth: pos[t.id].depth, parent: t.parent }));
  const frames = evs.map((e) => {
    const endSet = new Set(e.ends);
    return tf({
      nodes: allNodes.slice(0, e.vis).map((n) => ({ ...n, end: endSet.has(n.id) })),
      path: e.path,
      cur: e.cur,
      done: e.done ?? [],
      out: e.out,
      outLabel: 'Words stored',
      aux: e.aux,
      auxLabel: e.auxLabel,
      vars: `nodes = ${e.vis} (root + ${e.vis - 1} letters)`,
      note: e.note,
    });
  });
  // the final frame lists the search results
  frames.push(
    tf({
      nodes: allNodes.map((n) => ({ ...n, end: trie[n.id].end })),
      out: results,
      outLabel: 'Search results',
      vars: `nodes = ${trie.length}`,
      note: `Done. ${results.join(' · ')}. Lookups cost one step per letter, no matter how many words are stored.`,
      final: `${results.join(' · ')} · insert/search O(L) for a word of length L · Space O(total letters)`,
    }),
  );
  return frames;
}

const TREE_MODES: [TreeMode, string][] = [
  ['bst-insert', 'BST insert'],
  ['bst-search', 'BST search'],
  ['inorder', 'Inorder'],
  ['preorder', 'Preorder'],
  ['postorder', 'Postorder'],
  ['level-order', 'Level order'],
  ['heap-push', 'Heap push'],
  ['heap-pop', 'Heap pop'],
  ['trie', 'Trie'],
];
const treeFamily = (m: TreeMode) => (m === 'heap-push' || m === 'heap-pop' || m === 'trie' ? m : 'bst');
const TREE_DEFAULT_VALUES: Record<string, string> = { bst: '50, 30, 70, 20, 40, 60, 80', 'heap-push': '5, 3, 8, 1, 4', 'heap-pop': '1, 3, 8, 5, 4', trie: 'cat, car, care, dog' };
const TREE_DEFAULT_TARGET: Record<string, string> = { bst: '60', trie: 'car, ca' };

export function treeFrames(mode: TreeMode, valsText: string, targetText: string): TreeFrame[] {
  const fam = treeFamily(mode);
  if (mode === 'trie') {
    const words = parseWords(valsText);
    const searches = parseWords(targetText);
    return trieTrace(words.length ? words : ['cat', 'car', 'care', 'dog'], searches);
  }
  let vals = parseNums(valsText).slice(0, 15);
  if (!vals.length) vals = parseNums(TREE_DEFAULT_VALUES[fam]);
  if (mode === 'bst-insert') return bstInsertTrace(vals);
  if (mode === 'bst-search') {
    const t = parseNums(targetText)[0];
    return bstSearchTrace(vals, Number.isFinite(t) ? t : 60);
  }
  if (mode === 'heap-push') return heapPushTrace(vals);
  if (mode === 'heap-pop') return heapPopTrace(vals);
  return traversalTrace(vals, mode);
}

export function TreeViz({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const sceneKey = JSON.stringify(scene ?? {});
  const initMode = (): TreeMode => {
    const m = str(scene.mode, 'bst-insert') as TreeMode;
    return TREE_MODES.some(([k]) => k === m) ? m : 'bst-insert';
  };
  const initVals = (m: TreeMode) => listText(scene.values) ?? TREE_DEFAULT_VALUES[treeFamily(m)];
  const initTarget = (m: TreeMode) => listText(scene.target) ?? TREE_DEFAULT_TARGET[treeFamily(m)] ?? '';
  const [mode, setMode] = useState<TreeMode>(initMode);
  const [vals, setVals] = useState(() => initVals(initMode()));
  const [target, setTarget] = useState(() => initTarget(initMode()));
  useEffect(() => {
    const m = initMode();
    setMode(m);
    setVals(initVals(m));
    setTarget(initTarget(m));
  }, [sceneKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [mode, vals, target]); // eslint-disable-line react-hooks/exhaustive-deps

  const frames = useMemo(() => treeFrames(mode, vals, target), [mode, vals, target]);
  const STEP = 0.85;
  const idx = Math.min(frames.length - 1, Math.floor(clock.t / STEP));
  const f = frames[idx];
  const last = idx === frames.length - 1;
  const maxD = Math.max(1, ...frames.flatMap((fr) => fr.nodes.map((n) => n.depth)));
  const dy = Math.min(58, 186 / maxD);
  const X = (x: number) => 50 + x * 700;
  const Y = (d: number) => 46 + d * dy;
  const byId = new Map(f.nodes.map((n) => [n.id, n]));
  const inPath = new Set(f.path);
  const done = new Set(f.done);
  const r = f.nodes.length > 12 ? 14 : 17;

  const pick = (m: TreeMode) => {
    if (treeFamily(m) !== treeFamily(mode)) {
      setVals(TREE_DEFAULT_VALUES[treeFamily(m)]);
      setTarget(TREE_DEFAULT_TARGET[treeFamily(m)] ?? '');
    }
    setMode(m);
  };
  const title = TREE_MODES.find(([k]) => k === mode)?.[1] ?? mode;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 400" role="img" aria-label={`Tree visualisation: ${title}`}>
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {title} · step {idx + 1}/{frames.length}
        </text>
        <text x={780} y={22} textAnchor="end" fontSize={12} fontWeight={700} fill="var(--ink-2)">
          {f.vars}
        </text>
        {f.nodes.map((n) => {
          if (n.parent === null) return null;
          const p = byId.get(n.parent);
          if (!p) return null;
          const hot = inPath.has(n.id) && inPath.has(p.id);
          return <line key={'e' + n.id} x1={X(p.x)} y1={Y(p.depth)} x2={X(n.x)} y2={Y(n.depth)} stroke={hot ? 'var(--req)' : 'var(--border-strong)'} strokeWidth={hot ? 3 : 1.6} />;
        })}
        {f.nodes.map((n) => {
          const isCur = f.cur === n.id;
          const tone = isCur ? 'accent' : done.has(n.id) ? 'ok' : inPath.has(n.id) ? 'req' : null;
          const fill = tone ? `var(--${tone}-soft)` : 'var(--surface)';
          const stroke = tone ? `var(--${tone})` : 'var(--border-strong)';
          return (
            <g key={'n' + n.id}>
              <circle cx={X(n.x)} cy={Y(n.depth)} r={r} fill={fill} stroke={stroke} strokeWidth={isCur ? 3 : 1.6} />
              {n.end && <circle cx={X(n.x)} cy={Y(n.depth)} r={r - 4} fill="none" stroke="var(--ok)" strokeWidth={1.6} />}
              <text x={X(n.x)} y={Y(n.depth) + 4.5} textAnchor="middle" fontSize={r > 15 ? 13 : 11.5} fontWeight={700} fill={tone ? `var(--${tone})` : 'var(--ink)'}>
                {n.label}
              </text>
              {f.arr && (
                <text x={X(n.x) + r + 2} y={Y(n.depth) - r + 4} fontSize={9.5} fill="var(--ink-3)">
                  {n.id}
                </text>
              )}
            </g>
          );
        })}
        {f.nodes.length === 0 && (
          <text x={400} y={120} textAnchor="middle" fontSize={13} fill="var(--ink-3)">
            (empty tree)
          </text>
        )}
        <Chips x={20} y={262} label={f.outLabel || 'Output'} items={f.out} tone="ok" />
        {f.arr ? (
          <g>
            <text x={20} y={307} fontSize={11.5} fontWeight={700} fill="var(--ink-2)">
              Array view
            </text>
            {f.arr.map((v, i) => {
              const hl = f.arrHl?.includes(i);
              return (
                <g key={i} transform={`translate(${110 + i * 44},292)`}>
                  <rect width={40} height={24} rx={4} fill={hl ? 'var(--req-soft)' : 'var(--surface-2)'} stroke={hl ? 'var(--req)' : 'var(--border)'} strokeWidth={hl ? 2 : 1} />
                  <text x={20} y={16.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={hl ? 'var(--req)' : 'var(--ink)'}>
                    {v}
                  </text>
                  <text x={20} y={36} textAnchor="middle" fontSize={9.5} fill="var(--ink-3)">
                    [{i}]
                  </text>
                </g>
              );
            })}
            {f.aux.length > 0 && <Chips x={480} y={292} label={f.auxLabel} items={f.aux} tone="req" />}
          </g>
        ) : (
          <Chips x={20} y={296} label={f.auxLabel || 'Pending'} items={f.aux} tone="req" />
        )}
        <NoteBar y={338} note={f.note} final={last ? f.final : null} />
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {TREE_MODES.map(([k, label]) => (
            <button key={k} className={'btn' + (k === mode ? ' primary' : '')} onClick={() => pick(k)}>
              {label}
            </button>
          ))}
        </div>
        <div className="widget-row">
          <label className="slider" style={{ flex: 0 }}>
            {mode === 'trie' ? 'Words' : mode === 'heap-pop' ? 'Heap array' : 'Values'}
            <input className="ipin" style={{ width: 240 }} value={vals} onChange={(e) => setVals(e.target.value)} />
          </label>
          {(mode === 'bst-search' || mode === 'trie') && (
            <label className="slider" style={{ flex: 0 }}>
              {mode === 'trie' ? 'Search for' : 'Target'}
              <input className="ipin" style={{ width: 120 }} value={target} onChange={(e) => setTarget(e.target.value)} />
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ GraphViz ══════════════════════ */
export type GraphAlgo = 'bfs' | 'dfs' | 'dijkstra' | 'topo' | 'union-find' | 'grid-islands';
export interface GFrame {
  cur: string | null;
  visited: string[];
  frontier: string[];
  frontierLabel: string;
  edge: [string, string] | null; // edge being examined / relaxed
  tree: [string, string][]; // chosen edges (BFS/DFS tree, shortest-path tree, removed prerequisites)
  order: string[];
  orderLabel: string;
  table: Record<string, string>;
  tableLabel: string;
  hl: string[];
  grid: number[][] | null; // -1 water, 0 unvisited land, k = island k
  gcur: [number, number] | null;
  note: string;
  final?: string;
}
const gf = (p: Partial<GFrame> & { note: string }): GFrame => ({
  cur: null,
  visited: [],
  frontier: [],
  frontierLabel: '',
  edge: null,
  tree: [],
  order: [],
  orderLabel: 'Order',
  table: {},
  tableLabel: '',
  hl: [],
  grid: null,
  gcur: null,
  ...p,
});
const G_POS: Record<string, [number, number]> = { A: [70, 150], B: [190, 60], C: [190, 240], D: [330, 60], E: [330, 240], F: [450, 150] };
const UNDIRECTED: [string, string, number][] = [
  ['A', 'B', 1],
  ['A', 'C', 1],
  ['B', 'D', 1],
  ['C', 'D', 1],
  ['C', 'E', 1],
  ['D', 'F', 1],
  ['E', 'F', 1],
];
const WEIGHTED: [string, string, number][] = [
  ['A', 'B', 4],
  ['A', 'C', 2],
  ['B', 'C', 1],
  ['B', 'D', 5],
  ['C', 'D', 8],
  ['C', 'E', 10],
  ['D', 'E', 2],
  ['D', 'F', 6],
  ['E', 'F', 2],
];
const TOPO_POS: Record<string, [number, number]> = { Intro: [70, 150], DS: [200, 70], Math: [200, 230], Algo: [330, 150], ML: [450, 150] };
const TOPO_EDGES: [string, string][] = [
  ['Intro', 'DS'],
  ['Intro', 'Math'],
  ['DS', 'Algo'],
  ['Math', 'Algo'],
  ['Algo', 'ML'],
];
const DEFAULT_GRID = ['11000', '11000', '00100', '00011'];

function adjOf(edges: [string, string, number][]) {
  const adj: Record<string, [string, number][]> = {};
  for (const [a, b, w] of edges) {
    (adj[a] ??= []).push([b, w]);
    (adj[b] ??= []).push([a, w]);
  }
  for (const k of Object.keys(adj)) adj[k].sort((x, y) => x[0].localeCompare(y[0]));
  return adj;
}
const validStart = (s: string) => (s in G_POS ? s : 'A');

export function bfsTrace(startIn = 'A'): GFrame[] {
  const start = validStart(startIn);
  const adj = adjOf(UNDIRECTED);
  const frames: GFrame[] = [];
  const visited = [start];
  const q = [start];
  const order: string[] = [];
  const tree: [string, string][] = [];
  const lvl: Record<string, string> = {};
  Object.keys(G_POS).forEach((n) => (lvl[n] = '–'));
  lvl[start] = '0';
  const push = (note: string, cur: string | null, edge: [string, string] | null = null) =>
    frames.push(gf({ note, cur, edge, visited: [...visited], frontier: [...q], frontierLabel: 'Queue', tree: [...tree], order: [...order], orderLabel: 'Visit order', table: { ...lvl }, tableLabel: `Hops from ${start}` }));
  push(`Start at ${start}: mark it visited and put it in the queue. BFS explores in rings: all 1-hop nodes, then 2-hop…`, start);
  while (q.length) {
    const u = q.shift()!;
    order.push(u);
    push(`Dequeue ${u} (first in, first out) and visit it. Now look at its neighbours in alphabetical order.`, u);
    for (const [v] of adj[u]) {
      if (visited.includes(v)) {
        push(`${u}–${v}: ${v} was already seen, so skip it.`, u, [u, v]);
        continue;
      }
      visited.push(v);
      q.push(v);
      tree.push([u, v]);
      lvl[v] = String(+lvl[u] + 1);
      push(`${u}–${v}: ${v} is new, so mark it visited and enqueue it (${lvl[v]} hop${lvl[v] === '1' ? '' : 's'} from ${start}).`, u, [u, v]);
    }
  }
  push(`The queue is empty, so BFS is done. It reached nodes in order of distance from ${start}.`, null);
  frames[frames.length - 1].final = `BFS order: ${order.join(', ')} · Time O(V + E) · Space O(V)`;
  return frames;
}

export function dfsTrace(startIn = 'A'): GFrame[] {
  const start = validStart(startIn);
  const adj = adjOf(UNDIRECTED);
  const frames: GFrame[] = [];
  const visited: string[] = [];
  const stack: string[] = [];
  const order: string[] = [];
  const tree: [string, string][] = [];
  const disc: Record<string, string> = {};
  Object.keys(G_POS).forEach((n) => (disc[n] = '–'));
  const push = (note: string, cur: string | null, edge: [string, string] | null = null) =>
    frames.push(gf({ note, cur, edge, visited: [...visited], frontier: [...stack], frontierLabel: 'Call stack', tree: [...tree], order: [...order], orderLabel: 'Visit order', table: { ...disc }, tableLabel: 'Discovered #' }));
  const go = (u: string) => {
    visited.push(u);
    order.push(u);
    stack.push(u);
    disc[u] = String(order.length);
    push(`Visit ${u} and push it on the stack. DFS goes as deep as it can before backing up.`, u);
    for (const [v] of adj[u]) {
      if (visited.includes(v)) {
        push(`${u}–${v}: ${v} is already visited, skip it.`, u, [u, v]);
        continue;
      }
      tree.push([u, v]);
      push(`${u}–${v}: ${v} is unvisited, so dive into it right away.`, u, [u, v]);
      go(v);
    }
    stack.pop();
    push(`${u} has no unvisited neighbours left: pop it and backtrack${stack.length ? ` to ${stack[stack.length - 1]}` : ''}.`, stack[stack.length - 1] ?? null);
  };
  go(start);
  push('The stack is empty, so DFS is done.', null);
  frames[frames.length - 1].final = `DFS order: ${order.join(', ')} · Time O(V + E) · Space O(V) for the stack`;
  return frames;
}

export function dijkstraTrace(startIn = 'A'): GFrame[] {
  const start = validStart(startIn);
  const adj = adjOf(WEIGHTED);
  const nodes = Object.keys(G_POS);
  const dist: Record<string, number> = {};
  nodes.forEach((n) => (dist[n] = Infinity));
  dist[start] = 0;
  const prev: Record<string, string> = {};
  const done: string[] = [];
  let pq: [string, number][] = [[start, 0]];
  const frames: GFrame[] = [];
  const sortPq = () => pq.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
  const push = (note: string, cur: string | null, edge: [string, string] | null = null) =>
    frames.push(
      gf({
        note,
        cur,
        edge,
        visited: [...done],
        frontier: pq.map(([n, d]) => `${n}:${d}`),
        frontierLabel: 'Min-heap',
        tree: Object.entries(prev).map(([v, u]) => [u, v] as [string, string]),
        order: [...done],
        orderLabel: 'Finalised',
        table: Object.fromEntries(nodes.map((n) => [n, dist[n] === Infinity ? '∞' : String(dist[n])])),
        tableLabel: 'Distance from ' + start,
      }),
    );
  push(`Set dist(${start}) = 0 and every other distance to ∞. The heap always hands us the closest unfinished node.`, start);
  while (pq.length) {
    sortPq();
    const [u, d] = pq.shift()!;
    if (done.includes(u)) {
      push(`Pop ${u}:${d}, but ${u} is already final (an outdated entry), so skip it.`, null);
      continue;
    }
    done.push(u);
    push(`Pop ${u} with distance ${d}: nothing can beat it now, so ${u} is final. Relax its edges.`, u);
    for (const [v, w] of adj[u]) {
      if (done.includes(v)) continue;
      const nd = d + w;
      if (nd < dist[v]) {
        const old = dist[v] === Infinity ? '∞' : String(dist[v]);
        dist[v] = nd;
        prev[v] = u;
        pq.push([v, nd]);
        sortPq();
        push(`Relax ${u}→${v}: ${d} + ${w} = ${nd} < ${old}, so update dist(${v}) = ${nd} and push it.`, u, [u, v]);
      } else push(`Relax ${u}→${v}: ${d} + ${w} = ${nd} is not better than ${dist[v]}, no change.`, u, [u, v]);
    }
  }
  pq = [];
  push(`Heap empty: every shortest distance from ${start} is known. Green edges form the shortest-path tree.`, null);
  frames[frames.length - 1].final = `${nodes.map((n) => n + (dist[n] === Infinity ? '∞' : dist[n])).join(' ')} · Time O((V + E) log V) · Space O(V)`;
  return frames;
}

export function topoTrace(): GFrame[] {
  const nodes = Object.keys(TOPO_POS);
  const indeg: Record<string, number> = {};
  nodes.forEach((n) => (indeg[n] = 0));
  TOPO_EDGES.forEach(([, b]) => indeg[b]++);
  const q = nodes.filter((n) => indeg[n] === 0);
  const order: string[] = [];
  const removed: [string, string][] = [];
  const frames: GFrame[] = [];
  const push = (note: string, cur: string | null, edge: [string, string] | null = null) =>
    frames.push(
      gf({
        note,
        cur,
        edge,
        visited: [...order],
        frontier: [...q],
        frontierLabel: 'Queue (in-degree 0)',
        tree: [...removed],
        order: [...order],
        orderLabel: 'Topological order',
        table: Object.fromEntries(nodes.map((n) => [n, String(indeg[n])])),
        tableLabel: 'In-degree (unmet prerequisites)',
      }),
    );
  push(`Kahn's algorithm: count each course's prerequisites (in-degree). ${q.join(', ')} has none, so it can be taken first.`, null);
  while (q.length) {
    const u = q.shift()!;
    order.push(u);
    push(`Take ${u} from the queue and add it to the order.`, u);
    for (const [a, b] of TOPO_EDGES) {
      if (a !== u) continue;
      indeg[b]--;
      removed.push([a, b]);
      if (indeg[b] === 0) q.push(b);
      push(`Remove edge ${u}→${b}: in-degree of ${b} drops to ${indeg[b]}${indeg[b] === 0 ? `, so ${b} is ready and joins the queue` : ''}.`, u, [a, b]);
    }
  }
  const cyc = order.length < nodes.length;
  push(cyc ? 'Some nodes never reached in-degree 0: the graph has a cycle, so no topological order exists.' : 'Queue empty and every course placed: every prerequisite comes before the course that needs it.', null);
  frames[frames.length - 1].final = `${cyc ? 'Cycle detected' : 'Order: ' + order.join(' → ')} · Time O(V + E) · Space O(V)`;
  return frames;
}

export function unionFindTrace(): GFrame[] & { answers?: boolean[] } {
  const parent: Record<string, string> = {};
  const size: Record<string, number> = {};
  ['1', '2', '3', '4', '5', '6'].forEach((n) => ((parent[n] = n), (size[n] = 1)));
  const ops: [string, string, string][] = [
    ['union', '1', '2'],
    ['union', '3', '4'],
    ['union', '2', '3'],
    ['union', '5', '6'],
    ['same?', '4', '1'],
    ['same?', '5', '1'],
  ];
  const log: string[] = [];
  const answers: boolean[] = [];
  const frames: GFrame[] & { answers?: boolean[] } = [];
  const opText = (o: [string, string, string]) => (o[0] === 'union' ? `union(${o[1]},${o[2]})` : `find(${o[1]})=find(${o[2]})?`);
  const push = (note: string, k: number, cur: string | null, hl: string[] = []) =>
    frames.push(gf({ note, cur, hl, frontier: ops.slice(k).map(opText), frontierLabel: 'Operations', order: [...log], orderLabel: 'Results', table: { ...parent }, tableLabel: 'parent[x]' }));
  /** find with path compression; returns root and the path walked */
  const find = (x: string) => {
    const path = [x];
    while (parent[path[path.length - 1]] !== path[path.length - 1]) path.push(parent[path[path.length - 1]]);
    const root = path[path.length - 1];
    return { root, path };
  };
  const compress = (path: string[], root: string) => {
    const changed = path.filter((p) => p !== root && parent[p] !== root);
    path.forEach((p) => (parent[p] = root));
    return changed;
  };
  push('Every element starts as its own set: parent[x] = x. Each set is a tree; its root is the representative.', 0, null);
  ops.forEach((o, k) => {
    const [kind, a, b] = o;
    const fa = find(a);
    const fb = find(b);
    const ca = compress(fa.path, fa.root);
    const cb = compress(fb.path, fb.root);
    const comp = [...ca, ...cb];
    const cText = comp.length ? ` Path compression points ${comp.join(', ')} straight at the root.` : '';
    const walk = (f: { root: string; path: string[] }) => (f.path.length > 1 ? f.path.join('→') : f.root);
    if (kind === 'union') {
      if (fa.root === fb.root) {
        log.push(`${a},${b} already joined`);
        push(`union(${a},${b}): find(${a}) = find(${b}) = ${fa.root}, already in the same set.${cText}`, k + 1, fa.root, [...fa.path, ...fb.path]);
        return;
      }
      const [big, small] = size[fa.root] >= size[fb.root] ? [fa.root, fb.root] : [fb.root, fa.root];
      parent[small] = big;
      size[big] += size[small];
      log.push(`${opText(o)}`);
      push(`union(${a},${b}): roots are ${walk(fa)} and ${walk(fb)}. Attach the smaller tree's root ${small} under ${big}.${cText}`, k + 1, big, [...fa.path, ...fb.path]);
    } else {
      const same = fa.root === fb.root;
      answers.push(same);
      log.push(`${a}~${b}: ${same ? 'true' : 'false'}`);
      push(`find(${a}) walks ${walk(fa)}, find(${b}) walks ${walk(fb)}: ${same ? 'same root, so they ARE connected' : 'different roots, so they are NOT connected'}.${cText}`, k + 1, fa.root, [...fa.path, ...fb.path]);
    }
  });
  push('All operations done. With union by size + path compression each operation is almost O(1).', ops.length, null);
  frames[frames.length - 1].final = `find(4)==find(1): ${answers[0]} · find(5)==find(1): ${answers[1]} · Time ≈ O(α(n)) per op · Space O(n)`;
  frames.answers = answers;
  return frames;
}

export function islandsTrace(gridIn: string[] = DEFAULT_GRID): GFrame[] {
  const g: number[][] = gridIn.map((row) => [...row].map((c) => (c === '1' ? 0 : -1)));
  const R = g.length;
  const C = R ? g[0].length : 0;
  const frames: GFrame[] = [];
  let count = 0;
  let stack: [number, number][] = [];
  const push = (note: string, cur: [number, number] | null) =>
    frames.push(gf({ note, grid: g.map((r) => [...r]), gcur: cur, frontier: stack.map(([r, c]) => `${r},${c}`), frontierLabel: 'Stack (r,c)', order: Array.from({ length: count }, (_, i) => `#${i + 1}`), orderLabel: 'Islands', table: { islands: String(count) }, tableLabel: 'Counter' }));
  push('Scan the grid row by row. Each unvisited land cell (1) starts a new island; flood fill marks all land connected to it.', null);
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (g[r][c] !== 0) continue;
      count++;
      g[r][c] = count;
      stack = [[r, c]];
      push(`(${r},${c}) is unvisited land: island #${count}! Flood fill from here.`, [r, c]);
      while (stack.length) {
        const [cr, cc] = stack.pop()!;
        const nb: string[] = [];
        for (const [dr, dc] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr >= 0 && nr < R && nc >= 0 && nc < C && g[nr][nc] === 0) {
            g[nr][nc] = count;
            stack.push([nr, nc]);
            nb.push(`(${nr},${nc})`);
          }
        }
        push(`Pop (${cr},${cc}): ${nb.length ? `mark land neighbours ${nb.join(' ')} as island #${count} and push them.` : 'no unvisited land around it.'}`, [cr, cc]);
      }
    }
  push(`Scan finished: ${count} island${count === 1 ? '' : 's'}. Every cell was visited a constant number of times.`, null);
  frames[frames.length - 1].final = `${count} islands · Time O(rows × cols) · Space O(rows × cols) worst-case stack`;
  return frames;
}

export function graphFrames(algo: GraphAlgo, start: string): GFrame[] {
  switch (algo) {
    case 'dfs':
      return dfsTrace(start);
    case 'dijkstra':
      return dijkstraTrace(start);
    case 'topo':
      return topoTrace();
    case 'union-find':
      return unionFindTrace();
    case 'grid-islands':
      return islandsTrace();
    default:
      return bfsTrace(start);
  }
}

const G_ALGOS: [GraphAlgo, string][] = [
  ['bfs', 'BFS'],
  ['dfs', 'DFS'],
  ['dijkstra', 'Dijkstra'],
  ['topo', 'Topological sort'],
  ['union-find', 'Union-Find'],
  ['grid-islands', 'Grid islands'],
];

/** Cut a segment so it ends on the border of a w×h box centred at (x2,y2). */
function clipEnd(x1: number, y1: number, x2: number, y2: number, hw: number, hh: number): [number, number] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity, 1);
  return [x2 - dx * t, y2 - dy * t];
}

export function GraphViz({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const sceneKey = JSON.stringify(scene ?? {});
  const initAlgo = (): GraphAlgo => {
    const a = str(scene.algo, 'bfs') as GraphAlgo;
    return G_ALGOS.some(([k]) => k === a) ? a : 'bfs';
  };
  const [algo, setAlgo] = useState<GraphAlgo>(initAlgo);
  const [start, setStart] = useState(validStart(str(scene.start, 'A')));
  useEffect(() => {
    setAlgo(initAlgo());
    setStart(validStart(str(scene.start, 'A')));
  }, [sceneKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [algo, start]); // eslint-disable-line react-hooks/exhaustive-deps

  const frames = useMemo(() => graphFrames(algo, start), [algo, start]);
  const STEP = 0.85;
  const idx = Math.min(frames.length - 1, Math.floor(clock.t / STEP));
  const f = frames[idx];
  const last = idx === frames.length - 1;

  // positions + edges for this algorithm
  let pos: Record<string, [number, number]> = G_POS;
  let edges: { a: string; b: string; w?: number; directed?: boolean }[] = [];
  if (algo === 'bfs' || algo === 'dfs') edges = UNDIRECTED.map(([a, b]) => ({ a, b }));
  else if (algo === 'dijkstra') edges = WEIGHTED.map(([a, b, w]) => ({ a, b, w }));
  else if (algo === 'topo') {
    pos = TOPO_POS;
    edges = TOPO_EDGES.map(([a, b]) => ({ a, b, directed: true }));
  } else if (algo === 'union-find') {
    const keys = Object.keys(f.table);
    const { pos: lp, maxDepth } = leafLayout(keys.map((k) => ({ id: +k, parent: f.table[k] === k ? null : +f.table[k] })));
    pos = {};
    keys.forEach((k) => (pos[k] = [50 + lp[+k].x * 400, 70 + lp[+k].depth * Math.min(80, 170 / Math.max(1, maxDepth))]));
    edges = keys.filter((k) => f.table[k] !== k).map((k) => ({ a: k, b: f.table[k], directed: true }));
  }
  const isTree = (a: string, b: string) => f.tree.some(([x, y]) => (x === a && y === b) || (!edges.find((e) => e.a === a && e.b === b)?.directed && x === b && y === a));
  const isEdge = (a: string, b: string) => !!f.edge && ((f.edge[0] === a && f.edge[1] === b) || (f.edge[0] === b && f.edge[1] === a));
  const frontierNodes = new Set(f.frontier.map((s) => s.split(':')[0]));
  const nodeW = (k: string) => Math.max(38, k.length * 8 + 16);
  const tableKeys = Object.keys(f.table);
  const colW = Math.min(52, 270 / Math.max(1, tableKeys.length));

  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 380" role="img" aria-label={`Graph algorithm: ${algo}`}>
        <Arrowheads />
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {G_ALGOS.find(([k]) => k === algo)?.[1]} · step {idx + 1}/{frames.length}
        </text>
        {f.grid ? (
          <g>
            {f.grid.map((row, r) =>
              row.map((v, c) => {
                const cur = f.gcur && f.gcur[0] === r && f.gcur[1] === c;
                const tone = v > 0 ? TONES[(v - 1) % TONES.length] : null;
                return (
                  <g key={r + '-' + c} transform={`translate(${60 + c * 48},${44 + r * 48})`}>
                    <rect width={44} height={44} rx={6} fill={tone ? `var(--${tone}-soft)` : v === 0 ? 'var(--surface)' : 'var(--surface-2)'} stroke={cur ? 'var(--accent)' : tone ? `var(--${tone})` : 'var(--border)'} strokeWidth={cur ? 3.2 : 1.4} />
                    <text x={22} y={27} textAnchor="middle" fontSize={14} fontWeight={700} fill={tone ? `var(--${tone})` : v === 0 ? 'var(--ink)' : 'var(--ink-3)'}>
                      {v > 0 ? `#${v}` : v === 0 ? '1' : '0'}
                    </text>
                  </g>
                );
              }),
            )}
            <text x={60} y={44 + f.grid.length * 48 + 18} fontSize={11} fill="var(--ink-3)">
              1 = land, 0 = water · neighbours are up/down/left/right
            </text>
          </g>
        ) : (
          <g>
            {edges.map((e, i) => {
              const [x1, y1] = pos[e.a];
              const [x2, y2] = pos[e.b];
              const hot = isEdge(e.a, e.b);
              const tr = isTree(e.a, e.b);
              const [ex, ey] = e.directed ? clipEnd(x1, y1, x2, y2, nodeW(e.b) / 2 + 3, 20) : [x2, y2];
              return (
                <g key={i}>
                  <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={hot ? 'var(--accent)' : tr ? 'var(--ok)' : 'var(--border-strong)'} strokeWidth={hot ? 3.4 : tr ? 2.8 : 1.6} markerEnd={e.directed ? 'url(#dsab-arrow)' : undefined} />
                  {e.w !== undefined && (
                    <g>
                      <rect x={(x1 + x2) / 2 - 11} y={(y1 + y2) / 2 - 10} width={22} height={18} rx={4} fill="var(--surface)" stroke={hot ? 'var(--accent)' : 'var(--border)'} />
                      <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 3.5} textAnchor="middle" fontSize={11} fontWeight={700} fill={hot ? 'var(--accent)' : 'var(--ink-2)'}>
                        {e.w}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
            {Object.entries(pos).map(([k, [x, y]]) => {
              const isCur = f.cur === k;
              const tone = isCur ? 'accent' : f.hl.includes(k) ? 'req' : frontierNodes.has(k) ? 'req' : f.visited.includes(k) ? 'ok' : null;
              const w = nodeW(k);
              const dist = algo === 'dijkstra' ? f.table[k] : null;
              return (
                <g key={k}>
                  <rect x={x - w / 2} y={y - 17} width={w} height={34} rx={17} fill={tone ? `var(--${tone}-soft)` : 'var(--surface)'} stroke={tone ? `var(--${tone})` : 'var(--border-strong)'} strokeWidth={isCur ? 3 : 1.6} />
                  <text x={x} y={y + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={tone ? `var(--${tone})` : 'var(--ink)'}>
                    {k}
                  </text>
                  {dist && (
                    <text x={x} y={y + 31} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--data)">
                      d={dist}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        )}
        {/* right panel */}
        <Chips x={500} y={34} label={f.frontierLabel} items={f.frontier} tone="req" />
        <text x={500} y={88} fontSize={11.5} fontWeight={700} fill="var(--ink-2)">
          {f.tableLabel}
        </text>
        {tableKeys.map((k, i) => (
          <g key={k} transform={`translate(${500 + i * colW},96)`}>
            <rect width={colW - 3} height={22} rx={4} fill="var(--surface-2)" stroke="var(--border)" />
            <text x={(colW - 3) / 2} y={15} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--ink-2)">
              {k.length > 6 ? k.slice(0, 6) : k}
            </text>
            <rect y={24} width={colW - 3} height={24} rx={4} fill={f.cur === k ? 'var(--accent-soft)' : 'var(--surface)'} stroke={f.cur === k ? 'var(--accent)' : 'var(--border)'} />
            <text x={(colW - 3) / 2} y={41} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--data)">
              {f.table[k]}
            </text>
          </g>
        ))}
        <Chips x={500} y={160} label="Visited" items={f.visited} tone="ok" />
        <Chips x={500} y={196} label={f.orderLabel} items={f.order} tone="ctrl" />
        {f.edge && (
          <text x={500} y={248} fontSize={12} fontWeight={700} fill="var(--accent)">
            Looking at edge {f.edge[0]} → {f.edge[1]}
          </text>
        )}
        <NoteBar y={316} note={f.note} final={last ? f.final : null} />
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {G_ALGOS.map(([k, label]) => (
            <button key={k} className={'btn' + (k === algo ? ' primary' : '')} onClick={() => setAlgo(k)}>
              {label}
            </button>
          ))}
          {(algo === 'bfs' || algo === 'dfs' || algo === 'dijkstra') && (
            <label className="slider" style={{ flex: 0 }}>
              Start node
              <select className="ipin" value={start} onChange={(e) => setStart(e.target.value)}>
                {Object.keys(G_POS).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ DPTable ══════════════════════ */
export type DPProblem = 'fib' | 'climb' | 'coin' | 'lcs' | 'knapsack' | 'edit' | 'lis' | 'grid-paths';
type Cell = number | null;
export interface DPFrame {
  cells: Cell[][];
  cur: [number, number] | null;
  deps: [number, number][];
  formula: string;
  note: string;
  trace: [number, number][];
}
export interface DPRun {
  title: string;
  recurrence: string;
  rowLabels: string[];
  colLabels: string[];
  corner: string;
  frames: DPFrame[];
  answer: number;
  answerCell: [number, number];
  final: string;
}
const fmtCell = (v: Cell) => (v === null ? '' : v === Infinity ? '∞' : String(v));
const grid2 = (r: number, c: number): Cell[][] => Array.from({ length: r }, () => Array<Cell>(c).fill(null));
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export function dpTrace(problem: DPProblem, nIn?: number): DPRun {
  const frames: DPFrame[] = [];
  let t: Cell[][] = [];
  const push = (cur: [number, number] | null, deps: [number, number][], formula: string, note: string, trace: [number, number][] = []) =>
    frames.push({ cells: t.map((r) => r.slice()), cur, deps, formula, note, trace });
  const V = (r: number, c: number) => t[r][c] as number;

  if (problem === 'fib' || problem === 'climb') {
    const fib = problem === 'fib';
    const n = Math.max(1, Math.min(15, Math.round(nIn ?? (fib ? 10 : 6))));
    t = grid2(1, n + 1);
    push(null, [], '', fib ? `Bottom-up: fill fib(0), fib(1), … fib(${n}) left to right; each cell is built from two cells already filled.` : `ways(i) = number of ways to reach step i taking 1 or 2 steps at a time. Fill from step 0 up to step ${n}.`);
    t[0][0] = fib ? 0 : 1;
    t[0][1] = 1;
    push([0, 1], [], fib ? 'dp[0] = 0, dp[1] = 1' : 'dp[0] = 1, dp[1] = 1', fib ? 'Base cases: fib(0) = 0 and fib(1) = 1.' : 'Base cases: one way to stand at step 0 (do nothing) and one way to reach step 1.');
    for (let i = 2; i <= n; i++) {
      t[0][i] = V(0, i - 1) + V(0, i - 2);
      push([0, i], [[0, i - 1], [0, i - 2]], `dp[${i}] = dp[${i - 1}] + dp[${i - 2}] = ${V(0, i - 1)} + ${V(0, i - 2)} = ${V(0, i)}`, fib ? `fib(${i}) reuses the two stored values instead of recomputing them.` : `Step ${i} is reached from step ${i - 1} (a 1-step) or step ${i - 2} (a 2-step): add their ways.`);
    }
    push(null, [], `answer = dp[${n}] = ${V(0, n)}`, fib ? `fib(${n}) = ${V(0, n)}. Only ${n + 1} cells were computed, versus an exponential number of calls without DP.` : `There are ${V(0, n)} ways to climb ${n} steps (it is the Fibonacci sequence shifted by one).`, [[0, n]]);
    return {
      title: fib ? `Fibonacci, n = ${n}` : `Climbing stairs, n = ${n}`,
      recurrence: fib ? 'fib(i) = fib(i−1) + fib(i−2),   fib(0) = 0, fib(1) = 1' : 'ways(i) = ways(i−1) + ways(i−2),   ways(0) = ways(1) = 1',
      rowLabels: [fib ? 'fib(i)' : 'ways(i)'],
      colLabels: range(n + 1).map(String),
      corner: 'i →',
      frames,
      answer: V(0, n),
      answerCell: [0, n],
      final: fib ? `fib(${n}) = ${V(0, n)} · Time O(n) · Space O(n), or O(1) keeping just the last two values` : `${V(0, n)} ways · Time O(n) · Space O(n), O(1) with two variables`,
    };
  }

  if (problem === 'coin') {
    const coins = [1, 2, 5];
    const A = 11;
    t = grid2(1, A + 1);
    const choice: number[] = Array(A + 1).fill(0);
    push(null, [], '', `Fewest coins from [${coins.join(', ')}] that make ${A}. dp[a] = fewest coins for amount a, built from smaller amounts.`);
    t[0][0] = 0;
    push([0, 0], [], 'dp[0] = 0', 'Base case: amount 0 needs 0 coins.');
    for (let a = 1; a <= A; a++) {
      const opts = coins.filter((c) => c <= a);
      const vals = opts.map((c) => V(0, a - c));
      const m = Math.min(...vals);
      t[0][a] = m + 1;
      choice[a] = opts[vals.indexOf(m)];
      push(
        [0, a],
        opts.map((c) => [0, a - c] as [number, number]),
        `dp[${a}] = 1 + min(${opts.map((c) => `dp[${a - c}]`).join(', ')}) = 1 + min(${vals.map(fmtCell).join(', ')}) = ${fmtCell(V(0, a))}`,
        `Amount ${a}: try each coin as the last one; the rest (${opts.map((c) => a - c).join(', ')}) is already solved. Best last coin: ${choice[a]}.`,
      );
    }
    const used: number[] = [];
    const trace: [number, number][] = [];
    let a = A;
    while (a > 0 && Number.isFinite(V(0, a))) {
      trace.push([0, a]);
      used.push(choice[a]);
      a -= choice[a];
    }
    trace.push([0, a]);
    used.sort((x, y) => y - x);
    const ans = Number.isFinite(V(0, A)) ? V(0, A) : -1;
    push(null, [], `answer = dp[${A}] = ${ans}`, `Walk back through the chosen coins: ${used.join(' + ')} = ${A}, so ${ans} coins.`, trace);
    return {
      title: `Coin change: coins [${coins.join(', ')}], amount ${A}`,
      recurrence: 'dp[a] = 1 + min over coins c ≤ a of dp[a − c],   dp[0] = 0',
      rowLabels: ['min coins'],
      colLabels: range(A + 1).map(String),
      corner: 'amount →',
      frames,
      answer: ans,
      answerCell: [0, A],
      final: `${ans} coins (${used.join(' + ')}) · Time O(amount × coins) · Space O(amount)`,
    };
  }

  if (problem === 'lcs' || problem === 'edit') {
    const lcs = problem === 'lcs';
    const A = lcs ? 'abcde' : 'horse';
    const B = lcs ? 'ace' : 'ros';
    const m = A.length;
    const n = B.length;
    t = grid2(m + 1, n + 1);
    push(null, [], '', lcs ? `dp[i][j] = length of the longest common subsequence of the first i letters of "${A}" and the first j of "${B}".` : `dp[i][j] = fewest edits (insert, delete, replace) to turn the first i letters of "${A}" into the first j of "${B}".`);
    for (let i = 0; i <= m; i++) t[i][0] = lcs ? 0 : i;
    for (let j = 0; j <= n; j++) t[0][j] = lcs ? 0 : j;
    push(null, [], lcs ? 'dp[i][0] = dp[0][j] = 0' : 'dp[i][0] = i,  dp[0][j] = j', lcs ? 'Base: an empty string shares nothing, so row 0 and column 0 are all 0.' : 'Base: turning i letters into "" takes i deletions; turning "" into j letters takes j insertions.');
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++) {
        const a = A[i - 1];
        const b = B[j - 1];
        const d = V(i - 1, j - 1);
        const u = V(i - 1, j);
        const l = V(i, j - 1);
        if (a === b) {
          t[i][j] = lcs ? d + 1 : d;
          push([i, j], [[i - 1, j - 1]], `'${a}' = '${b}' → dp[${i}][${j}] = dp[${i - 1}][${j - 1}]${lcs ? ' + 1' : ''} = ${V(i, j)}`, lcs ? `Letters match ('${a}'), so extend the LCS of both shorter prefixes by 1 (diagonal + 1).` : `Same letter '${a}': no edit needed, copy the diagonal.`);
        } else if (lcs) {
          t[i][j] = Math.max(u, l);
          push([i, j], [[i - 1, j], [i, j - 1]], `'${a}' ≠ '${b}' → dp[${i}][${j}] = max(dp[${i - 1}][${j}], dp[${i}][${j - 1}]) = max(${u}, ${l}) = ${V(i, j)}`, `Letters differ, so drop the last letter of one string or the other and keep the better result.`);
        } else {
          t[i][j] = 1 + Math.min(d, u, l);
          push([i, j], [[i - 1, j - 1], [i - 1, j], [i, j - 1]], `'${a}' ≠ '${b}' → 1 + min(replace ${d}, delete ${u}, insert ${l}) = ${V(i, j)}`, `Letters differ: pay 1 for the cheapest of replace (diagonal), delete (above) or insert (left).`);
        }
      }
    const trace: [number, number][] = [];
    const picks: string[] = [];
    let i = m;
    let j = n;
    if (lcs) {
      while (i > 0 && j > 0) {
        trace.push([i, j]);
        if (A[i - 1] === B[j - 1]) {
          picks.unshift(A[i - 1]);
          i--;
          j--;
        } else if (V(i - 1, j) >= V(i, j - 1)) i--;
        else j--;
      }
    } else {
      while (i > 0 || j > 0) {
        trace.push([i, j]);
        if (i > 0 && j > 0 && A[i - 1] === B[j - 1]) {
          i--;
          j--;
        } else if (i > 0 && j > 0 && V(i, j) === V(i - 1, j - 1) + 1) {
          picks.unshift(`replace ${A[i - 1]}→${B[j - 1]}`);
          i--;
          j--;
        } else if (i > 0 && V(i, j) === V(i - 1, j) + 1) {
          picks.unshift(`delete ${A[i - 1]}`);
          i--;
        } else {
          picks.unshift(`insert ${B[j - 1]}`);
          j--;
        }
      }
    }
    trace.push([i, j]);
    const ans = V(m, n);
    push(null, [], `answer = dp[${m}][${n}] = ${ans}`, lcs ? `Trace back from the corner: diagonal moves on matching letters spell "${picks.join('')}", so the LCS length is ${ans}.` : `Trace back from the corner to read the edits: ${picks.join(', ')}. Edit distance = ${ans}.`, trace);
    return {
      title: lcs ? `Longest common subsequence: "${A}" vs "${B}"` : `Edit distance: "${A}" → "${B}"`,
      recurrence: lcs ? 'dp[i][j] = dp[i−1][j−1] + 1 if A[i] = B[j], else max(dp[i−1][j], dp[i][j−1])' : 'dp[i][j] = dp[i−1][j−1] if A[i] = B[j], else 1 + min(replace ↖, delete ↑, insert ←)',
      rowLabels: ['∅', ...A],
      colLabels: ['∅', ...B],
      corner: lcs ? 'A \\ B' : 'from \\ to',
      frames,
      answer: ans,
      answerCell: [m, n],
      final: lcs ? `LCS = ${ans} ("${picks.join('')}") · Time O(m·n) · Space O(m·n), O(min(m,n)) for length only` : `Edit distance ${ans} (${picks.join(', ')}) · Time O(m·n) · Space O(m·n)`,
    };
  }

  if (problem === 'knapsack') {
    const w = [1, 3, 4, 5];
    const v = [1, 4, 5, 7];
    const W = 7;
    const n = w.length;
    t = grid2(n + 1, W + 1);
    push(null, [], '', `0/1 knapsack: dp[i][c] = best value using the first i items with capacity c. Each item is taken at most once.`);
    for (let c = 0; c <= W; c++) t[0][c] = 0;
    push(null, [], 'dp[0][c] = 0', 'Base: with no items the value is 0 for every capacity.');
    for (let i = 1; i <= n; i++)
      for (let c = 0; c <= W; c++) {
        const wi = w[i - 1];
        const vi = v[i - 1];
        const skip = V(i - 1, c);
        if (wi <= c) {
          const take = vi + V(i - 1, c - wi);
          t[i][c] = Math.max(skip, take);
          push([i, c], [[i - 1, c], [i - 1, c - wi]], `dp[${i}][${c}] = max(skip ${skip}, take ${vi} + dp[${i - 1}][${c - wi}] = ${take}) = ${V(i, c)}`, `Item #${i} (w${wi}, v${vi}) fits in capacity ${c}: ${take > skip ? 'taking it beats skipping it' : 'skipping it is at least as good'}.`);
        } else {
          t[i][c] = skip;
          push([i, c], [[i - 1, c]], `w${wi} > ${c} → dp[${i}][${c}] = dp[${i - 1}][${c}] = ${skip}`, `Item #${i} weighs ${wi}, too heavy for capacity ${c}: copy the value from the row above.`);
        }
      }
    const trace: [number, number][] = [];
    const items: number[] = [];
    let c = W;
    for (let i = n; i >= 1; i--) {
      trace.push([i, c]);
      if (V(i, c) !== V(i - 1, c)) {
        items.unshift(i);
        c -= w[i - 1];
      }
    }
    trace.push([0, c]);
    const ans = V(n, W);
    const desc = items.map((i) => `#${i} (w${w[i - 1]}, v${v[i - 1]})`).join(' + ');
    push(null, [], `answer = dp[${n}][${W}] = ${ans}`, `Trace back: wherever a value differs from the cell above, that item was taken: ${desc}.`, trace);
    return {
      title: `0/1 knapsack: weights [${w.join(', ')}], values [${v.join(', ')}], W = ${W}`,
      recurrence: 'dp[i][c] = max(dp[i−1][c], v_i + dp[i−1][c − w_i])  (second option only if w_i ≤ c)',
      rowLabels: ['no items', ...w.map((wi, i) => `#${i + 1} w${wi} v${v[i]}`)],
      colLabels: range(W + 1).map(String),
      corner: 'cap →',
      frames,
      answer: ans,
      answerCell: [n, W],
      final: `Best value ${ans} = ${desc} · Time O(n·W) · Space O(n·W), O(W) with one row`,
    };
  }

  if (problem === 'lis') {
    const a = [10, 9, 2, 5, 3, 7, 101, 18];
    const n = a.length;
    t = grid2(1, n);
    const prev: number[] = Array(n).fill(-1);
    push(null, [], '', 'dp[i] = length of the longest strictly increasing subsequence that ENDS at a[i]. The answer is the largest dp value.');
    for (let i = 0; i < n; i++) {
      const js = range(i).filter((j) => a[j] < a[i]);
      if (!js.length) {
        t[0][i] = 1;
        push([0, i], [], `nothing smaller before ${a[i]} → dp[${i}] = 1`, `${a[i]} has no smaller number before it, so the best run ending here is just [${a[i]}].`);
        continue;
      }
      const best = js.reduce((b, j) => (V(0, j) > V(0, b) ? j : b), js[0]);
      prev[i] = best;
      t[0][i] = V(0, best) + 1;
      push([0, i], js.map((j) => [0, j] as [number, number]), `dp[${i}] = 1 + max(${js.map((j) => `dp[${j}]`).join(', ')}) = 1 + ${V(0, best)} = ${V(0, i)}`, `${a[i]} can extend any earlier run ending in a smaller number (${js.map((j) => a[j]).join(', ')}); the longest one ends at ${a[best]}.`);
    }
    let end = 0;
    for (let i = 1; i < n; i++) if (V(0, i) > V(0, end)) end = i;
    const seq: number[] = [];
    const trace: [number, number][] = [];
    for (let k = end; k >= 0; k = prev[k]) {
      seq.unshift(a[k]);
      trace.unshift([0, k]);
    }
    const ans = V(0, end);
    push(null, [], `answer = max(dp) = ${ans}`, `The largest dp value is ${ans}; following the links back gives ${seq.join(', ')}.`, trace);
    return {
      title: `Longest increasing subsequence of [${a.join(', ')}]`,
      recurrence: 'dp[i] = 1 + max(dp[j] for j < i with a[j] < a[i]),  or 1 if there is none',
      rowLabels: ['dp[i]'],
      colLabels: a.map(String),
      corner: 'a[i] →',
      frames,
      answer: ans,
      answerCell: [0, end],
      final: `LIS length ${ans} (e.g. ${seq.join(', ')}) · Time O(n²) · Space O(n) · O(n log n) with binary search`,
    };
  }

  // grid-paths
  const R = 3;
  const C = 7;
  t = grid2(R, C);
  push(null, [], '', `Count paths from the top-left to the bottom-right of a ${R}×${C} grid moving only right or down.`);
  for (let c = 0; c < C; c++) t[0][c] = 1;
  for (let r = 0; r < R; r++) t[r][0] = 1;
  push(null, [], 'dp[0][j] = dp[i][0] = 1', 'Base: there is exactly one way along the top row (all right) and down the left column (all down).');
  for (let r = 1; r < R; r++)
    for (let c = 1; c < C; c++) {
      t[r][c] = V(r - 1, c) + V(r, c - 1);
      push([r, c], [[r - 1, c], [r, c - 1]], `dp[${r}][${c}] = dp[${r - 1}][${c}] + dp[${r}][${c - 1}] = ${V(r - 1, c)} + ${V(r, c - 1)} = ${V(r, c)}`, 'Every path into this cell arrives from above or from the left, so add those two counts.');
    }
  const ans = V(R - 1, C - 1);
  push(null, [], `answer = dp[${R - 1}][${C - 1}] = ${ans}`, `${ans} paths. (Check: choose which ${R - 1} of the ${R + C - 2} moves go down, C(${R + C - 2},${R - 1}) = ${ans}.)`, [[R - 1, C - 1]]);
  return {
    title: `Unique grid paths, ${R} × ${C}`,
    recurrence: 'dp[i][j] = dp[i−1][j] + dp[i][j−1],   first row and first column = 1',
    rowLabels: range(R).map((r) => `row ${r}`),
    colLabels: range(C).map(String),
    corner: 'col →',
    frames,
    answer: ans,
    answerCell: [R - 1, C - 1],
    final: `${ans} paths · Time O(m·n) · Space O(m·n), O(n) with one row`,
  };
}

const DP_PROBLEMS: [DPProblem, string][] = [
  ['fib', 'Fibonacci'],
  ['climb', 'Climbing stairs'],
  ['coin', 'Coin change'],
  ['lcs', 'LCS'],
  ['knapsack', 'Knapsack'],
  ['edit', 'Edit distance'],
  ['lis', 'LIS'],
  ['grid-paths', 'Grid paths'],
];

export function DPTable({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const sceneKey = JSON.stringify(scene ?? {});
  const initP = (): DPProblem => {
    const p = str(scene.problem, 'fib') as DPProblem;
    return DP_PROBLEMS.some(([k]) => k === p) ? p : 'fib';
  };
  const [problem, setProblem] = useState<DPProblem>(initP);
  useEffect(() => setProblem(initP()), [sceneKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [problem]); // eslint-disable-line react-hooks/exhaustive-deps
  const sceneN = typeof scene.n === 'number' && problem === initP() ? (scene.n as number) : undefined;
  const run = useMemo(() => dpTrace(problem, sceneN), [problem, sceneN]);
  const STEP = 0.75;
  const idx = Math.min(run.frames.length - 1, Math.floor(clock.t / STEP));
  const f = run.frames[idx];
  const last = idx === run.frames.length - 1;

  const rows = run.rowLabels.length;
  const cols = run.colLabels.length;
  const x0 = 116;
  const y0 = 64;
  const cw = Math.min(64, (780 - x0) / cols);
  const ch = Math.min(34, (300 - y0 - 24) / rows);
  const cx = (c: number) => x0 + c * cw;
  const cy = (r: number) => y0 + 24 + r * ch;
  const center = ([r, c]: [number, number]): [number, number] => [cx(c) + cw / 2, cy(r) + ch / 2];
  const isTrace = (r: number, c: number) => f.trace.some(([a, b]) => a === r && b === c);
  const isDep = (r: number, c: number) => f.deps.some(([a, b]) => a === r && b === c);
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 380" role="img" aria-label={`Dynamic programming table: ${run.title}`}>
        <Arrowheads />
        <text x={20} y={20} fontSize={12} fill="var(--ink-3)">
          {run.title} · step {idx + 1}/{run.frames.length}
        </text>
        <text x={20} y={38} fontSize={12} fontWeight={700} fill="var(--ctrl)">
          {run.recurrence}
        </text>
        <text x={20} y={56} fontSize={12.5} fontWeight={700} fill="var(--accent)">
          {f.formula}
        </text>
        <text x={20} y={y0 + 17} fontSize={10.5} fill="var(--ink-3)">
          {run.corner}
        </text>
        {run.colLabels.map((l, c) => (
          <text key={'c' + c} x={cx(c) + cw / 2} y={y0 + 17} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="var(--ink-2)">
            {l}
          </text>
        ))}
        {run.rowLabels.map((l, r) => (
          <text key={'r' + r} x={x0 - 8} y={cy(r) + ch / 2 + 4} textAnchor="end" fontSize={11} fontWeight={700} fill="var(--ink-2)">
            {l}
          </text>
        ))}
        {f.cells.map((row, r) =>
          row.map((v, c) => {
            const cur = f.cur && f.cur[0] === r && f.cur[1] === c;
            const ans = last && run.answerCell[0] === r && run.answerCell[1] === c;
            const tone = cur ? 'accent' : ans ? 'ok' : isTrace(r, c) ? 'res' : isDep(r, c) ? 'ctrl' : null;
            return (
              <g key={r + '-' + c}>
                <rect x={cx(c) + 1.5} y={cy(r) + 1.5} width={cw - 3} height={ch - 3} rx={4} fill={tone ? `var(--${tone}-soft)` : v === null ? 'var(--surface)' : 'var(--surface-2)'} stroke={tone ? `var(--${tone})` : 'var(--border)'} strokeWidth={tone ? 2.2 : 1} />
                <text x={cx(c) + cw / 2} y={cy(r) + ch / 2 + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={tone ? `var(--${tone})` : 'var(--ink)'}>
                  {fmtCell(v)}
                </text>
              </g>
            );
          }),
        )}
        {f.cur &&
          f.deps.map((d, i) => {
            const [x1, y1] = center(d);
            const [x2, y2] = center(f.cur!);
            if (d[0] === f.cur![0]) {
              // same row: arc above the cells
              const top = cy(d[0]) + 4;
              const lift = Math.min(30, 10 + Math.abs(x2 - x1) / 8);
              return <path key={i} d={`M${x1} ${top} Q${(x1 + x2) / 2} ${top - lift} ${x2} ${top}`} fill="none" stroke="var(--ctrl)" strokeWidth={2} markerEnd="url(#dsab-arrow-ctrl)" />;
            }
            const [ex, ey] = clipEnd(x1, y1, x2, y2, cw / 2 - 2, ch / 2 - 2);
            const [sx, sy] = clipEnd(x2, y2, x1, y1, cw / 2 - 6, ch / 2 - 6);
            return <line key={i} x1={sx} y1={sy} x2={ex} y2={ey} stroke="var(--ctrl)" strokeWidth={2} markerEnd="url(#dsab-arrow-ctrl)" />;
          })}
        <NoteBar y={316} note={f.note} final={last ? run.final : null} />
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {DP_PROBLEMS.map(([k, label]) => (
            <button key={k} className={'btn' + (k === problem ? ' primary' : '')} onClick={() => setProblem(k)}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ RecursionTree ══════════════════════ */
export type RecProblem = 'fib' | 'subsets' | 'permutations' | 'nqueens';
export interface RNode {
  id: number;
  parent: number | null;
  label: string;
  edge: string;
  kind: 'call' | 'hit' | 'pruned' | 'solution' | 'base';
}
export interface RFrame {
  shown: number;
  cur: number | null;
  stack: number[];
  ret: Record<number, string>;
  results: string[];
  calls: number;
  board: number[];
  tryCell: [number, number] | null;
  note: string;
}
export interface RRun {
  nodes: RNode[];
  frames: RFrame[];
  results: string[];
  calls: number;
  hits: number;
  final: string;
}

export function recursionTrace(problem: RecProblem, nIn?: number, memo = false): RRun {
  const nodes: RNode[] = [];
  const frames: RFrame[] = [];
  const stack: number[] = [];
  const ret: Record<number, string> = {};
  const results: string[] = [];
  const board: number[] = [];
  let calls = 0;
  let hits = 0;
  const add = (parent: number | null, label: string, edge: string, kind: RNode['kind']) => {
    const id = nodes.length;
    nodes.push({ id, parent, label, edge, kind });
    return id;
  };
  const snap = (cur: number | null, note: string, tryCell: [number, number] | null = null) =>
    frames.push({ shown: nodes.length, cur, stack: [...stack], ret: { ...ret }, results: [...results], calls, board: [...board], tryCell, note });
  let final = '';

  if (problem === 'fib') {
    const n = Math.max(0, Math.min(7, Math.round(nIn ?? 5)));
    const cache = new Map<number, number>();
    const f = (k: number, parent: number | null): number => {
      calls++;
      if (memo && cache.has(k)) {
        const v = cache.get(k)!;
        hits++;
        const id = add(parent, `f(${k})`, '', 'hit');
        stack.push(id);
        ret[id] = String(v);
        snap(id, `f(${k}) is already in the cache: return ${v} immediately, the whole subtree is skipped (cache hit).`);
        stack.pop();
        return v;
      }
      if (k < 2) {
        const id = add(parent, `f(${k})`, '', 'base');
        stack.push(id);
        ret[id] = String(k);
        snap(id, `f(${k}) is a base case: return ${k} without recursing.`);
        stack.pop();
        return k;
      }
      const id = add(parent, `f(${k})`, '', 'call');
      stack.push(id);
      snap(id, `Call f(${k}): it needs f(${k - 1}) + f(${k - 2}), so recurse into f(${k - 1}) first.`);
      const a = f(k - 1, id);
      const b = f(k - 2, id);
      const v = a + b;
      if (memo) cache.set(k, v);
      ret[id] = String(v);
      snap(id, `f(${k}) = f(${k - 1}) + f(${k - 2}) = ${a} + ${b} = ${v}${memo ? ', stored in the cache' : ''}. Return to the caller.`);
      stack.pop();
      return v;
    };
    const v = f(n, null);
    results.push(`f(${n}) = ${v}`);
    snap(null, memo ? `Done: f(${n}) = ${v} with only ${calls} calls; ${hits} repeated subtrees were answered from the cache.` : `Done: f(${n}) = ${v}, but it took ${calls} calls because the same subproblems were solved again and again.`);
    final = memo ? `f(${n}) = ${v} · ${calls} calls (${hits} cache hits) · Time O(n) · Space O(n)` : `f(${n}) = ${v} · ${calls} calls · Time O(2^n) · Space O(n) call stack`;
  } else if (problem === 'subsets') {
    const n = Math.max(1, Math.min(4, Math.round(nIn ?? 3)));
    const arr = range(n).map((i) => i + 1);
    const go = (i: number, cur: number[], parent: number | null, edge: string) => {
      calls++;
      const label = `{${cur.join(',')}}`;
      if (i === n) {
        const id = add(parent, label, edge, 'solution');
        stack.push(id);
        results.push(label);
        snap(id, `All ${n} numbers decided: record subset ${label} (#${results.length}).`);
        stack.pop();
        return;
      }
      const id = add(parent, label, edge, 'call');
      stack.push(id);
      snap(id, `${parent === null ? 'Start with nothing chosen. ' : ''}At ${label}: decide about ${arr[i]}, first include it (+${arr[i]}), then exclude it (−${arr[i]}).`);
      go(i + 1, [...cur, arr[i]], id, `+${arr[i]}`);
      go(i + 1, cur, id, `−${arr[i]}`);
      stack.pop();
    };
    go(0, [], null, '');
    snap(null, `Every leaf is one subset: 2 choices for each of ${n} numbers gives 2^${n} = ${results.length} subsets.`);
    final = `${results.length} subsets · ${calls} calls · Time O(n·2^n) · Space O(n) recursion depth`;
  } else if (problem === 'permutations') {
    const n = Math.max(1, Math.min(4, Math.round(nIn ?? 3)));
    const arr = range(n).map((i) => i + 1);
    const go = (path: number[], parent: number | null, edge: string) => {
      calls++;
      const label = path.length ? path.join('') : '[ ]';
      if (path.length === n) {
        const id = add(parent, label, edge, 'solution');
        stack.push(id);
        results.push(`[${path.join(',')}]`);
        snap(id, `Choose ${path[path.length - 1]}: the path [${path.join(',')}] is full, so record it as permutation #${results.length}.`);
        stack.pop();
        return;
      }
      const id = add(parent, label, edge, 'call');
      stack.push(id);
      snap(id, path.length ? `Choose ${path[path.length - 1]}: path is now [${path.join(',')}]. Explore each unused number next.` : 'Start with an empty path. Choose any number first, explore, then un-choose it.');
      for (const x of arr) {
        if (path.includes(x)) continue;
        go([...path, x], id, `+${x}`);
        snap(id, `Un-choose ${x}: the path goes back to [${path.join(',')}], so the next option can be tried.`);
      }
      stack.pop();
    };
    go([], null, '');
    snap(null, `Done: ${results.length} permutations (${n}! = ${results.length}). Choose → explore → un-choose is the backtracking pattern.`);
    final = `${results.length} permutations · ${calls} calls · Time O(n·n!) · Space O(n)`;
  } else {
    const n = Math.max(1, Math.min(4, Math.round(nIn ?? 4)));
    const safe = (r: number, c: number) => board.every((bc, br) => bc !== c && Math.abs(bc - c) !== r - br);
    calls++;
    const root = add(null, '∅', '', 'call');
    stack.push(root);
    snap(root, `Place one queen per row, starting at row 0. Any square attacked by an earlier queen is pruned ✕ immediately.`);
    const go = (r: number, parent: number) => {
      for (let c = 0; c < n; c++) {
        if (!safe(r, c)) {
          const id = add(parent, '✕', `c${c}`, 'pruned');
          snap(id, `Row ${r}, column ${c} is attacked by an earlier queen (same column or diagonal): prune ✕, no recursion.`, [r, c]);
          continue;
        }
        calls++;
        const isSol = r === n - 1;
        const id = add(parent, `c${c}`, '', isSol ? 'solution' : 'call');
        stack.push(id);
        board.push(c);
        if (isSol) {
          results.push(`[${board.join(',')}]`);
          snap(id, `Queen at row ${r}, column ${c}: all ${n} queens are placed, so record solution #${results.length} = [${board.join(',')}] (column per row).`);
        } else {
          snap(id, `Place a queen at row ${r}, column ${c}: it is safe, so move on to row ${r + 1}.`);
          go(r + 1, id);
        }
        board.pop();
        stack.pop();
        snap(parent, `Remove the queen from row ${r}, column ${c} (backtrack) and try the next column.`);
      }
    };
    go(0, root);
    stack.pop();
    snap(null, `Search finished: ${results.length} solution${results.length === 1 ? '' : 's'} for ${n} queens. Pruning skipped every branch marked ✕.`);
    final = `${results.length} solutions · ${calls} calls · Time O(n!) worst case · Space O(n)`;
  }
  return { nodes, frames, results, calls, hits, final };
}

const REC_PROBLEMS: [RecProblem, string, number, number, number][] = [
  // key, label, default n, min n, max n
  ['fib', 'Fibonacci', 5, 1, 7],
  ['subsets', 'Subsets', 3, 1, 4],
  ['permutations', 'Permutations', 3, 1, 4],
  ['nqueens', 'N-Queens', 4, 1, 4],
];

export function RecursionTree({ scene }: { scene: CustomScene }) {
  const clock = useClock();
  const sceneKey = JSON.stringify(scene ?? {});
  const initP = (): RecProblem => {
    const p = str(scene.problem, 'fib') as RecProblem;
    return REC_PROBLEMS.some(([k]) => k === p) ? p : 'fib';
  };
  const meta = (p: RecProblem) => REC_PROBLEMS.find(([k]) => k === p)!;
  const initN = (p: RecProblem) => Math.max(meta(p)[3], Math.min(meta(p)[4], num(scene.n, meta(p)[2])));
  const [problem, setProblem] = useState<RecProblem>(initP);
  const [n, setN] = useState(() => initN(initP()));
  const [memo, setMemo] = useState(bool(scene.memo, false));
  useEffect(() => {
    const p = initP();
    setProblem(p);
    setN(initN(p));
    setMemo(bool(scene.memo, false));
  }, [sceneKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clock.restart(), [problem, n, memo]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = useMemo(() => recursionTrace(problem, n, memo), [problem, n, memo]);
  const STEP = problem === 'nqueens' ? 0.4 : problem === 'permutations' ? 0.55 : 0.7;
  const idx = Math.min(run.frames.length - 1, Math.floor(clock.t / STEP));
  const f = run.frames[idx];
  const last = idx === run.frames.length - 1;
  const { pos, maxDepth } = useMemo(() => leafLayout(run.nodes, (id) => (run.nodes[id].kind === 'pruned' ? 0.55 : 1)), [run]);
  const dy = Math.min(54, 180 / Math.max(1, maxDepth));
  const X = (x: number) => 40 + x * 720;
  const Y = (d: number) => 46 + d * dy;
  const onStack = new Set(f.stack);
  const leaves = run.nodes.filter((nd) => !run.nodes.some((c) => c.parent === nd.id)).length;
  const slot = 720 / Math.max(1, leaves);
  const KTONE: Record<RNode['kind'], string> = { call: 'req', hit: 'data', pruned: 'bad', solution: 'ok', base: 'ctrl' };
  const queens = problem === 'nqueens';
  const bc = 80 / n;
  return (
    <div>
      <svg className="svgwrap" viewBox="0 0 800 400" role="img" aria-label={`Recursion tree: ${problem}`}>
        <text x={20} y={22} fontSize={12} fill="var(--ink-3)">
          {meta(problem)[1]} (n = {n}){problem === 'fib' ? (memo ? ' · with memo' : ' · no memo') : ''} · step {idx + 1}/{run.frames.length}
        </text>
        <text x={780} y={22} textAnchor="end" fontSize={12.5} fontWeight={700} fill="var(--accent)">
          calls: {f.calls}
        </text>
        {run.nodes.slice(0, f.shown).map((nd) => {
          if (nd.parent === null) return null;
          const p = pos[nd.parent];
          const me = pos[nd.id];
          const hot = onStack.has(nd.id) || f.cur === nd.id;
          return (
            <g key={'e' + nd.id}>
              <line x1={X(p.x)} y1={Y(p.depth)} x2={X(me.x)} y2={Y(me.depth)} stroke={hot ? 'var(--req)' : 'var(--border-strong)'} strokeWidth={hot ? 2.6 : 1.3} strokeDasharray={nd.kind === 'pruned' ? '3 3' : undefined} />
              {nd.edge && nd.kind !== 'pruned' && problem === 'subsets' && (
                <text x={(X(p.x) + X(me.x)) / 2 + (me.x < p.x ? -12 : 12)} y={(Y(p.depth) + Y(me.depth)) / 2} textAnchor="middle" fontSize={10} fontWeight={700} fill={nd.edge.startsWith('+') ? 'var(--ok)' : 'var(--ink-3)'}>
                  {nd.edge}
                </text>
              )}
            </g>
          );
        })}
        {run.nodes.slice(0, f.shown).map((nd) => {
          const { x, depth } = pos[nd.id];
          const isCur = f.cur === nd.id;
          if (nd.kind === 'pruned')
            return (
              <text key={'n' + nd.id} x={X(x)} y={Y(depth) + 5} textAnchor="middle" fontSize={isCur ? 16 : 13} fontWeight={700} fill="var(--bad)">
                ✕
              </text>
            );
          const tone = isCur ? 'accent' : onStack.has(nd.id) ? 'req' : KTONE[nd.kind];
          const active = isCur || onStack.has(nd.id) || nd.kind !== 'call';
          const fs = slot < 30 ? 9.5 : 11;
          const w = Math.min(Math.max(18, slot - 4), nd.label.length * (fs * 0.62) + 12);
          return (
            <g key={'n' + nd.id}>
              <rect x={X(x) - w / 2} y={Y(depth) - 11} width={w} height={22} rx={6} fill={active ? `var(--${tone}-soft)` : 'var(--surface-2)'} stroke={active ? `var(--${tone})` : 'var(--border-strong)'} strokeWidth={isCur ? 2.6 : 1.3} />
              <text x={X(x)} y={Y(depth) + 4} textAnchor="middle" fontSize={fs} fontWeight={700} fill={active ? `var(--${tone})` : 'var(--ink-2)'}>
                {nd.label}
              </text>
              {problem === 'fib' && f.ret[nd.id] !== undefined && (
                <text x={X(x)} y={Y(depth) + 22} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={nd.kind === 'hit' ? 'var(--data)' : 'var(--ink-3)'}>
                  {nd.kind === 'hit' ? `hit=${f.ret[nd.id]}` : `=${f.ret[nd.id]}`}
                </text>
              )}
            </g>
          );
        })}
        <Chips x={20} y={252} label="Call stack" items={f.stack.map((id) => run.nodes[id].label)} tone="req" maxW={queens ? 640 : undefined} />
        <Chips x={20} y={284} label={problem === 'fib' ? 'Result' : 'Results'} items={f.results} tone="ok" maxW={queens ? 640 : undefined} />
        <text x={20} y={328} fontSize={10.5} fill="var(--ink-3)">
          {problem === 'fib' ? 'blue = on the call stack · purple = base case · teal = cache hit · "=v" = returned value' : problem === 'nqueens' ? 'node = column chosen for the next row · ✕ = pruned (attacked square) · green = solution' : 'blue = on the call stack · green = a finished result (leaf)'}
        </text>
        {queens && (
          <g transform="translate(690,244)">
            {range(n).map((r) =>
              range(n).map((c) => {
                const q = f.board[r] === c;
                const tr = f.tryCell && f.tryCell[0] === r && f.tryCell[1] === c;
                return (
                  <g key={r + '-' + c}>
                    <rect x={c * bc} y={r * bc} width={bc} height={bc} fill={tr ? 'var(--bad-soft)' : (r + c) % 2 ? 'var(--surface-2)' : 'var(--surface)'} stroke="var(--border)" />
                    {q && (
                      <text x={c * bc + bc / 2} y={r * bc + bc / 2 + 5} textAnchor="middle" fontSize={14} fill="var(--accent)" fontWeight={700}>
                        ♛
                      </text>
                    )}
                    {tr && (
                      <text x={c * bc + bc / 2} y={r * bc + bc / 2 + 5} textAnchor="middle" fontSize={13} fill="var(--bad)" fontWeight={700}>
                        ✕
                      </text>
                    )}
                  </g>
                );
              }),
            )}
          </g>
        )}
        <NoteBar y={338} note={f.note} final={last ? run.final : null} />
      </svg>
      <div className="widget" style={{ paddingTop: 0 }}>
        <div className="widget-row">
          {REC_PROBLEMS.map(([k, label]) => (
            <button
              key={k}
              className={'btn' + (k === problem ? ' primary' : '')}
              onClick={() => {
                setProblem(k);
                setN(meta(k)[2]);
              }}
            >
              {label}
            </button>
          ))}
          {meta(problem)[3] !== meta(problem)[4] && (
            <label className="slider" style={{ maxWidth: 200 }}>
              n = {n}
              <input type="range" min={meta(problem)[3]} max={meta(problem)[4]} value={n} onChange={(e) => setN(+e.target.value)} />
            </label>
          )}
          {problem === 'fib' && (
            <label className="toggle">
              <input type="checkbox" checked={memo} onChange={(e) => setMemo(e.target.checked)} /> Memoize (cache results)
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
