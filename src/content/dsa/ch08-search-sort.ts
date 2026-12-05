import type { Chapter, Lesson } from '../types';

/** Python + C++ code shown as two adjacent fenced blocks (rendered as tabs). */
const pc = (py: string[], cpp: string[]): string =>
  '```python\n' + py.join('\n') + '\n```\n```cpp\n' + cpp.join('\n') + '\n```';

/* ───────────────────────── Lesson 1: Binary search ───────────────────────── */
const binarySearch: Lesson = {
  id: 'ds-binary-search',
  title: 'Binary Search: lo, hi, mid',
  minutes: 16,
  level: 'Intermediate',
  summary: 'In a sorted array you can find anything in O(log n) steps by checking the middle and throwing away the half that cannot hold the answer.',
  bigIdea: 'Binary search is like finding a word in a dictionary: open it in the middle, see if your word comes before or after, and ignore the other half of the book.',
  learn: [
    'Why a sorted array lets you skip half the work at every step',
    'The lo / hi / mid loop and the invariant that keeps it correct',
    'How to avoid off-by-one bugs and infinite loops',
    'lower_bound and upper_bound templates for “first position” questions',
    'Using `bisect` in Python and `std::lower_bound` in C++',
  ],
  visual: { type: 'custom', widget: 'ArrayPointers' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Binary Search: where is 9?',
      body:
        'LeetCode’s **Binary Search** problem gives you a **sorted** array (numbers in increasing order) and a target. Return the target’s **index** (its position, counting from 0) or -1 if it is missing. Here the array is [1,3,5,7,9,11,13,15] and the target is 9. The answer is index 4.',
      analogy: 'It’s like a friend saying “I’m thinking of a page in this dictionary”. You could flip page by page, or you could be clever about it.',
      deeper:
        '**Input:** `nums` sorted ascending (distinct values), `target`. **Output:** the index of `target`, or `-1`.\n\nThe word *sorted* is the big clue. Whenever an interviewer stresses that input is sorted, they are usually asking for O(log n) instead of O(n).\n\nWith n = 8 the widget needs at most 4 looks, because 8 → 4 → 2 → 1. With n = 1,000,000 it needs only about 20.',
      scene: { mode: 'binary-search' },
    },
    {
      label: 'Brute force',
      tag: 'problem',
      title: 'Brute force: check every element',
      body:
        'The obvious way is to start at the left and check each number until you find the target. That works, but it can take **n** looks for n numbers. For the last element, 15, a scan looks 8 times. Binary search, shown here, finds 15 in just 4 looks.',
      analogy: 'Reading a dictionary from page one until you hit your word works, but you would be there all afternoon.',
      deeper:
        'A linear scan is **O(n)** time and O(1) space. It ignores the fact that the array is sorted, so it throws away useful information.\n\n' +
        pc(
          [
            'def linear_search(nums: list[int], target: int) -> int:',
            '    for i, x in enumerate(nums):   # look at every element: O(n)',
            '        if x == target:',
            '            return i',
            '    return -1',
          ],
          [
            'int linearSearch(const vector<int>& nums, int target) {',
            '    for (int i = 0; i < (int)nums.size(); i++)   // O(n)',
            '        if (nums[i] == target) return i;',
            '    return -1;',
            '}',
          ],
        ) +
        '\n\nFor n = 10⁶ that is up to a million comparisons. Binary search needs about 20.',
      scene: { mode: 'binary-search', target: 15 },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'One look rules out half',
      body:
        'Because the array is sorted, one look at the **middle** tells you a lot. If the middle number is bigger than the target, everything to its right is bigger too, so you can ignore that whole half. Here the target 2 is not in the array. After 3 looks the search space is empty, so the answer is -1.',
      analogy: 'Open the dictionary at “M” while looking for “cat”. You instantly know “cat” is in the first half, so the second half can be ignored.',
      deeper:
        'Sortedness gives **monotonicity**: if `nums[mid] < target` then every `nums[i]` with `i ≤ mid` is also `< target`. One comparison discards about half the remaining candidates.\n\nThe search space shrinks n → n/2 → n/4 → … → 1, which takes ⌈log₂(n+1)⌉ steps. That is **O(log n)** time and O(1) extra space.\n\nThe same idea works on anything with a yes/no answer that flips only once as you move along: a sorted array, a time series that crosses a threshold, or an “answer space” (next lesson).',
      callout: { kind: 'key', text: 'Binary search does not need an array. It needs a question whose answer goes no, no, no… yes, yes, yes as you move right.' },
      scene: { mode: 'binary-search', target: 2 },
    },
    {
      label: 'lo, hi, mid',
      tag: 'technique',
      title: 'Three pointers: lo, hi and mid',
      body:
        'Keep two markers: **lo** (the leftmost index still possible) and **hi** (the rightmost). Look at **mid**, the index halfway between. If it holds the target, you are done. If it is too small, move lo to mid + 1. If it is too big, move hi to mid - 1. Here 14 is found at index 6 after 4 looks.',
      analogy: 'It’s like a guessing game: “Is it bigger than 50?” Each answer moves either the low end or the high end of your guess range.',
      deeper:
        'Trace for `[2,4,6,8,10,12,14,16,18,20]`, target 14:\n\n- lo=0, hi=9, mid=4 → 10 < 14 → lo=5\n- lo=5, hi=9, mid=7 → 16 > 14 → hi=6\n- lo=5, hi=6, mid=5 → 12 < 14 → lo=6\n- lo=6, hi=6, mid=6 → 14 found\n\nComputing `mid` safely:\n\n' +
        pc(
          ['mid = (lo + hi) // 2        # Python ints never overflow'],
          ['int mid = lo + (hi - lo) / 2;  // (lo + hi) can overflow a 32-bit int'],
        ),
      scene: { mode: 'binary-search', data: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], target: 14 },
    },
    {
      label: 'Invariant',
      tag: 'technique',
      title: 'The invariant stops off-by-one bugs',
      body:
        'An **invariant** is a promise that stays true every time the loop runs. Ours is: “if the target is anywhere, it is between lo and hi”. Every move must keep that promise. Since mid was already checked, we jump past it with mid + 1 or mid - 1. When lo passes hi, the range is empty and the target is missing.',
      analogy: 'Think of a fence around the area where the treasure could be. Every move shrinks the fence, but the treasure must always stay inside it.',
      deeper:
        'Pick one range convention and keep it everywhere:\n\n- **Closed** `[lo, hi]`: start `hi = n - 1`, loop `while lo <= hi`, update `lo = mid + 1` / `hi = mid - 1`.\n- **Half-open** `[lo, hi)`: start `hi = n`, loop `while lo < hi`, update `lo = mid + 1` / `hi = mid`.\n\n**Infinite loops** happen when a branch does not shrink the range. With `while lo < hi` and `lo = mid`, the range `[3, 4]` gives mid = 3 forever. The fix is to round mid **up** when the branch is `lo = mid`:\n\n' +
        pc(
          ['mid = (lo + hi + 1) // 2      # use with: lo = mid / hi = mid - 1'],
          ['int mid = lo + (hi - lo + 1) / 2;  // use with: lo = mid / hi = mid - 1'],
        ),
      callout: { kind: 'warn', text: 'Every branch must shrink the range by at least one. If one branch can leave lo and hi unchanged, the loop can spin forever.' },
      scene: { mode: 'binary-search', target: 1 },
    },
    {
      label: 'lower_bound',
      tag: 'technique',
      title: 'lower_bound: the first index that is ≥ target',
      body:
        'Many questions ask “where does the **first** copy start?” or “where would I insert this number?”. **lower_bound** answers both. It returns the first index whose value is **greater than or equal to** the target. In [1,2,2,2,3,5,8] with target 2, that is index 1. Instead of stopping at a match, it keeps moving left to find the earliest one.',
      analogy: 'It’s like finding where the “Smith” names begin in a phone book. Finding any Smith is not enough, you want the first one.',
      deeper:
        '`lower_bound` = first index `i` with `nums[i] >= target` (or `n` if none).\n`upper_bound` = first index `i` with `nums[i] > target`.\n\nSo `upper_bound - lower_bound` counts the copies of `target`, and `lower_bound` is also the **insert position** that keeps the array sorted. Both libraries ship them:\n\n' +
        pc(
          [
            'from bisect import bisect_left, bisect_right',
            'nums = [1, 2, 2, 2, 3, 5, 8]',
            'first = bisect_left(nums, 2)    # 1  (lower_bound)',
            'after = bisect_right(nums, 2)   # 4  (upper_bound)',
            'count = after - first           # 3 copies of 2',
          ],
          [
            '#include <algorithm>',
            'vector<int> nums = {1, 2, 2, 2, 3, 5, 8};',
            'int first = lower_bound(nums.begin(), nums.end(), 2) - nums.begin(); // 1',
            'int after = upper_bound(nums.begin(), nums.end(), 2) - nums.begin(); // 4',
            'int count = after - first;                                           // 3',
          ],
        ),
      scene: { mode: 'lower-bound' },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'The two templates to memorise',
      body:
        'Two short functions cover almost every binary search. The **classic** one finds an exact match. The **lower_bound** one finds the first position where a condition becomes true. Here we look for 4 in [1,2,2,2,3,5,8]. It is missing, so lower_bound returns index 5, where 4 would be inserted (just before 5).',
      analogy: 'Like a recipe card in your kitchen drawer: once it is written down, you just swap the ingredients instead of reinventing the dish.',
      deeper:
        pc(
          [
            'def binary_search(nums: list[int], target: int) -> int:',
            '    lo, hi = 0, len(nums) - 1          # closed range [lo, hi]',
            '    while lo <= hi:                    # stop when the range is empty',
            '        mid = (lo + hi) // 2',
            '        if nums[mid] == target:',
            '            return mid                 # CHANGE: what to return on a hit',
            '        if nums[mid] < target:',
            '            lo = mid + 1               # target is to the right',
            '        else:',
            '            hi = mid - 1               # target is to the left',
            '    return -1',
            '',
            'def lower_bound(nums: list[int], target: int) -> int:',
            '    lo, hi = 0, len(nums)              # half-open range [lo, hi)',
            '    while lo < hi:',
            '        mid = (lo + hi) // 2',
            '        if nums[mid] < target:         # CHANGE: <= gives upper_bound',
            '            lo = mid + 1',
            '        else:',
            '            hi = mid                   # mid may be the answer: keep it',
            '    return lo',
          ],
          [
            'int binarySearch(const vector<int>& nums, int target) {',
            '    int lo = 0, hi = (int)nums.size() - 1;      // closed range [lo, hi]',
            '    while (lo <= hi) {',
            '        int mid = lo + (hi - lo) / 2;            // no overflow',
            '        if (nums[mid] == target) return mid;     // CHANGE: what to return',
            '        if (nums[mid] < target) lo = mid + 1;',
            '        else hi = mid - 1;',
            '    }',
            '    return -1;',
            '}',
            '',
            'int lowerBound(const vector<int>& nums, int target) {',
            '    int lo = 0, hi = (int)nums.size();           // half-open [lo, hi)',
            '    while (lo < hi) {',
            '        int mid = lo + (hi - lo) / 2;',
            '        if (nums[mid] < target) lo = mid + 1;    // CHANGE: <= for upper_bound',
            '        else hi = mid;                           // mid may be the answer',
            '    }',
            '    return lo;',
            '}',
          ],
        ) +
        '\n\nThe lower_bound shape generalises: replace `nums[mid] < target` with “`not condition(mid)`” to find the first index where any monotonic condition turns true.',
      callout: { kind: 'tip', text: 'In an interview, say which convention you use (“closed range, `lo <= hi`”) before coding. It shows you know where the off-by-one traps are.' },
      scene: { mode: 'lower-bound', data: [1, 2, 2, 2, 3, 5, 8], target: 4 },
    },
    {
      label: 'When to use',
      tag: 'tradeoff',
      title: 'When to reach for binary search',
      body:
        'Look for these clues: the input is **sorted**, the question says “first” or “last” position, “insert position”, or the limits are huge (like 10⁹) so even one pass over the values is too slow. Here lower_bound for 3 gives index 4. That equals upper_bound for 2, so there are 4 - 1 = 3 copies of 2.',
      analogy: 'If someone hands you a dictionary, you never read it from the front. If they hand you a shuffled pile of cards, the trick does not work.',
      deeper:
        '**Use it when:**\n\n- the array (or a row, or a range of answers) is sorted or monotonic\n- “find first / last / count of x”, “smallest element ≥ x”, “insert position”\n- you need O(log n) per query after one O(n log n) sort (sort once, then many lookups)\n- “minimise the maximum” / “maximise the minimum” (binary search on the answer)\n\n**Don’t use it when:**\n\n- the data is unsorted and you only search once: a linear scan (O(n)) beats sorting (O(n log n))\n- you need exact-match lookups many times on unsorted data: a hash set gives O(1)\n- the condition is not monotonic (yes/no flips more than once)',
      scene: { mode: 'lower-bound', data: [1, 2, 2, 2, 3, 5, 8], target: 3 },
    },
    {
      label: 'Problems',
      tag: 'example',
      title: 'Classic problems, easy to hard',
      body:
        'Binary search shows up again and again in interviews, often in disguise. Here 13 is found at index 6. Below is a ladder of practice problems, from the plain version to tricky ones. Each comes with a one-line hint so you can see which template it uses.',
      analogy: 'It’s like learning one judo throw and then spotting a dozen situations where the same throw works.',
      deeper:
        '- **Binary Search** (704): the closed-range template.\n- **Search Insert Position** (35): return `lower_bound`.\n- **First Bad Version** (278): lower_bound on `isBadVersion(mid)`.\n- **Find First and Last Position** (34): lower_bound and upper_bound − 1.\n- **Guess Number Higher or Lower** (374): classic template driven by an API.\n- **Search in Rotated Sorted Array** (33): decide which half is sorted (lesson 3).\n- **Koko Eating Bananas** (875): binary search on the answer (lesson 2).\n- **Median of Two Sorted Arrays** (4): binary search on a partition, O(log min(m, n)).',
      scene: { mode: 'binary-search', target: 13 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        'Binary search halves the search space with every look, so it is **O(log n)** time and O(1) space. Pick a range style and stick to it, make every branch shrink the range, and use lower_bound for “first position” questions. Here 9 is bigger than everything, so lower_bound returns 7, the end of the array.',
      deeper:
        '- Precondition: sorted / monotonic.\n- Closed `[lo, hi]` + `lo <= hi` for exact match; half-open `[lo, hi)` + `lo < hi` for lower/upper bound.\n- `mid = lo + (hi - lo) / 2` in C++ to avoid overflow.\n- Every branch must shrink the range; round mid up if a branch does `lo = mid`.\n- Library: `bisect_left` / `bisect_right`, `std::lower_bound` / `std::upper_bound`, `std::binary_search`.\n- Time O(log n), space O(1) iterative (O(log n) if written recursively).',
      scene: { mode: 'lower-bound', data: [1, 2, 2, 2, 3, 5, 8], target: 9 },
    },
  ],
  devNotes: [
    'Say the invariant out loud (“the answer is always in [lo, hi]”). Interviewers listen for it.',
    'Test the edge cases: empty array, one element, target smaller than all, larger than all, and duplicates.',
    'In C++ use `lo + (hi - lo) / 2`; `(lo + hi) / 2` overflows when both are near 2³¹. Python ints are unbounded, so `(lo + hi) // 2` is fine.',
    'Prefer `bisect_left` / `bisect_right` (Python) and `std::lower_bound` / `std::upper_bound` (C++) in real code. Both also accept a key or comparator (`bisect(..., key=)` from Python 3.10).',
    'On a `std::set` or `std::map`, call the member `s.lower_bound(x)`; the free function `std::lower_bound` is O(n) there because set iterators are not random access.',
  ],
  interview: [
    {
      q: 'Find First and Last Position of Element in Sorted Array (LeetCode 34).',
      a:
        'Run two binary searches. `lower_bound(target)` gives the first index; if it is out of range or holds a different value, return [-1, -1]. Otherwise the last index is `upper_bound(target) - 1`. Each search is O(log n), so the total is O(log n) time and O(1) space.\n\n' +
        pc(
          [
            'from bisect import bisect_left, bisect_right',
            '',
            'def search_range(nums: list[int], target: int) -> list[int]:',
            '    lo = bisect_left(nums, target)',
            '    if lo == len(nums) or nums[lo] != target:',
            '        return [-1, -1]',
            '    return [lo, bisect_right(nums, target) - 1]',
          ],
          [
            'vector<int> searchRange(vector<int>& nums, int target) {',
            '    auto lo = lower_bound(nums.begin(), nums.end(), target);',
            '    if (lo == nums.end() || *lo != target) return {-1, -1};',
            '    auto hi = upper_bound(nums.begin(), nums.end(), target);',
            '    return {int(lo - nums.begin()), int(hi - nums.begin()) - 1};',
            '}',
          ],
        ),
    },
    {
      q: 'Why write `mid = lo + (hi - lo) / 2` instead of `(lo + hi) / 2`?',
      a: 'In C++ and Java, `lo + hi` can exceed the largest 32-bit int (about 2.1 × 10⁹) when both indices are large, and signed overflow is undefined behaviour in C++. `lo + (hi - lo) / 2` gives the same value without ever going past `hi`. This famous bug sat in the JDK’s `Arrays.binarySearch` for about nine years. In Python ints are arbitrary precision, so `(lo + hi) // 2` is safe, but mentioning the issue shows you know other languages.',
    },
    {
      q: 'Search Insert Position (LeetCode 35): return the index where target is, or where it would be inserted.',
      a: 'That is exactly `lower_bound`: the first index whose value is ≥ target. If the target exists, it is that index. If not, it is the slot that keeps the array sorted, and it can be `n` when the target is bigger than everything. Use the half-open template (`lo = 0, hi = n, while lo < hi`, `hi = mid` on ≥) or simply `bisect_left(nums, target)` / `lower_bound(...) - nums.begin()`. Time O(log n), space O(1).',
    },
    {
      q: 'How do you choose between `while lo <= hi` and `while lo < hi`?',
      a: 'It follows from what `hi` means. If `hi` is the last **possible** index (closed range), the range is non-empty while `lo <= hi`, and you discard mid with `hi = mid - 1`. Use this for exact-match search. If `hi` is one past the last candidate, or if mid must be kept as a possible answer (`hi = mid`), use `lo < hi`; the loop ends with `lo == hi` pointing at the answer. Use this for lower/upper bound and “first true” searches. Mixing the two conventions is the main source of off-by-one bugs.',
    },
  ],
  pitfalls: [
    'Infinite loop: using `lo = mid` with a mid that rounds down. When `hi = lo + 1`, mid equals lo and nothing changes. Round up, or use `lo = mid + 1`.',
    'Mixing conventions: `hi = n` with `while lo <= hi` reads `nums[n]`, one past the end.',
    'Returning `lo` from the exact-match template without checking `nums[lo] == target` (and `lo < n`).',
    'Running binary search on unsorted data. It returns a wrong answer silently, with no error.',
  ],
};

/* ───────────────────────── Lesson 2: Binary search on the answer ───────────────────────── */
const searchOnAnswer: Lesson = {
  id: 'ds-binary-search-on-answer',
  title: 'Binary Search on the Answer',
  minutes: 18,
  level: 'Advanced',
  summary: 'When the answer is a number and “does value x work?” flips from no to yes only once, binary search the answer itself instead of an array.',
  bigIdea: 'It’s like adjusting the shower temperature: too cold, turn it halfway up; too hot, turn it halfway back, until you find the lowest setting that is warm enough.',
  learn: [
    'How to spot a monotonic answer space (“if x works, every bigger x works too”)',
    'Writing a feasible(x) check, usually a greedy O(n) pass',
    'Solving Koko Eating Bananas and Ship Packages Within D Days',
    'The “minimise the maximum” and “maximise the minimum” templates',
    'Integer square root and other disguised versions',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'k1', kind: 'idea', x: 80, y: 230, label: 'k = 1', sub: 'lo', info: 'Slowest speed: 1 banana per hour. Needs 27 hours for piles [3,6,7,11].' },
      { id: 'k3', kind: 'idea', x: 210, y: 230, label: 'k = 3', sub: '10 h', info: 'ceil(3/3)+ceil(6/3)+ceil(7/3)+ceil(11/3) = 1+2+3+4 = 10 hours. Too slow for h = 8.' },
      { id: 'k4', kind: 'idea', x: 340, y: 230, label: 'k = 4', sub: '8 h', info: '1+2+2+3 = 8 hours. Fits exactly: this is the answer.' },
      { id: 'k5', kind: 'idea', x: 470, y: 230, label: 'k = 5', sub: '8 h', info: '1+2+2+3 = 8 hours. Works, but 4 is smaller.' },
      { id: 'k6', kind: 'idea', x: 600, y: 230, label: 'k = 6', sub: '6 h', info: '1+1+2+2 = 6 hours. Works.' },
      { id: 'k11', kind: 'idea', x: 730, y: 230, label: 'k = 11', sub: 'hi', info: 'Fastest useful speed = the biggest pile. Every pile takes 1 hour: 4 hours.' },
      { id: 'piles', kind: 'table', x: 140, y: 385, label: 'piles', sub: '[3,6,7,11]', info: 'Koko must finish all piles within h = 8 hours, eating from one pile per hour.' },
      { id: 'check', kind: 'query', x: 405, y: 385, label: 'feasible(k)?', sub: 'hours ≤ 8', info: 'One O(n) pass: sum of ceil(pile / k). Answers yes or no.' },
      { id: 'ans', kind: 'cert', x: 670, y: 385, label: 'answer', sub: 'k = 4', info: 'The smallest k for which feasible(k) is true.' },
    ],
    links: [
      { from: 'k1', to: 'k3' },
      { from: 'k3', to: 'k4' },
      { from: 'k4', to: 'k5' },
      { from: 'k5', to: 'k6' },
      { from: 'k6', to: 'k11' },
      { from: 'piles', to: 'check' },
      { from: 'check', to: 'k3', dashed: true },
      { from: 'check', to: 'k4', dashed: true },
      { from: 'check', to: 'k5', dashed: true },
      { from: 'check', to: 'k6', dashed: true },
      { from: 'ans', to: 'k4', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Koko Eating Bananas',
      body:
        'Koko has 4 piles of bananas: 3, 6, 7 and 11. Each hour she picks one pile and eats **k** bananas from it (less if the pile is smaller). The guards return in **8 hours**. What is the **smallest** eating speed k that lets her finish in time? The answer is 4.',
      analogy: 'Imagine finding the slowest jogging pace that still gets you to the bus stop before the bus leaves.',
      deeper:
        '**Koko Eating Bananas** (LeetCode 875): `piles = [3,6,7,11]`, `h = 8` → `4`.\n\nAt speed k, a pile of p bananas takes ⌈p / k⌉ hours (ceil means “round up”, because she can’t start another pile in the same hour). Total time:\n\n`hours(k) = Σ ⌈p / k⌉`\n\nThere is no array to search here. The thing we search is the **answer**: some integer k between 1 and max(piles).',
      scene: { active: ['piles'], dim: ['k1', 'k3', 'k4', 'k5', 'k6', 'k11', 'ans'] },
    },
    {
      label: 'Brute force',
      tag: 'problem',
      title: 'Brute force: try k = 1, 2, 3, …',
      body:
        'The simple way: try speed 1, then 2, then 3, and stop at the first speed that fits in 8 hours. For our piles that is 27 hours, then 15, then 10, then 8. Speed 4 works. But real tests have piles up to a billion bananas, so trying every speed is far too slow.',
      analogy: 'It’s like testing every shower setting one notch at a time, starting from ice cold. You get there, but slowly.',
      deeper:
        'Each `hours(k)` costs O(n). Trying k = 1 … max(p) costs **O(n · max(p))**. With n = 10⁴ and max(p) = 10⁹ that is 10¹³ operations, way past the ~10⁸ per second we can afford.\n\n' +
        pc(
          [
            'def min_eating_speed_brute(piles: list[int], h: int) -> int:',
            '    k = 1',
            '    while sum((p + k - 1) // k for p in piles) > h:   # too slow',
            '        k += 1                                          # try the next speed',
            '    return k',
          ],
          [
            'int minEatingSpeedBrute(vector<int>& piles, int h) {',
            '    for (long long k = 1;; k++) {',
            '        long long t = 0;',
            '        for (int p : piles) t += (p + k - 1) / k;   // ceil(p / k)',
            '        if (t <= h) return (int)k;',
            '    }',
            '}',
          ],
        ),
      scene: {
        active: ['k1', 'k3', 'k4'],
        dim: ['k5', 'k6', 'k11', 'ans'],
        tables: [{ title: 'Linear scan', cols: ['k', 'hours', 'fits?'], rows: [['1', '27', 'no'], ['2', '15', 'no'], ['3', '10', 'no'], ['4', '8', 'yes']], hi: [3], corner: 'tr' }],
      },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'Faster always works if slower works',
      body:
        'Here is the trick. If speed 4 is fast enough, speed 5, 6 and 11 are fast enough too. So the answers to “does speed k fit?” look like **no, no, no, yes, yes, yes…**. They flip only once. That pattern is called **monotonic**, and it is exactly what binary search needs. We want the first “yes”.',
      analogy: 'If 40°C water is warm enough, 45°C is warm enough too. Somewhere there is one point where “too cold” turns into “warm enough”.',
      deeper:
        'Define `feasible(k) = hours(k) <= h`. Since `hours(k)` never increases as k grows, `feasible` is **monotonic**: F F F T T T … T.\n\nThe question becomes “find the first T”, which is a lower_bound over the integers `[1, max(piles)]`. Each probe costs O(n), and we need O(log max(p)) probes:\n\n**O(n · log max(p))**, about 10⁴ × 30 = 3 × 10⁵ operations.\n\nThe pattern needs two ingredients: (1) a range [lo, hi] that surely contains the answer, and (2) a yes/no check that is monotonic in x.',
      callout: { kind: 'key', text: 'Binary search on the answer = “guess a value, check if it works, halve the range”. The check is usually a simple greedy pass.' },
      scene: {
        active: ['k4', 'k5', 'k6', 'k11'],
        dim: ['ans'],
        tables: [{ title: 'feasible(k)', cols: ['k', '1', '3', '4', '5', '6', '11'], rows: [['ok?', 'F', 'F', 'T', 'T', 'T', 'T']], hi: [0], corner: 'tr' }],
      },
    },
    {
      label: 'Probe 6',
      tag: 'technique',
      title: 'Set the range, probe the middle',
      body:
        'The answer is at least 1 (lo) and at most 11, the biggest pile (hi), because at that speed every pile takes one hour. The middle is 6. At speed 6 Koko needs 1 + 1 + 2 + 2 = 6 hours. That fits! So the answer is 6 or smaller: set hi = 6.',
      analogy: 'Halfway through the shower dial the water is already warm enough, so you know the lowest good setting is at this notch or below it.',
      deeper:
        'Range: `lo = 1`, `hi = max(piles) = 11`. Use the half-open “first true” loop `while lo < hi`.\n\n- `mid = (1 + 11) // 2 = 6`\n- `hours(6) = ⌈3/6⌉ + ⌈6/6⌉ + ⌈7/6⌉ + ⌈11/6⌉ = 1 + 1 + 2 + 2 = 6 ≤ 8` → feasible\n- feasible means mid **might be** the answer, so keep it: `hi = mid = 6`\n\nWe never write `hi = mid - 1` here, because that could throw away the true answer.',
      scene: {
        active: ['k1', 'k6', 'k11', 'check'],
        hot: ['check-k6'],
        packets: [{ path: ['check', 'k6'], label: '6 h ≤ 8 ✓', tone: 'ok' }],
        notes: [{ at: 'k6', text: 'mid → hi', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Probe 3, 5',
      tag: 'technique',
      title: 'Too slow moves lo, fast enough moves hi',
      body:
        'Now lo = 1 and hi = 6, so the middle is 3. Speed 3 needs 10 hours, which is too slow. Set lo = 4. Next, lo = 4 and hi = 6, so the middle is 5. Speed 5 needs 8 hours, which fits. Set hi = 5.',
      analogy: 'Too cold? Turn the dial up past this point. Warm enough? Remember this point and try a little lower.',
      deeper:
        '- `lo=1, hi=6, mid=3`: `hours(3) = 1+2+3+4 = 10 > 8` → infeasible, and so is everything below 3 → `lo = mid + 1 = 4`\n- `lo=4, hi=6, mid=5`: `hours(5) = 1+2+2+3 = 8 ≤ 8` → feasible → `hi = 5`\n\nNotice that the infeasible branch uses `mid + 1` (mid is definitely not the answer), while the feasible branch keeps mid. That asymmetry plus `while lo < hi` guarantees the range shrinks every round, so there is no infinite loop.',
      scene: {
        active: ['k3', 'k5', 'check'],
        dim: ['k1', 'k11'],
        hot: ['check-k3', 'check-k5'],
        packets: [
          { path: ['check', 'k3'], label: '10 h > 8 ✕', tone: 'bad' },
          { path: ['check', 'k5'], label: '8 h ≤ 8 ✓', tone: 'ok', delay: 1.6 },
        ],
      },
    },
    {
      label: 'Converge',
      tag: 'technique',
      title: 'lo meets hi: the answer is 4',
      body:
        'Now lo = 4 and hi = 5, so the middle is 4. Speed 4 needs 1 + 2 + 2 + 3 = 8 hours. It fits, so hi = 4. Now lo and hi are equal, and the loop stops. The smallest speed that works is **4**. We checked only 4 speeds (6, 3, 5, 4) instead of counting up one by one.',
      analogy: 'The dial is now boxed in between “too cold” and “warm enough” with no gap left, so you have found the perfect setting.',
      deeper:
        '- `lo=4, hi=5, mid=4`: `hours(4) = 1+2+2+3 = 8` → feasible → `hi = 4`\n- `lo == hi == 4` → return 4\n\nProbes: 6, 3, 5, 4. That is ⌈log₂ 11⌉ = 4 checks, each O(n).\n\nCheck it: speed 3 gives 10 hours (too slow), speed 4 gives 8 (fits). So 4 really is the smallest.',
      callout: { kind: 'tip', text: 'When the loop ends, lo == hi. If the range might contain no valid answer, check `feasible(lo)` once more before returning it.' },
      scene: {
        active: ['k4', 'ans', 'check'],
        dim: ['k1', 'k3', 'k5', 'k6', 'k11'],
        hot: ['check-k4', 'ans-k4'],
        packets: [{ path: ['check', 'k4', 'ans'], label: 'k = 4', tone: 'ok' }],
      },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'The template: min_feasible and max_feasible',
      body:
        'Every problem of this kind has the same skeleton: choose lo and hi, write a **feasible** check, then binary search for the first value that passes. Some problems want the **largest** value that passes instead. That version is the mirror image, with one small change in how mid is rounded.',
      analogy: 'Like a universal remote: the buttons stay the same, you only program which device (check) it talks to.',
      deeper:
        pc(
          [
            'def min_feasible(lo: int, hi: int, feasible) -> int:',
            '    """Smallest x in [lo, hi] with feasible(x); pattern F..F T..T."""',
            '    while lo < hi:',
            '        mid = (lo + hi) // 2',
            '        if feasible(mid):      # CHANGE: the check for your problem',
            '            hi = mid           # mid works; maybe smaller works too',
            '        else:',
            '            lo = mid + 1       # mid fails, so does everything below',
            '    return lo',
            '',
            'def max_feasible(lo: int, hi: int, feasible) -> int:',
            '    """Largest x in [lo, hi] with feasible(x); pattern T..T F..F."""',
            '    while lo < hi:',
            '        mid = (lo + hi + 1) // 2   # round UP or the loop never ends',
            '        if feasible(mid):',
            '            lo = mid',
            '        else:',
            '            hi = mid - 1',
            '    return lo',
          ],
          [
            '#include <functional>',
            'long long minFeasible(long long lo, long long hi, function<bool(long long)> ok) {',
            '    while (lo < hi) {',
            '        long long mid = lo + (hi - lo) / 2;',
            '        if (ok(mid)) hi = mid;      // CHANGE: ok() is your check',
            '        else lo = mid + 1;',
            '    }',
            '    return lo;',
            '}',
            '',
            'long long maxFeasible(long long lo, long long hi, function<bool(long long)> ok) {',
            '    while (lo < hi) {',
            '        long long mid = lo + (hi - lo + 1) / 2;   // round up',
            '        if (ok(mid)) lo = mid;',
            '        else hi = mid - 1;',
            '    }',
            '    return lo;',
            '}',
          ],
        ) +
        '\n\nKoko: `min_feasible(1, max(piles), lambda k: sum((p + k - 1) // k for p in piles) <= h)`.',
      scene: {
        active: ['check', 'k1', 'k11'],
        dim: ['k3', 'k5', 'k6'],
        notes: [
          { at: 'k1', text: 'lo', tone: 'req', pos: 'top' },
          { at: 'k11', text: 'hi', tone: 'req', pos: 'top' },
        ],
      },
    },
    {
      label: 'When to use',
      tag: 'tradeoff',
      title: 'Spotting “minimise the maximum”',
      body:
        'Look for questions that ask for the **smallest** value such that something is possible, or the **largest** value such that something is still possible. Typical phrases: “minimum speed”, “least capacity”, “minimise the largest sum”, “maximise the minimum distance”. If checking one guess is easy but finding the answer directly is hard, this is your pattern.',
      analogy: 'It’s like buying the smallest suitcase that still fits all your clothes. Trying a size is easy; working out the perfect size from scratch is hard.',
      deeper:
        '**Recognition checklist:**\n\n- the answer is a number in a known range (often up to 10⁹ or a sum of the input)\n- wording: “minimum … such that”, “at most D days / k parts”, “minimise the maximum”, “maximise the minimum”\n- given a candidate x, a **greedy O(n)** pass can say yes/no\n- `feasible(x)` is monotonic: if x works, x+1 works (or the reverse)\n\n**Not this pattern when:** the check is not monotonic (e.g. “exactly k”), or the answer needs a structure, not a single number (use DP or greedy directly).\n\n**Bounds:** lo = the smallest value that could possibly work (e.g. `max(weights)` for capacity), hi = a value that surely works (e.g. `sum(weights)`).',
      scene: {
        active: ['k4', 'k5', 'k6', 'k11'],
        dim: ['k1', 'k3'],
        tables: [{ title: 'Clue → bounds', cols: ['phrase', 'lo', 'hi'], rows: [['min speed', '1', 'max(p)'], ['min capacity', 'max(w)', 'sum(w)'], ['min largest sum', 'max(a)', 'sum(a)']], corner: 'tr' }],
      },
    },
    {
      label: 'Problems',
      tag: 'example',
      title: 'Ship packages, split array, sqrt(x)',
      body:
        'The same skeleton solves many famous problems. **Ship Packages Within D Days** asks for the smallest ship capacity. **Split Array Largest Sum** asks for the smallest possible biggest piece. **Sqrt(x)** asks for the largest whole number whose square is at most x. Only the check and the range change.',
      analogy: 'One cookie cutter, many doughs: the shape of the solution stays the same, only the ingredients change.',
      deeper:
        '- **Sqrt(x)** (69): largest m with m·m ≤ x, `max_feasible(0, x)`.\n- **Koko Eating Bananas** (875): min k, check Σ⌈p/k⌉ ≤ h.\n- **Ship Packages Within D Days** (1011): min capacity in [max(w), sum(w)], greedily fill days.\n- **Minimum Days to Make m Bouquets** (1482): min day, count adjacent bloomed flowers.\n- **Split Array Largest Sum** (410): same check as shipping, with k parts.\n- **Magnetic Force Between Two Balls** (1552): *maximise the minimum* gap, `max_feasible`.\n- **Kth Smallest Element in a Sorted Matrix** (378): binary search the value, count ≤ mid.\n\n' +
        pc(
          [
            'def ship_within_days(weights: list[int], days: int) -> int:   # LC 1011',
            '    def days_needed(cap: int) -> int:',
            '        d, load = 1, 0',
            '        for w in weights:',
            '            if load + w > cap:      # this box starts a new day',
            '                d, load = d + 1, 0',
            '            load += w',
            '        return d',
            '    lo, hi = max(weights), sum(weights)',
            '    while lo < hi:',
            '        mid = (lo + hi) // 2',
            '        if days_needed(mid) <= days:',
            '            hi = mid',
            '        else:',
            '            lo = mid + 1',
            '    return lo',
          ],
          [
            'int shipWithinDays(vector<int>& weights, int days) {',
            '    auto daysNeeded = [&](int cap) {',
            '        int d = 1, load = 0;',
            '        for (int w : weights) {',
            '            if (load + w > cap) { d++; load = 0; }   // start a new day',
            '            load += w;',
            '        }',
            '        return d;',
            '    };',
            '    int lo = *max_element(weights.begin(), weights.end());',
            '    int hi = accumulate(weights.begin(), weights.end(), 0);',
            '    while (lo < hi) {',
            '        int mid = lo + (hi - lo) / 2;',
            '        if (daysNeeded(mid) <= days) hi = mid;',
            '        else lo = mid + 1;',
            '    }',
            '    return lo;',
            '}',
          ],
        ),
      scene: {
        active: ['check', 'piles', 'ans'],
        hot: ['piles-check'],
        packets: [{ path: ['piles', 'check'], label: 'greedy pass', tone: 'data' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        'When the answer is a number and “does x work?” flips only once, binary search the answer. Pick a range that surely contains it, write a quick yes/no check, and halve the range. Koko’s answer, 4, took just 4 checks. The cost is the check’s cost times the log of the range.',
      deeper:
        '- Ingredients: range `[lo, hi]` + monotonic `feasible(x)`.\n- “Minimum x that works” → `min_feasible` (`hi = mid`, `lo = mid + 1`, mid rounds down).\n- “Maximum x that works” → `max_feasible` (`lo = mid`, `hi = mid - 1`, mid rounds **up**).\n- Time: **O(cost(feasible) · log(hi − lo))**, usually O(n log R). Space O(1).\n- Use 64-bit sums in C++ (`long long`) inside the check.\n- Classic set: Koko 875, Ship 1011, Split Array 410, Bouquets 1482, Magnetic Force 1552, Sqrt 69.',
      scene: { active: ['k4', 'ans'], dim: ['k1', 'k3', 'k5', 'k6', 'k11', 'piles'], hot: ['ans-k4'] },
    },
  ],
  devNotes: [
    'Explain the monotonicity before coding: “if capacity c works, any c′ > c works, so I can binary search c.” This is the step interviewers grade.',
    'Choose tight but safe bounds. For capacity problems lo = max(item) (a smaller ship can’t carry the heaviest box) and hi = sum(items).',
    'In C++ sums inside the check can pass 2³¹: use `long long`, and compute `(p + k - 1) / k` with 64-bit operands.',
    'The feasibility check is usually greedy: fill a bucket until the next item does not fit, then open a new one.',
    'For real-valued answers (e.g. minimise max distance to a gas station), loop a fixed 100 times or until `hi - lo < 1e-6` instead of using integer updates.',
  ],
  interview: [
    {
      q: 'Split Array Largest Sum (LeetCode 410): split nums into k non-empty contiguous parts to minimise the largest part sum.',
      a:
        'Binary search the answer S, the allowed largest sum. Given S, greedily walk the array and start a new part whenever adding the next number would exceed S; if that needs ≤ k parts, S is feasible. Feasibility is monotonic (a bigger S never needs more parts). Range: lo = max(nums), hi = sum(nums). Time O(n log(sum)), space O(1). For [7,2,5,10,8], k = 2, the answer is 18 ([7,2,5] | [10,8]).\n\n' +
        pc(
          [
            'def split_array(nums: list[int], k: int) -> int:',
            '    def parts(cap: int) -> int:',
            '        count, total = 1, 0',
            '        for x in nums:',
            '            if total + x > cap:',
            '                count, total = count + 1, 0',
            '            total += x',
            '        return count',
            '    lo, hi = max(nums), sum(nums)',
            '    while lo < hi:',
            '        mid = (lo + hi) // 2',
            '        if parts(mid) <= k:',
            '            hi = mid',
            '        else:',
            '            lo = mid + 1',
            '    return lo',
          ],
          [
            'int splitArray(vector<int>& nums, int k) {',
            '    auto parts = [&](long long cap) {',
            '        int count = 1; long long total = 0;',
            '        for (int x : nums) {',
            '            if (total + x > cap) { count++; total = 0; }',
            '            total += x;',
            '        }',
            '        return count;',
            '    };',
            '    long long lo = *max_element(nums.begin(), nums.end());',
            '    long long hi = accumulate(nums.begin(), nums.end(), 0LL);',
            '    while (lo < hi) {',
            '        long long mid = lo + (hi - lo) / 2;',
            '        if (parts(mid) <= k) hi = mid;',
            '        else lo = mid + 1;',
            '    }',
            '    return (int)lo;',
            '}',
          ],
        ),
    },
    {
      q: 'Sqrt(x) (LeetCode 69): return ⌊√x⌋ without using a library sqrt.',
      a:
        'We want the **largest** m with m·m ≤ x. The condition is true for small m and false for large m, so use the max-feasible template with mid rounded up. Range [0, x] (or [0, x/2 + 1]). In C++ compute `mid * mid` in `long long` to avoid overflow. Time O(log x), space O(1). For x = 8 the answer is 2.\n\n' +
        pc(
          [
            'def my_sqrt(x: int) -> int:',
            '    lo, hi = 0, x',
            '    while lo < hi:',
            '        mid = (lo + hi + 1) // 2     # round up: we move lo = mid',
            '        if mid * mid <= x:',
            '            lo = mid',
            '        else:',
            '            hi = mid - 1',
            '    return lo',
          ],
          [
            'int mySqrt(int x) {',
            '    long long lo = 0, hi = x;',
            '    while (lo < hi) {',
            '        long long mid = lo + (hi - lo + 1) / 2;   // round up',
            '        if (mid * mid <= x) lo = mid;',
            '        else hi = mid - 1;',
            '    }',
            '    return (int)lo;',
            '}',
          ],
        ),
    },
    {
      q: 'Magnetic Force Between Two Balls (LeetCode 1552): place m balls in given positions to maximise the minimum distance between any two.',
      a:
        'This is “maximise the minimum”. Sort the positions. For a candidate gap g, greedily put a ball at the first position and then at every position at least g after the previous ball; g is feasible if we place ≥ m balls. Bigger g is harder, so feasibility goes T…T F…F: use max_feasible over [1, last − first]. Time O(n log n + n log R). For positions [1,2,3,4,7], m = 3, the answer is 3.\n\n' +
        pc(
          [
            'def max_distance(position: list[int], m: int) -> int:',
            '    position.sort()',
            '    def fits(gap: int) -> bool:',
            '        count, last = 1, position[0]',
            '        for p in position[1:]:',
            '            if p - last >= gap:',
            '                count, last = count + 1, p',
            '        return count >= m',
            '    lo, hi = 1, position[-1] - position[0]',
            '    while lo < hi:',
            '        mid = (lo + hi + 1) // 2',
            '        if fits(mid):',
            '            lo = mid',
            '        else:',
            '            hi = mid - 1',
            '    return lo',
          ],
          [
            'int maxDistance(vector<int>& position, int m) {',
            '    sort(position.begin(), position.end());',
            '    auto fits = [&](int gap) {',
            '        int count = 1, last = position[0];',
            '        for (int p : position)',
            '            if (p - last >= gap) { count++; last = p; }',
            '        return count >= m;',
            '    };',
            '    int lo = 1, hi = position.back() - position[0];',
            '    while (lo < hi) {',
            '        int mid = lo + (hi - lo + 1) / 2;',
            '        if (fits(mid)) lo = mid;',
            '        else hi = mid - 1;',
            '    }',
            '    return lo;',
            '}',
          ],
        ),
    },
    {
      q: 'How do you convince yourself that binary search on the answer is valid for a problem?',
      a: 'Prove two things. **Bounds:** the answer must lie in [lo, hi]; for capacity, anything below max(item) cannot carry the heaviest item, and sum(items) always works in one go. **Monotonicity:** if x is feasible then every x′ beyond it is feasible too; for shipping, a bigger ship never needs more days. Then show the check is correct (the greedy “fill until it overflows” is optimal for a fixed capacity). If you can’t argue monotonicity, for example “exactly k parts”, the pattern doesn’t apply.',
    },
  ],
  pitfalls: [
    'Using max_feasible with mid rounded down: when hi = lo + 1 and the check passes, `lo = mid` never moves and the loop never ends.',
    'Bounds too tight: starting lo at 0 for Koko divides by zero; starting lo below max(weights) makes the greedy check wrong.',
    'Integer overflow in the check (sum of hours or `mid * mid`) in C++.',
    'Writing a check that is not monotonic, or that is “≥” where the problem says “strictly more”, which shifts the answer by one.',
  ],
};

/* ───────────────────────── Lesson 3: Rotated arrays, matrices, peaks ───────────────────────── */
const rotatedSearch: Lesson = {
  id: 'ds-rotated-and-matrix-search',
  title: 'Rotated Arrays, Matrices & Peaks',
  minutes: 17,
  level: 'Intermediate',
  summary: 'Binary search still works when an array is only partly sorted: decide which half is in order and keep the half that can contain the answer.',
  bigIdea: 'A rotated sorted array is like a clock face: start reading at 4 o’clock and the numbers climb, jump back down once, then climb again.',
  learn: [
    'Why at least one half of a rotated array is always sorted',
    'Search in Rotated Sorted Array in O(log n)',
    'Find the minimum of a rotated array by comparing with the right end',
    'Search a 2D matrix as if it were one long sorted array',
    'Find a peak element by always walking uphill',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'a0', kind: 'table', x: 100, y: 220, label: '4', sub: 'i = 0', info: 'Start of the rotated array [4,5,6,7,1,2]. The original was [1,2,4,5,6,7].' },
      { id: 'a1', kind: 'table', x: 220, y: 220, label: '5', sub: 'i = 1' },
      { id: 'a2', kind: 'table', x: 340, y: 220, label: '6', sub: 'i = 2' },
      { id: 'a3', kind: 'table', x: 460, y: 220, label: '7', sub: 'i = 3', info: 'The largest value. Right after it the values drop: that drop is the rotation point.' },
      { id: 'a4', kind: 'table', x: 580, y: 220, label: '1', sub: 'i = 4', info: 'The minimum: the first element of the original sorted array.' },
      { id: 'a5', kind: 'table', x: 700, y: 220, label: '2', sub: 'i = 5' },
      { id: 'check', kind: 'query', x: 400, y: 380, label: 'Which half is sorted?', sub: 'nums[lo] ≤ nums[mid]?', info: 'At least one of [lo..mid] and [mid..hi] is always fully sorted, so we can test whether the target lies inside it.' },
    ],
    links: [
      { from: 'a0', to: 'a1' },
      { from: 'a1', to: 'a2' },
      { from: 'a2', to: 'a3' },
      { from: 'a3', to: 'a4', label: 'drop', dashed: true },
      { from: 'a4', to: 'a5' },
      { from: 'check', to: 'a2', dashed: true },
      { from: 'check', to: 'a3', dashed: true },
      { from: 'check', to: 'a4', dashed: true },
      { from: 'check', to: 'a5', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Search in Rotated Sorted Array',
      body:
        'Someone took a sorted array [1,2,4,5,6,7] and **rotated** it: they cut it at some point and moved the front part to the back. Now it is [4,5,6,7,1,2]. You don’t know where the cut is. Find the index of 2 in O(log n) time. The answer is index 5.',
      analogy: 'Like a clock you start reading at 4 o’clock: 4, 5, 6, 7… then it wraps around to 1, 2. Still in order, just starting in the middle.',
      deeper:
        '**Search in Rotated Sorted Array** (LeetCode 33): distinct values, sorted ascending, then rotated by an unknown k. Return the index of `target` or -1. The LeetCode example is `[4,5,6,7,0,1,2]`, target 0 → 4.\n\nThe rotation makes the array **piecewise sorted**: two increasing runs with a single drop between them (here between 7 and 1). The interviewer explicitly asks for **O(log n)**, which rules out a linear scan.',
      scene: { active: ['a5'], dim: ['check'], notes: [{ at: 'a5', text: 'target 2', tone: 'req', pos: 'top' }] },
    },
    {
      label: 'Brute force',
      tag: 'problem',
      title: 'Plain binary search gets lost',
      body:
        'Scanning left to right takes O(n) time. Plain binary search fails too. It looks at the middle, 6, sees that 6 is bigger than 2, and goes **left**. But 2 is on the **right**, after the drop. The usual rule “smaller values are on the left” is broken by the rotation.',
      analogy: 'It’s like using a dictionary where someone moved the A–D pages to the back. “Cat is before M” is no longer a safe bet.',
      deeper:
        'Linear scan: O(n), always correct, but not what is asked.\n\nPlain binary search on `[4,5,6,7,1,2]` for 2: `lo=0, hi=5, mid=2` → `6 > 2` → `hi=1`, then it checks 4 and 5 and returns -1. **Wrong.**\n\nYou could also find the rotation point first (O(log n), see the find-minimum step) and then binary search the correct run: two passes, still O(log n). The one-pass method below is shorter and is what interviewers usually expect.',
      scene: {
        active: ['a2'],
        hot: ['a1-a2', 'a0-a1'],
        notes: [{ at: 'a2', text: '6 > 2 → go left?  ✕', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'One half is always sorted',
      body:
        'Cut the array at any middle point. The drop can only be on **one** side, so the **other** side is perfectly sorted. You can tell which side is sorted with one comparison: if the leftmost number is not bigger than the middle number, the left half is sorted. In a sorted half, checking “is the target inside?” is easy.',
      analogy: 'Snap a clock face in two. The break in numbering (12 to 1) can only be in one of the pieces, so the other piece reads in perfect order.',
      deeper:
        'There is exactly one drop in the array. For any `mid`, the drop lies in `[lo..mid]` or in `[mid..hi]`, never both. So:\n\n- if `nums[lo] <= nums[mid]` → **left half sorted**: target is inside iff `nums[lo] <= target < nums[mid]`\n- else → **right half sorted**: target is inside iff `nums[mid] < target <= nums[hi]`\n\nIf the target is inside the sorted half, go there; otherwise go to the other half. Each step still discards half, so it stays **O(log n)**.',
      callout: { kind: 'key', text: 'Ask “which half is sorted?” first, then “is my target inside that sorted half?”. Two questions, each one comparison.' },
      scene: {
        active: ['check', 'a0', 'a1', 'a2'],
        hot: ['a0-a1', 'a1-a2', 'check-a2'],
        notes: [{ at: 'a1', text: 'sorted half', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Trace',
      tag: 'technique',
      title: 'Finding 2, step by step',
      body:
        'Start with lo = 0, hi = 5. The middle holds 6. The left half 4, 5, 6 is sorted, but 2 is not in it, so go right: lo = 3. The new middle holds 1. The left end, 7, is bigger, so the **right** half 1, 2 is sorted. 2 is inside it, so lo = 5. Index 5 holds 2: found it!',
      analogy: 'Like asking “is the treasure in the tidy room?” If not, it must be in the messy one, so you search there next.',
      deeper:
        '- `lo=0, hi=5, mid=2 (6)`: `nums[0]=4 ≤ 6` → left sorted; is `4 ≤ 2 < 6`? no → `lo = 3`\n- `lo=3, hi=5, mid=4 (1)`: `nums[3]=7 > 1` → right sorted; is `1 < 2 ≤ 2`? yes → `lo = 5`\n- `lo=5, hi=5, mid=5 (2)`: match → return 5\n\nThree probes for n = 6, which is ⌈log₂ 7⌉ = 3.',
      scene: {
        active: ['a2', 'a4', 'a5', 'check'],
        hot: ['check-a2', 'check-a4', 'check-a5'],
        packets: [
          { path: ['check', 'a2'], label: 'mid=2: go right', tone: 'req' },
          { path: ['check', 'a4'], label: 'mid=4: 2 in [1,2]', tone: 'req', delay: 1.6 },
          { path: ['check', 'a5'], label: 'found i=5', tone: 'ok', delay: 3.2 },
        ],
      },
    },
    {
      label: 'Find minimum',
      tag: 'technique',
      title: 'Find the minimum: compare with the right end',
      body:
        'A related question: where is the **smallest** number, the point where the array wraps around? Compare the middle with the **rightmost** number. If the middle is bigger, the drop must be to its right. If the middle is smaller or equal, the minimum is at the middle or to its left. For [4,5,6,7,1,2] this finds 1 at index 4.',
      analogy: 'On the clock, if the hour you look at is bigger than the last hour on your piece, the jump back to 1 must still be ahead of you.',
      deeper:
        '**Find Minimum in Rotated Sorted Array** (153). Trace: `lo=0, hi=5, mid=2 (6 > 2)` → `lo=3`; `mid=4 (1 ≤ 2)` → `hi=4`; `mid=3 (7 > 1)` → `lo=4`; stop, min = `nums[4] = 1`.\n\n' +
        pc(
          [
            'def find_min(nums: list[int]) -> int:',
            '    lo, hi = 0, len(nums) - 1',
            '    while lo < hi:',
            '        mid = (lo + hi) // 2',
            '        if nums[mid] > nums[hi]:',
            '            lo = mid + 1      # the drop is right of mid',
            '        else:',
            '            hi = mid          # mid could be the minimum',
            '    return nums[lo]',
          ],
          [
            'int findMin(vector<int>& nums) {',
            '    int lo = 0, hi = (int)nums.size() - 1;',
            '    while (lo < hi) {',
            '        int mid = lo + (hi - lo) / 2;',
            '        if (nums[mid] > nums[hi]) lo = mid + 1;   // drop is right of mid',
            '        else hi = mid;                            // mid may be the min',
            '    }',
            '    return nums[lo];',
            '}',
          ],
        ) +
        '\n\nCompare with `nums[hi]`, not `nums[lo]`: when the array is not rotated at all, comparing with the left end sends you the wrong way.',
      callout: { kind: 'tip', text: 'The index of the minimum is also the number of positions the array was rotated by.' },
      scene: {
        active: ['a4'],
        hot: ['a3-a4'],
        notes: [
          { at: 'a4', text: 'minimum', tone: 'ok', pos: 'bottom' },
          { at: 'a3', text: 'drop', tone: 'bad', pos: 'top' },
        ],
      },
    },
    {
      label: '2D matrix',
      tag: 'technique',
      title: 'Search a 2D matrix like one long row',
      body:
        'Some grids are sorted row by row, and each row starts after the previous row ends. Read the rows one after another and you get one long sorted list! So binary search positions 0 to m·n − 1, and turn each position into a row (position ÷ n) and a column (the remainder). Here 3 sits at position 1: row 0, column 1.',
      analogy: 'Like a book: lines of text on a page are really one long sentence wrapped onto several lines.',
      deeper:
        '**Search a 2D Matrix** (74): O(log(m·n)). **Search a 2D Matrix II** (240), where rows and columns are sorted separately, uses a different trick: start at the top-right corner and walk left or down, O(m + n).\n\n' +
        pc(
          [
            'def search_matrix(matrix: list[list[int]], target: int) -> bool:',
            '    m, n = len(matrix), len(matrix[0])',
            '    lo, hi = 0, m * n - 1',
            '    while lo <= hi:',
            '        mid = (lo + hi) // 2',
            '        val = matrix[mid // n][mid % n]     # 1D index -> (row, col)',
            '        if val == target:',
            '            return True',
            '        if val < target:',
            '            lo = mid + 1',
            '        else:',
            '            hi = mid - 1',
            '    return False',
          ],
          [
            'bool searchMatrix(vector<vector<int>>& matrix, int target) {',
            '    int m = matrix.size(), n = matrix[0].size();',
            '    int lo = 0, hi = m * n - 1;',
            '    while (lo <= hi) {',
            '        int mid = lo + (hi - lo) / 2;',
            '        int val = matrix[mid / n][mid % n];   // 1D index -> (row, col)',
            '        if (val == target) return true;',
            '        if (val < target) lo = mid + 1;',
            '        else hi = mid - 1;',
            '    }',
            '    return false;',
            '}',
          ],
        ),
      scene: {
        dim: ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'check'],
        tables: [
          { title: 'matrix (target 3)', cols: ['', 'c0', 'c1', 'c2', 'c3'], rows: [['r0', '1', '3', '5', '7'], ['r1', '10', '11', '16', '20'], ['r2', '23', '30', '34', '60']], hi: [0], corner: 'tl' },
        ],
      },
    },
    {
      label: 'Peak',
      tag: 'technique',
      title: 'Find a peak: always walk uphill',
      body:
        'A **peak** is a number bigger than its neighbours (outside the array counts as minus infinity). Compare mid with its right neighbour. If the right one is bigger, you are going **uphill**, so a peak lies to the right. Otherwise a peak is at mid or to its left. Here it lands on index 5 (value 2). Index 3 (value 7) is also a peak; any peak is accepted.',
      analogy: 'Walking in fog on a hill: if the ground rises to your right, keep going right. You must eventually reach a top, even if it is just a small bump.',
      deeper:
        '**Find Peak Element** (162): adjacent values differ, `nums[-1] = nums[n] = −∞`. The array is **not sorted**, yet binary search works because the uphill direction always contains a peak.\n\nTrace on `[4,5,6,7,1,2]`: `mid=2 (6<7)` → `lo=3`; `mid=4 (1<2)` → `lo=5`; stop at 5.\n\n' +
        pc(
          [
            'def find_peak_element(nums: list[int]) -> int:',
            '    lo, hi = 0, len(nums) - 1',
            '    while lo < hi:',
            '        mid = (lo + hi) // 2',
            '        if nums[mid] < nums[mid + 1]:',
            '            lo = mid + 1     # uphill to the right: a peak is there',
            '        else:',
            '            hi = mid         # downhill: mid or a value left of it',
            '    return lo',
          ],
          [
            'int findPeakElement(vector<int>& nums) {',
            '    int lo = 0, hi = (int)nums.size() - 1;',
            '    while (lo < hi) {',
            '        int mid = lo + (hi - lo) / 2;',
            '        if (nums[mid] < nums[mid + 1]) lo = mid + 1;   // go uphill',
            '        else hi = mid;',
            '    }',
            '    return lo;',
            '}',
          ],
        ),
      callout: { kind: 'key', text: 'Binary search needs a rule that says which half surely holds an answer. The array does not have to be sorted.' },
      scene: {
        active: ['a3', 'a5'],
        hot: ['a4-a5', 'a2-a3'],
        notes: [
          { at: 'a3', text: 'peak', tone: 'ok', pos: 'top' },
          { at: 'a5', text: 'peak (found)', tone: 'ok', pos: 'top' },
        ],
      },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'Template: rotated-array search',
      body:
        'Here is the full search for a rotated array. It is the classic binary search with one extra question inside the loop: “which half is sorted?”. Then it checks whether the target falls inside that sorted half. The parts that change between problems are marked with comments.',
      analogy: 'It’s the dictionary trick plus one quick look to see which half of the book is still in order.',
      deeper:
        pc(
          [
            'def search(nums: list[int], target: int) -> int:     # LC 33',
            '    lo, hi = 0, len(nums) - 1',
            '    while lo <= hi:',
            '        mid = (lo + hi) // 2',
            '        if nums[mid] == target:',
            '            return mid',
            '        if nums[lo] <= nums[mid]:               # left half is sorted',
            '            if nums[lo] <= target < nums[mid]:',
            '                hi = mid - 1                    # target inside it',
            '            else:',
            '                lo = mid + 1',
            '        else:                                   # right half is sorted',
            '            if nums[mid] < target <= nums[hi]:',
            '                lo = mid + 1',
            '            else:',
            '                hi = mid - 1',
            '    return -1',
          ],
          [
            'int search(vector<int>& nums, int target) {',
            '    int lo = 0, hi = (int)nums.size() - 1;',
            '    while (lo <= hi) {',
            '        int mid = lo + (hi - lo) / 2;',
            '        if (nums[mid] == target) return mid;',
            '        if (nums[lo] <= nums[mid]) {                    // left sorted',
            '            if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;',
            '            else lo = mid + 1;',
            '        } else {                                        // right sorted',
            '            if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;',
            '            else hi = mid - 1;',
            '        }',
            '    }',
            '    return -1;',
            '}',
          ],
        ) +
        '\n\nUse `<=` in `nums[lo] <= nums[mid]`: when `lo == mid` the one-element left half counts as sorted.',
      scene: {
        active: ['check'],
        hot: ['check-a2', 'check-a3', 'check-a4', 'check-a5'],
        packets: [{ path: ['check', 'a3'], label: 'nums[lo] ≤ nums[mid]?', tone: 'ctrl' }],
      },
    },
    {
      label: 'When & list',
      tag: 'tradeoff',
      title: 'When to use it, and what to practise',
      body:
        'Clues for this family: “rotated sorted array”, “sorted matrix”, “find a peak”, “the minimum”, or simply “do it in O(log n)” on data that is only **partly** sorted. Ask yourself: “after one look at mid, can I say for sure which side holds the answer?” If yes, binary search works.',
      analogy: 'Any time you can say “it’s definitely not in this half”, you can throw that half away, sorted or not.',
      deeper:
        '**Problem ladder:**\n\n- **Find Minimum in Rotated Sorted Array** (153): compare `nums[mid]` with `nums[hi]`.\n- **Search in Rotated Sorted Array** (33): which half is sorted, then range check.\n- **Search a 2D Matrix** (74): flatten the index.\n- **Find Peak Element** (162): walk uphill.\n- **Search a 2D Matrix II** (240): start top-right, staircase walk O(m + n).\n- **Search in Rotated Sorted Array II** (81): duplicates, shrink with `lo += 1` when `nums[lo] == nums[mid] == nums[hi]` (worst case O(n)).\n- **Find Minimum II** (154): duplicates, `hi -= 1` on equality.\n- **Single Element in a Sorted Array** (540): binary search on the index parity.\n\n**Not this pattern:** unsorted data with no “which side” rule; there, a linear scan or a hash map is the answer.',
      scene: {
        active: ['a0', 'a1', 'a2', 'a3', 'a4', 'a5'],
        tables: [{ title: 'Which rule?', cols: ['problem', 'compare'], rows: [['search', 'nums[lo] vs mid'], ['minimum', 'mid vs nums[hi]'], ['peak', 'mid vs mid+1']], corner: 'tl' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        'Binary search only needs a rule that tells you which half can hold the answer. Rotated array: find the sorted half, then check the target against it. Minimum: compare mid with the right end. Matrix: treat it as one long row. Peak: walk uphill. All of these run in **O(log n)** time and O(1) space.',
      deeper:
        '- Rotated search (33): `nums[lo] <= nums[mid]` → left sorted. O(log n).\n- Rotated minimum (153): `nums[mid] > nums[hi]` → `lo = mid + 1`, else `hi = mid`. O(log n).\n- With duplicates (81, 154): equality forces a linear shrink, worst case O(n).\n- Sorted matrix (74): index `mid → (mid // n, mid % n)`, O(log mn). Row/col-sorted (240): staircase O(m + n).\n- Peak (162): compare with `mid + 1`, move toward the larger neighbour. O(log n).',
      scene: { active: ['a3', 'a4'], hot: ['a3-a4'], notes: [{ at: 'a4', text: 'rotation point', tone: 'ctrl', pos: 'bottom' }] },
    },
  ],
  devNotes: [
    'Ask whether values can repeat. Duplicates break the “which half is sorted” test when `nums[lo] == nums[mid] == nums[hi]`, and the worst case becomes O(n).',
    'Test a non-rotated array (rotation by 0 or n), a 1-element and a 2-element array: these are where `<` vs `<=` bugs show up.',
    'For the matrix, guard `if not matrix or not matrix[0]` before reading `len(matrix[0])`.',
    'In C++ `m * n` can overflow for huge matrices; use `long long` if m·n may exceed about 2·10⁹.',
  ],
  interview: [
    {
      q: 'Search in Rotated Sorted Array II (LeetCode 81): same as 33, but values may repeat. Return true/false.',
      a:
        'Use the same “which half is sorted” logic, with one extra case: when `nums[lo] == nums[mid] == nums[hi]` you can’t tell which side is sorted (e.g. [1,1,1,3,1]), so shrink both ends by one and continue. Average O(log n), but worst case O(n) (all equal except one). Space O(1).\n\n' +
        pc(
          [
            'def search_dup(nums: list[int], target: int) -> bool:',
            '    lo, hi = 0, len(nums) - 1',
            '    while lo <= hi:',
            '        mid = (lo + hi) // 2',
            '        if nums[mid] == target:',
            '            return True',
            '        if nums[lo] == nums[mid] == nums[hi]:',
            '            lo, hi = lo + 1, hi - 1           # cannot decide: shrink',
            '        elif nums[lo] <= nums[mid]:',
            '            if nums[lo] <= target < nums[mid]: hi = mid - 1',
            '            else: lo = mid + 1',
            '        else:',
            '            if nums[mid] < target <= nums[hi]: lo = mid + 1',
            '            else: hi = mid - 1',
            '    return False',
          ],
          [
            'bool search(vector<int>& nums, int target) {',
            '    int lo = 0, hi = (int)nums.size() - 1;',
            '    while (lo <= hi) {',
            '        int mid = lo + (hi - lo) / 2;',
            '        if (nums[mid] == target) return true;',
            '        if (nums[lo] == nums[mid] && nums[mid] == nums[hi]) { lo++; hi--; }',
            '        else if (nums[lo] <= nums[mid]) {',
            '            if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;',
            '            else lo = mid + 1;',
            '        } else {',
            '            if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;',
            '            else hi = mid - 1;',
            '        }',
            '    }',
            '    return false;',
            '}',
          ],
        ),
    },
    {
      q: 'Search a 2D Matrix II (LeetCode 240): rows are sorted left to right and columns top to bottom. Find a target.',
      a:
        'Rows don’t continue into each other, so flattening fails. Start at the **top-right** corner. If the value is bigger than the target, the whole column below it is bigger too: move left. If smaller, the whole row to its left is smaller: move down. Each step removes a row or a column, so it is O(m + n) time and O(1) space. (Starting bottom-left works the same way.)\n\n' +
        pc(
          [
            'def search_matrix_ii(matrix: list[list[int]], target: int) -> bool:',
            '    r, c = 0, len(matrix[0]) - 1           # top-right corner',
            '    while r < len(matrix) and c >= 0:',
            '        if matrix[r][c] == target:',
            '            return True',
            '        if matrix[r][c] > target:',
            '            c -= 1                         # column below is bigger',
            '        else:',
            '            r += 1                         # row to the left is smaller',
            '    return False',
          ],
          [
            'bool searchMatrix(vector<vector<int>>& matrix, int target) {',
            '    int r = 0, c = (int)matrix[0].size() - 1;      // top-right corner',
            '    while (r < (int)matrix.size() && c >= 0) {',
            '        if (matrix[r][c] == target) return true;',
            '        if (matrix[r][c] > target) c--;            // skip the column',
            '        else r++;                                  // skip the row',
            '    }',
            '    return false;',
            '}',
          ],
        ),
    },
    {
      q: 'Median of Two Sorted Arrays (LeetCode 4) in O(log(min(m, n))).',
      a:
        'Binary search a **partition** of the shorter array a. Taking i elements from a and j = half − i from b forms a left half of size ⌈(m+n)/2⌉. The split is valid when `a[i-1] ≤ b[j]` and `b[j-1] ≤ a[i]` (use ±∞ past the ends). If `a[i-1] > b[j]`, i is too big: move left; otherwise move right. The median is max(left) for odd totals, or the average of max(left) and min(right).\n\n' +
        pc(
          [
            'def find_median_sorted_arrays(a: list[int], b: list[int]) -> float:',
            '    if len(a) > len(b):',
            '        a, b = b, a                       # search the shorter array',
            '    m, n, inf = len(a), len(b), float("inf")',
            '    half, lo, hi = (m + n + 1) // 2, 0, len(a)',
            '    while True:',
            '        i = (lo + hi) // 2',
            '        j = half - i',
            '        al = a[i - 1] if i > 0 else -inf',
            '        ar = a[i] if i < m else inf',
            '        bl = b[j - 1] if j > 0 else -inf',
            '        br = b[j] if j < n else inf',
            '        if al <= br and bl <= ar:          # valid split',
            '            if (m + n) % 2:',
            '                return float(max(al, bl))',
            '            return (max(al, bl) + min(ar, br)) / 2',
            '        if al > br:',
            '            hi = i - 1',
            '        else:',
            '            lo = i + 1',
          ],
          [
            'double findMedianSortedArrays(vector<int>& a, vector<int>& b) {',
            '    if (a.size() > b.size()) swap(a, b);',
            '    int m = a.size(), n = b.size(), half = (m + n + 1) / 2, lo = 0, hi = m;',
            '    const double INF = 1e18;',
            '    while (true) {',
            '        int i = lo + (hi - lo) / 2, j = half - i;',
            '        double al = i > 0 ? a[i - 1] : -INF, ar = i < m ? a[i] : INF;',
            '        double bl = j > 0 ? b[j - 1] : -INF, br = j < n ? b[j] : INF;',
            '        if (al <= br && bl <= ar) {',
            '            if ((m + n) % 2) return max(al, bl);',
            '            return (max(al, bl) + min(ar, br)) / 2;',
            '        }',
            '        if (al > br) hi = i - 1;',
            '        else lo = i + 1;',
            '    }',
            '}',
          ],
        ),
    },
  ],
  pitfalls: [
    'Using `<` instead of `<=` in `nums[lo] <= nums[mid]`: with two elements, lo == mid and the left half is mistakenly treated as unsorted.',
    'Comparing with `nums[lo]` to find the minimum: in an unrotated array it walks the wrong way. Compare with `nums[hi]`.',
    'Getting the range checks’ strictness wrong (`nums[lo] <= target < nums[mid]`): mid itself was already checked.',
    'Claiming O(log n) for the duplicate versions. The honest worst case is O(n).',
  ],
};

/* ───────────────────────── Lesson 4: Sorting algorithms ───────────────────────── */
const sorting: Lesson = {
  id: 'ds-sorting-algorithms',
  title: 'Sorting Algorithms (and Quickselect)',
  minutes: 20,
  level: 'Intermediate',
  summary: 'Know how the simple O(n²) sorts work, why merge sort and quick sort reach O(n log n), when counting sort beats them all, and what your language’s sort really does.',
  bigIdea: 'Sorting is like tidying a pile of exam papers by score: you can compare them two at a time, split the pile among friends and merge, or, if scores are only 0–10, drop each paper into one of 11 trays.',
  learn: [
    'Bubble, selection and insertion sort, and why they are O(n²)',
    'Merge sort and quick sort: divide and conquer in O(n log n)',
    'Stability, worst cases and extra memory for each algorithm',
    'Heap sort and counting / radix sort (no comparisons)',
    'Timsort, introsort, custom comparators, and quickselect for the k-th element',
  ],
  visual: { type: 'custom', widget: 'SortViz' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Sort an Array',
      body:
        'LeetCode’s **Sort an Array** asks you to sort numbers into increasing order **without** the built-in sort. Sorting also powers many other tricks: binary search, two pointers and merging intervals all need sorted data first. Watch bubble sort tidy [5,2,9,1,6,3,8,4,7] by swapping neighbours that are in the wrong order.',
      analogy: 'Picture a row of kids lining up by height. The simplest rule: any two neighbours in the wrong order swap places, and you repeat until nobody needs to swap.',
      deeper:
        '**Sort an Array** (LeetCode 912) requires O(n log n), so the simple quadratic sorts time out on 5 × 10⁴ elements.\n\nTwo words you will hear all lesson:\n\n- **In-place**: uses O(1) (or O(log n)) extra memory.\n- **Stable**: equal items keep their original relative order. This matters when you sort records by one field after another.\n\nA **comparison sort** (one that only asks “is a < b?”) can never beat **Ω(n log n)** comparisons in the worst case: there are n! possible orders and each comparison at best halves them, so you need log₂(n!) ≈ n log n of them.',
      scene: { algo: 'bubble' },
    },
    {
      label: 'O(n²) sorts',
      tag: 'problem',
      title: 'Bubble and selection: simple but slow',
      body:
        '**Bubble sort** keeps swapping neighbours, so the biggest number “bubbles” to the end on each pass. **Selection sort**, shown here, finds the smallest remaining number and puts it next in line. Both use two loops inside each other, so for n numbers they do about n × n comparisons. Double the data and the work grows four times.',
      analogy: 'Selection sort is like picking the shortest kid from the crowd, then the next shortest, and so on. Easy to understand, but you scan the whole crowd every single time.',
      deeper:
        'Both are **O(n²)** time and O(1) space. Bubble sort is stable and, with an early-exit flag, O(n) on already-sorted input. Selection sort always does n(n−1)/2 comparisons but only n − 1 swaps (useful when writes are expensive), and it is **not** stable.\n\n' +
        pc(
          [
            'def bubble_sort(a: list[int]) -> None:',
            '    for end in range(len(a) - 1, 0, -1):   # the max settles at a[end]',
            '        swapped = False',
            '        for i in range(end):',
            '            if a[i] > a[i + 1]:',
            '                a[i], a[i + 1] = a[i + 1], a[i]',
            '                swapped = True',
            '        if not swapped:                     # already sorted: stop early',
            '            return',
          ],
          [
            'void bubbleSort(vector<int>& a) {',
            '    for (int end = (int)a.size() - 1; end > 0; end--) {',
            '        bool swapped = false;',
            '        for (int i = 0; i < end; i++)',
            '            if (a[i] > a[i + 1]) { swap(a[i], a[i + 1]); swapped = true; }',
            '        if (!swapped) return;               // already sorted',
            '    }',
            '}',
          ],
        ),
      scene: { algo: 'selection' },
    },
    {
      label: 'Insertion',
      tag: 'technique',
      title: 'Insertion sort: great when almost sorted',
      body:
        '**Insertion sort** works like sorting playing cards in your hand. Take the next card and slide it left until it sits in the right spot. It is still O(n²) in the worst case. But on **nearly sorted** data, like this one, each card only moves a step or two, so it runs almost in a single pass.',
      analogy: 'When you pick up cards one by one, you slip each new card into its place among the cards you already hold.',
      deeper:
        'Time: O(n²) worst/average, **O(n + inversions)** in general, so O(n) on sorted input. Space O(1), **stable**, and very fast for small n because the loop is simple and cache-friendly. That is why Timsort and introsort switch to insertion sort for small pieces (≈ 16–64 elements).\n\n' +
        pc(
          [
            'def insertion_sort(a: list[int]) -> None:',
            '    for i in range(1, len(a)):',
            '        key, j = a[i], i - 1',
            '        while j >= 0 and a[j] > key:   # shift bigger items right',
            '            a[j + 1] = a[j]',
            '            j -= 1',
            '        a[j + 1] = key                 # drop the card into the gap',
          ],
          [
            'void insertionSort(vector<int>& a) {',
            '    for (int i = 1; i < (int)a.size(); i++) {',
            '        int key = a[i], j = i - 1;',
            '        while (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j--; }   // shift',
            '        a[j + 1] = key;',
            '    }',
            '}',
          ],
        ),
      callout: { kind: 'tip', text: 'Using `>` (not `>=`) in the shift loop keeps equal items in order, which is what makes insertion sort stable.' },
      scene: { algo: 'insertion', data: [1, 2, 4, 3, 5, 6, 8, 7, 9] },
    },
    {
      label: 'Merge sort',
      tag: 'concept',
      title: 'Key insight: divide and conquer (merge sort)',
      body:
        'The big idea is **divide and conquer**: split the problem in half, solve each half, then combine. **Merge sort** splits the list into halves, sorts each half the same way, then **merges** the two sorted halves by repeatedly taking the smaller front item. Splitting takes about log n levels, and each level does n work.',
      analogy: 'Split the exam pile between two friends. Each sorts their half. Then you merge: look at the top paper of each pile and always take the lower score.',
      deeper:
        'Recurrence T(n) = 2T(n/2) + O(n) → **O(n log n)** in **every** case. It is **stable** (take from the left on ties) but needs **O(n)** extra memory for merging. It is the go-to sort for linked lists (merging needs no extra array there) and for external sorting of huge files.\n\n' +
        pc(
          [
            'def merge_sort(a: list[int]) -> list[int]:',
            '    if len(a) <= 1:',
            '        return a',
            '    mid = len(a) // 2',
            '    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])',
            '    out, i, j = [], 0, 0',
            '    while i < len(left) and j < len(right):',
            '        if left[i] <= right[j]:        # <= keeps it stable',
            '            out.append(left[i]); i += 1',
            '        else:',
            '            out.append(right[j]); j += 1',
            '    return out + left[i:] + right[j:]',
          ],
          [
            'void mergeSort(vector<int>& a, int lo, int hi) {     // sorts a[lo, hi)',
            '    if (hi - lo <= 1) return;',
            '    int mid = lo + (hi - lo) / 2;',
            '    mergeSort(a, lo, mid);',
            '    mergeSort(a, mid, hi);',
            '    vector<int> out;',
            '    int i = lo, j = mid;',
            '    while (i < mid && j < hi) out.push_back(a[i] <= a[j] ? a[i++] : a[j++]);',
            '    while (i < mid) out.push_back(a[i++]);',
            '    while (j < hi) out.push_back(a[j++]);',
            '    copy(out.begin(), out.end(), a.begin() + lo);',
            '}',
          ],
        ),
      callout: { kind: 'key', text: 'Merge sort: O(n log n) always, stable, O(n) extra space. Quick sort: O(n log n) on average, in-place, not stable.' },
      scene: { algo: 'merge' },
    },
    {
      label: 'Quick sort',
      tag: 'technique',
      title: 'Quick sort: partition around a pivot',
      body:
        '**Quick sort** picks one number, the **pivot**. It moves everything smaller to the left and everything bigger to the right. Now the pivot is in its final spot, and you sort the two sides the same way. With good pivots it is very fast. But if you always pick the last number and the data is already sorted, as here, every split is lopsided and it slows to O(n²).',
      analogy: 'Pick one paper, say a score of 6. Throw lower scores on the left pile and higher ones on the right. Paper 6 now sits exactly in the middle where it belongs.',
      deeper:
        'Average **O(n log n)**, worst **O(n²)** (bad pivots every time), O(log n) stack on average, in-place, **not stable**. A random pivot makes the worst case astronomically unlikely. Many duplicates call for a 3-way (Dutch flag) partition.\n\n' +
        pc(
          [
            'import random',
            '',
            'def partition(a: list[int], lo: int, hi: int) -> int:',
            '    p = random.randint(lo, hi)            # random pivot dodges O(n^2)',
            '    a[p], a[hi] = a[hi], a[p]',
            '    pivot, store = a[hi], lo',
            '    for i in range(lo, hi):               # Lomuto partition',
            '        if a[i] < pivot:',
            '            a[i], a[store] = a[store], a[i]',
            '            store += 1',
            '    a[store], a[hi] = a[hi], a[store]     # pivot lands in its final slot',
            '    return store',
            '',
            'def quick_sort(a: list[int], lo: int, hi: int) -> None:',
            '    if lo < hi:',
            '        p = partition(a, lo, hi)',
            '        quick_sort(a, lo, p - 1)',
            '        quick_sort(a, p + 1, hi)',
          ],
          [
            '#include <cstdlib>',
            'int partition(vector<int>& a, int lo, int hi) {',
            '    swap(a[lo + rand() % (hi - lo + 1)], a[hi]);   // random pivot',
            '    int pivot = a[hi], store = lo;',
            '    for (int i = lo; i < hi; i++)                  // Lomuto partition',
            '        if (a[i] < pivot) swap(a[i], a[store++]);',
            '    swap(a[store], a[hi]);                         // pivot in place',
            '    return store;',
            '}',
            '',
            'void quickSort(vector<int>& a, int lo, int hi) {',
            '    if (lo >= hi) return;',
            '    int p = partition(a, lo, hi);',
            '    quickSort(a, lo, p - 1);',
            '    quickSort(a, p + 1, hi);',
            '}',
          ],
        ),
      callout: { kind: 'warn', text: 'Always choosing the first or last element as pivot turns sorted input into the O(n²) worst case. Pick a random pivot (or median-of-three).' },
      scene: { algo: 'quick', data: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
    },
    {
      label: 'Heap sort',
      tag: 'technique',
      title: 'Heap sort: O(n log n) with no extra memory',
      body:
        'A **heap** is a tree stored inside the array where every parent is at least as big as its children, so the biggest number is always at the front. **Heap sort** first turns the array into a heap. Then it repeatedly swaps the biggest number to the end and repairs the heap. It is O(n log n) even in the worst case and needs no extra array.',
      analogy: 'It’s like a sports trophy podium that rebuilds itself: the champion steps off to the end of the line, and the next best climbs to the top.',
      deeper:
        'Build the max-heap in **O(n)**, then do n “pop max” steps of O(log n) each → **O(n log n)** worst case, **O(1)** extra space, **not stable**. In practice it is slower than quick sort (it jumps around memory), so it is mainly used as a safety net: introsort switches to heap sort when quick sort recurses too deep.\n\n' +
        pc(
          [
            'def heap_sort(a: list[int]) -> None:',
            '    def sift_down(i: int, size: int) -> None:',
            '        while 2 * i + 1 < size:',
            '            child = 2 * i + 1',
            '            if child + 1 < size and a[child + 1] > a[child]:',
            '                child += 1                    # the larger child',
            '            if a[i] >= a[child]:',
            '                return',
            '            a[i], a[child] = a[child], a[i]',
            '            i = child',
            '    n = len(a)',
            '    for i in range(n // 2 - 1, -1, -1):       # build a max-heap: O(n)',
            '        sift_down(i, n)',
            '    for end in range(n - 1, 0, -1):           # max to the end, shrink heap',
            '        a[0], a[end] = a[end], a[0]',
            '        sift_down(0, end)',
          ],
          [
            'void siftDown(vector<int>& a, int i, int size) {',
            '    while (2 * i + 1 < size) {',
            '        int child = 2 * i + 1;',
            '        if (child + 1 < size && a[child + 1] > a[child]) child++;  // larger child',
            '        if (a[i] >= a[child]) return;',
            '        swap(a[i], a[child]);',
            '        i = child;',
            '    }',
            '}',
            'void heapSort(vector<int>& a) {',
            '    int n = a.size();',
            '    for (int i = n / 2 - 1; i >= 0; i--) siftDown(a, i, n);   // build heap',
            '    for (int end = n - 1; end > 0; end--) {',
            '        swap(a[0], a[end]);                                  // max to end',
            '        siftDown(a, 0, end);',
            '    }',
            '}',
            '// Library version: make_heap(a.begin(), a.end()); sort_heap(a.begin(), a.end());',
          ],
        ),
      scene: { algo: 'heap' },
    },
    {
      label: 'Counting',
      tag: 'technique',
      title: 'Counting and radix sort: no comparisons at all',
      body:
        'If the numbers are small whole numbers, you don’t need to compare them. **Counting sort** counts how many times each value appears, then writes them out in order. That takes about n + k steps, where k is the range of values. **Radix sort** sorts big numbers one digit at a time, using a stable counting sort for each digit.',
      analogy: 'If exam scores are only 0 to 10, put out 11 trays and drop each paper into its tray. Then stack the trays in order. No comparing needed!',
      deeper:
        'Counting sort: **O(n + k)** time and O(k) space, stable if you place items using prefix sums. It only works for small integer keys (ages, grades, characters). Radix sort (least significant digit first): O(d · (n + b)) for d digits in base b. Both get around the n log n limit because they never compare two items.\n\n' +
        pc(
          [
            'def counting_sort(a: list[int]) -> list[int]:',
            '    if not a:',
            '        return []',
            '    lo, hi = min(a), max(a)',
            '    count = [0] * (hi - lo + 1)          # one tray per possible value',
            '    for x in a:',
            '        count[x - lo] += 1',
            '    out = []',
            '    for v, c in enumerate(count):',
            '        out.extend([v + lo] * c)',
            '    return out',
          ],
          [
            'vector<int> countingSort(const vector<int>& a) {',
            '    if (a.empty()) return {};',
            '    auto [mn, mx] = minmax_element(a.begin(), a.end());',
            '    int lo = *mn, hi = *mx;',
            '    vector<int> count(hi - lo + 1, 0);    // one tray per value',
            '    for (int x : a) count[x - lo]++;',
            '    vector<int> out;',
            '    for (int v = 0; v < (int)count.size(); v++)',
            '        out.insert(out.end(), count[v], v + lo);',
            '    return out;',
            '}',
          ],
        ),
      scene: { algo: 'counting', data: [3, 1, 2, 3, 0, 2, 1, 3, 0] },
    },
    {
      label: 'Built-ins',
      tag: 'technique',
      title: 'What your language uses, and custom comparators',
      body:
        'In real code and most interviews you just call the built-in sort. Python uses **Timsort**: it finds runs that are already sorted and merges them. It is stable. C++ `std::sort` uses **introsort**: quick sort that switches to heap sort if things go badly, and is **not** stable. A **comparator** is a small rule you pass in that decides which of two items comes first.',
      analogy: 'It’s like telling a librarian “sort these books by author, and by title when the author is the same”. You give the rule; they do the sorting.',
      deeper:
        '- **Python** `list.sort()` / `sorted()`: Timsort, O(n log n) worst case, O(n) on already-sorted runs, **stable**, O(n) extra space. Use `key=` (a function giving a sort key, e.g. a tuple).\n- **C++** `std::sort`: introsort, O(n log n) worst case, **not stable**. `std::stable_sort` is a stable merge sort. A comparator must be a *strict* “less than” (`<`, never `<=`).\n\n' +
        pc(
          [
            'people = [("Asha", 31), ("Ben", 25), ("Chen", 31)]',
            'people.sort(key=lambda p: (-p[1], p[0]))   # age desc, then name asc',
            '# [("Asha", 31), ("Chen", 31), ("Ben", 25)]',
            '',
            'from functools import cmp_to_key',
            'def largest_number(nums: list[int]) -> str:      # LC 179',
            '    def cmp(a: str, b: str) -> int:',
            '        return -1 if a + b > b + a else (1 if a + b < b + a else 0)',
            '    s = sorted(map(str, nums), key=cmp_to_key(cmp))',
            '    return "0" if s[0] == "0" else "".join(s)',
          ],
          [
            'vector<pair<string, int>> people = {{"Asha", 31}, {"Ben", 25}, {"Chen", 31}};',
            'sort(people.begin(), people.end(), [](const auto& x, const auto& y) {',
            '    if (x.second != y.second) return x.second > y.second;   // age desc',
            '    return x.first < y.first;                               // name asc',
            '});',
            '',
            'string largestNumber(vector<int>& nums) {                  // LC 179',
            '    vector<string> s;',
            '    for (int x : nums) s.push_back(to_string(x));',
            '    sort(s.begin(), s.end(), [](const string& a, const string& b) { return a + b > b + a; });',
            '    if (s[0] == "0") return "0";',
            '    string out;',
            '    for (auto& t : s) out += t;',
            '    return out;',
            '}',
          ],
        ),
      callout: { kind: 'warn', text: 'A C++ comparator that returns true for equal items (using `<=`) breaks `std::sort`’s rules and can crash it. Always use a strict `<`.' },
      scene: { algo: 'merge', data: [3, 3, 1, 2, 2, 1, 3, 1, 2] },
    },
    {
      label: 'Quickselect',
      tag: 'example',
      title: 'Quickselect: the k-th largest without sorting',
      body:
        'Sometimes you only need **one** position, like the 2nd largest number. **Quickselect** partitions like quick sort, but then follows only the side that holds the answer and ignores the other. On average that is O(n) instead of O(n log n). The bars show a partition step. Which algorithm to choose depends on the clues listed below.',
      analogy: 'To find the 10th tallest kid, split the class around one kid’s height. If 15 kids are taller, the 10th tallest is among them, so the rest can go home.',
      deeper:
        '**Kth Largest Element** (215): average **O(n)** (n + n/2 + n/4 + … = 2n), worst O(n²), O(1) space. Library: `std::nth_element`. Alternative: a size-k min-heap, O(n log k).\n\n' +
        pc(
          [
            'def find_kth_largest(nums: list[int], k: int) -> int:',
            '    target = len(nums) - k            # its index in sorted order',
            '    lo, hi = 0, len(nums) - 1',
            '    while True:',
            '        p = partition(nums, lo, hi)   # the Lomuto partition from above',
            '        if p == target:',
            '            return nums[p]',
            '        if p < target:',
            '            lo = p + 1                # answer is right of the pivot',
            '        else:',
            '            hi = p - 1                # answer is left of the pivot',
          ],
          [
            'int findKthLargest(vector<int>& nums, int k) {',
            '    int target = nums.size() - k, lo = 0, hi = nums.size() - 1;',
            '    while (true) {',
            '        int p = partition(nums, lo, hi);   // the Lomuto partition above',
            '        if (p == target) return nums[p];',
            '        if (p < target) lo = p + 1;',
            '        else hi = p - 1;',
            '    }',
            '}',
            '// Library: nth_element(nums.begin(), nums.begin() + target, nums.end());',
          ],
        ) +
        '\n\n**Which sort when?** Nearly sorted or tiny → insertion. Need stable → merge / Timsort / `stable_sort`. Tight memory → heap sort. Small integer keys → counting/radix. Only the k-th item or the top k → quickselect or a heap.',
      scene: { algo: 'quick' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        'Simple sorts (bubble, selection, insertion) are O(n²), but insertion sort shines on nearly sorted data. Merge sort and heap sort guarantee O(n log n). Quick sort is O(n log n) on average and very fast. Counting sort beats them all on small whole numbers. Here insertion sort faces its worst case: data in reverse order.',
      deeper:
        'Best / average / worst time, extra space, stability:\n\n- Bubble: O(n) / O(n²) / O(n²), O(1), stable\n- Selection: O(n²) always, O(1), not stable\n- Insertion: O(n) / O(n²) / O(n²), O(1), stable\n- Merge: O(n log n) always, O(n), stable\n- Quick: O(n log n) / O(n log n) / O(n²), O(log n), not stable\n- Heap: O(n log n) always, O(1), not stable\n- Counting: O(n + k), O(k), stable\n- Timsort (Python): stable, O(n) to O(n log n). Introsort (`std::sort`): not stable, O(n log n) worst.\n- Quickselect: O(n) average for the k-th element.',
      scene: { algo: 'insertion', data: [9, 8, 7, 6, 5, 4, 3, 2, 1] },
    },
  ],
  devNotes: [
    'In interviews, sorting first is often the “key insight” for intervals, two pointers or greedy problems. Say “sorting costs O(n log n), which dominates” when you state the final complexity.',
    'Python’s sort is stable, so you can sort by a secondary key first and the primary key second. Usually a tuple key does both in one go: `key=lambda x: (x.a, -x.b)`.',
    'C++: `std::sort` needs random-access iterators; use `list.sort()` for `std::list`. Use `std::stable_sort` when stability matters, and `std::partial_sort` / `std::nth_element` for top-k.',
    'Sorting strings is O(n · L log n) because each comparison can cost O(L).',
    'In-place sorts mutate the input. If the caller still needs the original order, copy it first (`sorted(a)` vs `a.sort()`).',
  ],
  interview: [
    {
      q: 'Kth Largest Element in an Array (LeetCode 215). Compare the approaches.',
      a:
        'Three options: (1) sort and index, O(n log n). (2) A **min-heap of size k**: push each number and pop when the size passes k; the top is the answer. O(n log k) time, O(k) space, and it works on streams. (3) **Quickselect** with a random pivot: O(n) average, O(n²) worst, O(1) space. Interviewers usually want you to mention both 2 and 3 and their trade-offs.\n\n' +
        pc(
          [
            'import heapq',
            '',
            'def find_kth_largest_heap(nums: list[int], k: int) -> int:',
            '    heap: list[int] = []',
            '    for x in nums:',
            '        heapq.heappush(heap, x)',
            '        if len(heap) > k:',
            '            heapq.heappop(heap)      # drop the smallest',
            '    return heap[0]',
          ],
          [
            '#include <queue>',
            'int findKthLargest(vector<int>& nums, int k) {',
            '    priority_queue<int, vector<int>, greater<int>> heap;   // min-heap',
            '    for (int x : nums) {',
            '        heap.push(x);',
            '        if ((int)heap.size() > k) heap.pop();   // drop the smallest',
            '    }',
            '    return heap.top();',
            '}',
          ],
        ),
    },
    {
      q: 'Is quick sort stable? What is its worst case and how do you avoid it?',
      a: 'No. Partitioning swaps elements across long distances, so equal keys can change their relative order. The worst case is O(n²): it happens when every pivot is the smallest or largest element, for example a fixed last-element pivot on sorted input. That gives splits of size n−1 and 0 and recursion depth n. Fixes: a random pivot or median-of-three, a 3-way partition for many duplicates, recursing on the smaller side first (O(log n) stack), and introsort’s switch to heap sort when depth passes about 2 log n.',
    },
    {
      q: 'Sort Colors (LeetCode 75): sort an array of 0s, 1s and 2s in one pass, in place.',
      a:
        'This is the **Dutch national flag** 3-way partition. Keep `low` (next slot for 0), `mid` (current) and `high` (next slot for 2). A 0 is swapped to `low` (advance both); a 1 just advances `mid`; a 2 is swapped to `high` (only `high` moves, because the swapped-in value is still unchecked). One pass, O(n) time, O(1) space. Counting sort (two passes) also works.\n\n' +
        pc(
          [
            'def sort_colors(nums: list[int]) -> None:',
            '    low, mid, high = 0, 0, len(nums) - 1',
            '    while mid <= high:',
            '        if nums[mid] == 0:',
            '            nums[low], nums[mid] = nums[mid], nums[low]',
            '            low += 1; mid += 1',
            '        elif nums[mid] == 1:',
            '            mid += 1',
            '        else:',
            '            nums[mid], nums[high] = nums[high], nums[mid]',
            '            high -= 1                 # do not advance mid',
          ],
          [
            'void sortColors(vector<int>& nums) {',
            '    int low = 0, mid = 0, high = (int)nums.size() - 1;',
            '    while (mid <= high) {',
            '        if (nums[mid] == 0) swap(nums[low++], nums[mid++]);',
            '        else if (nums[mid] == 1) mid++;',
            '        else swap(nums[mid], nums[high--]);   // do not advance mid',
            '    }',
            '}',
          ],
        ),
    },
    {
      q: 'You must sort 10 million user ages (0–120). Which algorithm?',
      a: 'Counting sort. The keys are small integers in a range of k = 121, so one pass counts each age and a second pass writes them out: O(n + k) ≈ O(n) time and O(k) extra space, beating any comparison sort’s Ω(n log n). For full records, compute prefix sums of the counts and place each record from the back, which keeps it stable. For bigger integer keys (e.g. 32-bit IDs), radix sort with base 256 needs 4 counting passes.',
    },
  ],
  pitfalls: [
    'Claiming quick sort is always O(n log n). Its worst case is O(n²) without a random or median pivot.',
    'Forgetting that merge sort needs O(n) extra memory, or that recursion adds O(log n) stack space.',
    'Writing a C++ comparator with `<=`: it violates strict weak ordering and gives undefined behaviour.',
    'Using counting sort on a huge value range (e.g. values up to 10⁹), where the count array is far too big.',
  ],
};

/* ───────────────────────── Lesson 5: Merge intervals ───────────────────────── */
const intervals: Lesson = {
  id: 'ds-merge-intervals',
  title: 'Intervals: Sort, Merge, Sweep',
  minutes: 17,
  level: 'Intermediate',
  summary: 'Sort intervals by their start and overlapping ones become neighbours, so one pass can merge them, count rooms, or pick which to remove.',
  bigIdea: 'Intervals are like bookings in a meeting-room calendar: once you list them by start time, clashes are always next to each other.',
  learn: [
    'How to test whether two intervals overlap',
    'Merge Intervals: sort by start, then extend or start a new one',
    'Insert Interval and Non-overlapping Intervals',
    'Meeting Rooms I and II with a min-heap or a sweep line',
    'Which clues in a problem statement point to the intervals pattern',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'i1', kind: 'clock', x: 100, y: 110, label: '[1,3]', info: 'Starts at 1, ends at 3.' },
      { id: 'i2', kind: 'clock', x: 280, y: 110, label: '[2,6]', info: 'Starts at 2, before [1,3] ends at 3: they overlap.' },
      { id: 'i3', kind: 'clock', x: 460, y: 110, label: '[8,10]', info: 'Starts at 8, after the merged [1,6] ends: a gap.' },
      { id: 'i4', kind: 'clock', x: 640, y: 110, label: '[15,18]', info: 'Starts at 15, after 10: a gap.' },
      { id: 'o1', kind: 'cert', x: 280, y: 330, label: '[1,6]', sub: 'merged', info: '[1,3] and [2,6] glued together: start = 1, end = max(3, 6) = 6.' },
      { id: 'o2', kind: 'cert', x: 460, y: 330, label: '[8,10]', sub: 'kept' },
      { id: 'o3', kind: 'cert', x: 640, y: 330, label: '[15,18]', sub: 'kept' },
    ],
    links: [
      { from: 'i1', to: 'i2', label: 'overlap', dashed: true },
      { from: 'i2', to: 'i3', label: 'gap', dashed: true },
      { from: 'i3', to: 'i4', label: 'gap', dashed: true },
      { from: 'i1', to: 'o1' },
      { from: 'i2', to: 'o1' },
      { from: 'i3', to: 'o2' },
      { from: 'i4', to: 'o3' },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Merge Intervals',
      body:
        'An **interval** is a stretch of time with a start and an end, like [1,3] meaning “from 1 to 3”. You get a list of intervals: [1,3], [2,6], [8,10], [15,18]. Glue together any that **overlap** (share some time). Here [1,3] and [2,6] overlap, so the answer is [1,6], [8,10], [15,18].',
      analogy: 'Imagine your calendar shows “busy 1–3” and “busy 2–6”. Really you are just busy from 1 to 6, so you merge them into one block.',
      deeper:
        '**Merge Intervals** (LeetCode 56): input `[[1,3],[2,6],[8,10],[15,18]]` → `[[1,6],[8,10],[15,18]]`.\n\nTwo intervals `[a, b]` and `[c, d]` overlap when `a <= d and c <= b` (each starts before the other ends). Whether touching ends like `[1,4]` and `[4,5]` count as overlapping depends on the problem: in LeetCode 56 they do (merge to `[1,5]`), but for meetings, one ending at 4 and one starting at 4 don’t clash. Always ask.',
      scene: { active: ['i1', 'i2', 'i3', 'i4'], hide: ['o1', 'o2', 'o3'] },
    },
    {
      label: 'Brute force',
      tag: 'problem',
      title: 'Brute force: compare every pair',
      body:
        'Without sorting, you could compare every interval with every other one, merge any pair that overlaps, and repeat until nothing changes. With n intervals that is about n × n comparisons per round, and you may need many rounds. It works for 10 intervals, but not for 100,000.',
      analogy: 'It’s like checking every booking in a messy calendar against every other booking, again and again, until no clashes are left.',
      deeper:
        'Pairwise merging is **O(n²)** per round and up to O(n³) overall in a naive implementation. Another brute force marks every time unit on a timeline array: O(n + T), fine for tiny times but useless when ends go up to 10⁹.\n\nThe waste comes from comparing intervals that are far apart in time. If intervals were ordered by start, only **neighbours** could ever overlap.',
      scene: {
        active: ['i1', 'i2', 'i3', 'i4'],
        hide: ['o1', 'o2', 'o3'],
        hot: ['i1-i2', 'i2-i3', 'i3-i4'],
        tables: [{ title: 'Pairs to check', cols: ['n', 'pairs'], rows: [['4', '6'], ['1,000', '≈500,000'], ['100,000', '≈5·10⁹']], corner: 'br' }],
      },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'Sort by start, and clashes become neighbours',
      body:
        'Sort the intervals by their **start**. Now walk left to right, keeping the “current” merged block. The next interval either starts **before the current block ends**, so it overlaps and you stretch the block, or it starts after, so there is a gap and a new block begins. You never need to look back further than one block.',
      analogy: 'Once the calendar is in time order, a meeting can only clash with the block just before it. Earlier blocks finished long ago.',
      deeper:
        'After sorting by start, intervals that overlap the current merged block form a **contiguous run**. Proof sketch: if interval k starts after the block’s end, every later interval starts even later (sorted), so none of them can reach back into the block.\n\nSo one linear pass suffices:\n\n- `if start <= last_end`: overlap → `last_end = max(last_end, end)`\n- else: gap → push a new block\n\nTime **O(n log n)** for the sort + O(n) for the pass. Space O(n) for the output (O(log n) to O(n) for the sort itself).',
      callout: { kind: 'key', text: 'Sorting by start is the key move in almost every interval problem. Sorting by end is the key move when you choose which intervals to keep (greedy).' },
      scene: {
        active: ['i1', 'i2'],
        hide: ['o1', 'o2', 'o3'],
        hot: ['i1-i2'],
        notes: [{ at: 'i2', text: '2 ≤ 3 → overlap', tone: 'data', pos: 'bottom' }],
      },
    },
    {
      label: 'Extend',
      tag: 'technique',
      title: 'Overlap: stretch the current block',
      body:
        'Start with the first interval [1,3] as the current block. The next one, [2,6], starts at 2. That is before 3, where the block ends, so they overlap. Stretch the block’s end to the bigger of the two ends: max(3, 6) = 6. The block is now [1,6].',
      analogy: 'Your “busy” block in the calendar simply grows longer to cover the new meeting.',
      deeper:
        'Use `max`, not just the new end. Consider `[1,10]` then `[2,3]`: the second interval lies completely inside the first, and taking its end (3) would wrongly shrink the block.\n\n- current = `[1,3]`\n- next `[2,6]`: `2 <= 3` → current = `[1, max(3, 6)]` = `[1,6]`',
      scene: {
        active: ['i1', 'i2', 'o1'],
        hide: ['o2', 'o3'],
        hot: ['i1-o1', 'i2-o1'],
        packets: [
          { path: ['i1', 'o1'], label: '[1,3]', tone: 'req' },
          { path: ['i2', 'o1'], label: 'end → 6', tone: 'data', delay: 1.2 },
        ],
      },
    },
    {
      label: 'New block',
      tag: 'technique',
      title: 'Gap: close the block and start a new one',
      body:
        'Next comes [8,10]. It starts at 8, after the current block [1,6] ends, so there is a **gap**. The block [1,6] is finished. [8,10] becomes the new current block. Then [15,18] starts after 10, another gap, so it starts its own block. The final answer is [1,6], [8,10], [15,18].',
      analogy: 'A free slot appears in your calendar, so the busy block ends there and the next meeting starts a fresh one.',
      deeper:
        '- next `[8,10]`: `8 > 6` → push `[8,10]` as a new block\n- next `[15,18]`: `15 > 10` → push `[15,18]`\n\nResult `[[1,6],[8,10],[15,18]]`. Every interval was looked at once after sorting, so the pass is O(n).',
      scene: {
        active: ['o1', 'o2', 'o3'],
        hot: ['i3-o2', 'i4-o3'],
        packets: [
          { path: ['i3', 'o2'], label: 'new block', tone: 'ok' },
          { path: ['i4', 'o3'], label: 'new block', tone: 'ok', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'The merge template',
      body:
        'The code is short: sort by start, then loop. If the next interval overlaps the last merged one, stretch it. Otherwise add a new one. The comments mark the parts you change for other problems, such as the overlap test (`<` vs `<=`) and what you do on an overlap.',
      analogy: 'It’s the same tidy-up routine every time: put the bookings in order, then walk through and glue together the ones that touch.',
      deeper:
        pc(
          [
            'def merge(intervals: list[list[int]]) -> list[list[int]]:   # LC 56',
            '    intervals.sort(key=lambda iv: iv[0])     # 1. sort by start',
            '    merged: list[list[int]] = []',
            '    for start, end in intervals:',
            '        if merged and start <= merged[-1][1]:   # CHANGE: < if touching is OK',
            '            merged[-1][1] = max(merged[-1][1], end)   # 2. overlap: stretch',
            '        else:',
            '            merged.append([start, end])          # 3. gap: new block',
            '    return merged',
          ],
          [
            'vector<vector<int>> merge(vector<vector<int>>& intervals) {',
            '    sort(intervals.begin(), intervals.end());           // 1. by start',
            '    vector<vector<int>> merged;',
            '    for (auto& iv : intervals) {',
            '        if (!merged.empty() && iv[0] <= merged.back()[1])  // CHANGE: overlap test',
            '            merged.back()[1] = max(merged.back()[1], iv[1]); // 2. stretch',
            '        else',
            '            merged.push_back(iv);                          // 3. new block',
            '    }',
            '    return merged;',
            '}',
          ],
        ) +
        '\n\nThe `if merged` check also handles an empty input. Time O(n log n), space O(n).',
      scene: {
        active: ['i1', 'i2', 'i3', 'i4', 'o1', 'o2', 'o3'],
        hot: ['i1-o1', 'i2-o1', 'i3-o2', 'i4-o3'],
      },
    },
    {
      label: 'Rooms',
      tag: 'technique',
      title: 'Meeting Rooms II: how many rooms at once?',
      body:
        'New question: meetings [0,30], [5,10] and [15,20]. How many rooms do you need? Sort by start. Keep a **min-heap** (a box that always hands you the smallest number first) of the times when busy rooms become free. If the earliest room is free by the time the next meeting starts, reuse it. Otherwise open a new room. The answer is 2.',
      analogy: 'A receptionist keeps a list of when each room frees up. For each new meeting they check the room that frees up soonest. Still busy? They open another room.',
      deeper:
        'Trace: `[0,30]` → heap `[30]`. `[5,10]`: 30 > 5, busy → push → `[10,30]` (2 rooms). `[15,20]`: 10 ≤ 15 → pop 10, push 20 → `[20,30]`. Answer = heap size = **2**. O(n log n).\n\n' +
        pc(
          [
            'import heapq',
            '',
            'def min_meeting_rooms(intervals: list[list[int]]) -> int:   # LC 253',
            '    intervals.sort(key=lambda iv: iv[0])',
            '    ends: list[int] = []                     # min-heap of end times',
            '    for start, end in intervals:',
            '        if ends and ends[0] <= start:          # earliest room is free',
            '            heapq.heappop(ends)',
            '        heapq.heappush(ends, end)',
            '    return len(ends)',
          ],
          [
            '#include <queue>',
            'int minMeetingRooms(vector<vector<int>>& intervals) {',
            '    sort(intervals.begin(), intervals.end());',
            '    priority_queue<int, vector<int>, greater<int>> ends;   // min-heap',
            '    for (auto& iv : intervals) {',
            '        if (!ends.empty() && ends.top() <= iv[0]) ends.pop();   // reuse',
            '        ends.push(iv[1]);',
            '    }',
            '    return ends.size();',
            '}',
          ],
        ) +
        '\n\n**Sweep line** alternative: turn each meeting into events (+1 at start, −1 at end), sort them (ends before starts at equal times), and track the running total. Its maximum is the answer.',
      callout: { kind: 'tip', text: 'Meeting Rooms I (can one person attend all?) is simpler: sort by start and check that no meeting starts before the previous one ends.' },
      scene: {
        dim: ['i1', 'i2', 'i3', 'i4', 'o1', 'o2', 'o3'],
        tables: [
          { title: 'Heap of end times', cols: ['meeting', 'heap', 'rooms'], rows: [['[0,30]', '[30]', '1'], ['[5,10]', '[10,30]', '2'], ['[15,20]', '[20,30]', '2']], hi: [2], corner: 'bl' },
        ],
      },
    },
    {
      label: 'When to use',
      tag: 'tradeoff',
      title: 'Spotting an interval problem',
      body:
        'Clues: the input is a list of **pairs** like [start, end], or words such as “meetings”, “bookings”, “ranges”, “overlap”, “schedule”, “free time” or “minimum rooms”. If the question is about how things overlap in time or on a line, sort first. Then pick the move: merge, count, or choose which to keep.',
      analogy: 'Whenever you see a calendar, think “sort it by time first”. Most calendar puzzles become easy after that.',
      deeper:
        '**Pick the variant:**\n\n- combine overlapping ranges → **sort by start + merge**\n- max simultaneous overlaps (rooms, platforms, CPU load) → **min-heap of ends** or **sweep line** of +1/−1 events\n- keep the most non-overlapping / remove the fewest / fewest arrows → **sort by end + greedy**\n- intersect two sorted lists → **two pointers**\n- many queries “is point x covered?” → merge once, then binary search the starts\n\n**Not this pattern:** when “intervals” are really subarrays of one array (use sliding window or prefix sums), or when you need dynamic insert and query of ranges (use an ordered map or a segment tree).',
      scene: {
        active: ['i1', 'i2'],
        dim: ['i3', 'i4'],
        hide: ['o2', 'o3'],
        tables: [{ title: 'Sort by…', cols: ['goal', 'sort key'], rows: [['merge / rooms', 'start'], ['keep max / arrows', 'end']], corner: 'br' }],
      },
    },
    {
      label: 'Problems',
      tag: 'example',
      title: 'Insert, remove, intersect: the problem list',
      body:
        'The same few ideas solve a whole family of problems. **Insert Interval** adds one new interval to an already sorted list. **Non-overlapping Intervals** removes as few as possible so that nothing overlaps. Here is a ladder from easy to hard, with a one-line hint for each.',
      analogy: 'Once you can tidy one calendar, you can also squeeze in a new meeting, cancel the fewest meetings, or find time when two people are both free.',
      deeper:
        '- **Meeting Rooms** (252): sort by start, any `start < prev_end` → false.\n- **Merge Intervals** (56): template.\n- **Insert Interval** (57): copy those ending before, absorb the overlapping ones, copy the rest. O(n), no sort.\n- **Non-overlapping Intervals** (435): sort by **end**, keep each interval that starts at or after the last kept end.\n- **Min Arrows to Burst Balloons** (452): same greedy, count kept.\n- **Interval List Intersections** (986): two pointers, advance the one that ends first.\n- **Meeting Rooms II** (253): heap or sweep.\n- **Employee Free Time** (759): merge everyone’s intervals, then report the gaps.\n\n' +
        pc(
          [
            'def insert(intervals: list[list[int]], new: list[int]) -> list[list[int]]:',
            '    res, i, n = [], 0, len(intervals)',
            '    while i < n and intervals[i][1] < new[0]:   # 1. ends before: copy',
            '        res.append(intervals[i]); i += 1',
            '    start, end = new',
            '    while i < n and intervals[i][0] <= end:     # 2. overlaps: absorb',
            '        start = min(start, intervals[i][0])',
            '        end = max(end, intervals[i][1])',
            '        i += 1',
            '    res.append([start, end])',
            '    return res + intervals[i:]                  # 3. after: copy',
          ],
          [
            'vector<vector<int>> insert(vector<vector<int>>& iv, vector<int>& nw) {',
            '    vector<vector<int>> res;',
            '    int i = 0, n = iv.size();',
            '    while (i < n && iv[i][1] < nw[0]) res.push_back(iv[i++]);   // before',
            '    int start = nw[0], end = nw[1];',
            '    while (i < n && iv[i][0] <= end) {                          // overlap',
            '        start = min(start, iv[i][0]);',
            '        end = max(end, iv[i][1]);',
            '        i++;',
            '    }',
            '    res.push_back({start, end});',
            '    while (i < n) res.push_back(iv[i++]);                       // after',
            '    return res;',
            '}',
          ],
        ),
      scene: {
        active: ['o1'],
        dim: ['o2', 'o3'],
        tables: [{ title: 'Insert [2,5]', cols: ['phase', 'intervals'], rows: [['input', '[1,3] [6,9]'], ['absorb', '[1,3] → [1,5]'], ['result', '[1,5] [6,9]']], hi: [2], corner: 'bl' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        'Sort intervals by start and overlapping ones end up side by side. Then one pass merges them, a min-heap counts rooms, and sorting by end lets you greedily keep the most intervals. Sorting costs O(n log n), and everything after it is about O(n), or O(n log n) with a heap.',
      deeper:
        '- Overlap test: `a.start <= b.end and b.start <= a.end` (decide `<` vs `<=` for touching ends).\n- Merge (56): sort by start, stretch with `max`. O(n log n) time, O(n) output.\n- Insert (57): three phases, O(n).\n- Remove fewest / arrows (435, 452): sort by **end**, greedy. O(n log n).\n- Rooms (253): min-heap of end times or a sweep of ±1 events. O(n log n) time, O(n) space.\n- Intersections (986): two pointers, O(m + n).',
      scene: { active: ['o1', 'o2', 'o3'], dim: ['i1', 'i2', 'i3', 'i4'] },
    },
  ],
  devNotes: [
    'Ask straight away: are the endpoints inclusive? Do touching intervals count as overlapping? Is the input already sorted? Each answer changes one character of the code.',
    'Python: `intervals.sort(key=lambda iv: iv[0])` or just `intervals.sort()` (lists compare element by element). C++: `sort(v.begin(), v.end())` on `vector<vector<int>>` also sorts by start, then end.',
    'Don’t mutate the caller’s intervals in place if they might reuse them; copy, or append fresh lists to the output.',
    'For “how many at the same time” problems, the sweep line generalises well: weights other than ±1 give Car Pooling (1094); a difference array works when times are small integers.',
  ],
  interview: [
    {
      q: 'Non-overlapping Intervals (LeetCode 435): the minimum number of intervals to remove so the rest don’t overlap.',
      a:
        'Greedy by **end time**. Sort by end; keep an interval if it starts at or after the end of the last kept one, otherwise remove it. Picking the interval that ends earliest always leaves the most room for the rest (the classic activity-selection exchange argument). O(n log n) time, O(1) extra space. For [[1,2],[2,3],[3,4],[1,3]] the answer is 1 (remove [1,3]).\n\n' +
        pc(
          [
            'def erase_overlap_intervals(intervals: list[list[int]]) -> int:',
            '    intervals.sort(key=lambda iv: iv[1])     # sort by END',
            '    removed, end = 0, float("-inf")',
            '    for s, e in intervals:',
            '        if s >= end:            # fits after the last kept one: keep it',
            '            end = e',
            '        else:',
            '            removed += 1        # overlaps: drop it (it ends later)',
            '    return removed',
          ],
          [
            'int eraseOverlapIntervals(vector<vector<int>>& iv) {',
            '    sort(iv.begin(), iv.end(), [](const auto& a, const auto& b) { return a[1] < b[1]; });',
            '    int removed = 0;',
            '    long long end = LLONG_MIN;',
            '    for (auto& x : iv) {',
            '        if (x[0] >= end) end = x[1];    // keep',
            '        else removed++;                 // drop',
            '    }',
            '    return removed;',
            '}',
          ],
        ),
    },
    {
      q: 'Interval List Intersections (LeetCode 986): two lists of disjoint, sorted intervals. Return their intersections.',
      a:
        'Two pointers, no sorting needed. For the current pair, the overlap is `[max(starts), min(ends)]` if that is non-empty. Then advance the pointer whose interval **ends first**, because it can’t intersect anything else in the other list. O(m + n) time, O(1) extra space besides the output.\n\n' +
        pc(
          [
            'def interval_intersection(a: list[list[int]], b: list[list[int]]) -> list[list[int]]:',
            '    i = j = 0',
            '    res = []',
            '    while i < len(a) and j < len(b):',
            '        lo = max(a[i][0], b[j][0])',
            '        hi = min(a[i][1], b[j][1])',
            '        if lo <= hi:',
            '            res.append([lo, hi])',
            '        if a[i][1] < b[j][1]:     # drop whichever ends first',
            '            i += 1',
            '        else:',
            '            j += 1',
            '    return res',
          ],
          [
            'vector<vector<int>> intervalIntersection(vector<vector<int>>& a, vector<vector<int>>& b) {',
            '    vector<vector<int>> res;',
            '    size_t i = 0, j = 0;',
            '    while (i < a.size() && j < b.size()) {',
            '        int lo = max(a[i][0], b[j][0]), hi = min(a[i][1], b[j][1]);',
            '        if (lo <= hi) res.push_back({lo, hi});',
            '        if (a[i][1] < b[j][1]) i++;   // drop whichever ends first',
            '        else j++;',
            '    }',
            '    return res;',
            '}',
          ],
        ),
    },
    {
      q: 'Meeting Rooms II: explain the sweep-line solution and why ends must come before starts at equal times.',
      a:
        'Create events `(start, +1)` and `(end, −1)`, sort them, and keep a running sum of rooms in use; the maximum is the answer. If one meeting ends at 10 and another starts at 10, the room can be reused, so the −1 must be processed first. Sorting tuples puts `(10, −1)` before `(10, +1)` automatically. O(n log n) time, O(n) space. It generalises easily (Car Pooling uses passenger counts instead of ±1).\n\n' +
        pc(
          [
            'def min_meeting_rooms_sweep(intervals: list[list[int]]) -> int:',
            '    events = []',
            '    for s, e in intervals:',
            '        events += [(s, 1), (e, -1)]',
            '    rooms = best = 0',
            '    for _, delta in sorted(events):   # (t, -1) sorts before (t, +1)',
            '        rooms += delta',
            '        best = max(best, rooms)',
            '    return best',
          ],
          [
            'int minMeetingRooms(vector<vector<int>>& intervals) {',
            '    vector<pair<int, int>> events;',
            '    for (auto& iv : intervals) { events.push_back({iv[0], 1}); events.push_back({iv[1], -1}); }',
            '    sort(events.begin(), events.end());   // (t, -1) before (t, +1)',
            '    int rooms = 0, best = 0;',
            '    for (auto& [t, d] : events) { rooms += d; best = max(best, rooms); }',
            '    return best;',
            '}',
          ],
        ),
    },
  ],
  pitfalls: [
    'Setting the merged end to the new interval’s end instead of `max(old_end, new_end)`, which breaks on nested intervals like [1,10] and [2,3].',
    'Forgetting to sort first, or sorting by end when merging (and by start when doing the greedy “keep the most” problems).',
    'Getting the touching-endpoint rule wrong (`<` vs `<=`), which changes whether [1,2] and [2,3] merge or need two rooms.',
    'Returning the heap’s maximum, or the number of pops, instead of its size (or the sweep’s running maximum) in Meeting Rooms II.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'ds-search',
  num: 8,
  title: 'Patterns: Binary Search, Sorting & Intervals',
  blurb: 'Halve the search space on sorted data and monotonic answers, know every major sorting algorithm, and tame overlapping intervals.',
  lessons: [binarySearch, searchOnAnswer, rotatedSearch, sorting, intervals],
  quiz: [
    {
      q: 'You use `while lo < hi` with the updates `lo = mid` and `hi = mid - 1`, and `mid = (lo + hi) // 2`. What goes wrong?',
      options: [
        'Nothing, it is the standard lower_bound',
        'It can loop forever when hi = lo + 1',
        'It skips the first element of the array',
        'It only works on arrays of even length',
      ],
      answer: 1,
      explain: 'When hi = lo + 1, mid rounds down to lo, so `lo = mid` changes nothing. With `lo = mid`, round mid up: `(lo + hi + 1) // 2`.',
    },
    {
      q: 'What does `bisect_left([1, 2, 2, 2, 3, 5, 8], 2)` return, and what does `bisect_right` return for the same input?',
      options: ['1 and 3', '0 and 4', '1 and 4', '2 and 4'],
      answer: 2,
      explain: 'bisect_left is lower_bound (the first index with value ≥ 2, which is 1); bisect_right is upper_bound (the first index with value > 2, which is 4). Their difference, 3, is the count of 2s.',
    },
    {
      q: '“Find the minimum ship capacity to deliver all packages within D days.” Which approach fits best?',
      options: [
        'Binary search on the capacity, with a greedy day-count check',
        'Sort the weights and use two pointers',
        'Sliding window over the weights',
        'Backtracking over all possible splits',
      ],
      answer: 0,
      explain: 'Feasibility is monotonic (a bigger ship never needs more days), so binary search capacities in [max(w), sum(w)] with an O(n) greedy check: O(n log(sum)).',
    },
    {
      q: 'In a rotated sorted array, `nums[lo] <= nums[mid]`. What can you conclude?',
      options: [
        'The target is in the left half',
        'The array is not rotated',
        'The minimum is at index mid',
        'The left half [lo..mid] is sorted',
      ],
      answer: 3,
      explain: 'The single drop can’t be inside [lo..mid] if nums[lo] ≤ nums[mid], so that half is sorted. Then check whether the target lies inside its range.',
    },
    {
      q: 'Which sorting algorithm is guaranteed O(n log n) in the worst case AND stable?',
      options: ['Quick sort', 'Merge sort', 'Heap sort', 'Selection sort'],
      answer: 1,
      explain: 'Merge sort is O(n log n) in every case and stable (it takes from the left half on ties). Heap sort is O(n log n) but not stable; quick sort’s worst case is O(n²).',
    },
    {
      q: 'You need only the 5th largest of 1,000,000 numbers, and memory is tight. What’s the best fit?',
      options: [
        'Sort everything, then index',
        'Counting sort',
        'Quickselect (or a size-5 min-heap)',
        'Bubble sort five passes',
      ],
      answer: 2,
      explain: 'Quickselect finds the k-th element in O(n) on average with O(1) space; a size-k min-heap is O(n log k). Full sorting does unnecessary O(n log n) work.',
    },
    {
      q: 'What does Merge Intervals return for [[1,4],[2,3],[5,7],[6,8]]?',
      options: [
        '[[1,3],[5,8]]',
        '[[1,4],[5,7],[6,8]]',
        '[[1,8]]',
        '[[1,4],[5,8]]',
      ],
      answer: 3,
      explain: '[2,3] lies inside [1,4], so the block stays [1, max(4,3)] = [1,4]. Then 5 > 4 starts a new block, and [6,8] overlaps [5,7], giving [5,8].',
    },
  ],
};

export default chapter;
