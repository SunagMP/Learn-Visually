import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { lessonById, sp } from '../content';

/** Clues you can spot in a problem statement. */
const CLUES: { id: string; text: string; group: string }[] = [
  { id: 'sorted', text: 'The input is sorted (or sorting it is cheap)', group: 'Input' },
  { id: 'contiguous', text: 'A contiguous subarray or substring', group: 'Input' },
  { id: 'linked', text: 'A linked list', group: 'Input' },
  { id: 'tree', text: 'A binary tree / BST', group: 'Input' },
  { id: 'graph', text: 'A graph, network or relationships between items', group: 'Input' },
  { id: 'grid', text: 'A 2D grid of cells (islands, rooms, oranges)', group: 'Input' },
  { id: 'intervals', text: 'Intervals, meetings, overlapping ranges', group: 'Input' },
  { id: 'words', text: 'Many words / dictionary with shared prefixes', group: 'Input' },
  { id: 'two-strings', text: 'Two strings or sequences to compare/align', group: 'Input' },
  { id: 'pair', text: 'Find a pair / triplet matching a target', group: 'Question asks for' },
  { id: 'window-k', text: 'Something about every window of size k', group: 'Question asks for' },
  { id: 'longest-shortest', text: 'Longest / shortest / minimum length satisfying a condition', group: 'Question asks for' },
  { id: 'range-sum', text: 'Many range sums, or “subarray sum equals K”', group: 'Question asks for' },
  { id: 'max-sum', text: 'Maximum sum / product of a subarray', group: 'Question asks for' },
  { id: 'count-freq', text: 'Counting occurrences, anagrams, duplicates, majority', group: 'Question asks for' },
  { id: 'lookup', text: 'Fast “have I seen this before?” checks', group: 'Question asks for' },
  { id: 'cycle', text: 'Detect a cycle, find the middle or k-th from the end', group: 'Question asks for' },
  { id: 'reverse', text: 'Reverse a list or part of it', group: 'Question asks for' },
  { id: 'next-greater', text: 'Next greater/smaller element, spans, histogram area', group: 'Question asks for' },
  { id: 'brackets', text: 'Matching brackets, nested structure, evaluate expression', group: 'Question asks for' },
  { id: 'min-max-answer', text: '“Minimise the maximum” / smallest X that still works', group: 'Question asks for' },
  { id: 'topk', text: 'Top K, K-th largest/smallest, K closest, most frequent', group: 'Question asks for' },
  { id: 'median', text: 'A running median / balance two halves', group: 'Question asks for' },
  { id: 'all-combos', text: 'Generate ALL subsets / permutations / combinations / boards', group: 'Question asks for' },
  { id: 'levels', text: 'Level by level / nearest / minimum steps (in a tree)', group: 'Question asks for' },
  { id: 'paths', text: 'Depth, paths, subtree answers in a tree', group: 'Question asks for' },
  { id: 'shortest-unweighted', text: 'Shortest path with equal-cost steps', group: 'Question asks for' },
  { id: 'weighted', text: 'Shortest / cheapest path with weights', group: 'Question asks for' },
  { id: 'dependencies', text: 'Ordering with prerequisites / dependencies', group: 'Question asks for' },
  { id: 'connectivity', text: 'Group items into connected components / merge sets', group: 'Question asks for' },
  { id: 'count-ways', text: 'Count ways / min-max cost with a choice at every step', group: 'Question asks for' },
  { id: 'local-choice', text: 'A locally best choice seems to work (jump, gas, schedule)', group: 'Question asks for' },
  { id: 'in-place', text: 'Must be in place / O(1) extra space', group: 'Constraints' },
  { id: 'bits', text: 'XOR, single number, powers of two, bitmasks', group: 'Constraints' },
];

/** Patterns, the clues that point to them (weight 1–3) and their lesson. */
const PATTERNS: { name: string; lesson: string; why: string; complexity: string; clues: Record<string, number> }[] = [
  { name: 'Two pointers', lesson: 'ds-two-pointers', complexity: 'O(n) time, O(1) space', why: 'Sorted order lets you move one end inward and discard many pairs at once.', clues: { sorted: 2, pair: 3, 'in-place': 2 } },
  { name: 'Sliding window (fixed size)', lesson: 'ds-sliding-window-fixed', complexity: 'O(n)', why: 'Slide a size-k window: add the new right element, drop the old left one.', clues: { contiguous: 2, 'window-k': 3 } },
  { name: 'Sliding window (variable size)', lesson: 'ds-sliding-window-variable', complexity: 'O(n)', why: 'Grow the window until it breaks the rule, then shrink from the left.', clues: { contiguous: 2, 'longest-shortest': 3 } },
  { name: 'Prefix sums (+ hashmap)', lesson: 'ds-prefix-sums', complexity: 'O(n) build, O(1) query', why: 'sum(i..j) = prefix[j+1] − prefix[i]; count earlier prefixes to find sums equal to K.', clues: { 'range-sum': 3, contiguous: 1 } },
  { name: 'Kadane’s algorithm', lesson: 'ds-kadane', complexity: 'O(n), O(1)', why: 'At each element, either extend the current subarray or restart.', clues: { 'max-sum': 3, contiguous: 1 } },
  { name: 'Hash map complement lookup', lesson: 'ds-complement-lookup', complexity: 'O(n) time, O(n) space', why: 'Store what you have seen; look up target − x in O(1).', clues: { pair: 2, lookup: 3 } },
  { name: 'Frequency counting', lesson: 'ds-frequency-counting', complexity: 'O(n)', why: 'Count with a hashmap / 26-array, then compare or pick from the counts.', clues: { 'count-freq': 3, lookup: 1 } },
  { name: 'Fast & slow pointers', lesson: 'ds-fast-slow-pointers', complexity: 'O(n), O(1)', why: 'A pointer moving 2× catches the 1× pointer inside a cycle, or reaches the end when the slow one is at the middle.', clues: { linked: 1, cycle: 3 } },
  { name: 'In-place list reversal', lesson: 'ds-in-place-reversal', complexity: 'O(n), O(1)', why: 'Flip next pointers with prev/curr/next.', clues: { linked: 2, reverse: 3, 'in-place': 1 } },
  { name: 'Monotonic stack', lesson: 'ds-monotonic-stack', complexity: 'O(n)', why: 'Keep a stack in sorted order; each pop answers “next greater” for that element.', clues: { 'next-greater': 3 } },
  { name: 'Stack', lesson: 'ds-stack-problems', complexity: 'O(n)', why: 'Last-in-first-out matches nesting: push opens, pop on close.', clues: { brackets: 3 } },
  { name: 'Binary search', lesson: 'ds-binary-search', complexity: 'O(log n)', why: 'Halve a sorted search space each step.', clues: { sorted: 3 } },
  { name: 'Binary search on the answer', lesson: 'ds-binary-search-on-answer', complexity: 'O(n log range)', why: 'If “X works” is monotonic, binary-search the smallest X that works.', clues: { 'min-max-answer': 3 } },
  { name: 'Heap / top-K', lesson: 'ds-top-k', complexity: 'O(n log k)', why: 'A size-k heap keeps the best k seen so far.', clues: { topk: 3 } },
  { name: 'Two heaps', lesson: 'ds-two-heaps', complexity: 'O(log n) per insert', why: 'A max-heap for the low half and a min-heap for the high half give the median instantly.', clues: { median: 3 } },
  { name: 'Merge intervals', lesson: 'ds-merge-intervals', complexity: 'O(n log n)', why: 'Sort by start, then merge or count overlaps in one sweep.', clues: { intervals: 3 } },
  { name: 'Greedy', lesson: 'ds-greedy', complexity: 'often O(n log n)', why: 'Make the locally best choice when you can prove it never hurts (exchange argument).', clues: { 'local-choice': 3, intervals: 1 } },
  { name: 'Backtracking', lesson: 'ds-backtracking-pruning', complexity: 'exponential (prune!)', why: 'Choose → explore → un-choose over a decision tree.', clues: { 'all-combos': 3 } },
  { name: 'Tree DFS', lesson: 'ds-tree-dfs', complexity: 'O(n), O(h) stack', why: 'Solve children recursively and combine their answers.', clues: { tree: 2, paths: 3 } },
  { name: 'Tree BFS', lesson: 'ds-tree-bfs', complexity: 'O(n), O(width)', why: 'A queue processes the tree one level at a time.', clues: { tree: 1, levels: 3 } },
  { name: 'Graph BFS / DFS', lesson: 'ds-graph-bfs-dfs', complexity: 'O(V + E)', why: 'Explore neighbours with a visited set; BFS gives shortest unweighted paths.', clues: { graph: 2, 'shortest-unweighted': 2, connectivity: 1 } },
  { name: 'Grid BFS / flood fill', lesson: 'ds-grid-problems', complexity: 'O(rows × cols)', why: 'Each cell is a node with 4 neighbours.', clues: { grid: 3, 'shortest-unweighted': 1 } },
  { name: 'Topological sort', lesson: 'ds-topological-sort', complexity: 'O(V + E)', why: 'Repeatedly take nodes with no remaining prerequisites (Kahn).', clues: { dependencies: 3, graph: 1 } },
  { name: 'Union-Find (DSU)', lesson: 'ds-union-find', complexity: '≈ O(1) per op', why: 'Merge sets and ask “same group?” almost instantly.', clues: { connectivity: 3, graph: 1 } },
  { name: 'Dijkstra', lesson: 'ds-shortest-paths-mst', complexity: 'O(E log V)', why: 'Always expand the closest unvisited node using a min-heap.', clues: { weighted: 3, graph: 1 } },
  { name: 'Dynamic programming', lesson: 'ds-dp-intro', complexity: 'states × transitions', why: 'Overlapping subproblems: store answers to smaller versions and build up.', clues: { 'count-ways': 3, 'two-strings': 1, 'max-sum': 1 } },
  { name: 'DP on two strings', lesson: 'ds-dp-strings', complexity: 'O(n × m)', why: 'A 2D table where cell (i, j) answers the prefixes of both strings.', clues: { 'two-strings': 3 } },
  { name: 'Trie', lesson: 'ds-trie-problems', complexity: 'O(word length)', why: 'Share prefixes in a tree of characters.', clues: { words: 3 } },
  { name: 'Bit manipulation', lesson: 'ds-bit-manipulation', complexity: 'O(n) or O(1)', why: 'XOR cancels pairs; masks encode subsets.', clues: { bits: 3 } },
];

const EXAMPLES: { name: string; clues: string[] }[] = [
  { name: 'Longest Substring Without Repeating Characters', clues: ['contiguous', 'longest-shortest'] },
  { name: 'Two Sum II (sorted input)', clues: ['sorted', 'pair'] },
  { name: 'Subarray Sum Equals K', clues: ['contiguous', 'range-sum'] },
  { name: 'Kth Largest Element in an Array', clues: ['topk'] },
  { name: 'Daily Temperatures', clues: ['next-greater'] },
  { name: 'Linked List Cycle II', clues: ['linked', 'cycle'] },
  { name: 'Koko Eating Bananas', clues: ['min-max-answer'] },
  { name: 'Merge Intervals', clues: ['intervals'] },
  { name: 'Subsets', clues: ['all-combos'] },
  { name: 'Number of Islands', clues: ['grid', 'graph', 'connectivity'] },
  { name: 'Course Schedule', clues: ['graph', 'dependencies'] },
  { name: 'Coin Change', clues: ['count-ways'] },
  { name: 'Edit Distance', clues: ['two-strings'] },
];

export function PatternFinder() {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [example, setExample] = useState<string | null>(null);
  const toggle = (id: string) => {
    setExample(null);
    setPicked((p) => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };
  const ranked = useMemo(() => {
    if (!picked.size) return [];
    return PATTERNS.map((p) => {
      const hits = Object.entries(p.clues).filter(([c]) => picked.has(c));
      return { p, score: hits.reduce((a, [, w]) => a + w, 0), hits: hits.map(([c]) => c) };
    })
      .filter((x) => x.score >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [picked]);
  const groups = [...new Set(CLUES.map((c) => c.group))];
  const max = ranked[0]?.score ?? 1;

  return (
    <div className="card widget">
      <p style={{ marginTop: 0 }}>
        Read the problem, then tick every clue you see. The finder ranks the patterns that fit, explains <b>why</b>, and links to the lesson with the Python + C++
        template. Or load a classic problem:
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {EXAMPLES.map((e) => (
          <button
            key={e.name}
            className={'chip' + (example === e.name ? ' t-ctrl' : '')}
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setExample(e.name);
              setPicked(new Set(e.clues));
            }}
          >
            {e.name}
          </button>
        ))}
        {picked.size > 0 && (
          <button
            className="chip t-bad"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setPicked(new Set());
              setExample(null);
            }}
          >
            ✕ clear
          </button>
        )}
      </div>
      <div className="pf-grid">
        <div>
          {groups.map((g) => (
            <div key={g} style={{ marginBottom: 10 }}>
              <div className="section-title">{g}</div>
              {CLUES.filter((c) => c.group === g).map((c) => (
                <label key={c.id} className="pf-clue">
                  <input type="checkbox" checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
                  <span>{c.text}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
        <div>
          <div className="section-title">{example ? `Suggested for “${example}”` : 'Suggested patterns'}</div>
          {ranked.length === 0 && <p className="muted">Tick at least one clue to see suggestions.</p>}
          {ranked.map(({ p, score, hits }, i) => {
            const ref = lessonById(p.lesson);
            return (
              <div key={p.name} className="pf-result" style={{ opacity: i === 0 ? 1 : 0.92 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                  <b>
                    {i === 0 ? '★ ' : ''}
                    {p.name}
                  </b>
                  <span className="chip t-ok">{p.complexity}</span>
                </div>
                <div className="bar" style={{ margin: '6px 0' }}>
                  <span style={{ width: `${(score / max) * 100}%` }} />
                </div>
                <div style={{ fontSize: 14, color: 'var(--ink-2)' }}>{p.why}</div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                  Matched: {hits.map((h) => CLUES.find((c) => c.id === h)?.text).join(' · ')}
                </div>
                {ref && (
                  <Link to={sp('dsa', `lesson/${p.lesson}/1`)} style={{ fontSize: 13, fontWeight: 600 }}>
                    Open the lesson: {ref.lesson.title} →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
