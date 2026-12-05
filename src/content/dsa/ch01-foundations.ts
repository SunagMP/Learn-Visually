import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: What is DSA? (topology) ───────────────────────── */
const whatIsDsa: Lesson = {
  id: 'ds-what-is-dsa',
  title: 'What Are Data Structures & Algorithms?',
  minutes: 9,
  level: 'Beginner',
  summary: 'A data structure is how you store information; an algorithm is the recipe that works on it. Together they decide whether your code is instant or hopelessly slow.',
  bigIdea: 'Solving a problem is like cooking: the data structure is how your kitchen is organised, and the algorithm is the recipe you follow.',
  learn: [
    'What a data structure is and what an algorithm is',
    'Why the same problem can be solved fast or painfully slow',
    'Why tech interviews test DSA',
    'How this course is organised: core structures, patterns, playbook',
    'How to practise so it actually sticks',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'prob', kind: 'idea', x: 100, y: 110, label: 'Problem', sub: 'input → output', info: 'A precise task: given some input, produce the right output.' },
      { id: 'ds', kind: 'table', x: 300, y: 110, label: 'Data structure', sub: 'how data is stored', info: 'Array, hash map, linked list, stack, queue, tree, heap, graph…' },
      { id: 'algo', kind: 'code', x: 500, y: 110, label: 'Algorithm', sub: 'the steps', info: 'A finite list of exact steps that turns the input into the output.' },
      { id: 'sol', kind: 'test', x: 700, y: 110, label: 'Solution', sub: 'correct + fast', info: 'Correct on every input, including edge cases, and fast enough for the input size.' },
      { id: 'core', kind: 'file', x: 160, y: 320, label: 'Part 1', sub: 'core structures', info: 'Arrays, strings, hashing, linked lists, stacks, queues, trees, heaps, graphs.' },
      { id: 'pat', kind: 'idea', x: 400, y: 320, label: 'Part 2', sub: 'patterns', info: 'Two pointers, sliding window, binary search, BFS/DFS, backtracking, DP and more.' },
      { id: 'play', kind: 'user', x: 640, y: 320, label: 'Part 3', sub: 'playbook', info: 'How to recognise the pattern and run a calm, structured interview.' },
    ],
    links: [
      { from: 'prob', to: 'ds' },
      { from: 'ds', to: 'algo' },
      { from: 'algo', to: 'sol' },
      { from: 'core', to: 'pat' },
      { from: 'pat', to: 'play' },
      { from: 'ds', to: 'core', dashed: true },
      { from: 'algo', to: 'pat', dashed: true },
      { from: 'sol', to: 'play', dashed: true },
    ],
  },
  steps: [
    {
      label: 'The gap',
      tag: 'problem',
      title: 'Why does my code take forever?',
      body:
        'Imagine your program works perfectly on 10 items. Then someone gives it a million items, and it runs for hours. Nothing is broken. The program is just doing far too much work. Learning **data structures and algorithms** (DSA) is learning how to do the same job with much less work.',
      analogy: 'It’s like finding one spoon in a messy kitchen. With 3 drawers you find it fast anyway. With 300 drawers, you need a system.',
      deeper:
        'Correctness is only half of a solution. The other half is **efficiency**: how the running time and memory grow as the input grows. A program that is fine for `n = 10` can be useless at `n = 10^6` if its work grows like `n²` (10^12 steps).\n\nDSA is the toolkit for controlling that growth: choosing how data is laid out (the structure) and the order of operations on it (the algorithm).',
      scene: { active: ['prob'], hide: ['core', 'pat', 'play'], notes: [{ at: 'prob', text: 'works for 10 items…\nhours for 1,000,000', tone: 'bad', pos: 'bottom' }] },
    },
    {
      label: 'Structure',
      tag: 'concept',
      title: 'A data structure is a way to store things',
      body:
        'A **data structure** is a way of arranging information in memory so certain jobs become easy. A list keeps items in a row. A hash map lets you look things up by name. A stack keeps the newest item on top. Each one is great at some jobs and bad at others.',
      analogy: 'A kitchen can keep spoons in a labelled drawer, plates in a stack and spices in a row on a shelf. Each arrangement makes one job quick.',
      deeper:
        'A data structure defines a **memory layout** plus the **operations** it supports, each with a cost:\n\n- **Array**: O(1) access by index, O(n) insert in the middle.\n- **Hash map**: average O(1) lookup by key, no order.\n- **Stack / queue**: O(1) at the ends only.\n- **Balanced tree / heap**: O(log n) ordered operations.\n\nPicking a structure means picking which operations you want to be cheap.',
      callout: { kind: 'key', text: 'There is no best data structure. There is only the best one for the operations your problem needs most.' },
      scene: { active: ['ds'], hide: ['core', 'pat', 'play'], hot: ['prob-ds'] },
    },
    {
      label: 'Algorithm',
      tag: 'concept',
      title: 'An algorithm is a recipe',
      body:
        'An **algorithm** is a list of exact steps that turns the input into the answer. “Look at each number and remember the biggest one” is an algorithm for finding the maximum. A good algorithm always gives the right answer and finishes quickly, even when the input is huge.',
      analogy: 'A recipe tells you exactly what to do, in order: chop, fry, stir. Follow it and you always get the same dish.',
      deeper:
        'Formally, an algorithm is a finite, unambiguous sequence of steps that terminates with the correct output for **every** valid input. We judge it by:\n\n- **Correctness**: right answer on all inputs, including edge cases (empty, one element, duplicates, negatives).\n- **Time complexity**: how the step count grows with `n`.\n- **Space complexity**: how much extra memory it needs.\n\n```python\ndef find_max(nums: list[int]) -> int:\n    best = nums[0]\n    for x in nums:          # look at each number once\n        if x > best:\n            best = x\n    return best             # O(n) time, O(1) space\n```\n```cpp\n#include <vector>\n\nint findMax(const std::vector<int>& nums) {\n    int best = nums[0];\n    for (int x : nums)       // look at each number once\n        if (x > best) best = x;\n    return best;             // O(n) time, O(1) space\n}\n```',
      scene: { active: ['algo', 'sol'], hide: ['core', 'pat', 'play'], packets: [{ path: ['prob', 'ds', 'algo', 'sol'], label: 'input', tone: 'req' }] },
    },
    {
      label: 'Two recipes',
      tag: 'example',
      title: 'Same problem, two very different speeds',
      body:
        'Problem: does a list contain the same number twice? Recipe 1 compares every pair of numbers. Recipe 2 walks the list once and remembers what it has seen in a **set** (a container that answers “have I seen this?” instantly). For 100,000 numbers, recipe 1 does about 5 billion checks. Recipe 2 does about 100,000.',
      analogy: 'Checking if two guests share a name: you could ask every pair of guests, or you could write each name on a whiteboard as they arrive and glance at it.',
      deeper:
        'Pair checking does `n(n-1)/2` comparisons: **O(n²)**. The set version does one O(1) average lookup per element: **O(n)** time, at the cost of **O(n)** extra memory. This time-for-space trade is the most common optimisation in interviews.\n\n```python\ndef has_duplicate_slow(nums: list[int]) -> bool:\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] == nums[j]:\n                return True\n    return False\n\ndef has_duplicate(nums: list[int]) -> bool:\n    seen = set()\n    for x in nums:\n        if x in seen:\n            return True\n        seen.add(x)\n    return False\n```\n```cpp\n#include <unordered_set>\n#include <vector>\n\nbool hasDuplicateSlow(const std::vector<int>& nums) {\n    for (size_t i = 0; i < nums.size(); ++i)\n        for (size_t j = i + 1; j < nums.size(); ++j)\n            if (nums[i] == nums[j]) return true;\n    return false;\n}\n\nbool hasDuplicate(const std::vector<int>& nums) {\n    std::unordered_set<int> seen;\n    for (int x : nums) {\n        if (seen.count(x)) return true;\n        seen.insert(x);\n    }\n    return false;\n}\n```',
      callout: { kind: 'tip', text: 'Spending a little memory (the set) to save a lot of time is the single most common trick in interviews.' },
      scene: {
        active: ['ds', 'algo'],
        hide: ['core', 'pat', 'play'],
        tables: [{ title: 'Checks needed', cols: ['n', 'every pair', 'with a set'], rows: [['1,000', '≈ 500,000', '1,000'], ['100,000', '≈ 5 billion', '100,000']], hi: [1], corner: 'bl' }],
      },
    },
    {
      label: 'Interviews',
      tag: 'concept',
      title: 'Why interviews test DSA',
      body:
        'Companies want to see how you **think**, not whether you memorised an answer. A DSA question shows if you can understand a problem, find a simple solution, spot why it is slow, and improve it. It also shows if you can explain your ideas clearly and test your own code.',
      analogy: 'A cooking contest doesn’t check if you own a recipe book. It watches you cook a new dish, taste it and fix it.',
      deeper:
        'A typical 45-minute coding round scores four signals:\n\n- **Problem solving**: clarifying, finding a brute force, then optimising.\n- **Coding**: clean, correct code in a real language without an IDE’s help.\n- **Verification**: tracing examples and catching edge cases yourself.\n- **Communication**: thinking out loud and stating time/space complexity.\n\nThe problems are drawn from a fairly small set of recurring **patterns**, which is why pattern-based study works so well.',
      scene: { active: ['prob', 'ds', 'algo', 'sol'], hide: ['core', 'pat', 'play'], hot: ['prob-ds', 'ds-algo', 'algo-sol'], notes: [{ at: 'sol', text: 'explain + test\n+ complexity', tone: 'ok', pos: 'bottom' }] },
    },
    {
      label: 'Part 1',
      tag: 'concept',
      title: 'Part 1: the core structures',
      body:
        'This course is built in three parts. **Part 1** teaches the building blocks one at a time: arrays, strings, hash maps, linked lists, stacks, queues, trees, heaps and graphs. For each, you will see how it sits in memory, what each action costs, and how to use it in Python and C++.',
      analogy: 'Before cooking dishes, you learn your tools: what a knife, a pan and an oven are each good at.',
      deeper:
        'For every structure you will learn:\n\n- the **memory layout** (contiguous block, nodes with pointers, buckets, tree of nodes);\n- the **cost of each operation** (access, search, insert, delete);\n- the **standard library** version: `list`, `dict`, `set`, `collections.deque`, `heapq` in Python; `std::vector`, `std::unordered_map`, `std::deque`, `std::priority_queue` in C++;\n- **when to choose it** over the alternatives.',
      scene: { active: ['core'], hide: ['pat', 'play'], hot: ['ds-core'] },
    },
    {
      label: 'Part 2',
      tag: 'concept',
      title: 'Part 2: the patterns',
      body:
        '**Part 2** is the heart of the course. Most interview problems are variations of about 15 **patterns**, like “two pointers” or “sliding window”. For each pattern you learn what it is, step by step, and the clues in a question that tell you to use it. Spot the pattern and half the work is done.',
      analogy: 'Chefs don’t memorise a million recipes. They master a few techniques, like sautéing or baking, and combine them for any dish.',
      deeper:
        'Each pattern lesson follows the same arc: a classic problem, the brute force, the **key insight** the pattern exploits, the technique animated step by step, a reusable **template** in Python and C++, a **recognition checklist**, and a graded problem list.\n\nPatterns covered include two pointers, sliding window, prefix sums, hashing, fast/slow pointers, monotonic stack, binary search, sorting tricks, backtracking, tree DFS/BFS, heaps and greedy, graph BFS/DFS, Dijkstra, topological sort, union-find and dynamic programming.',
      callout: { kind: 'key', text: 'Learn patterns, not problems. A pattern solves dozens of questions you have never seen.' },
      scene: { active: ['pat'], hide: ['play'], hot: ['core-pat', 'algo-pat'] },
    },
    {
      label: 'Part 3',
      tag: 'concept',
      title: 'Part 3: the playbook',
      body:
        '**Part 3** puts it all together. You learn a decision map: read a question, notice the clues, and pick a pattern. You also practise the interview itself: what to say, how to manage your time, and how to test your code before the interviewer finds a bug.',
      analogy: 'This is the dress rehearsal. You know the techniques, now you practise cooking calmly with a judge watching.',
      deeper:
        'The playbook covers:\n\n- a **pattern decision map** from problem clues (“sorted”, “contiguous”, “top K”, “all combinations”, “shortest path”) to techniques;\n- the **constraint → complexity** table (if `n ≤ 10^5`, aim for O(n log n));\n- a **7-step interview script** (understand, examples, brute force, bottleneck, optimise, code, test);\n- common follow-ups and how to handle being stuck.',
      scene: { active: ['play'], hot: ['pat-play', 'sol-play'] },
    },
    {
      label: 'Practice',
      tag: 'technique',
      title: 'How to practise so it sticks',
      body:
        'Try each problem on your own for about 25 minutes. If you are stuck, read the idea, not the whole answer, and try again. Afterwards, write down which pattern it used. A few days later, solve it again from scratch. Mixing old and new problems is how patterns stick.',
      analogy: 'It’s like learning to ride a bike. Watching videos helps a little, but you only learn by riding, wobbling and riding again next week.',
      deeper:
        'Evidence-based habits that work for DSA:\n\n- **Time-box**: about 20–30 minutes before looking at a hint.\n- **Active recall**: after reading a solution, close it and re-code it.\n- **Spaced repetition**: revisit problems after 1, 3 and 7 days.\n- **Pattern log**: for each problem note the clue → pattern → complexity.\n- **Mixed practice**: shuffle topics so you practise *recognising* patterns, not just applying the one from today’s chapter.\n- **Simulate**: code without autocomplete and talk out loud.',
      callout: { kind: 'tip', text: 'Quality beats quantity: 150 well-understood problems beat 500 copied ones.' },
      scene: { active: ['core', 'pat', 'play'], hot: ['core-pat', 'pat-play'], notes: [{ at: 'pat', text: 'try → hint → re-solve\n→ revisit in 3 days', tone: 'ok', pos: 'bottom' }] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **data structure** stores data so some jobs are cheap.\n- An **algorithm** is the exact recipe of steps.\n- The same problem can take seconds or days depending on your choices.\n- Interviews test thinking, coding, testing and explaining.\n- The course goes: core structures → patterns → playbook.',
      deeper:
        '- Solution quality = correctness + time complexity + space complexity.\n- Typical win: trade O(n) memory (a set or map) to cut O(n²) time to O(n).\n- Interviews score problem solving, coding, verification and communication.\n- Study by pattern, time-box attempts, re-solve with spaced repetition and keep a clue → pattern log.',
      scene: { active: ['prob', 'ds', 'algo', 'sol', 'core', 'pat', 'play'] },
    },
  ],
  devNotes: [
    'Pick **one** interview language and know its standard library cold: in Python `list`, `dict`, `set`, `collections.Counter`, `collections.deque`, `heapq`, `bisect`; in C++ `std::vector`, `std::unordered_map`, `std::unordered_set`, `std::deque`, `std::priority_queue`, `std::sort`, `std::lower_bound`.',
    'Always say the time **and** space complexity of your final solution out loud, without being asked.',
    'Before coding, test your idea on a tiny example by hand. It catches most logic bugs in 30 seconds.',
    'Keep a personal log of “clue → pattern” pairs; reviewing it before an interview is worth more than solving new problems the night before.',
  ],
  interview: [
    {
      q: 'What is the difference between a data structure and an algorithm?',
      a: 'A **data structure** is a way of organising data in memory together with the operations it supports (an array supports O(1) indexing; a hash map supports average O(1) lookup by key). An **algorithm** is a finite sequence of steps that solves a problem, usually by using one or more data structures. They are chosen together: binary search is only possible because a sorted array gives O(1) random access, and BFS needs a queue.',
    },
    {
      q: 'Given a list of integers, return true if any value appears at least twice. What is your approach?',
      a: 'Brute force compares every pair: O(n²) time, O(1) space. Better: walk once, keeping a hash set of seen values; if the current value is already in the set, return true. That is O(n) average time and O(n) space. If memory must be O(1) and we may modify the input, sort first and compare neighbours: O(n log n) time.\n\n```python\ndef contains_duplicate(nums: list[int]) -> bool:\n    return len(set(nums)) < len(nums)\n```\n```cpp\n#include <unordered_set>\n#include <vector>\n\nbool containsDuplicate(const std::vector<int>& nums) {\n    return std::unordered_set<int>(nums.begin(), nums.end()).size() < nums.size();\n}\n```',
    },
    {
      q: 'How do you approach a problem you have never seen before?',
      a: 'I restate it and ask about input size, value ranges, duplicates and edge cases. I work through a small example by hand, then describe a brute-force solution and its complexity. Next I look for the bottleneck, usually a repeated search or recomputation, and pick a pattern that removes it: a hash map for repeated lookups, two pointers or binary search if the data is sorted, a sliding window for contiguous ranges. Then I code, trace an example and state the final time and space complexity.',
    },
  ],
  pitfalls: [
    'Memorising solutions instead of patterns: a small twist in the question then leaves you stuck.',
    'Jumping straight into code before agreeing on the approach and its complexity with the interviewer.',
    'Ignoring memory: a solution can be fast but still fail if it needs O(n²) extra space for large `n`.',
    'Practising only topic by topic, so you never train the skill of recognising which pattern a new problem needs.',
  ],
};

/* ───────────────────────── Lesson: Big-O (BigOChart) ───────────────────────── */
const bigO: Lesson = {
  id: 'ds-big-o',
  title: 'Big-O Notation',
  minutes: 12,
  level: 'Beginner',
  summary: 'Big-O describes how the work an algorithm does grows as its input grows, so you can compare solutions without a stopwatch.',
  bigIdea: 'Big-O is like asking how a trip’s travel time grows with distance: walking, cycling and flying all feel similar for one street, but not for a thousand kilometres.',
  learn: [
    'What Big-O measures (growth, not seconds)',
    'The common classes from O(1) to O(n!)',
    'Why we drop constants and smaller terms',
    'Best, average and worst case',
    'What Big-Θ and Big-Ω mean, in one line each',
  ],
  visual: { type: 'custom', widget: 'BigOChart' },
  steps: [
    {
      label: 'Which?',
      tag: 'problem',
      title: 'Two programs, which one is faster?',
      body:
        'Two programs solve the same problem. On 8 items, both finish in a blink. Which one is better? You can’t tell from small tests. What matters is what happens when the input gets **big**. Big-O is a way to describe how fast the work grows when the input grows.',
      analogy: 'Walking and flying both get you to the corner shop in a few minutes. Only a long trip shows the real difference.',
      deeper:
        'Wall-clock timing depends on the machine, the language, the compiler and the current load. **Asymptotic analysis** removes all that by counting basic steps as a function of the input size `n` and asking how that function behaves as `n` grows large.\n\nOn the chart, `n` and `n²` are close for tiny `n`. As `n` grows, `n²` pulls away rapidly.',
      scene: { highlight: ['O(n)', 'O(n^2)'], n: 8 },
    },
    {
      label: 'Growth',
      tag: 'concept',
      title: 'Big-O counts growth, not seconds',
      body:
        'We call the input size **n** (for example, how many numbers are in a list). Big-O says how the number of steps grows with n. **O(n)**, said “order n”, means: double the input and the work roughly doubles. It is a rough shape, not an exact count.',
      analogy: 'If a road trip takes one hour per 100 km, you know a 400 km trip takes about four times longer, whatever car you drive.',
      deeper:
        'Formally, `f(n) = O(g(n))` if there are constants `c > 0` and `n₀` such that `f(n) ≤ c · g(n)` for all `n ≥ n₀`. In words: beyond some size, `f` grows **no faster than** `g`, up to a constant factor.\n\nBig-O is therefore an **upper bound**. In interviews “the complexity” almost always means the tightest upper bound on the worst case.',
      callout: { kind: 'key', text: 'Big-O answers one question: if the input gets 10× bigger, roughly how much more work is there?' },
      scene: { highlight: ['O(n)'], n: 16 },
    },
    {
      label: 'O(1), log n',
      tag: 'concept',
      title: 'The fast ones: O(1) and O(log n)',
      body:
        '**O(1)**, “constant time”, means the work stays the same no matter how big the input is, like reading the first item of a list. **O(log n)** means the work grows very slowly, because each step throws away half of what is left. For 64 items, halving takes only 6 steps.',
      analogy: 'O(1) is grabbing the top plate from a stack. O(log n) is the “guess my number” game where each guess halves the range.',
      deeper:
        '- **O(1)**: array index, hash map lookup (average), push/pop on a stack.\n- **O(log n)**: binary search, a balanced BST lookup, heap push/pop. `log₂(1,000,000) ≈ 20`, so even a million items need only about 20 steps.\n\nThe base of the logarithm doesn’t matter in Big-O, because `log_a n = log_b n / log_b a` differs only by a constant.\n\n```python\ndef first(nums: list[int]) -> int:\n    return nums[0]                     # O(1)\n```\n```cpp\n#include <vector>\n\nint first(const std::vector<int>& nums) {\n    return nums[0];                    // O(1)\n}\n```',
      scene: { highlight: ['O(1)', 'O(log n)'], n: 64 },
    },
    {
      label: 'n, n log n',
      tag: 'concept',
      title: 'The everyday ones: O(n) and O(n log n)',
      body:
        '**O(n)**, “linear time”, means you look at every item about once, like adding up a list. **O(n log n)** is a bit more than linear. Good sorting takes this long. For 32 items, that is about 160 steps instead of 32. Both are usually fast enough for an interview.',
      analogy: 'O(n) is reading every page of a book once. O(n log n) is sorting a pile of exam papers by repeatedly splitting and merging the piles.',
      deeper:
        '- **O(n)**: one pass over the input: sum, max, counting with a hash map, two pointers, sliding window.\n- **O(n log n)**: comparison sorting (merge sort, heap sort, Python’s Timsort, `std::sort`), or doing an O(log n) operation n times (n heap pushes, n binary searches).\n\nAny comparison-based sort needs Ω(n log n) comparisons in the worst case, so “sort first” costs at least that.\n\n```python\ndef total(nums: list[int]) -> int:\n    s = 0\n    for x in nums:      # n steps: O(n)\n        s += x\n    return s\n```\n```cpp\n#include <vector>\n\nlong long total(const std::vector<int>& nums) {\n    long long s = 0;\n    for (int x : nums)  // n steps: O(n)\n        s += x;\n    return s;\n}\n```',
      scene: { highlight: ['O(n)', 'O(n log n)'], n: 32 },
    },
    {
      label: 'O(n²)',
      tag: 'concept',
      title: 'The slow one: O(n²)',
      body:
        '**O(n²)**, “quadratic time”, usually comes from a loop inside a loop: for every item, you look at every other item. With 20 items that is 400 steps. With 100,000 items it is 10 billion steps, far too slow. Spotting a hidden O(n²) is a key interview skill.',
      analogy: 'It’s like a party where every guest shakes hands with every other guest. Double the guests and you get four times the handshakes.',
      deeper:
        'Doubling `n` makes `n²` four times bigger. Common sources:\n\n- comparing all pairs (`for i … for j …`);\n- calling an O(n) operation inside an O(n) loop, e.g. `x in some_list`, `list.pop(0)`, `list.insert(0, x)` or string `+=` in Python;\n- simple sorts such as bubble, selection and insertion sort.\n\nAt about 10^8 simple steps per second, `n = 10^5` means 10^10 steps, about 100 seconds: a time-limit failure.',
      callout: { kind: 'warn', text: 'Watch for O(n) operations hiding inside a loop, such as `in` on a Python list. They silently turn O(n) code into O(n²).' },
      scene: { highlight: ['O(n^2)'], n: 20 },
    },
    {
      label: 'Explosive',
      tag: 'concept',
      title: 'The explosive ones: O(2ⁿ) and O(n!)',
      body:
        '**O(2ⁿ)** means each extra item doubles the work, like trying every possible group of items. **O(n!)** (n factorial, 1 × 2 × … × n) means trying every possible order. At only 20 items, 2ⁿ is about a million steps, but n! is about 2.4 billion billion. These only work for tiny inputs.',
      analogy: 'Trying every outfit from your wardrobe: each new piece of clothing doubles the combinations. Trying every seating order for guests grows even faster.',
      deeper:
        '- **O(2ⁿ)**: generating all subsets, naive recursion with two branches (naive Fibonacci), brute-force knapsack.\n- **O(n!)**: generating all permutations, brute-force travelling salesman.\n\nAt `n = 20`: `2^20 = 1,048,576` (fine), `20! ≈ 2.4 × 10^18` (impossible). Exponential solutions are acceptable only when constraints say `n ≤ 20` (subsets) or `n ≤ 10` (permutations), or as the starting point for memoisation (DP).',
      scene: { highlight: ['O(2^n)', 'O(n!)'], n: 20 },
    },
    {
      label: 'Simplify',
      tag: 'technique',
      title: 'Drop constants and smaller terms',
      body:
        'If a program takes 3n + 5 steps, we just say **O(n)**. If it takes n² + n steps, we say **O(n²)**. Why? When n is huge, the biggest term wins and the small parts hardly matter. Big-O keeps only the part that grows the fastest.',
      analogy: 'If a trip is 400 km of highway plus a 200 m driveway, you say “about 400 km”. Nobody counts the driveway.',
      deeper:
        'Rules of thumb:\n\n- **Drop constant factors**: `3n` → O(n), `n/2` → O(n), `100` → O(1).\n- **Keep the dominant term**: `n² + n log n + n` → O(n²).\n- **Different inputs keep different letters**: looping over `a` then `b` is O(a + b); nested loops over them are O(a · b). Don’t collapse them to `n`.\n- **Sequential steps add, nested steps multiply**.\n\nConstants still matter in practice (cache-friendly arrays beat linked lists), but not in the Big-O class.',
      scene: { highlight: ['O(n)', 'O(n^2)'], n: 64 },
    },
    {
      label: 'Cases',
      tag: 'tradeoff',
      title: 'Best, average and worst case',
      body:
        'Searching a list for a number might finish on the first item (**best case**) or need to check every item (**worst case**). The **average case** is what usually happens. Interviews care most about the worst case, because it is the promise you can always keep, no matter what input arrives.',
      analogy: 'Looking for your keys: sometimes they are in the first pocket, sometimes in the last drawer you check. You plan for the last drawer.',
      deeper:
        '- **Linear search**: best O(1), worst O(n), average O(n).\n- **Quicksort**: average O(n log n), worst O(n²) on bad pivots.\n- **Hash map lookup**: average O(1), worst O(n) if every key collides.\n- **Dynamic array append**: worst O(n) for one call, **amortized** O(1) over many calls.\n\nState the case you mean: “O(1) on average, O(n) worst case” is a stronger answer than just “O(1)”.',
      scene: { highlight: ['O(1)', 'O(n)'], n: 40 },
    },
    {
      label: 'Θ and Ω',
      tag: 'concept',
      title: 'Big-Θ and Big-Ω in one line each',
      body:
        'Big-O is a ceiling: “at most this fast-growing”. **Big-Ω** (omega) is a floor: “at least this much work”. **Big-Θ** (theta) means both at once: “exactly this growth”. In interviews, people say Big-O but usually mean the tight answer, Θ.',
      analogy: 'Big-O: “the trip takes at most 5 hours”. Big-Ω: “at least 3 hours”. Big-Θ: “about 4 hours, give or take”.',
      deeper:
        '- `f = O(g)`: `f` grows **no faster** than `g` (upper bound).\n- `f = Ω(g)`: `f` grows **at least as fast** as `g` (lower bound).\n- `f = Θ(g)`: both, so `f` grows **exactly like** `g` up to constants.\n\nExample: merge sort is Θ(n log n) in all cases. Saying linear search is O(n²) is technically true but useless; give the tight bound, O(n). A famous lower bound: comparison sorting is Ω(n log n).',
      scene: { highlight: ['O(n log n)'], n: 50 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Big-O describes how work **grows** with input size n.\n- From fast to slow: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ), O(n!).\n- Drop constants; keep the biggest term.\n- Plan for the worst case.\n- Ω is a floor, Θ is an exact fit.',
      deeper:
        '- `O` = upper bound, `Ω` = lower bound, `Θ` = tight bound.\n- Sequential work adds; nested work multiplies; separate inputs keep separate variables.\n- Quote worst case by default; mention average/amortized when it differs (hash maps, quicksort, dynamic arrays).\n- Rough budget: about 10^8 simple operations per second.',
      scene: { highlight: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)', 'O(n!)'], n: 16 },
    },
  ],
  devNotes: [
    'Use about **10^8 simple operations per second** as a budget when deciding whether an approach will pass (Python is often closer to 10^7).',
    'Keep separate variables for separate inputs: a grid is O(rows × cols), two strings are O(m + n) or O(m · n). Interviewers notice when you collapse them.',
    'Know the hidden costs of built-ins: Python `x in list` is O(n), `list.pop(0)` is O(n), slicing `a[i:j]` copies O(j − i), `sorted()` is O(n log n); C++ `std::vector::insert` in the middle is O(n), `std::map` operations are O(log n).',
    'When a hash map is involved, say “O(1) average” rather than just “O(1)”.',
  ],
  interview: [
    {
      q: 'What is the time complexity of this code? `for i in range(n): for j in range(i, n): work()`',
      a: 'The inner loop runs `n − i` times, so the total is `n + (n−1) + … + 1 = n(n+1)/2`. Dropping the constant ½ and the lower-order term gives **O(n²)**. Starting the inner loop at `i` halves the work, but halving is a constant factor, so the class does not change.',
    },
    {
      q: 'Why do we ignore constants in Big-O? Can a worse Big-O ever be faster?',
      a: 'Big-O describes behaviour as `n → ∞`, where the dominant term overwhelms any constant factor, and constants depend on hardware and language anyway. But for small `n`, constants matter: insertion sort (O(n²)) beats merge sort on about 16 elements, which is why real sorting libraries switch to insertion sort for small runs. Likewise, a cache-friendly O(n) array scan can beat a pointer-chasing O(n) linked-list scan by a large factor.',
    },
    {
      q: 'Is O(2ⁿ) the same as O(3ⁿ)? Is O(log₂ n) the same as O(log₁₀ n)?',
      a: '**No** for exponentials: `3ⁿ / 2ⁿ = 1.5ⁿ` grows without bound, so it is not a constant factor and the classes differ. **Yes** for logarithms: `log₂ n = log₁₀ n / log₁₀ 2`, which differs only by a constant, so all log bases are the same Big-O class and we just write O(log n).',
    },
  ],
  pitfalls: [
    'Confusing Big-O with actual speed: an O(n) algorithm with a huge constant can lose to an O(n log n) one at realistic sizes.',
    'Collapsing two different inputs into one `n` (saying O(n) for something that is really O(m · n)).',
    'Forgetting the cost of library calls inside loops, such as `list.index`, `in` on a list, string concatenation or slicing.',
    'Quoting the average case of a hash map or quicksort as if it were guaranteed.',
  ],
};

/* ───────────────────────── Lesson: Analysing code (BigOChart) ───────────────────────── */
const analyzingCode: Lesson = {
  id: 'ds-analyzing-code',
  title: 'Analysing Code: Loops, Recursion & Space',
  minutes: 14,
  level: 'Beginner',
  summary: 'Learn to read a piece of code and work out its time and space complexity, then use the input size in a problem to predict which complexity you need.',
  bigIdea: 'Analysing code is like estimating a chore: count how many times you repeat each little job, and how many boxes you need on the table while you work.',
  learn: [
    'How to count work in single and nested loops',
    'Why loops that halve are O(log n)',
    'How to find the cost of recursion with a recursion tree',
    'What amortized O(1) means, and how space (including the call stack) is counted',
    'How the size limit on n tells you the complexity to aim for',
  ],
  visual: { type: 'custom', widget: 'BigOChart' },
  steps: [
    {
      label: 'The task',
      tag: 'problem',
      title: 'Predict the speed before you run it',
      body:
        'In an interview you can’t test your code on a million items. You have to **read** it and predict how slow it will be. The trick is to count how many times the most repeated line runs, as a formula in n. Then you turn that formula into Big-O.',
      analogy: 'Before washing dishes, you can guess the time: 20 plates, about a minute each, so about 20 minutes. You don’t need to start to know.',
      deeper:
        'The method:\n\n- **Pick the basic operation** (a comparison, an addition, a lookup).\n- **Count** how many times it runs as a function of the input size(s).\n- **Simplify**: drop constants and lower-order terms.\n- **Repeat for space**: do the same for **extra memory**: new arrays, maps, and the recursion stack.\n\nAlso check the cost of every library call you make, since they are steps too.',
      scene: { highlight: ['O(log n)', 'O(n)', 'O(n^2)'], n: 16 },
    },
    {
      label: 'One loop',
      tag: 'technique',
      title: 'A single loop is O(n)',
      body:
        'A loop that visits each item once does n rounds of work, so it is **O(n)**. Two loops one **after** the other are still O(n): n + n is 2n, and we drop the 2. If the two loops run over two different lists of sizes a and b, we write O(a + b).',
      analogy: 'Reading a book once takes as long as its number of pages. Reading it twice takes double, but it is still “about the length of the book”.',
      deeper:
        'Count how many times the loop body runs and multiply by the cost of the body. A body made of O(1) statements inside a loop over `n` items gives O(n). Sequential blocks **add**: O(n) + O(n) = O(n), O(n) + O(n log n) = O(n log n). Only the biggest block counts.\n\n```python\ndef total_and_max(nums: list[int]) -> tuple[int, int]:\n    total = 0\n    for x in nums:            # n steps\n        total += x\n    best = nums[0]\n    for x in nums:            # another n steps\n        best = max(best, x)\n    return total, best        # O(n + n) = O(n)\n```\n```cpp\n#include <algorithm>\n#include <utility>\n#include <vector>\n\nstd::pair<long long, int> totalAndMax(const std::vector<int>& nums) {\n    long long total = 0;\n    for (int x : nums) total += x;           // n steps\n    int best = nums[0];\n    for (int x : nums) best = std::max(best, x);  // n steps\n    return {total, best};                    // O(n)\n}\n```',
      scene: { highlight: ['O(n)'], n: 24 },
    },
    {
      label: 'Nested',
      tag: 'technique',
      title: 'Nested loops multiply',
      body:
        'A loop **inside** another loop multiplies. If the outer loop runs n times and the inner loop runs n times for each of those, the inside runs n × n times: **O(n²)**. Even if the inner loop only covers the items after the current one, it is still about half of n², which is O(n²).',
      analogy: 'For every student in a class, you compare their answer with every other student’s. With 30 students, that is hundreds of comparisons.',
      deeper:
        'Inner loop from `i + 1`: `(n−1) + (n−2) + … + 1 = n(n−1)/2`, which is **O(n²)**. Three nested loops give O(n³). If the inner loop runs a fixed number of times (say the 4 directions in a grid), it is a constant: O(n · 4) = O(n).\n\n```python\ndef count_pairs(nums: list[int], target: int) -> int:\n    count, n = 0, len(nums)\n    for i in range(n):\n        for j in range(i + 1, n):    # n-1, n-2, ..., 1\n            if nums[i] + nums[j] == target:\n                count += 1\n    return count                     # n(n-1)/2 checks: O(n^2)\n```\n```cpp\n#include <vector>\n\nint countPairs(const std::vector<int>& nums, int target) {\n    int count = 0, n = nums.size();\n    for (int i = 0; i < n; ++i)\n        for (int j = i + 1; j < n; ++j)   // n-1, n-2, ..., 1\n            if (nums[i] + nums[j] == target) ++count;\n    return count;                         // O(n^2)\n}\n```',
      scene: { highlight: ['O(n^2)'], n: 30 },
    },
    {
      label: 'Halving',
      tag: 'technique',
      title: 'Loops that halve are O(log n)',
      body:
        'Some loops cut the problem in **half** each round. Start with 64, then 32, 16, 8, 4, 2, 1: only 6 rounds. The number of halvings is called the **logarithm** (log n). So a loop that keeps halving is **O(log n)**, which stays tiny even for huge inputs.',
      analogy: 'In the “guess my number from 1 to 100” game, each “higher” or “lower” halves the range. You never need more than 7 guesses.',
      deeper:
        'If the size goes `n, n/2, n/4, …, 1`, the loop runs `log₂ n` times. The same holds for multiplying a counter up: `i = 1; while i < n: i *= 2`. Binary search, heap operations and balanced-tree operations are all O(log n) for this reason.\n\n```python\ndef halvings(n: int) -> int:\n    steps = 0\n    while n > 1:\n        n //= 2            # problem size halves\n        steps += 1\n    return steps           # floor(log2 n): O(log n)\n```\n```cpp\nint halvings(int n) {\n    int steps = 0;\n    while (n > 1) {\n        n /= 2;            // problem size halves\n        ++steps;\n    }\n    return steps;          // floor(log2 n): O(log n)\n}\n```\n\n`halvings(64)` returns 6; `halvings(1,000,000)` returns 19.',
      callout: { kind: 'key', text: 'Halving each step = O(log n). A loop over n items, each doing a halving search = O(n log n).' },
      scene: { highlight: ['O(log n)'], n: 64 },
    },
    {
      label: 'Recursion',
      tag: 'technique',
      title: 'Recursion: draw the tree of calls',
      body:
        'A **recursive** function is one that calls itself on a smaller problem. To find its cost, draw a tree: each call is a box, and its smaller calls hang below it. Count the boxes and the work in each. If every call makes 2 more calls and the tree is n levels deep, there are about **2ⁿ** boxes.',
      analogy: 'It’s like a chain message: you send it to 2 friends, each sends it to 2 more, and so on. After 20 rounds, a million people have it.',
      deeper:
        'Total time = (number of calls) × (work per call), or a sum level by level.\n\n- Naive Fibonacci: 2 branches, depth n → **O(2ⁿ)** calls (tighter: about 1.618ⁿ).\n- Binary search: 1 branch, depth log n → **O(log n)**.\n- Merge sort: 2 branches, depth log n, but O(n) work per level → **O(n log n)**.\n\n```python\ndef fib(n: int) -> int:\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)   # 2 calls per call: O(2^n)\n```\n```cpp\nint fib(int n) {\n    if (n < 2) return n;\n    return fib(n - 1) + fib(n - 2);  // 2 calls per call: O(2^n)\n}\n```\n\nFor `fib(5)` the tree has 15 calls. Memoising (caching) each answer cuts it to O(n).',
      scene: { highlight: ['O(2^n)'], n: 20 },
    },
    {
      label: 'Amortized',
      tag: 'concept',
      title: 'Amortized O(1): the growing array',
      body:
        'A Python list or C++ vector grows when it is full by making a new array **twice as big** and copying everything over. That one copy is slow, O(n). But it happens rarely, so on **average** each append is cheap. We call this **amortized O(1)**: spread the rare big cost over the many cheap ones.',
      analogy: 'Moving to a bigger house is a lot of work, but if each new house is twice as big, you move rarely. Averaged over all the years, moving costs little per year.',
      deeper:
        'With doubling, n appends trigger copies of `1 + 2 + 4 + … < 2n` elements in total, so the **total** work is O(n) and the **amortized** cost per append is O(1). A single append can still be O(n) in the worst case (a latency spike).\n\n```python\ndef append_copies(n: int) -> int:\n    capacity, size, copies = 1, 0, 0\n    for _ in range(n):\n        if size == capacity:     # full: double and copy\n            copies += size\n            capacity *= 2\n        size += 1\n    return copies                # always < 2n\n```\n```cpp\nlong long appendCopies(int n) {\n    long long capacity = 1, size = 0, copies = 0;\n    for (int i = 0; i < n; ++i) {\n        if (size == capacity) {  // full: double and copy\n            copies += size;\n            capacity *= 2;\n        }\n        ++size;\n    }\n    return copies;               // always < 2n\n}\n```\n\n`append_copies(1000)` = 1023 copies for 1,000 appends.',
      callout: { kind: 'tip', text: 'Growing by a fixed amount (say +10 slots) instead of doubling makes appends O(n) each on average. Doubling is the trick.' },
      scene: { highlight: ['O(1)', 'O(n)'], n: 32 },
    },
    {
      label: 'Space',
      tag: 'concept',
      title: 'Space complexity and the call stack',
      body:
        '**Space complexity** is how much extra memory your code needs as n grows. A new list of n items is O(n) space. A few variables are O(1). Careful: every recursive call also waits in memory on the **call stack** (a pile of unfinished function calls). Recursing n levels deep uses O(n) space.',
      analogy: 'Space is how many boxes you need on your table while working. Recursion is like stacking a note for every unfinished job: 1,000 jobs deep means 1,000 notes.',
      deeper:
        'Count **auxiliary** space (beyond the input), unless asked otherwise. Recursion depth counts: depth `d` means O(d) stack frames. Python’s default recursion limit is about 1,000, and deep C++ recursion can overflow the stack, so very deep recursion should become a loop.\n\n```python\ndef sum_rec(nums: list[int], i: int = 0) -> int:\n    if i == len(nums):\n        return 0\n    return nums[i] + sum_rec(nums, i + 1)  # n frames: O(n) space\n\ndef sum_iter(nums: list[int]) -> int:\n    total = 0\n    for x in nums:\n        total += x\n    return total                            # O(1) extra space\n```\n```cpp\n#include <vector>\n\nint sumRec(const std::vector<int>& nums, int i = 0) {\n    if (i == (int)nums.size()) return 0;\n    return nums[i] + sumRec(nums, i + 1);   // n frames: O(n) space\n}\n\nint sumIter(const std::vector<int>& nums) {\n    int total = 0;\n    for (int x : nums) total += x;\n    return total;                            // O(1) extra space\n}\n```',
      scene: { highlight: ['O(n)', 'O(1)'], n: 48 },
    },
    {
      label: 'Constraints',
      tag: 'technique',
      title: 'Let the size of n tell you the target',
      body:
        'Problems usually say how big n can be, like “n ≤ 100,000”. That is a huge hint! A computer does roughly 100 million simple steps per second. So if n can be 100,000, an O(n²) answer is too slow, and you should aim for **O(n log n)** or better.',
      analogy: 'If your recipe says “dinner for 500 guests”, you know at once that frying eggs one by one won’t work. The guest count tells you the method.',
      deeper:
        'Typical limits for about 1 second (≈ 10^8 simple operations):\n\n- `n ≤ 10–12` → O(n!) permutations\n- `n ≤ 20–25` → O(2ⁿ) subsets / bitmasks\n- `n ≤ 500` → O(n³)\n- `n ≤ 10^3–10^4` → O(n²)\n- `n ≤ 10^5–10^6` → O(n log n) (sorting, heaps, binary search)\n- `n ≤ 10^8` → O(n), or O(log n) / O(1) beyond that (math, binary search on the answer)\n\nRead the constraints **first**: they often reveal the intended pattern.',
      callout: { kind: 'key', text: 'n ≤ 20 → 2ⁿ is OK. n ≤ 10³ → n² is OK. n ≤ 10⁵ → aim for n log n. n ≤ 10⁸ → only O(n) works.' },
      scene: { highlight: ['O(2^n)', 'O(n^2)', 'O(n log n)', 'O(n)'], n: 20 },
    },
    {
      label: 'Together',
      tag: 'example',
      title: 'Putting it together: sort, then scan',
      body:
        'Here is a way to find a duplicate: sort the list, then check neighbours. Sorting is O(n log n). The scan is O(n). Steps that happen one after another add up, and the bigger one wins: **O(n log n)** in total. Sorting a copy also needs O(n) extra space.',
      analogy: 'Putting books in alphabetical order takes a while; after that, spotting two copies of the same book is one quick walk along the shelf.',
      deeper:
        'Total time = O(n log n) + O(n) = **O(n log n)**. Space: `sorted()` makes an O(n) copy; sorting in place with `nums.sort()` or `std::sort` uses O(log n) to O(n) internal space depending on the algorithm. Compared with the hash-set approach (O(n) time, O(n) space), this trades time for less memory.\n\n```python\ndef has_dup_sorted(nums: list[int]) -> bool:\n    s = sorted(nums)                 # O(n log n), O(n) copy\n    for i in range(1, len(s)):       # O(n)\n        if s[i] == s[i - 1]:\n            return True\n    return False                     # total O(n log n)\n```\n```cpp\n#include <algorithm>\n#include <vector>\n\nbool hasDupSorted(std::vector<int> nums) {   // copy\n    std::sort(nums.begin(), nums.end());     // O(n log n)\n    for (size_t i = 1; i < nums.size(); ++i) // O(n)\n        if (nums[i] == nums[i - 1]) return true;\n    return false;\n}\n```',
      scene: { highlight: ['O(n log n)'], n: 40 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- One loop: O(n). Loops one after another add. Loops inside loops multiply.\n- Halving each round: O(log n).\n- Recursion: count the calls in the call tree.\n- Doubling arrays make append amortized O(1).\n- Recursion depth uses space too.\n- The limit on n tells you the target complexity.',
      deeper:
        '- Time = Σ (work per block); nested = product; separate inputs keep separate variables.\n- Recursion: calls × work per call, or level-by-level sums (merge sort: log n levels × O(n)).\n- Amortized analysis: total cost / number of operations.\n- Space includes new structures **and** the recursion stack.\n- Constraint table: 2ⁿ (n ≤ 20), n² (n ≤ 10³–10⁴), n log n (n ≤ 10⁵–10⁶), n (n ≤ 10⁸).',
      scene: { highlight: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)'], n: 64 },
    },
  ],
  devNotes: [
    'Read the constraints before thinking about the algorithm: they tell you the target complexity and often the pattern.',
    'Python recursion is limited to about 1,000 frames by default (`sys.setrecursionlimit` raises it but risks a crash); prefer an explicit stack for deep DFS.',
    'In C++, use `long long` when counting operations or summing large values: `int` overflows above about 2.1 × 10^9.',
    'Mention amortized costs explicitly: “append is amortized O(1)”, “each element is pushed and popped at most once, so the whole loop is O(n)”.',
    'When a `while` loop sits inside a `for` loop, don’t assume O(n²): if the inner pointer only ever moves forward (sliding window, monotonic stack), the total is O(n).',
  ],
  interview: [
    {
      q: 'What are the time and space complexity of naive recursive Fibonacci, and how do you improve it?',
      a: 'Each call makes two more calls, so the call tree has O(2ⁿ) nodes (more precisely about φⁿ ≈ 1.618ⁿ); time is O(2ⁿ). Space is only O(n), because at any moment the stack holds one root-to-leaf path. Caching results (memoisation) makes each `fib(k)` computed once: O(n) time, O(n) space. A bottom-up loop keeping the last two values gives O(n) time, O(1) space.\n\n```python\ndef fib(n: int) -> int:\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n```\n```cpp\nlong long fib(int n) {\n    long long a = 0, b = 1;\n    for (int i = 0; i < n; ++i) { long long t = a + b; a = b; b = t; }\n    return a;\n}\n```',
    },
    {
      q: 'Why is appending to a dynamic array O(1) amortized and not O(1) worst case?',
      a: 'When the array is full, it allocates a new buffer (typically 1.5× or 2× larger) and copies every element: that single append is O(n). Because capacity grows geometrically, n appends cause at most about 2n element copies in total, so the average per append is O(1). Amortized O(1) is a guarantee about a **sequence** of operations, not each one; in latency-sensitive code you can avoid the spikes with `reserve()` in C++.',
    },
    {
      q: 'The problem says n ≤ 10^5. Your solution is O(n²). What do you do?',
      a: '10^10 operations will not finish in time (about 10^8 per second), so I need roughly O(n log n) or O(n). I would look for the bottleneck in my O(n²) solution, usually an inner loop that searches or recomputes something, and replace it: a hash map for O(1) lookups, sorting plus two pointers or binary search, a sliding window if the inner loop scans a contiguous range, or a heap if it repeatedly finds a minimum.',
    },
    {
      q: 'What is the complexity of a loop over a string that builds a new string with `s = s + ch` in Python?',
      a: 'Python strings are immutable, so each `+` may create a brand-new string and copy everything so far: `1 + 2 + … + n` = **O(n²)** time in general (CPython sometimes optimises in-place appends, but you can’t rely on it). The fix is to collect pieces in a list and call `"".join(parts)` once: O(n). In C++, `std::string::push_back` / `+=` is amortized O(1), like a vector.',
    },
  ],
  pitfalls: [
    'Calling a `while` loop nested inside a `for` loop O(n²) when the inner pointer never moves backwards (it is O(n) total).',
    'Forgetting the recursion stack in space complexity, or assuming deep recursion is free in Python.',
    'Treating slicing (`a[1:]`) or string concatenation inside recursion/loops as O(1); each copies its data.',
    'Describing amortized O(1) as worst-case O(1).',
  ],
};

/* ───────────────────────── Lesson: Problem-solving framework (topology) ───────────────────────── */
const ALL_FW = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];
const fwHide = (k: number) => ALL_FW.slice(k);

const framework: Lesson = {
  id: 'ds-problem-solving-framework',
  title: 'A 7-Step Method for Any Interview Problem',
  minutes: 12,
  level: 'Beginner',
  summary: 'A repeatable seven-step routine, from clarifying the question to testing your code, shown on the classic Two Sum problem.',
  bigIdea: 'Solving an interview problem is like a doctor’s visit: ask questions, examine, try the simple treatment, find the real cause, fix it properly, then check the patient is well.',
  learn: [
    'The seven steps, in order',
    'How to clarify a question and pick good examples',
    'Why you always start with a brute-force idea',
    'How to find the bottleneck and choose a pattern to remove it',
    'How to test your code and state its complexity',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 's1', kind: 'user', x: 100, y: 110, label: '1 Understand', sub: 'clarify', info: 'Restate the problem. Ask about input size, value ranges, duplicates, empty input, and what to return.' },
      { id: 's2', kind: 'file', x: 280, y: 110, label: '2 Examples', sub: 'edge cases', info: 'Work a normal example by hand, then list edge cases.' },
      { id: 's3', kind: 'code', x: 460, y: 110, label: '3 Brute force', sub: 'correct first', info: 'Describe the simplest correct solution and its complexity.' },
      { id: 's4', kind: 'clock', x: 640, y: 110, label: '4 Bottleneck', sub: 'what is slow?', info: 'Find the repeated work: an inner search, recomputation, or sorting inside a loop.' },
      { id: 's5', kind: 'idea', x: 700, y: 320, label: '5 Optimise', sub: 'pick a pattern', info: 'Choose a data structure or pattern that removes the bottleneck.' },
      { id: 's6', kind: 'code', x: 520, y: 320, label: '6 Code', sub: 'clean + named', info: 'Write clear code with good names, talking as you go.' },
      { id: 's7', kind: 'test', x: 340, y: 320, label: '7 Test', sub: '+ complexity', info: 'Trace an example, try edge cases, then state time and space complexity.' },
    ],
    links: [
      { from: 's1', to: 's2' },
      { from: 's2', to: 's3' },
      { from: 's3', to: 's4' },
      { from: 's4', to: 's5' },
      { from: 's5', to: 's6' },
      { from: 's6', to: 's7' },
      { from: 's7', to: 's4', dashed: true, label: 'too slow? loop' },
    ],
  },
  steps: [
    {
      label: 'Panic',
      tag: 'problem',
      title: 'The blank-page panic',
      body:
        'The interviewer says: “Given a list of numbers and a target, return the positions of two numbers that add up to the target.” This is the famous **Two Sum** problem. Many people freeze or start typing at once. Both are mistakes. A simple routine of seven steps keeps you calm and on track.',
      analogy: 'A pilot doesn’t take off on a feeling. They run the same checklist every single flight, especially when they are nervous.',
      deeper:
        '**Two Sum**: given `nums` and `target`, return indices `i != j` with `nums[i] + nums[j] == target`. Assume exactly one answer exists.\n\nInterviewers grade the **process** as much as the final code. A fixed routine shows structure, makes sure you never skip clarifying or testing, and gives you something to do when you are stuck: go back to the current step.',
      scene: { active: ['s1'], hide: fwHide(1), notes: [{ at: 's1', text: 'nums = [2, 7, 11, 15]\ntarget = 9', tone: 'req', pos: 'bottom' }] },
    },
    {
      label: 'Understand',
      tag: 'technique',
      title: 'Step 1: understand and clarify',
      body:
        'First, say the problem back in your own words. Then ask questions. How big can the list be? Can numbers be negative? Can I use the same number twice? What if there is no answer? Should I return positions or the numbers themselves? Each answer can change the best solution.',
      analogy: 'A doctor asks “where does it hurt, since when, any allergies?” before giving any medicine.',
      deeper:
        'Good clarifying questions for array problems:\n\n- **Size**: how large is `n`? (sets the target complexity)\n- **Values**: negatives? zeros? duplicates? integer range (overflow)?\n- **Order**: is the input sorted? may I modify it?\n- **Output**: indices or values? any order? what if no answer exists?\n- **Uniqueness**: exactly one answer, or all of them?\n\nFor Two Sum: `n ≤ 10^4`, values may be negative, one answer guaranteed, the same element can’t be used twice, return indices.',
      scene: { active: ['s1'], hide: fwHide(1), notes: [{ at: 's1', text: 'n? negatives?\nsame index twice?\nreturn what?', tone: 'ctrl', pos: 'bottom' }] },
    },
    {
      label: 'Examples',
      tag: 'technique',
      title: 'Step 2: examples and edge cases',
      body:
        'Work through a small example by hand: with [2, 7, 11, 15] and target 9, the answer is positions 0 and 1, because 2 + 7 = 9. Then list tricky cases, called **edge cases**: duplicates like [3, 3], negative numbers, or the answer at the very end of the list.',
      analogy: 'Before cooking for guests, you taste a spoonful. You also think: what if someone is vegetarian, or allergic to nuts?',
      deeper:
        'Examples do three jobs: confirm you understood the question, reveal patterns for the algorithm, and become your **test cases** in step 7.\n\nEdge-case checklist: empty input, a single element, all equal elements, duplicates, negatives and zero, the answer at the first or last position, already sorted or reverse sorted, very large values.\n\nFor Two Sum, `[3, 3]` with target 6 is the key edge case: the answer is `[0, 1]`, and a careless solution might pair index 0 with itself in `[3, 2, 4]`, target 6.',
      scene: {
        active: ['s2'],
        hide: fwHide(2),
        hot: ['s1-s2'],
        tables: [{ title: 'Test cases', cols: ['nums', 'target', 'answer'], rows: [['[2,7,11,15]', '9', '[0,1]'], ['[3,2,4]', '6', '[1,2]'], ['[3,3]', '6', '[0,1]'], ['[-1,5,0]', '-1', '[0,2]']], hi: [2], corner: 'bl' }],
      },
    },
    {
      label: 'Brute force',
      tag: 'technique',
      title: 'Step 3: start with brute force',
      body:
        'Say the simplest correct idea out loud, even if it is slow. For Two Sum: try every pair of numbers and check if they add up to the target. That is a loop inside a loop, so it is O(n²). Now you have a working answer, and something to improve.',
      analogy: 'A doctor might first say “rest and drink water”. It is the simple safe treatment, a starting point before anything fancy.',
      deeper:
        'Brute force guarantees you have *something* correct, shows you understand the problem, and is usually where the optimisation comes from. Give its complexity, then ask “shall I optimise?”.\n\n```python\ndef two_sum_brute(nums: list[int], target: int) -> list[int]:\n    n = len(nums)\n    for i in range(n):\n        for j in range(i + 1, n):          # every pair once\n            if nums[i] + nums[j] == target:\n                return [i, j]\n    return []                              # O(n^2) time, O(1) space\n```\n```cpp\n#include <vector>\n\nstd::vector<int> twoSumBrute(const std::vector<int>& nums, int target) {\n    int n = nums.size();\n    for (int i = 0; i < n; ++i)\n        for (int j = i + 1; j < n; ++j)    // every pair once\n            if (nums[i] + nums[j] == target) return {i, j};\n    return {};                             // O(n^2) time, O(1) space\n}\n```',
      scene: { active: ['s3'], hide: fwHide(3), hot: ['s2-s3'], notes: [{ at: 's3', text: 'every pair\nO(n²)', tone: 'data', pos: 'bottom' }] },
    },
    {
      label: 'Bottleneck',
      tag: 'technique',
      title: 'Step 4: find the bottleneck',
      body:
        'Ask: which part repeats the most work? In Two Sum, for each number x, the inner loop searches the whole list for its partner, target − x. That search is the slow part, called the **bottleneck**. If we could find the partner instantly, the whole thing would be one quick pass.',
      analogy: 'The doctor finds the real cause: the headache comes from not wearing glasses. Fix that, and the symptoms go away.',
      deeper:
        'Common bottlenecks and the question to ask:\n\n- An **inner search** for a value → can a hash map / set make it O(1)?\n- **Recomputing** a range sum or overlapping subproblem → prefix sums or DP?\n- Repeatedly finding the **min/max** → a heap?\n- Scanning a **contiguous range** again and again → sliding window?\n- Searching in **sorted** data → binary search or two pointers?\n\nFor Two Sum the inner loop answers “have I seen `target − x`?”, a pure lookup.',
      scene: { active: ['s4'], hide: fwHide(4), hot: ['s3-s4'], notes: [{ at: 's4', text: 'inner search\nfor target − x', tone: 'bad', pos: 'bottom' }] },
    },
    {
      label: 'Optimise',
      tag: 'technique',
      title: 'Step 5: optimise with a pattern',
      body:
        'Pick a tool that removes the bottleneck. A **hash map** (a structure that finds things by key instantly) can remember each number we have seen and its position. For each new number, we just ask the map: have I seen its partner? That turns O(n²) into **O(n)**.',
      analogy: 'Instead of searching the whole school for your partner, you check the sign-up board where everyone wrote their name and seat.',
      deeper:
        'We trade O(n) memory for time: a map `value → index`. For each `x` at index `i`, compute `need = target − x`. If `need` is in the map, we are done; otherwise store `x → i`. Checking **before** storing stops an element pairing with itself.\n\nAlternative: sort (value, index) pairs and use **two pointers** from both ends: O(n log n) time. Mention it as a trade-off if memory is tight.',
      callout: { kind: 'key', text: 'Most optimisations are “remember something so you don’t have to search for it again”.' },
      scene: {
        active: ['s5'],
        hide: fwHide(5),
        hot: ['s4-s5'],
        tables: [{ title: 'Bottleneck → tool', cols: ['If you…', 'Try'], rows: [['search for a value', 'hash map / set'], ['use sorted data', 'two pointers / binary search'], ['scan ranges', 'sliding window'], ['need min/max often', 'heap'], ['repeat subproblems', 'DP / memo']], hi: [0], corner: 'bl' }],
      },
    },
    {
      label: 'Code',
      tag: 'technique',
      title: 'Step 6: write clean code',
      body:
        'Now write the code, and keep talking while you type. Use clear names like `seen` and `need`, not `a` and `b`. Keep it short and simple. If you are unsure of a small detail, say what you are assuming and move on. Neat code is easier to check for mistakes.',
      analogy: 'Writing the prescription clearly, so the pharmacist can’t misread it.',
      deeper:
        'One pass with a map from value to index. Name things by meaning (`seen`, `need`), check before inserting, and return as soon as the pair is found.\n\n```python\ndef two_sum(nums: list[int], target: int) -> list[int]:\n    seen: dict[int, int] = {}            # value -> index\n    for i, x in enumerate(nums):\n        need = target - x\n        if need in seen:                 # partner already seen?\n            return [seen[need], i]\n        seen[x] = i                      # store AFTER the check\n    return []\n```\n```cpp\n#include <unordered_map>\n#include <vector>\n\nclass Solution {\npublic:\n    std::vector<int> twoSum(std::vector<int>& nums, int target) {\n        std::unordered_map<int, int> seen;   // value -> index\n        for (int i = 0; i < (int)nums.size(); ++i) {\n            int need = target - nums[i];\n            auto it = seen.find(need);\n            if (it != seen.end()) return {it->second, i};\n            seen[nums[i]] = i;               // store AFTER the check\n        }\n        return {};\n    }\n};\n```',
      scene: { active: ['s6'], hide: fwHide(6), hot: ['s5-s6'], packets: [{ path: ['s4', 's5', 's6'], label: 'hash map plan', tone: 'req' }] },
    },
    {
      label: 'Test',
      tag: 'technique',
      title: 'Step 7: test and state the complexity',
      body:
        'Walk through your code with an example, line by line, like a computer would. For [2, 7, 11, 15] and 9: at 2 the map is empty, so store 2. At 7, the partner 2 is in the map, so return [0, 1]. Then try an edge case, and finally say the speed and memory: O(n) and O(n).',
      analogy: 'The doctor checks back after the treatment: is the patient actually better? Only then do they write “cured” in the notes.',
      deeper:
        'Dry-run the main example and at least one edge case (`[3, 3]`, target 6 → at i = 1, need 3 is in `{3: 0}` → `[0, 1]`). Look for off-by-one errors, empty input and duplicates.\n\nThen state: **time O(n)** on average (one pass, O(1) average map operations), **space O(n)** for the map. If a test fails or the complexity is still too high, loop back to step 4.',
      scene: {
        active: ['s7'],
        hot: ['s6-s7', 's7-s4'],
        tables: [{ title: 'Dry run: [2,7,11,15], 9', cols: ['i', 'x', 'need', 'seen'], rows: [['0', '2', '7', '{2:0}'], ['1', '7', '2', 'found → [0,1]']], hi: [1], corner: 'bl' }],
      },
    },
    {
      label: 'Talk',
      tag: 'tradeoff',
      title: 'Talk, and watch the clock',
      body:
        'In a 45-minute interview, spend about 5 minutes understanding, 5 on examples and brute force, 10 finding the better idea, 15 coding and 5 testing. Think out loud the whole time. If you go quiet, the interviewer can’t help you. A good hint only comes when they know where you are.',
      analogy: 'A doctor explains what they’re checking as they go, so the patient can say “oh, it also hurts here”. Talking helps both sides.',
      deeper:
        'Rough budget for a 45-minute round: intro 5 min, clarify + examples 5, brute force + bottleneck 5, optimise 10, code 15, test + complexity 5.\n\nTips: confirm the approach **before** coding (“I’ll use a hash map for O(n); shall I code it?”). If stuck, state what you know and try a smaller example, a sorted version, or a different structure. Treat hints as collaboration, not failure.',
      callout: { kind: 'tip', text: 'Ask “does this approach sound good before I code it?” It avoids writing 15 minutes of the wrong solution.' },
      scene: { active: ['s1', 's4', 's7'], hot: ['s1-s2', 's3-s4', 's6-s7'] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- 1 Understand and ask questions.\n- 2 Work examples and edge cases.\n- 3 Say the brute force and its speed.\n- 4 Find the slow part.\n- 5 Fix it with the right tool or pattern.\n- 6 Write clean code while talking.\n- 7 Test it and state time and space.',
      deeper:
        '- Constraints from step 1 set the target complexity.\n- Examples from step 2 become tests in step 7.\n- The bottleneck in step 4 points to the pattern in step 5.\n- Two Sum: brute force O(n²)/O(1) → hash map O(n)/O(n) → (sorted variant) two pointers O(n log n)/O(n).',
      scene: { active: ALL_FW, hot: ['s1-s2', 's2-s3', 's3-s4', 's4-s5', 's5-s6', 's6-s7'] },
    },
  ],
  devNotes: [
    'Write your test cases (including edge cases) as comments at the top of the editor during step 2; you will reuse them in step 7.',
    'In Python, `enumerate(nums)` gives index and value together; in C++ cast `nums.size()` to `int` before comparing with signed indices to avoid sign-compare bugs.',
    'Use `dict.get(key)` or `key in d` in Python and `find()` (not `operator[]`) in C++ to check membership: `m[key]` in C++ silently inserts a default value.',
    'If you can’t find the optimal approach, a well-explained, correct brute force beats an unfinished optimal one.',
  ],
  interview: [
    {
      q: 'Solve Two Sum and state its complexity.',
      a: 'Keep a hash map from value to index. For each index `i`, compute `need = target − nums[i]`; if `need` is in the map, return `[map[need], i]`; otherwise store `nums[i] → i`. One pass: **O(n) average time, O(n) space**. Checking before inserting prevents using the same element twice and handles duplicates like `[3, 3]`.\n\n```python\ndef two_sum(nums: list[int], target: int) -> list[int]:\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], i]\n        seen[x] = i\n    return []\n```\n```cpp\n#include <unordered_map>\n#include <vector>\n\nstd::vector<int> twoSum(const std::vector<int>& nums, int target) {\n    std::unordered_map<int, int> seen;\n    for (int i = 0; i < (int)nums.size(); ++i) {\n        auto it = seen.find(target - nums[i]);\n        if (it != seen.end()) return {it->second, i};\n        seen[nums[i]] = i;\n    }\n    return {};\n}\n```',
    },
    {
      q: 'What if the input array for Two Sum is already sorted (Two Sum II)?',
      a: 'Use **two pointers**: `L` at the start, `R` at the end. If `nums[L] + nums[R]` is too small, move `L` right (the only way to increase the sum); if too big, move `R` left; if equal, return. Each step discards one element for good, so it is **O(n) time and O(1) space**, better than the hash map on memory. Sortedness is the clue that enables this.',
    },
    {
      q: 'You are stuck on a problem in an interview. What do you do?',
      a: 'Say so and narrate what I know: the brute force, its complexity and where the repeated work is. Then try strategies: solve a smaller or simpler version, draw a concrete example, ask what a sorted input or a hash map would change, or think about what information I would need at each index (often leads to prefix sums, a stack or DP). I also check whether the constraints hint at a target complexity. Hints from the interviewer are part of the process, so I take them and build on them.',
    },
  ],
  pitfalls: [
    'Coding before clarifying: solving the wrong problem (returning values instead of indices, or assuming sorted input).',
    'Skipping the brute force and getting stuck on the clever solution with nothing to show.',
    'In Two Sum, inserting into the map before checking, which lets an element pair with itself.',
    'Saying “done” without dry-running an example: interviewers notice bugs you could have found yourself.',
  ],
};

const chapter: Chapter = {
  id: 'ds-found',
  num: 1,
  title: 'Foundations & Big-O',
  blurb: 'What data structures and algorithms are, how to measure speed with Big-O, how to analyse any piece of code, and a 7-step method for interview problems.',
  lessons: [whatIsDsa, bigO, analyzingCode, framework],
  quiz: [
    {
      q: 'What does it mean for an algorithm to be O(n)?',
      options: [
        'It always finishes in exactly n seconds',
        'Its work grows roughly in proportion to the input size',
        'It uses n bytes of memory',
        'It is the fastest possible algorithm',
      ],
      answer: 1,
      explain: 'Big-O describes growth: doubling n roughly doubles the work for an O(n) algorithm. It says nothing about exact seconds.',
    },
    {
      q: 'What is the time complexity of `i = 1; while i < n: i *= 2`?',
      options: ['O(n)', 'O(n²)', 'O(1)', 'O(log n)'],
      answer: 3,
      explain: 'i doubles each round, so it reaches n after about log₂ n rounds.',
    },
    {
      q: 'An algorithm takes 5n² + 300n + 2000 steps. What is its Big-O?',
      options: ['O(n²)', 'O(n)', 'O(5n²)', 'O(n² + n)'],
      answer: 0,
      explain: 'Drop constant factors and keep only the fastest-growing term: n².',
    },
    {
      q: 'The constraints say n ≤ 100,000. Which target complexity is the right aim?',
      options: ['O(2ⁿ)', 'O(n²)', 'O(n log n) or better', 'O(n!)'],
      answer: 2,
      explain: 'n² would be 10^10 operations, too slow at about 10^8 per second. O(n log n) is about 1.7 million operations.',
    },
    {
      q: 'Why is appending to a Python list or C++ vector called amortized O(1)?',
      options: [
        'Every append is guaranteed to take constant time',
        'Lists are linked lists internally',
        'Appends are cached by the CPU',
        'Occasional O(n) resizes double the capacity, so the total cost over n appends is O(n)',
      ],
      answer: 3,
      explain: 'Doubling makes resizes rare; their total copying cost is under 2n, so the average per append is constant.',
    },
    {
      q: 'What is the extra space complexity of a recursive function that recurses n levels deep and uses O(1) memory per call?',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'],
      answer: 1,
      explain: 'Each unfinished call keeps a frame on the call stack, so n levels deep means O(n) space.',
    },
    {
      q: 'In the 7-step method, your brute force for Two Sum is O(n²) because of an inner search for target − x. Which step and tool come next?',
      options: [
        'Find the bottleneck, then remove it with a hash map of seen values',
        'Start coding the O(n²) version immediately and submit it',
        'Sort the array, then run the nested loops again',
        'Use recursion to try every subset',
      ],
      answer: 0,
      explain: 'The inner search is the bottleneck; a hash map answers “have I seen target − x?” in O(1) average, giving O(n) overall.',
    },
  ],
  terms: {
    DSA: { full: 'Data Structures and Algorithms', desc: 'The study of how to store data (structures) and the step-by-step procedures that work on it (algorithms).' },
    RAM: { full: 'Random-Access Memory', desc: 'Main memory: any address can be read in about the same time, which is what makes array indexing O(1).' },
  },
};

export default chapter;
