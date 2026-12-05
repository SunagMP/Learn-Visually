import type { Chapter } from '../types';

const chapter: Chapter = {
  id: 'ds-hashpat',
  num: 6,
  title: 'Patterns: Hashing & Counting',
  blurb: 'Use hash maps and sets to find partners, count frequencies, group look-alikes and spot duplicates in a single O(n) pass.',
  lessons: [
    {
      id: 'ds-complement-lookup',
      title: 'Complement Lookup (Two Sum with a Hash Map)',
      minutes: 12,
      level: 'Beginner',
      summary: 'For each number, ask a hash map “have I already seen the partner I need?” and turn an O(n²) pair search into one O(n) pass.',
      bigIdea: 'It’s like a dance where everyone writes their name on a board as they arrive: each newcomer just checks the board for the partner they need instead of asking every person in the room.',
      learn: [
        'Why checking every pair is O(n²) and too slow',
        'The complement idea: the partner you need is target − x',
        'How a “seen” hash map finds that partner in O(1)',
        'Why hashing beats sort + two pointers when you must return indices',
        'Variants: pairs with difference k, count of subarrays summing to k',
      ],
      visual: {
        type: 'topology',
        nodes: [
          {
            id: 'c0',
            kind: 'idea',
            x: 100,
            y: 110,
            label: '5',
            sub: 'i = 0',
            info: 'nums[0] = 5. Its partner for target 13 is 8.',
          },
          {
            id: 'c1',
            kind: 'idea',
            x: 220,
            y: 110,
            label: '11',
            sub: 'i = 1',
            info: 'nums[1] = 11. Its partner for target 13 is 2.',
          },
          {
            id: 'c2',
            kind: 'idea',
            x: 340,
            y: 110,
            label: '6',
            sub: 'i = 2',
            info: 'nums[2] = 6. Its partner for target 13 is 7.',
          },
          {
            id: 'c3',
            kind: 'idea',
            x: 460,
            y: 110,
            label: '2',
            sub: 'i = 3',
            info: 'nums[3] = 2. Its partner for target 13 is 11.',
          },
          {
            id: 'c4',
            kind: 'idea',
            x: 580,
            y: 110,
            label: '10',
            sub: 'i = 4',
            info: 'nums[4] = 10. Its partner for target 13 is 3.',
          },
          {
            id: 'c5',
            kind: 'idea',
            x: 700,
            y: 110,
            label: '1',
            sub: 'i = 5',
            info: 'nums[5] = 1. Its partner for target 13 is 12.',
          },
          {
            id: 'map',
            kind: 'db',
            x: 400,
            y: 320,
            label: 'seen map',
            sub: 'value → index',
            info: 'A hash map (Python dict / C++ unordered_map) holding every number we have already passed, with its index. Lookup is O(1) on average.',
          },
          {
            id: 'ans',
            kind: 'idea',
            x: 640,
            y: 320,
            label: 'answer',
            sub: '[1, 3]',
            info: 'nums[1] + nums[3] = 11 + 2 = 13.',
          },
        ],
        links: [
          {
            from: 'c0',
            to: 'c1',
          },
          {
            from: 'c1',
            to: 'c2',
          },
          {
            from: 'c2',
            to: 'c3',
          },
          {
            from: 'c3',
            to: 'c4',
          },
          {
            from: 'c4',
            to: 'c5',
          },
          {
            from: 'c0',
            to: 'map',
            dashed: true,
          },
          {
            from: 'c1',
            to: 'map',
            dashed: true,
          },
          {
            from: 'c2',
            to: 'map',
            dashed: true,
          },
          {
            from: 'c3',
            to: 'map',
            dashed: true,
          },
          {
            from: 'c4',
            to: 'map',
            dashed: true,
          },
          {
            from: 'c5',
            to: 'map',
            dashed: true,
          },
          {
            from: 'map',
            to: 'ans',
          },
        ],
      },
      steps: [
        {
          label: 'Two Sum',
          tag: 'problem',
          title: 'Two Sum: find two numbers that add up to 13',
          body: 'Here is a list of numbers: 5, 11, 6, 2, 10, 1. They are **not sorted** (not in order). Your job: find the **positions** of two numbers that add up to **13**. Each position is called an **index**, and counting starts at 0. This is “Two Sum”, the most famous interview question of all.',
          analogy: 'Imagine a party where each guest wears a number badge. You must find two guests whose badges add up to 13, and say where they are standing.',
          deeper: '**LeetCode 1, Two Sum.** Given `nums` and `target`, return indices `[i, j]` with `i != j` and `nums[i] + nums[j] == target`. Exactly one answer exists, and you may not use the same element twice.\n\nHere `nums = [5, 11, 6, 2, 10, 1]`, `target = 13`, and the answer is `[1, 3]` because `11 + 2 = 13`.\n\nThe interviewer is watching for two things: do you see the O(n) hash-map solution, and do you handle the “same element twice” and duplicate-value cases correctly (`[3, 3]`, target 6 → `[0, 1]`).',
          scene: {
            active: [
              'c0',
              'c1',
              'c2',
              'c3',
              'c4',
              'c5',
            ],
            notes: [
              {
                at: 'c2',
                text: 'target = 13',
                tone: 'req',
                pos: 'bottom',
              },
            ],
          },
        },
        {
          label: 'Brute force',
          tag: 'technique',
          title: 'The obvious way: try every pair',
          body: 'The simple idea is to take the first number and add it to every number after it. Then take the second number and do the same, and so on. It works, but it is slow. With 6 numbers that is 15 pairs. With 100,000 numbers it is about 5 billion pairs. That is **O(n²)**: the work grows with the square of the list size.',
          analogy: 'It’s like every guest walking up to every other guest and asking “do our badges make 13?”. Fine for six people, hopeless in a stadium.',
          deeper: 'Two nested loops check all `n(n−1)/2` pairs: **O(n²) time, O(1) space**.\n\n```python\ndef two_sum_brute(nums: list[int], target: int) -> list[int]:\n    n = len(nums)\n    for i in range(n):\n        for j in range(i + 1, n):      # every pair (i, j), i < j\n            if nums[i] + nums[j] == target:\n                return [i, j]\n    return []\n```\n```cpp\nvector<int> twoSum(vector<int>& nums, int target) {\n    int n = nums.size();\n    for (int i = 0; i < n; ++i)\n        for (int j = i + 1; j < n; ++j)    // every pair (i, j), i < j\n            if (nums[i] + nums[j] == target) return {i, j};\n    return {};\n}\n```\n\nAt n = 10⁵ that is ~5·10⁹ additions, far beyond the ~10⁸ simple operations per second a judge allows. Always say the brute force out loud first, then improve it.',
          callout: {
            kind: 'warn',
            text: 'Nested loops over the same array = O(n²). For n above about 10⁴ that usually times out.',
          },
          scene: {
            active: [
              'c0',
            ],
            hot: [
              'c0-c1',
              'c1-c2',
              'c2-c3',
              'c3-c4',
              'c4-c5',
            ],
            packets: [
              {
                path: [
                  'c0',
                  'c1',
                  'c2',
                  'c3',
                  'c4',
                  'c5',
                ],
                label: '5 + ?',
                tone: 'bad',
                speed: 0.6,
              },
            ],
            notes: [
              {
                at: 'c0',
                text: '5 pairs just for\nthe first number',
                tone: 'bad',
                pos: 'bottom',
              },
            ],
          },
        },
        {
          label: 'Key insight',
          tag: 'concept',
          title: 'You already know who you are looking for',
          body: 'Here is the trick. When you stand on the number 11, you do not need to try every partner. The partner **must** be 13 − 11 = 2. That missing piece is called the **complement**. So the question becomes simple: “Have I already seen a 2?” A **hash map** (a lookup table, like a Python `dict`) answers that question instantly.',
          analogy: 'If you need a 2 to finish your pair, you don’t interview every guest. You glance at the sign-in board and look for “2”.',
          deeper: 'Rewrite `x + y = target` as `y = target − x`. For each element the partner is **fully determined**, so the problem shrinks from “search all pairs” to “membership test”.\n\nA hash map answers “is `y` present, and at which index?” in **O(1) average** time, because it jumps straight to a bucket computed from the key instead of scanning.\n\nSo one left-to-right pass, doing one lookup and one insert per element, solves the problem in **O(n) time and O(n) space**. You trade memory for speed, which is the central bargain of every hashing pattern.',
          callout: {
            kind: 'key',
            text: 'Complement lookup: for each x, look up target − x in a map of what you have already seen.',
          },
          scene: {
            active: [
              'c1',
              'map',
            ],
            hot: [
              'c1-map',
            ],
            notes: [
              {
                at: 'c1',
                text: 'need 13 − 11 = 2',
                tone: 'ctrl',
                pos: 'bottom',
              },
              {
                at: 'map',
                text: 'is 2 in here?',
                tone: 'ctrl',
                pos: 'right',
              },
            ],
          },
        },
        {
          label: 'Store',
          tag: 'technique',
          title: 'Walk left to right: check, then remember',
          body: 'We walk through the list once. At 5 we need 8: not seen yet, so we write “5 is at index 0” in the map. At 11 we need 2: not seen, so we write “11 at 1”. At 6 we need 7: not seen, so we write “6 at 2”. We always **check first, then store**.',
          analogy: 'Each guest checks the board for their partner’s number. If it is not there, they write their own number and spot on the board and wait.',
          deeper: 'Trace with `target = 13`:\n\n- `i=0, x=5`: need 8, not in map → store `{5: 0}`\n- `i=1, x=11`: need 2, not in map → store `{11: 1}`\n- `i=2, x=6`: need 7, not in map → store `{6: 2}`\n\nWhy check **before** storing? If you stored first, `nums = [3, …]` with `target = 6` would find the 3 itself and return `[0, 0]`. Checking first guarantees `j < i`, so an element never pairs with itself, while two *different* 3s still work: the first 3 is stored, and the second finds it.',
          scene: {
            active: [
              'c0',
              'c1',
              'c2',
              'map',
            ],
            hot: [
              'c0-map',
              'c1-map',
              'c2-map',
            ],
            packets: [
              {
                path: [
                  'c0',
                  'map',
                ],
                label: 'need 8 ✕',
                tone: 'data',
              },
              {
                path: [
                  'c1',
                  'map',
                ],
                label: 'need 2 ✕',
                tone: 'data',
                delay: 1.2,
              },
              {
                path: [
                  'c2',
                  'map',
                ],
                label: 'need 7 ✕',
                tone: 'data',
                delay: 2.4,
              },
            ],
            tables: [
              {
                title: 'seen map',
                cols: [
                  'value',
                  'index',
                ],
                rows: [
                  [
                    '5',
                    '0',
                  ],
                  [
                    '11',
                    '1',
                  ],
                  [
                    '6',
                    '2',
                  ],
                ],
                corner: 'bl',
                hi: [
                  2,
                ],
              },
            ],
          },
        },
        {
          label: 'Found',
          tag: 'technique',
          title: 'At index 3 the partner is already waiting',
          body: 'Now we reach 2, at index 3. We need 13 − 2 = 11. We look in the map, and yes! 11 is there, at index 1. So the answer is **[1, 3]**. We looked at only four numbers and never went back. Each look-up took the same tiny time, no matter how big the map was.',
          analogy: 'The guest with badge 2 glances at the board, sees “11 is standing at spot 1”, and walks straight over. Pair found.',
          deeper: '- `i=3, x=2`: need `13 − 2 = 11`; `seen[11] = 1` → return `[1, 3]`.\n\nThe returned order is `[seen[need], i]`, so the smaller index comes first automatically.\n\nCost: each element does at most one `in`/`find` and one insert, each **O(1) average**, so **O(n) total**. In the worst case a hash table with many collisions degrades to O(n) per operation, but with Python’s dict or a decent `unordered_map` that does not happen on normal inputs. If an interviewer pushes, mention adversarial inputs and that a balanced-tree map (`std::map`) gives a guaranteed O(log n).',
          callout: {
            kind: 'tip',
            text: 'Say it out loud: “One pass, O(n) time, O(n) extra space for the map.”',
          },
          scene: {
            active: [
              'c3',
              'map',
              'ans',
            ],
            hot: [
              'c3-map',
              'map-ans',
            ],
            packets: [
              {
                path: [
                  'c3',
                  'map',
                ],
                label: 'need 11',
                tone: 'req',
              },
              {
                path: [
                  'map',
                  'ans',
                ],
                label: '11 @ 1 ✓',
                tone: 'ok',
                delay: 1.2,
              },
            ],
            tables: [
              {
                title: 'seen map',
                cols: [
                  'value',
                  'index',
                ],
                rows: [
                  [
                    '5',
                    '0',
                  ],
                  [
                    '11',
                    '1',
                  ],
                  [
                    '6',
                    '2',
                  ],
                ],
                corner: 'bl',
                hi: [
                  1,
                ],
              },
            ],
          },
        },
        {
          label: 'Template',
          tag: 'technique',
          title: 'The complement-lookup template',
          body: 'Every problem in this family has the same shape. Make an empty map. For each item, work out what partner you need. If the partner is in the map, you are done. If not, put the current item in the map. Only the “what do I need?” line changes from problem to problem.',
          analogy: 'It’s a recipe with one blank to fill in: “the partner I need is ____”. Fill the blank and the rest of the recipe never changes.',
          deeper: 'One pass, one map, one formula. The lines marked **CHANGES** are the only ones you adapt; the order “compute need → look up → store current” never changes, and it is what keeps the solution correct for duplicates:\n\n```python\ndef two_sum(nums: list[int], target: int) -> list[int]:\n    seen: dict[int, int] = {}          # value -> index (CHANGES: what you store)\n    for i, x in enumerate(nums):\n        need = target - x              # CHANGES: the partner we want\n        if need in seen:               # O(1) average lookup\n            return [seen[need], i]\n        seen[x] = i                    # store AFTER the check\n    return []\n```\n```cpp\nvector<int> twoSum(vector<int>& nums, int target) {\n    unordered_map<int, int> seen;            // value -> index (CHANGES)\n    for (int i = 0; i < (int)nums.size(); ++i) {\n        int need = target - nums[i];         // CHANGES: the partner we want\n        auto it = seen.find(need);           // O(1) average lookup\n        if (it != seen.end()) return {it->second, i};\n        seen[nums[i]] = i;                   // store AFTER the check\n    }\n    return {};\n}\n```\n\nWhat you store also changes: an **index** (Two Sum), a **count** (number of pairs), or the **earliest position** of a prefix sum (longest subarray).',
          scene: {
            active: [
              'map',
            ],
            hot: [
              'c0-map',
              'c1-map',
              'c2-map',
              'c3-map',
              'c4-map',
              'c5-map',
            ],
            notes: [
              {
                at: 'map',
                text: 'check need,\nthen store x',
                tone: 'ok',
                pos: 'right',
              },
            ],
            tables: [
              {
                title: 'seen map',
                cols: [
                  'value',
                  'index',
                ],
                rows: [
                  [
                    '5',
                    '0',
                  ],
                  [
                    '11',
                    '1',
                  ],
                  [
                    '6',
                    '2',
                  ],
                ],
                corner: 'bl',
              },
            ],
          },
        },
        {
          label: 'Hash vs sort',
          tag: 'tradeoff',
          title: 'Why not sort and use two pointers?',
          body: 'Another idea is to sort the list and walk in from both ends with two pointers. But sorting **moves the numbers around**, so you lose their original positions. You would have to carry the old indices along. Sorting also costs **O(n log n)**, which is slower than one O(n) pass with a map. The map wins when you need positions.',
          analogy: 'Sorting is like asking the guests to line up by badge number. Easy pairing, but now nobody is standing in their original spot, and you were asked where they stood.',
          deeper: 'Sort + two pointers: sort a list of indices by value, then move `lo`/`hi` inward. **O(n log n) time, O(n) space** for the index list:\n\n```python\ndef two_sum_sorted_idx(nums: list[int], target: int) -> list[int]:\n    order = sorted(range(len(nums)), key=lambda i: nums[i])\n    lo, hi = 0, len(nums) - 1\n    while lo < hi:\n        s = nums[order[lo]] + nums[order[hi]]\n        if s == target:\n            return sorted([order[lo], order[hi]])\n        if s < target:\n            lo += 1\n        else:\n            hi -= 1\n    return []\n```\n```cpp\nvector<int> twoSumSorted(vector<int>& nums, int target) {\n    vector<int> order(nums.size());\n    iota(order.begin(), order.end(), 0);      // 0, 1, 2, ...\n    sort(order.begin(), order.end(),\n         [&](int a, int b) { return nums[a] < nums[b]; });\n    int lo = 0, hi = (int)nums.size() - 1;\n    while (lo < hi) {\n        int s = nums[order[lo]] + nums[order[hi]];\n        if (s == target) return {min(order[lo], order[hi]), max(order[lo], order[hi])};\n        if (s < target) ++lo; else --hi;\n    }\n    return {};\n}\n```\n\nPrefer two pointers when the input is **already sorted** (O(1) extra space) or you must list **all unique pairs/triplets** (3Sum). Prefer hashing for unsorted input with indices, or streaming data.',
          callout: {
            kind: 'key',
            text: 'Unsorted + return indices → hash map, O(n). Already sorted or need O(1) space → two pointers.',
          },
          scene: {
            active: [
              'c0',
              'c1',
              'c2',
              'c3',
              'c4',
              'c5',
            ],
            dim: [
              'map',
              'ans',
            ],
            hot: [
              'c0-c1',
              'c4-c5',
            ],
            notes: [
              {
                at: 'c0',
                text: 'lo',
                tone: 'req',
                pos: 'bottom',
              },
              {
                at: 'c5',
                text: 'hi',
                tone: 'res',
                pos: 'bottom',
              },
            ],
            tables: [
              {
                title: 'cost',
                cols: [
                  'approach',
                  'time',
                  'space',
                ],
                rows: [
                  [
                    'brute force',
                    'O(n²)',
                    'O(1)',
                  ],
                  [
                    'sort + 2 ptrs',
                    'O(n log n)',
                    'O(n)',
                  ],
                  [
                    'hash map',
                    'O(n)',
                    'O(n)',
                  ],
                ],
                hi: [
                  2,
                ],
                corner: 'bl',
              },
            ],
          },
        },
        {
          label: 'When to use',
          tag: 'concept',
          title: 'Spotting a complement-lookup problem',
          body: 'Reach for this pattern when the question asks for **two things that fit together**: two numbers that add to a target, two values that differ by k, or two words that make a pair. If you can write “the partner I need is ___” as a simple formula, a map of what you have seen will find it in one pass.',
          analogy: 'Any time you hear “find the matching half”, think of the sign-in board: write yourself down, look up your other half.',
          deeper: '**Clues in the statement:**\n- “pair / two elements that sum to / differ by / multiply to `k`”\n- “return the **indices**”, input **unsorted**\n- “count pairs with property P” where P fixes the partner exactly\n- “subarray with sum `k`” → complement on **prefix sums**: need `prefix − k`\n- “seen before?” in a stream (online data, one pass)\n\n**When NOT to use it:**\n- The array is already sorted and O(1) space is wanted → two pointers.\n- You need *all unique triplets* (3Sum) → sort + two pointers handles duplicates more cleanly.\n- The partner is a range (“sum ≤ k”, “closest to target”), not an exact value: a hash map can only answer exact matches; use sorting, binary search or a balanced BST instead.',
          scene: {
            active: [
              'map',
              'ans',
            ],
            dim: [
              'c0',
              'c1',
              'c2',
              'c3',
              'c4',
              'c5',
            ],
            notes: [
              {
                at: 'ans',
                text: 'exact partner?\n→ hash it',
                tone: 'ok',
                pos: 'top',
              },
            ],
          },
        },
        {
          label: 'Variants',
          tag: 'example',
          title: 'Same trick, different partners',
          body: 'Once you know the trick, many problems fall over. For “pairs with difference k”, the partner of x is x + k. For “subarrays that add up to k”, you keep running totals, and the partner is “total − k”. The map stores **counts** instead of positions when the question asks “how many?”.',
          analogy: 'Same sign-in board, different rule printed at the top: “find someone exactly k taller than you” instead of “find someone who adds to 13”.',
          deeper: 'Classic problems, easy → hard:\n- **Two Sum** (LC 1): need `target − x`, store index.\n- **Contains Duplicate II** (LC 219): store last index of each value, check `i − last ≤ k`.\n- **K-diff Pairs** (LC 532): count unique `x` with `x + k` present (k = 0: values seen twice).\n- **Subarray Sum Equals K** (LC 560): prefix sums, need `prefix − k`, store counts.\n- **Continuous Subarray Sum** (LC 523): store first index of `prefix % k`.\n- **4Sum II** (LC 454): map all `a + b` sums, look up `−(c + d)`.\n- **Count Nice Pairs** (LC 1814): rewrite to `x − rev(x)` and count equal keys.\n\n```python\ndef find_pairs(nums: list[int], k: int) -> int:\n    cnt = Counter(nums)                # value -> how many\n    if k == 0:                         # pair = same value twice\n        return sum(1 for c in cnt.values() if c > 1)\n    return sum(1 for x in cnt if x + k in cnt)\n```\n```cpp\nint findPairs(vector<int>& nums, int k) {\n    unordered_map<int, int> cnt;\n    for (int x : nums) ++cnt[x];\n    int pairs = 0;\n    for (auto& [x, c] : cnt) {\n        if (k == 0) pairs += (c > 1);        // same value twice\n        else pairs += cnt.count(x + k);      // partner exists?\n    }\n    return pairs;\n}\n```',
          scene: {
            active: [
              'c0',
              'c4',
              'map',
            ],
            hot: [
              'c0-map',
              'c4-map',
            ],
            notes: [
              {
                at: 'map',
                text: 'difference k:\nneed x + k',
                tone: 'ctrl',
                pos: 'right',
              },
            ],
            tables: [
              {
                title: 'partner formula',
                cols: [
                  'problem',
                  'need',
                ],
                rows: [
                  [
                    'Two Sum',
                    'target − x',
                  ],
                  [
                    'K-diff pairs',
                    'x + k',
                  ],
                  [
                    'Subarray sum k',
                    'prefix − k',
                  ],
                  [
                    '4Sum II',
                    '−(c + d)',
                  ],
                ],
                corner: 'bl',
              },
            ],
          },
        },
        {
          label: 'Recap',
          tag: 'recap',
          title: 'Complement lookup in one breath',
          body: 'For each item, work out the exact partner it needs. Ask the map “have I seen it?”. If yes, you are done. If no, store the item and move on. One pass, instant lookups, and a little extra memory for the map.',
          deeper: '- **Brute force:** all pairs, O(n²) time, O(1) space.\n- **Complement lookup:** one pass, `need = f(x)`, check the map, then store. **O(n) time, O(n) space.**\n- **Store after checking** so an element never pairs with itself.\n- Store **index** for positions, **count** for “how many”, **first index** for “longest”.\n- Prefer **sort + two pointers** when input is sorted, you need O(1) space, or you must enumerate unique tuples.\n- A map only answers **exact** matches; ranges need sorting, binary search or a BST.',
          scene: {
            active: [
              'c0',
              'c1',
              'c2',
              'c3',
              'c4',
              'c5',
              'map',
              'ans',
            ],
            hot: [
              'c3-map',
              'map-ans',
            ],
            tables: [
              {
                title: 'seen map',
                cols: [
                  'value',
                  'index',
                ],
                rows: [
                  [
                    '5',
                    '0',
                  ],
                  [
                    '11',
                    '1',
                  ],
                  [
                    '6',
                    '2',
                  ],
                ],
                corner: 'bl',
                hi: [
                  1,
                ],
              },
            ],
          },
        },
      ],
      devNotes: [
        'State the brute force and its O(n²) cost in one sentence, then say “I can trade O(n) memory for O(n) time with a hash map.” That is exactly the reasoning interviewers want to hear.',
        'Test these edge cases out loud: duplicates (`[3, 3]`, target 6), negative numbers, a zero target, and an answer that uses the last element.',
        'Python: `dict` membership with `in` is O(1) average; `collections.Counter` is a dict subclass that returns 0 for missing keys. C++: use `find()` or `count()` to test membership, because `seen[key]` silently inserts a default 0.',
        'C++: when values can reach ±10⁹, `target − x` can overflow `int`; compute in `long long` if the constraints allow it.',
        'If the interviewer asks for O(1) extra space, the fallback is sorting: O(n log n) time, and you need to keep original indices if they are required.',
      ],
      interview: [
        {
          q: 'Two Sum: return the indices of two numbers that add up to target. What is your approach and complexity?',
          a: 'I walk the array once with a hash map from value to index. For each `x` at index `i` I compute `need = target − x`. If `need` is already in the map I return `[map[need], i]`; otherwise I store `x → i`. Checking before inserting stops an element from pairing with itself, but still lets two equal values pair up. Each element costs one O(1)-average lookup and one insert, so it is **O(n) time and O(n) space**, compared with O(n²) for checking all pairs.',
        },
        {
          q: 'Subarray Sum Equals K: count contiguous subarrays whose sum is k (numbers may be negative).',
          a: 'A subarray `(j, i]` sums to `k` exactly when `prefix[i] − prefix[j] = k`, i.e. the partner is `prefix[i] − k`. I keep a map from prefix sum to **how many times** it has appeared, seeded with `{0: 1}` for the empty prefix. At each step I add `count[total − k]` to the answer, then increment `count[total]`. Sliding windows fail here because negatives break monotonicity. **O(n) time, O(n) space.**\n\n```python\ndef subarray_sum(nums: list[int], k: int) -> int:\n    seen = {0: 1}                      # prefix sum -> how many times\n    total = count = 0\n    for x in nums:\n        total += x\n        count += seen.get(total - k, 0)\n        seen[total] = seen.get(total, 0) + 1\n    return count\n```\n```cpp\nint subarraySum(vector<int>& nums, int k) {\n    unordered_map<int, int> seen{{0, 1}};    // prefix sum -> count\n    int total = 0, count = 0;\n    for (int x : nums) {\n        total += x;\n        auto it = seen.find(total - k);\n        if (it != seen.end()) count += it->second;\n        ++seen[total];\n    }\n    return count;\n}\n```',
        },
        {
          q: 'If the array in Two Sum were already sorted, would you still use a hash map?',
          a: 'No. With sorted input (Two Sum II, LeetCode 167) I would use two pointers: `lo` at the start, `hi` at the end. If the sum is too small I move `lo` right, if too big I move `hi` left. Every move discards one candidate that can never be part of the answer, so it is **O(n) time and O(1) space**, which strictly beats the map’s O(n) space. The hash map is the right call when the input is unsorted and I must return original indices, because sorting would cost O(n log n) and scramble the positions.',
        },
        {
          q: 'How many unique pairs have an absolute difference of exactly k (K-diff Pairs)?',
          a: 'Count each value with a `Counter`. If `k > 0`, a unique pair is a distinct value `x` whose partner `x + k` is also a key; looking only at `x + k` (never `x − k`) avoids counting a pair twice. If `k == 0`, a pair needs the same value at least twice, so I count keys with frequency ≥ 2. Building the counter is O(n) and the scan over distinct keys is O(n), so **O(n) time and O(n) space**. Sorting plus two pointers also works in O(n log n), but skipping duplicates correctly there is fiddly.',
        },
      ],
      pitfalls: [
        'Inserting `x` before checking for `target − x`: with `target = 2·x` the element pairs with itself and you return `[i, i]`.',
        'Using a set instead of a map when the question wants indices: you can tell the partner exists but not where it is.',
        'In C++, testing membership with `if (seen[need])`: it inserts `need` with value 0, and index 0 is falsy, so a real match at index 0 is missed.',
        'Sorting to use two pointers and then returning indices of the sorted array instead of the original positions.',
      ],
    },
    {
      id: 'ds-frequency-counting',
      title: 'Frequency Counting',
      minutes: 14,
      level: 'Intermediate',
      summary: 'Count how often each item appears with one pass into a hash map, then answer anagram, uniqueness, top-K and majority questions from those counts.',
      bigIdea: 'Counting is like a tally sheet at an election: one pass to make a mark next to each name, then every question (“who won?”, “who got exactly one vote?”) is answered by reading the sheet.',
      learn: [
        'Why order often does not matter, only how many times each item appears',
        'Valid Anagram and First Unique Character with a counter',
        'Top-K Frequent in O(n) with bucket sort',
        'Majority Element, and Boyer–Moore voting in O(1) space',
        'The count-then-query template and when to use it',
      ],
      visual: {
        type: 'custom',
        widget: 'HashTableViz',
      },
      steps: [
        {
          label: 'Anagram',
          tag: 'problem',
          title: 'Valid Anagram: same letters, different order?',
          body: 'Two words are **anagrams** if they use exactly the same letters, the same number of times, just shuffled. “anagram” and “nagaram” are anagrams. “rat” and “car” are not. Your task: given two words, say yes or no. The hash table on the left is where we will keep our letter counts.',
          analogy: 'Imagine two bags of letter tiles from a word game. Are they the same bag, just shaken up? You need to know if every tile matches.',
          deeper: '**LeetCode 242, Valid Anagram.** Given strings `s` and `t`, return `true` if `t` is a rearrangement of `s`.\n\nTwo strings are anagrams exactly when their **multisets** of characters are equal: same characters with the same multiplicities. Position is irrelevant.\n\nThis is the gateway to the whole counting family: “ignore order, compare frequencies”. Clarify with the interviewer whether the input is only lowercase `a–z` (a fixed 26-slot array works) or arbitrary Unicode (use a hash map).',
          scene: {
            keys: [
              'a',
              'n',
              'g',
              'r',
              'm',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'Brute force',
          tag: 'technique',
          title: 'The obvious way: sort both words',
          body: 'One easy idea: put the letters of both words in alphabetical order and compare. “anagram” becomes “aaagmnr”, and so does “nagaram”. It works! But sorting takes **O(n log n)** time. An even worse idea is to search the second word for each letter of the first, which is **O(n²)**. We can do better.',
          analogy: 'Sorting is like laying out every tile from both bags in a-to-z rows and comparing row by row. It works, but it is a lot of arranging.',
          deeper: 'Sorting gives **O(n log n) time** and O(n) space for the sorted copies (in Python strings are immutable):\n\n```python\ndef is_anagram_sort(s: str, t: str) -> bool:\n    return sorted(s) == sorted(t)     # O(n log n)\n```\n```cpp\nbool isAnagram(string s, string t) {\n    sort(s.begin(), s.end());          // O(n log n), sorts copies\n    sort(t.begin(), t.end());\n    return s == t;\n}\n```\n\nThe naive alternative, finding and deleting each char of `s` inside `t`, costs O(n) per character, so **O(n²)** overall. Sorting is a fine first answer, but the follow-up will be “can you do it in linear time?”.',
          scene: {
            keys: [
              'a',
              'n',
              'g',
              'r',
              'm',
            ],
            buckets: 4,
            method: 'chaining',
          },
        },
        {
          label: 'Count',
          tag: 'concept',
          title: 'Key insight: only the counts matter',
          body: 'Order does not matter, only how many of each letter. So make a **tally**: walk through the first word and add 1 for each letter. Walk through the second word and take 1 away. If every tally ends at zero, the words are anagrams. Each letter is touched once, so this is **O(n)**: the work grows in step with the word length.',
          analogy: 'Pour bag one onto a tally sheet with a mark for each tile, then cross off a mark for each tile in bag two. If the sheet is blank at the end, the bags matched.',
          deeper: 'A **frequency map** (Python `Counter`, C++ `unordered_map<char,int>` or `int cnt[26]`) turns a sequence into `item → count`. One O(n) pass builds it.\n\n```python\ndef is_anagram(s: str, t: str) -> bool:\n    if len(s) != len(t):\n        return False\n    cnt = [0] * 26                    # fixed alphabet: an array is a perfect hash\n    for a, b in zip(s, t):\n        cnt[ord(a) - ord("a")] += 1   # count up for s\n        cnt[ord(b) - ord("a")] -= 1   # count down for t\n    return all(c == 0 for c in cnt)\n```\n```cpp\nbool isAnagram(string s, string t) {\n    if (s.size() != t.size()) return false;\n    int cnt[26] = {0};                     // fixed alphabet: array = perfect hash\n    for (size_t i = 0; i < s.size(); ++i) {\n        ++cnt[s[i] - \'a\'];                 // count up for s\n        --cnt[t[i] - \'a\'];                 // count down for t\n    }\n    for (int c : cnt) if (c != 0) return false;\n    return true;\n}\n```\n\n**O(n) time, O(1) space** (26 counters, independent of n). In Python, `Counter(s) == Counter(t)` is the one-line version.',
          callout: {
            kind: 'key',
            text: 'When order is irrelevant, compare counts, not arrangements.',
          },
          scene: {
            keys: [
              'a=3',
              'n=1',
              'g=1',
              'r=1',
              'm=1',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'First unique',
          tag: 'technique',
          title: 'First Unique Character: count, then scan again',
          body: 'New question: in “leetcode”, which is the first letter that appears only once? Count first: l=1, e=3, t=1, c=1, o=1, d=1. Then walk the word again **from the start** and stop at the first letter whose count is 1. That is “l”, at index 0. Two simple passes, still **O(n)**.',
          analogy: 'First you finish the whole tally sheet. Only then can you walk down the line of voters and point at the first person whose name got exactly one vote.',
          deeper: 'You cannot decide “unique” until you have seen the **whole** string, so this is the classic **two-pass** shape: pass 1 counts, pass 2 queries in the original order.\n\n```python\ndef first_uniq_char(s: str) -> int:\n    cnt = Counter(s)                   # pass 1: count everything\n    for i, ch in enumerate(s):         # pass 2: original order\n        if cnt[ch] == 1:\n            return i\n    return -1\n```\n```cpp\nint firstUniqChar(string s) {\n    int cnt[26] = {0};\n    for (char c : s) ++cnt[c - \'a\'];          // pass 1: count everything\n    for (int i = 0; i < (int)s.size(); ++i)   // pass 2: original order\n        if (cnt[s[i] - \'a\'] == 1) return i;\n    return -1;\n}\n```\n\n`"loveleetcode"` → index 2 (`v`). **O(n) time, O(1) space** for a fixed alphabet. For a stream, keep counts plus a queue of candidates and pop from the front while the front’s count exceeds 1.',
          scene: {
            keys: [
              'l=1',
              'e=3',
              't=1',
              'c=1',
              'o=1',
              'd=1',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'Top-K',
          tag: 'technique',
          title: 'Top-K Frequent: bucket the counts',
          body: 'In [1,1,1,2,2,3], which **two** numbers appear most? Count: 1 appears 3 times, 2 twice, 3 once. Now make a row of boxes numbered by count: box 3 holds 1, box 2 holds 2, box 1 holds 3. Read boxes from the highest down until you have two numbers: [1, 2]. No sorting needed!',
          analogy: 'Instead of sorting candidates by votes, you set out shelves labelled “3 votes”, “2 votes”, “1 vote” and drop each name on its shelf. Then you read from the top shelf down.',
          deeper: '**LeetCode 347.** A count can never exceed `n`, so make `n + 1` buckets where `bucket[c]` lists values seen exactly `c` times. Walking buckets from high to low yields values by frequency: this is **bucket sort**, **O(n) time and O(n) space**.\n\n```python\ndef top_k_frequent(nums: list[int], k: int) -> list[int]:\n    cnt = Counter(nums)\n    buckets: list[list[int]] = [[] for _ in range(len(nums) + 1)]\n    for x, c in cnt.items():\n        buckets[c].append(x)           # bucket index = frequency\n    out: list[int] = []\n    for c in range(len(buckets) - 1, 0, -1):\n        for x in buckets[c]:\n            out.append(x)\n            if len(out) == k:\n                return out\n    return out\n```\n```cpp\nvector<int> topKFrequent(vector<int>& nums, int k) {\n    unordered_map<int, int> cnt;\n    for (int x : nums) ++cnt[x];\n    vector<vector<int>> buckets(nums.size() + 1);\n    for (auto& [x, c] : cnt) buckets[c].push_back(x);   // index = frequency\n    vector<int> out;\n    for (int c = (int)nums.size(); c > 0; --c)\n        for (int x : buckets[c]) {\n            out.push_back(x);\n            if ((int)out.size() == k) return out;\n        }\n    return out;\n}\n```\n\nAlternatives: a size-k min-heap, **O(n log k)** (`heapq.nlargest(k, cnt, key=cnt.get)`), or `Counter.most_common(k)`.',
          callout: {
            kind: 'tip',
            text: 'Counts are bounded by n, so you can index an array by count: bucket sort beats the O(n log n) sort.',
          },
          scene: {
            keys: [
              '1=3',
              '2=2',
              '3=1',
            ],
            buckets: 4,
            method: 'chaining',
          },
        },
        {
          label: 'Majority',
          tag: 'technique',
          title: 'Majority Element, and voting with no map at all',
          body: 'In [2,2,1,1,1,2,2], one number appears **more than half** the time. A counter finds it easily: 2 appears 4 times out of 7. But there is a clever trick that needs no map. Keep one candidate and a score. Same number: score up. Different number: score down. Score hits zero: pick a new candidate. The survivor is the majority.',
          analogy: 'Picture a battle where each soldier from one army knocks out one soldier from another. If one army has more than half of all soldiers, some of its soldiers are always left standing.',
          deeper: '**LeetCode 169.** With a counter: O(n) time, O(n) space. **Boyer–Moore voting** gets **O(n) time, O(1) space**: each “different” element cancels one vote of the candidate. Since the majority has more than `n/2` copies, it cannot be fully cancelled.\n\n```python\ndef majority_element(nums: list[int]) -> int:\n    cand, votes = 0, 0\n    for x in nums:\n        if votes == 0:\n            cand = x                   # adopt a new candidate\n        votes += 1 if x == cand else -1\n    return cand                        # valid only if a majority exists\n```\n```cpp\nint majorityElement(vector<int>& nums) {\n    int cand = 0, votes = 0;\n    for (int x : nums) {\n        if (votes == 0) cand = x;             // adopt a new candidate\n        votes += (x == cand) ? 1 : -1;\n    }\n    return cand;                              // valid only if a majority exists\n}\n```\n\nIf a majority is **not guaranteed**, do a second pass to verify `count(cand) > n/2`. The `> n/3` version (LC 229) keeps **two** candidates.',
          callout: {
            kind: 'warn',
            text: 'Boyer–Moore always returns something. Verify with a second pass unless a majority is promised.',
          },
          scene: {
            keys: [
              '2=4',
              '1=3',
            ],
            buckets: 4,
            method: 'probing',
          },
        },
        {
          label: 'Template',
          tag: 'technique',
          title: 'The count-then-query template',
          body: 'All of these share two moves. **Move 1:** walk once and count every item in a map. **Move 2:** ask the counts a question. “Are they all zero?” “Which one is 1?” “Which are biggest?” Only move 2 changes from problem to problem. The counting part is always the same three lines.',
          analogy: 'First fill in the tally sheet, always the same way. Then read it with whatever question today’s puzzle asks.',
          deeper: 'Generic shape (the query part **CHANGES**):\n\n```python\ndef singles(items: list[int]) -> list[int]:\n    cnt = Counter(items)               # pass 1: item -> frequency (fixed)\n    # pass 2 (CHANGES per problem): query the counts, e.g.\n    #   anagram:      all counts == 0 after +s / -t\n    #   first unique: first x in order with cnt[x] == 1\n    #   top-K:        bucket[cnt[x]].append(x)\n    return [x for x in items if cnt[x] == 1]\n```\n```cpp\nvector<int> singles(const vector<int>& items) {\n    unordered_map<int, int> cnt;\n    for (int x : items) ++cnt[x];          // pass 1: item -> frequency (fixed)\n    // pass 2 (CHANGES per problem): query the counts\n    vector<int> out;\n    for (int x : items)\n        if (cnt[x] == 1) out.push_back(x); // e.g. items seen exactly once\n    return out;\n}\n```\n\nChoose the counter: an **array of 26 / 128 / 256** for small fixed alphabets (fastest, O(1) space), a **hash map** for arbitrary keys. Counters also combine with a **sliding window**: add on the right, subtract on the left (Find All Anagrams, Minimum Window Substring).',
          scene: {
            keys: [
              '4=1',
              '1=2',
              '2=2',
              '5=1',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'When to use',
          tag: 'concept',
          title: 'Spotting a counting problem',
          body: 'Think “count it” when the question is about **how many times** things appear, and not about where they are. Words like “anagram”, “most frequent”, “appears once”, “more than half” and “same letters” are big hints. If shuffling the input would not change the answer, a counter is almost always the right first step.',
          analogy: 'If the puzzle could be solved just by looking at the finished tally sheet, start by making the tally sheet.',
          deeper: '**Clues:**\n- “anagram”, “permutation of”, “rearrange”, “same characters”\n- “most / least frequent”, “top K”, “appears exactly once / twice”\n- “majority”, “more than n/2 (n/3) times”\n- “can you build X from the letters of Y” (Ransom Note)\n- “sort characters by frequency”, “k distinct”\n\n**When NOT to use it:**\n- The answer depends on **order or adjacency** (“longest run”, “contiguous”) → counting alone loses order; combine it with a sliding window or use pointers.\n- You need only the **max / min** value, not frequencies → a single variable suffices.\n- Memory is tight and a majority is guaranteed → Boyer–Moore instead of a map.',
          scene: {
            keys: [
              'anagram',
              'top-k',
              'unique',
              'majority',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'Variants',
          tag: 'example',
          title: 'Counting problems to practise',
          body: 'Here is a ladder of counting problems, from easy to hard. Each one starts with the same tally, then asks the counts a different question. Later ones mix counting with a moving window or with a heap (a structure that always hands you the biggest or smallest item fast).',
          analogy: 'Same tally sheet, new questions each time: who got one vote, who got the most, can this team be built from that pile of names.',
          deeper: '- **Ransom Note** (LC 383): count magazine letters, subtract the note’s letters, fail on a negative.\n- **Valid Anagram** (LC 242): `+1` for s, `−1` for t, all zero.\n- **First Unique Character** (LC 387): count, then scan in order.\n- **Majority Element** (LC 169): counter, or Boyer–Moore for O(1) space.\n- **Sort Characters by Frequency** (LC 451): count, then bucket by count.\n- **Top K Frequent Elements** (LC 347): bucket sort O(n) or heap O(n log k).\n- **Find All Anagrams in a String** (LC 438): fixed-size window with a rolling 26-count.\n- **Majority Element II** (LC 229): Boyer–Moore with two candidates, then verify.',
          scene: {
            keys: [
              'a=3',
              'n=1',
              'g=1',
              'r=1',
              'm=1',
            ],
            buckets: 16,
            method: 'chaining',
            resize: true,
          },
        },
        {
          label: 'Recap',
          tag: 'recap',
          title: 'Frequency counting in one breath',
          body: 'When order does not matter, count. One pass fills the tally. A second look answers the question: all zero, first with a count of one, biggest counts, or more than half. Use a small fixed array for letters, a map for anything else, and Boyer–Moore when you need a majority with no extra memory.',
          deeper: '- **Build the counter:** O(n) time; space O(k) for k distinct keys (O(1) for a fixed alphabet).\n- **Valid Anagram:** `+s / −t`, all zero → O(n), O(1).\n- **First Unique Character:** count, then scan in order → O(n).\n- **Top-K Frequent:** bucket by count → O(n); heap → O(n log k).\n- **Majority Element:** counter O(n)/O(n); **Boyer–Moore** O(n)/O(1), verify if not guaranteed.\n- Pair with a **sliding window** when the question is about a contiguous range.',
          scene: {
            keys: [
              'a=0',
              'n=0',
              'g=0',
              'r=0',
              'm=0',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
      ],
      devNotes: [
        'Python: `collections.Counter` gives counting (`Counter(s)`), comparison (`==`), arithmetic (`c1 - c2` drops non-positive counts) and `most_common(k)`. A missing key returns 0 instead of raising.',
        'C++: `++cnt[x]` on an `unordered_map<int,int>` value-initialises missing keys to 0, so it is the idiomatic counter. For lowercase letters, `int cnt[26] = {0}` and `c - \'a\'` is faster and clearly O(1) space.',
        'Ask whether the input is ASCII lowercase or full Unicode. The answer decides between a 26-slot array and a hash map, and it shows the interviewer you think about constraints.',
        'For top-K, name all three options and their costs: full sort O(n log n), heap O(n log k), bucket sort O(n). Pick by constraints (k much smaller than n → heap is fine and simple).',
      ],
      interview: [
        {
          q: 'Top K Frequent Elements: return the k most frequent values. Can you beat O(n log n)?',
          a: 'First build a frequency map in O(n). Then, because every frequency lies between 1 and n, I create `n + 1` buckets where `bucket[c]` holds the values that appear exactly `c` times, and read buckets from the highest index down until I have collected k values. That is **bucket sort**: **O(n) time, O(n) space**. A min-heap of size k is the other good answer, O(n log k), and it also works when data streams in. A full sort of the distinct values is O(n log n) and is the baseline I would mention first.',
        },
        {
          q: 'Majority Element in O(1) extra space. Explain why Boyer–Moore works.',
          a: 'Keep a `candidate` and a `votes` counter. When `votes` is 0, adopt the current element. Then add 1 if the element equals the candidate, otherwise subtract 1. Think of every subtraction as pairing one candidate copy with one different element and cancelling both. The majority value appears more than `n/2` times, so not all of its copies can be cancelled by the fewer than `n/2` other elements: it must be the survivor. **O(n) time, O(1) space.** If a majority is not guaranteed, I do a second pass to count the candidate and confirm it exceeds `n/2`.',
        },
        {
          q: 'Ransom Note: can the note be built from the magazine’s letters (each letter used once)?',
          a: 'Count the magazine’s letters, then go through the note and decrement each letter’s count. If any count would drop below zero, return false; otherwise return true. An early length check (note longer than magazine → false) is a cheap shortcut. **O(m + n) time, O(1) space** for 26 lowercase letters.\n\n```python\ndef can_construct(note: str, magazine: str) -> bool:\n    cnt = Counter(magazine)\n    for ch in note:\n        if cnt[ch] == 0:               # no copy of ch left to use\n            return False\n        cnt[ch] -= 1\n    return True\n```\n```cpp\nbool canConstruct(string note, string magazine) {\n    int cnt[26] = {0};\n    for (char c : magazine) ++cnt[c - \'a\'];\n    for (char c : note)\n        if (--cnt[c - \'a\'] < 0) return false;  // no copy of c left to use\n    return true;\n}\n```',
        },
      ],
      pitfalls: [
        'Forgetting the length check in Valid Anagram when using one-sided counting: `"a"` vs `"ab"` must return false.',
        'Returning the Boyer–Moore candidate without verifying when the problem does not promise a majority.',
        'Sorting the counter items to get top K (O(n log n)) when the follow-up explicitly asks for better than O(n log n).',
        'Using `cnt[c - \'a\']` on input that contains uppercase letters, digits or Unicode: the index goes out of range. Use a map or a 128/256 array.',
      ],
    },
    {
      id: 'ds-grouping-by-key',
      title: 'Grouping by a Canonical Key',
      minutes: 13,
      level: 'Intermediate',
      summary: 'Turn each item into a “canonical key” that is identical for everything that belongs together, then let a hash map collect the groups in one pass.',
      bigIdea: 'Grouping is like a post office sorting letters by postcode: you never compare two letters with each other, you just read each letter’s postcode and drop it into that pigeonhole.',
      learn: [
        'What a canonical key is and why it removes pairwise comparisons',
        'Group Anagrams with a sorted-string key or a 26-count key',
        'Two-way mappings: Isomorphic Strings and Word Pattern',
        'The group-by-key template',
        'How to spot a grouping problem',
      ],
      visual: {
        type: 'custom',
        widget: 'HashTableViz',
      },
      steps: [
        {
          label: 'Group anagrams',
          tag: 'problem',
          title: 'Group Anagrams: put look-alike words together',
          body: 'You get a list of words: eat, tea, tan, ate, nat, bat. Put words made of the same letters into the same group. The answer is three groups: [eat, tea, ate], [tan, nat] and [bat]. The words land in the table on the left, but right now they are scattered with no order.',
          analogy: 'Imagine a pile of jigsaw pieces from three different puzzles. You want three neat piles, one per puzzle.',
          deeper: '**LeetCode 49, Group Anagrams.** Given `strs`, return the groups of mutual anagrams in any order.\n\nInput: `["eat","tea","tan","ate","nat","bat"]` → `[["eat","tea","ate"],["tan","nat"],["bat"]]`.\n\nLet `n` be the number of words and `k` the maximum word length. The question really asks for an **equivalence relation** (“is an anagram of”), and the output is its **equivalence classes**. Recognising that is the key to the whole pattern.',
          scene: {
            keys: [
              'eat',
              'tea',
              'tan',
              'ate',
              'nat',
              'bat',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'Brute force',
          tag: 'technique',
          title: 'The obvious way: compare each word with every group',
          body: 'The simple plan: for each word, check it against the first word of every group made so far. If they are anagrams, add it there. If no group matches, start a new group. It works, but each word may be compared with many groups. With lots of different words that becomes about **n × n** comparisons, which is slow.',
          analogy: 'It’s like picking up each jigsaw piece and holding it up against every pile so far: “do you belong here? here? here?”',
          deeper: 'Each comparison is itself an anagram check (`O(k log k)` with sorting), and there can be up to `n` groups, so **O(n² · k log k)** in the worst case (every word in its own group). Worse, the same group leader is re-sorted on every comparison. The real waste is comparing items *with each other* at all:\n\n```python\ndef group_anagrams_slow(strs: list[str]) -> list[list[str]]:\n    groups: list[list[str]] = []\n    for w in strs:\n        for g in groups:               # compare with every group so far\n            if sorted(g[0]) == sorted(w):\n                g.append(w)\n                break\n        else:\n            groups.append([w])         # no match: start a new group\n    return groups\n```\n```cpp\nvector<vector<string>> groupAnagramsSlow(vector<string>& strs) {\n    vector<vector<string>> groups;\n    for (auto& w : strs) {\n        string sw = w; sort(sw.begin(), sw.end());\n        bool placed = false;\n        for (auto& g : groups) {             // compare with every group so far\n            string sg = g[0]; sort(sg.begin(), sg.end());\n            if (sg == sw) { g.push_back(w); placed = true; break; }\n        }\n        if (!placed) groups.push_back({w});  // no match: new group\n    }\n    return groups;\n}\n```',
          scene: {
            keys: [
              'eat',
              'tea',
              'tan',
              'ate',
              'nat',
              'bat',
            ],
            buckets: 4,
            method: 'probing',
          },
        },
        {
          label: 'Key insight',
          tag: 'concept',
          title: 'Give every word a label that only its group shares',
          body: 'Here is the trick. Sort the letters of each word. “eat”, “tea” and “ate” all become “**aet**”. “tan” and “nat” become “**ant**”. “bat” becomes “**abt**”. That sorted version is a **canonical key**: one standard label that every member of a group shares. Now we never compare words with each other. We just file each word under its label.',
          analogy: 'Every letter gets a postcode stamped on it. Letters with the same postcode go into the same pigeonhole, without anyone comparing two letters.',
          deeper: 'A **canonical form** is a function `key(x)` with the property `key(a) == key(b)` **if and only if** `a` and `b` belong together. Once you have one, grouping is just `groups[key(x)].append(x)`: **one hash insert per item**, no pairwise work.\n\nThe “if and only if” matters in both directions:\n- **Same group ⇒ same key** (otherwise one group is split in two).\n- **Same key ⇒ same group** (otherwise different groups get merged).\n\nSorted letters satisfy both for anagrams. The cost moves from comparisons to computing keys: `O(k log k)` per word, so **O(n · k log k)** total.',
          callout: {
            kind: 'key',
            text: 'Canonical key: identical for everything in a group, different across groups. Then one hash map does the grouping.',
          },
          scene: {
            keys: [
              'aet',
              'ant',
              'abt',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'Sorted key',
          tag: 'technique',
          title: 'Group Anagrams with a sorted-string key',
          body: 'Walk through the words once. For each word, sort its letters to get the key, then add the word to the list stored under that key. “eat” starts the “aet” list. “tea” joins it. “tan” starts “ant”. At the end, the map’s lists **are** the groups. One pass, one map, done.',
          analogy: 'The postman reads each postcode once and drops the letter into the matching pigeonhole. At the end of the day, each pigeonhole is one neat bundle.',
          deeper: 'A `defaultdict(list)` (or `unordered_map<string, vector<string>>`) creates an empty list the first time a key appears, so there is no “is this key new?” branch (C++ `operator[]` default-constructs an empty vector). Groups come out in first-seen order in Python 3.7+, and in arbitrary order in C++:\n\n```python\ndef group_anagrams(strs: list[str]) -> list[list[str]]:\n    groups: dict[str, list[str]] = defaultdict(list)\n    for w in strs:\n        key = "".join(sorted(w))       # CHANGES: the canonical key\n        groups[key].append(w)\n    return list(groups.values())\n```\n```cpp\nvector<vector<string>> groupAnagrams(vector<string>& strs) {\n    unordered_map<string, vector<string>> groups;\n    for (auto& w : strs) {\n        string key = w;\n        sort(key.begin(), key.end());        // CHANGES: the canonical key\n        groups[key].push_back(w);\n    }\n    vector<vector<string>> out;\n    for (auto& [key, g] : groups) out.push_back(g);\n    return out;\n}\n```\n\n**O(n · k log k) time, O(n · k) space** for the keys and groups.',
          scene: {
            keys: [
              'aet:eat,tea,ate',
              'ant:tan,nat',
              'abt:bat',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'Count key',
          tag: 'technique',
          title: 'A faster key: count the 26 letters',
          body: 'Sorting each word costs a little extra. Another key is the **letter count**: how many a’s, b’s, c’s, and so on. “eat” and “tea” both have one a, one e and one t, so they get the same count list. Counting is a single walk over the word, so each key is cheaper to build than sorting.',
          analogy: 'Instead of arranging each letter’s words alphabetically, you weigh them on a scale that reads “1 a, 1 e, 1 t”. Same reading, same pigeonhole.',
          deeper: 'The key is a 26-length count vector. It must be **hashable**: in Python convert the list to a `tuple`; in C++ encode it as a string such as `"1#0#0#0#1#…"` (separators stop `1,11` and `11,1` from colliding).\n\n```python\ndef group_anagrams(strs: list[str]) -> list[list[str]]:\n    groups: dict[tuple, list[str]] = defaultdict(list)\n    for w in strs:\n        cnt = [0] * 26\n        for ch in w:\n            cnt[ord(ch) - ord("a")] += 1\n        groups[tuple(cnt)].append(w)   # tuple is hashable, list is not\n    return list(groups.values())\n```\n```cpp\nvector<vector<string>> groupAnagrams(vector<string>& strs) {\n    unordered_map<string, vector<string>> groups;\n    for (auto& w : strs) {\n        int cnt[26] = {0};\n        for (char c : w) ++cnt[c - \'a\'];\n        string key;\n        for (int c : cnt) key += to_string(c) + \'#\';   // "1#0#0#0#1#..."\n        groups[key].push_back(w);\n    }\n    vector<vector<string>> out;\n    for (auto& [key, g] : groups) out.push_back(g);\n    return out;\n}\n```\n\n**O(n · k) time** (plus O(26) per key), which beats O(n · k log k) for long words.',
          callout: {
            kind: 'tip',
            text: 'Python lists cannot be dict keys. Convert to a tuple (or a string) first.',
          },
          scene: {
            keys: [
              'a1e1t1',
              'a1n1t1',
              'a1b1t1',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'Two-way map',
          tag: 'technique',
          title: 'Isomorphic Strings: a mapping must work both ways',
          body: 'Are “paper” and “title” built the same way? Match letters by position: p→t, a→i, e→l, r→e. Each letter always maps to the same partner, so yes. But “badc” and “baba” fail: b→b and d→b means two letters claim the same partner. So we keep **two maps**, one for each direction, and check both.',
          analogy: 'It’s like a secret code where each real letter has one code letter, and no two real letters share a code letter. Otherwise you could never decode the message.',
          deeper: '**Isomorphic Strings (LC 205)** asks for a **bijection** (a perfect one-to-one matching) between characters. One map catches “a maps to two different letters”; the **reverse** map catches “two letters map to the same one” (`"badc"/"baba"`).\n\n```python\ndef is_isomorphic(s: str, t: str) -> bool:\n    s2t: dict[str, str] = {}\n    t2s: dict[str, str] = {}\n    for a, b in zip(s, t):\n        # setdefault stores a->b the first time, then returns the stored value\n        if s2t.setdefault(a, b) != b or t2s.setdefault(b, a) != a:\n            return False\n    return True\n```\n```cpp\nbool isIsomorphic(string s, string t) {\n    unordered_map<char, char> s2t, t2s;\n    for (size_t i = 0; i < s.size(); ++i) {\n        char a = s[i], b = t[i];\n        if (s2t.count(a) && s2t[a] != b) return false;\n        if (t2s.count(b) && t2s[b] != a) return false;\n        s2t[a] = b;\n        t2s[b] = a;\n    }\n    return true;\n}\n```\n\n**Word Pattern (LC 290)** is identical with pattern letters ↔ words (check the lengths first). Another canonical-key view: map each string to its “first-occurrence pattern”, e.g. `paper → [0,1,0,2,3]`, and compare.',
          callout: {
            kind: 'warn',
            text: 'One map only proves “a always maps to the same thing”. A bijection needs the reverse map too.',
          },
          scene: {
            keys: [
              'p→t',
              'a→i',
              'e→l',
              'r→e',
            ],
            buckets: 8,
            method: 'probing',
          },
        },
        {
          label: 'Template',
          tag: 'technique',
          title: 'The group-by-key template',
          body: 'The recipe is always the same. Make an empty map from key to list. For each item, compute its key and append the item to that key’s list. At the end, return the lists. The only part you invent for each problem is **the key function**: the rule that gives look-alike items the same label.',
          analogy: 'The pigeonholes and the postman never change. Only the postcode rule changes: by letters, by shape, by remainder, by whatever “belongs together” means today.',
          deeper: '```python\ndef group_by_key(items, key_fn):\n    groups = defaultdict(list)\n    for x in items:\n        groups[key_fn(x)].append(x)    # CHANGES: key_fn (sorted letters, counts, ...)\n    return list(groups.values())\n```\n```cpp\ntemplate <class T, class KeyFn>\nvector<vector<T>> groupByKey(const vector<T>& items, KeyFn keyFn) {\n    unordered_map<decltype(keyFn(items[0])), vector<T>> groups;\n    for (const T& x : items)\n        groups[keyFn(x)].push_back(x);     // CHANGES: keyFn\n    vector<vector<T>> out;\n    for (auto& [k, g] : groups) out.push_back(g);\n    return out;\n}\n```\n\nCommon key functions:\n- **sorted letters / letter counts**: anagrams\n- **differences between neighbours**: Group Shifted Strings (`"abc"` and `"bcd"` share `(1,1)`)\n- **first-occurrence pattern**: isomorphic strings, word pattern\n- **`x % k`**: subarray sums divisible by k\n- **`r − c` / `r + c`**: cells on the same diagonal (Valid Sudoku uses `(r//3, c//3)` for boxes)',
          scene: {
            keys: [
              'key(eat)=aet',
              'key(tan)=ant',
              'key(bat)=abt',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'When to use',
          tag: 'concept',
          title: 'Spotting a grouping problem',
          body: 'Use this pattern when the question says “group”, “bucket”, “classify” or “find all items that are alike”. The test: can you describe what makes two items “the same kind” as a label you can compute from one item alone? If yes, compute that label for every item and let the map do the sorting.',
          analogy: 'If you could write a postcode on each item just by looking at that one item, you can sort the whole pile with pigeonholes.',
          deeper: '**Clues:**\n- “group”, “classify”, “partition into categories”, “all words that …”\n- equivalence under **rearranging** (anagrams), **shifting** (shifted strings), **renaming** (isomorphic) or **rotating**\n- “same row / column / box / diagonal” in grids\n- “how many pairs are equivalent?” → group, then add `c·(c−1)/2` for each group size `c`\n\n**When NOT to use it:**\n- The relation is **not transitive** (“similar if they differ by at most one letter”): no single key exists; you need a graph and BFS or union-find.\n- Groups depend on **connections between items** (friends of friends, accounts that share an email) → union-find or DFS.\n- Only one pair is needed, not whole groups → a complement lookup is simpler.',
          scene: {
            keys: [
              'group',
              'classify',
              'bucket',
              'same-shape',
            ],
            buckets: 8,
            method: 'chaining',
          },
        },
        {
          label: 'Variants',
          tag: 'example',
          title: 'Grouping problems to practise',
          body: 'Here is a ladder of problems, easy to hard. In each one, the hard part is inventing the right key. Once the key is right, the code is the same few lines every time. Try to say the key out loud before you write any code.',
          analogy: 'Each new problem is a new postcode system. Design the postcode, and the pigeonholes do the rest.',
          deeper: '- **Isomorphic Strings** (LC 205): two maps, or key = first-occurrence pattern.\n- **Word Pattern** (LC 290): letters ↔ words bijection; check lengths first.\n- **Valid Sudoku** (LC 36): sets keyed by row, column and box `(r//3, c//3)`.\n- **Group Anagrams** (LC 49): sorted string or 26-count tuple.\n- **Group Shifted Strings** (LC 249): key = tuple of `(s[i] − s[i−1]) mod 26`.\n- **Find Duplicate File in System** (LC 609): key = file content, value = paths.\n- **Subarray Sums Divisible by K** (LC 974): key = `prefix % k`, add the count for each repeat.\n- **Accounts Merge** (LC 721): a non-key grouping, solved with union-find.',
          scene: {
            keys: [
              'aet',
              'ant',
              'abt',
              'ehllo',
              'dlorw',
            ],
            buckets: 16,
            method: 'chaining',
            resize: true,
          },
        },
        {
          label: 'Recap',
          tag: 'recap',
          title: 'Grouping by key in one breath',
          body: 'Invent a label that look-alike items share and different items never share. Compute it for each item and file the item under that label in a map. The map’s lists are your groups. For one-to-one matching, keep two maps so the matching works in both directions.',
          deeper: '- **Brute force:** compare each item with each group, up to O(n²) comparisons.\n- **Canonical key:** `groups[key(x)].append(x)`, **O(n · cost(key))**.\n- **Group Anagrams:** sorted key O(n·k log k); 26-count key O(n·k).\n- **Isomorphic / Word Pattern:** two maps (a bijection), O(n) time, O(alphabet) space.\n- Keys must be **hashable** (tuple, string) and satisfy “same group ⇔ same key”.\n- Non-transitive or connection-based relations need **union-find / graphs**, not keys.',
          scene: {
            keys: [
              'aet:eat,tea,ate',
              'ant:tan,nat',
              'abt:bat',
            ],
            buckets: 4,
            method: 'chaining',
          },
        },
      ],
      devNotes: [
        'Say the key out loud first: “Two words are anagrams iff their sorted letters match, so the sorted word is my key.” The code after that is three lines.',
        'Python: `defaultdict(list)` avoids `if key not in d` checks; keys must be immutable, so use `tuple(cnt)` or `"".join(sorted(w))`, never a list.',
        'C++: `std::unordered_map` has no hash for `std::array` or `std::vector` out of the box. Encode the key as a string, or use `std::map`, which only needs `operator<` (at O(log n) per access).',
        'State both complexities: the sorted key is O(n·k log k), the count key O(n·k). Mention that for short words the difference is negligible and the sorted key is simpler.',
      ],
      interview: [
        {
          q: 'Group Anagrams: walk me through your solution and its complexity.',
          a: 'Anagrams have the same multiset of letters, so any canonical form of that multiset works as a hash-map key. I map each word to its sorted letters and append the word to `groups[key]`, using a `defaultdict(list)`; the map’s values are the answer. For `n` words of length up to `k` that is **O(n · k log k) time** and **O(n · k) space**. If the interviewer wants faster, I switch the key to a 26-count tuple, which costs O(k) per word, for **O(n · k)** overall.',
        },
        {
          q: 'Word Pattern: does `s` follow `pattern` (e.g. "abba" and "dog cat cat dog")?',
          a: 'This is a bijection check between pattern letters and words. I split `s` into words and return false if the counts differ. Then I keep two maps, letter→word and word→letter; for each position, if either map already holds a different partner I return false, otherwise I record both directions. The reverse map is what rejects `"abba"` vs `"dog dog dog dog"`. **O(n) time and O(n) space** for n characters. A compact Python trick is `len(set(p)) == len(set(words)) == len(set(zip(p, words)))`.\n\n```python\ndef word_pattern(pattern: str, s: str) -> bool:\n    words = s.split()\n    if len(words) != len(pattern):\n        return False\n    return len(set(pattern)) == len(set(words)) == len(set(zip(pattern, words)))\n```\n```cpp\nbool wordPattern(string pattern, string s) {\n    vector<string> words;\n    istringstream in(s);\n    for (string w; in >> w; ) words.push_back(w);\n    if (words.size() != pattern.size()) return false;\n    unordered_map<char, string> p2w;\n    unordered_map<string, char> w2p;\n    for (size_t i = 0; i < words.size(); ++i) {\n        char p = pattern[i];\n        if (p2w.count(p) && p2w[p] != words[i]) return false;\n        if (w2p.count(words[i]) && w2p[words[i]] != p) return false;\n        p2w[p] = words[i];\n        w2p[words[i]] = p;\n    }\n    return true;\n}\n```',
        },
        {
          q: 'Group Shifted Strings: "abc", "bcd" and "xyz" belong together. What key do you use?',
          a: 'Shifting every letter by the same amount keeps the **differences between neighbouring letters** unchanged, so the key is the tuple of `(ord(w[i]) − ord(w[i−1])) mod 26` for i ≥ 1. The mod handles wrap-around (`"az"` and `"ba"` both give `(25,)`). Single letters get the empty tuple and form one group. Then it is the standard `groups[key].append(w)`. Building each key is O(k), so **O(n · k) time and O(n · k) space**. An equivalent key is to shift every word so that it starts with `a`.',
        },
      ],
      pitfalls: [
        'Using a Python list as a dict key (`TypeError: unhashable type: list`). Convert it with `tuple(...)`.',
        'Building a count key in C++ by concatenating digits without separators: counts `[1, 11]` and `[11, 1]` both become `"111"`.',
        'Checking only one direction of a mapping in Isomorphic Strings or Word Pattern, which accepts `"badc"` vs `"baba"`.',
        'Forgetting the length check in Word Pattern: `zip` silently stops at the shorter input.',
      ],
    },
    {
      id: 'ds-hashset-tricks',
      title: 'Hash-Set Tricks and Index-as-Hash',
      minutes: 15,
      level: 'Intermediate',
      summary: 'Use a hash set for instant “have I seen it?” checks (Contains Duplicate, Longest Consecutive Sequence in O(n)), and when values are 1..n, use the array itself as the hash table (cyclic sort).',
      bigIdea: 'A hash set is like a guest list at the door: you can check any name instantly. And when every guest has a numbered seat, the seats themselves become the guest list: just see who is sitting in the wrong chair.',
      learn: [
        'Contains Duplicate with a set in one pass',
        'Longest Consecutive Sequence in O(n): only start counting at the start of a run',
        'Why that is O(n) even with a loop inside a loop',
        'Cyclic sort: value v belongs at index v − 1',
        'Finding missing and duplicate numbers in 1..n with O(1) extra space',
      ],
      visual: {
        type: 'topology',
        nodes: [
          {
            id: 'i0',
            kind: 'idea',
            x: 100,
            y: 100,
            label: 'idx 0',
            sub: 'slot for 1',
            info: 'Array position 0. In cyclic sort, this slot is the “home” of the value 1.',
          },
          {
            id: 'i1',
            kind: 'idea',
            x: 220,
            y: 100,
            label: 'idx 1',
            sub: 'slot for 2',
            info: 'Array position 1. In cyclic sort, this slot is the “home” of the value 2.',
          },
          {
            id: 'i2',
            kind: 'idea',
            x: 340,
            y: 100,
            label: 'idx 2',
            sub: 'slot for 3',
            info: 'Array position 2. In cyclic sort, this slot is the “home” of the value 3.',
          },
          {
            id: 'i3',
            kind: 'idea',
            x: 460,
            y: 100,
            label: 'idx 3',
            sub: 'slot for 4',
            info: 'Array position 3. In cyclic sort, this slot is the “home” of the value 4.',
          },
          {
            id: 'i4',
            kind: 'idea',
            x: 580,
            y: 100,
            label: 'idx 4',
            sub: 'slot for 5',
            info: 'Array position 4. In cyclic sort, this slot is the “home” of the value 5.',
          },
          {
            id: 'i5',
            kind: 'idea',
            x: 700,
            y: 100,
            label: 'idx 5',
            sub: 'slot for 6',
            info: 'Array position 5. In cyclic sort, this slot is the “home” of the value 6.',
          },
          {
            id: 'set',
            kind: 'db',
            x: 400,
            y: 320,
            label: 'hash set',
            sub: 'O(1) “is it here?”',
            info: 'A hash set (Python set / C++ unordered_set) stores keys only, answering membership in O(1) average time.',
          },
          {
            id: 'ans',
            kind: 'idea',
            x: 620,
            y: 320,
            label: 'answer',
            info: 'The result of the current problem.',
          },
        ],
        links: [
          {
            from: 'i0',
            to: 'i1',
          },
          {
            from: 'i1',
            to: 'i2',
          },
          {
            from: 'i2',
            to: 'i3',
          },
          {
            from: 'i3',
            to: 'i4',
          },
          {
            from: 'i4',
            to: 'i5',
          },
          {
            from: 'i0',
            to: 'set',
            dashed: true,
          },
          {
            from: 'i1',
            to: 'set',
            dashed: true,
          },
          {
            from: 'i2',
            to: 'set',
            dashed: true,
          },
          {
            from: 'i3',
            to: 'set',
            dashed: true,
          },
          {
            from: 'i4',
            to: 'set',
            dashed: true,
          },
          {
            from: 'i5',
            to: 'set',
            dashed: true,
          },
          {
            from: 'set',
            to: 'ans',
          },
        ],
      },
      steps: [
        {
          label: 'Longest run',
          tag: 'problem',
          title: 'Longest Consecutive Sequence, in O(n)',
          body: 'Here are some numbers in a jumble: 100, 4, 200, 1, 3, 2. Find the longest run of numbers that come one after another, like 1, 2, 3, 4. Here the answer is **4**. The catch: the interviewer wants it in **O(n)** time, meaning the work may only grow in step with the list size. So sorting is not allowed.',
          analogy: 'Imagine a bag of numbered raffle tickets. You want the longest unbroken streak of numbers, but you are not allowed to lay them all out in order first.',
          deeper: '**LeetCode 128, Longest Consecutive Sequence.** Given an unsorted array, return the length of the longest run of consecutive integers (the elements need not be adjacent in the array). The required complexity is **O(n)**.\n\n`[100, 4, 200, 1, 3, 2]` → `4` (the run `1, 2, 3, 4`).\n\nThe O(n) requirement rules out sorting and pushes you toward a **hash set**, which answers “is `x + 1` present?” in O(1). This lesson also covers the set’s simplest job (Contains Duplicate) and its clever cousin for values in `1..n`: using **the array itself** as the hash table.',
          scene: {
            active: [
              'i0',
              'i1',
              'i2',
              'i3',
              'i4',
              'i5',
            ],
            tables: [
              {
                title: 'nums',
                cols: [
                  'idx',
                  '0',
                  '1',
                  '2',
                  '3',
                  '4',
                  '5',
                ],
                rows: [
                  [
                    'val',
                    '100',
                    '4',
                    '200',
                    '1',
                    '3',
                    '2',
                  ],
                ],
                corner: 'bl',
              },
            ],
          },
        },
        {
          label: 'Brute force',
          tag: 'technique',
          title: 'The obvious way: sort, then count runs',
          body: 'If we sort, we get 1, 2, 3, 4, 100, 200. Then walk along and count how long each run lasts: 1-2-3-4 is four long. Easy! But sorting takes **O(n log n)**, a bit more than O(n). An even slower idea is to search the whole list for x+1, then x+2, and so on, for every x. That is **O(n²)** or worse.',
          analogy: 'Sorting is laying all the raffle tickets out in a line, which takes a while for a huge bag. Searching the bag again and again for “the next number” is even slower.',
          deeper: 'Sort, skip duplicates, and count runs: **O(n log n) time**.\n\n```python\ndef longest_consecutive_sort(nums: list[int]) -> int:\n    if not nums:\n        return 0\n    nums = sorted(set(nums))           # O(n log n), duplicates removed\n    best = run = 1\n    for a, b in zip(nums, nums[1:]):\n        run = run + 1 if b == a + 1 else 1\n        best = max(best, run)\n    return best\n```\n```cpp\nint longestConsecutive(vector<int> nums) {\n    if (nums.empty()) return 0;\n    sort(nums.begin(), nums.end());          // O(n log n)\n    int best = 1, run = 1;\n    for (size_t i = 1; i < nums.size(); ++i) {\n        if (nums[i] == nums[i - 1]) continue;          // skip duplicates\n        run = (nums[i] == nums[i - 1] + 1) ? run + 1 : 1;\n        best = max(best, run);\n    }\n    return best;\n}\n```\n\nThe naive “for each x, linearly search for x+1, x+2, …” is **O(n²)** to **O(n³)**. Sorting is a solid first answer; the follow-up is always “now do it in O(n)”.',
          scene: {
            active: [
              'i0',
              'i1',
              'i2',
              'i3',
              'i4',
              'i5',
            ],
            tables: [
              {
                title: 'sorted',
                cols: [
                  'idx',
                  '0',
                  '1',
                  '2',
                  '3',
                  '4',
                  '5',
                ],
                rows: [
                  [
                    'val',
                    '1',
                    '2',
                    '3',
                    '4',
                    '100',
                    '200',
                  ],
                ],
                corner: 'bl',
                hi: [
                  0,
                ],
              },
            ],
            notes: [
              {
                at: 'i2',
                text: 'sorting = O(n log n)',
                tone: 'bad',
                pos: 'bottom',
              },
            ],
          },
        },
        {
          label: 'Set first',
          tag: 'concept',
          title: 'Key insight: a set answers “is it here?” instantly',
          body: 'Put every number into a **hash set**: a collection that can tell you in one quick step whether a number is inside. This already solves “Contains Duplicate”: if a number is already in the set when you try to add it, you found a repeat. For runs, the set lets you ask “is 2 here? is 3 here?” without searching.',
          analogy: 'The guest list at the door: the bouncer can say instantly whether a name is on it, and if someone tries to sign in twice, he notices straight away.',
          deeper: 'A hash set stores keys only (no values) and supports `add` and `in` in **O(1) average**.\n\n**Contains Duplicate (LC 217)**, the simplest use:\n\n```python\ndef contains_duplicate(nums: list[int]) -> bool:\n    seen: set[int] = set()\n    for x in nums:\n        if x in seen:                  # seen before -> duplicate\n            return True\n        seen.add(x)\n    return False                       # one-liner: len(set(nums)) < len(nums)\n```\n```cpp\nbool containsDuplicate(vector<int>& nums) {\n    unordered_set<int> seen;\n    for (int x : nums) {\n        if (seen.count(x)) return true;      // seen before -> duplicate\n        seen.insert(x);\n    }\n    return false;\n}\n```\n\n**O(n) time, O(n) space**, stopping early at the first repeat. The space-free alternative is sorting and comparing neighbours: O(n log n) time, O(1) extra space.',
          callout: {
            kind: 'key',
            text: 'Hash set = O(1) membership. Any “have I seen this value?” question becomes one pass.',
          },
          scene: {
            active: [
              'set',
            ],
            hot: [
              'i0-set',
              'i1-set',
              'i2-set',
              'i3-set',
              'i4-set',
              'i5-set',
            ],
            packets: [
              {
                path: [
                  'i0',
                  'set',
                ],
                label: 'add 100',
                tone: 'data',
              },
              {
                path: [
                  'i1',
                  'set',
                ],
                label: 'add 4',
                tone: 'data',
                delay: 0.6,
              },
              {
                path: [
                  'i3',
                  'set',
                ],
                label: 'add 1',
                tone: 'data',
                delay: 1.2,
              },
            ],
            tables: [
              {
                title: 'set',
                cols: [
                  'members',
                ],
                rows: [
                  [
                    '{100, 4, 200, 1, 3, 2}',
                  ],
                ],
                corner: 'bl',
              },
            ],
          },
        },
        {
          label: 'Run starts',
          tag: 'technique',
          title: 'Only start counting at the start of a run',
          body: 'Here is the clever bit. For each number x, first ask: “Is x − 1 in the set?” If yes, x is in the **middle** of a run, so skip it. If no, x is the **start** of a run: count upward x+1, x+2, … while they exist. For our numbers: 100 starts a run of 1, 200 a run of 1, and 1 starts 1-2-3-4, a run of **4**.',
          analogy: 'You only begin counting a streak at a ticket whose number-minus-one is missing from the bag. Tickets in the middle of a streak are skipped, because someone already counted past them.',
          deeper: '```python\ndef longest_consecutive(nums: list[int]) -> int:\n    s = set(nums)\n    best = 0\n    for x in s:\n        if x - 1 not in s:             # x starts a run\n            y = x\n            while y + 1 in s:          # walk the run forward\n                y += 1\n            best = max(best, y - x + 1)\n    return best\n```\n```cpp\nint longestConsecutive(vector<int>& nums) {\n    unordered_set<int> s(nums.begin(), nums.end());\n    int best = 0;\n    for (int x : s) {\n        if (s.count(x - 1)) continue;        // not the start of a run\n        int y = x;\n        while (s.count(y + 1)) ++y;          // walk the run forward\n        best = max(best, y - x + 1);\n    }\n    return best;\n}\n```\n\n**Why O(n)?** The inner `while` only runs from a run’s **first** element, and it walks each run exactly once. Across all runs every element is visited by the `while` at most once, plus once by the outer loop: at most **2n** set lookups. Iterate over the **set**, not the array, so heavy duplicates cannot repeat the work.',
          callout: {
            kind: 'tip',
            text: 'A loop inside a loop is not automatically O(n²). Count the total work across all iterations (amortised analysis).',
          },
          scene: {
            active: [
              'i3',
              'i4',
              'i5',
              'i1',
              'set',
              'ans',
            ],
            dim: [
              'i0',
              'i2',
            ],
            hot: [
              'i3-set',
              'set-ans',
            ],
            packets: [
              {
                path: [
                  'i3',
                  'set',
                ],
                label: '0 in set? no → start',
                tone: 'req',
              },
              {
                path: [
                  'set',
                  'ans',
                ],
                label: '1,2,3,4 → 4',
                tone: 'ok',
                delay: 1.2,
              },
            ],
            notes: [
              {
                at: 'i0',
                text: '99 missing →\nrun of 1',
                tone: 'data',
                pos: 'bottom',
              },
              {
                at: 'i1',
                text: '3 present →\nskip',
                tone: 'ctrl',
                pos: 'bottom',
              },
            ],
          },
        },
        {
          label: 'Cyclic sort',
          tag: 'technique',
          title: 'Index as hash: every value has a home seat',
          body: 'New puzzle: an array holds numbers from 1 to n, but one number is **duplicated** and one is **missing**. Example: [4, 3, 6, 2, 1, 1]. Value v has a “home” at index v − 1. Keep swapping each value into its home seat. Then the seat holding the wrong value shows both answers: index 4 holds 1, so **1 is the duplicate and 5 is missing**.',
          analogy: 'In a cinema with numbered seats, each guest walks to the seat matching their ticket. At the end, the seat with the wrong person in it tells you who has a copied ticket and whose ticket never showed up.',
          deeper: '**Cyclic sort**: while the value at `i` is not at its home `nums[i] − 1` and the home does not already hold that value, swap it home; otherwise advance `i`. Each swap puts at least one value in its final seat, so there are at most `n` swaps: **O(n) time, O(1) extra space**.\n\n```python\ndef find_error_nums(nums: list[int]) -> list[int]:\n    i = 0\n    while i < len(nums):               # value v belongs at index v - 1\n        j = nums[i] - 1\n        if nums[i] != nums[j]:\n            nums[i], nums[j] = nums[j], nums[i]\n        else:\n            i += 1                     # home is correct, or holds a twin\n    for i, v in enumerate(nums):\n        if v != i + 1:\n            return [v, i + 1]          # [duplicate, missing]\n    return []\n```\n```cpp\nvector<int> findErrorNums(vector<int>& nums) {\n    int i = 0, n = nums.size();\n    while (i < n) {                          // value v belongs at index v - 1\n        int j = nums[i] - 1;\n        if (nums[i] != nums[j]) swap(nums[i], nums[j]);\n        else ++i;                            // home correct, or holds a twin\n    }\n    for (int k = 0; k < n; ++k)\n        if (nums[k] != k + 1) return {nums[k], k + 1};   // {duplicate, missing}\n    return {};\n}\n```\n\n`[4, 3, 6, 2, 1, 1]` becomes `[1, 2, 3, 4, 1, 6]` → `[1, 5]` (Set Mismatch, LC 645).',
          callout: {
            kind: 'key',
            text: 'Values limited to 1..n (or 0..n)? The array can be its own hash table: O(1) extra space.',
          },
          scene: {
            active: [
              'i0',
              'i1',
              'i2',
              'i3',
              'i4',
              'i5',
            ],
            dim: [
              'set',
            ],
            notes: [
              {
                at: 'i4',
                text: 'holds 1, wants 5\n→ dup 1, missing 5',
                tone: 'bad',
                pos: 'bottom',
              },
            ],
            tables: [
              {
                title: 'cyclic sort',
                cols: [
                  'idx',
                  '0',
                  '1',
                  '2',
                  '3',
                  '4',
                  '5',
                ],
                rows: [
                  [
                    'before',
                    '4',
                    '3',
                    '6',
                    '2',
                    '1',
                    '1',
                  ],
                  [
                    'after',
                    '1',
                    '2',
                    '3',
                    '4',
                    '1',
                    '6',
                  ],
                ],
                corner: 'bl',
                hi: [
                  1,
                ],
              },
            ],
          },
        },
        {
          label: 'Sign marking',
          tag: 'technique',
          title: 'Another index trick: flip the sign to mark “seen”',
          body: 'If you may not reorder the array, there is another trick. When you meet value v, go to seat v − 1 and make its number **negative**, like ticking a box. If that seat is already negative, v has been seen before: it is a duplicate. Seats that stay positive at the end belong to missing numbers.',
          analogy: 'Instead of moving guests, you put a sticker on each seat whose ticket has been shown. A seat that already has a sticker when a ticket arrives means a copied ticket.',
          deeper: '**Find All Duplicates (LC 442)**: the sign bit of `nums[v − 1]` stores “v seen”, and `abs()` recovers the original value. **O(n) time, O(1) extra space.**\n\n```python\ndef find_duplicates(nums: list[int]) -> list[int]:\n    out = []\n    for x in nums:\n        j = abs(x) - 1                 # home of value |x|\n        if nums[j] < 0:\n            out.append(abs(x))         # already marked: seen before\n        else:\n            nums[j] = -nums[j]         # mark index j as seen\n    return out\n```\n```cpp\nvector<int> findDuplicates(vector<int>& nums) {\n    vector<int> out;\n    for (int x : nums) {\n        int j = abs(x) - 1;                  // home of value |x|\n        if (nums[j] < 0) out.push_back(abs(x));  // already marked\n        else nums[j] = -nums[j];             // mark index j as seen\n    }\n    return out;\n}\n```\n\nFor **Find All Disappeared Numbers (LC 448)**, return `i + 1` for every index still positive. For a single **Missing Number** in `0..n` (LC 268), the sum formula `n(n+1)/2 − sum(nums)` or XOR also gives O(1) space.',
          scene: {
            active: [
              'i1',
              'i2',
              'i3',
            ],
            dim: [
              'set',
              'ans',
            ],
            notes: [
              {
                at: 'i1',
                text: 'marked twice\n→ 2 is a dup',
                tone: 'bad',
                pos: 'bottom',
              },
            ],
            tables: [
              {
                title: 'signs',
                cols: [
                  'idx',
                  '0',
                  '1',
                  '2',
                  '3',
                  '4',
                  '5',
                ],
                rows: [
                  [
                    'start',
                    '4',
                    '3',
                    '2',
                    '7',
                    '8',
                    '2',
                  ],
                  [
                    'marked',
                    '4',
                    '-3',
                    '-2',
                    '-7',
                    '8',
                    '2',
                  ],
                ],
                corner: 'bl',
                hi: [
                  1,
                ],
              },
            ],
          },
        },
        {
          label: 'Templates',
          tag: 'technique',
          title: 'The two templates side by side',
          body: 'There are two tools here. **Tool 1:** a hash set, for any values. Add everything, then ask quick “is it here?” questions. **Tool 2:** index as hash, only when values fit the seat numbers 1..n. Swap each value to its home seat, then look for seats with the wrong value. Tool 2 saves memory but changes the array.',
          analogy: 'A guest list works for any party. Numbered seats only work when every ticket number matches a seat, but then you need no list at all.',
          deeper: 'Both tools are **O(n) time**. The set costs O(n) memory but works for any values and leaves the input untouched; cyclic sort costs O(1) memory but needs values that map onto indices, and it **rearranges the array**. The **CHANGES** lines are the home formula and the range guard:\n\n```python\n# Tool 1: hash set (any values), O(n) time, O(n) space\n#   s = set(nums)\n#   query: x in s, x - 1 not in s (run start), target - x in s ...\n\n# Tool 2: cyclic sort (values in 1..n), O(n) time, O(1) space\ndef place_home(nums: list[int]) -> None:\n    i = 0\n    while i < len(nums):\n        j = nums[i] - 1                # CHANGES: home index (v - 1, or v for 0..n-1)\n        if 0 <= j < len(nums) and nums[i] != nums[j]:   # CHANGES: skip out-of-range\n            nums[i], nums[j] = nums[j], nums[i]\n        else:\n            i += 1\n    # scan: the first i with nums[i] != i + 1 gives the missing / duplicate\n```\n```cpp\n// Tool 1: hash set (any values), O(n) time, O(n) space\n//   unordered_set<int> s(nums.begin(), nums.end());\n//   query: s.count(x), !s.count(x - 1) (run start), s.count(target - x) ...\n\n// Tool 2: cyclic sort (values in 1..n), O(n) time, O(1) space\nvoid placeHome(vector<int>& nums) {\n    int i = 0, n = nums.size();\n    while (i < n) {\n        int j = nums[i] - 1;                 // CHANGES: home index\n        if (j >= 0 && j < n && nums[i] != nums[j]) swap(nums[i], nums[j]);\n        else ++i;                            // CHANGES: skip out-of-range\n    }\n    // scan: the first i with nums[i] != i + 1 gives the missing / duplicate\n}\n```\n\nThe range guard is what makes **First Missing Positive (LC 41)** work: negatives, zeros and values above `n` are simply left where they are.',
          scene: {
            active: [
              'i0',
              'i1',
              'i2',
              'i3',
              'i4',
              'i5',
              'set',
            ],
            hot: [
              'i0-i1',
              'i1-i2',
              'i2-i3',
              'i3-i4',
              'i4-i5',
              'i0-set',
            ],
            tables: [
              {
                title: 'pick a tool',
                cols: [
                  'values',
                  'tool',
                  'space',
                ],
                rows: [
                  [
                    'any',
                    'hash set',
                    'O(n)',
                  ],
                  [
                    '1..n / 0..n',
                    'cyclic sort',
                    'O(1)',
                  ],
                  [
                    '1..n, read-only',
                    'sign marks*',
                    'O(1)',
                  ],
                ],
                corner: 'bl',
              },
            ],
          },
        },
        {
          label: 'When to use',
          tag: 'concept',
          title: 'Spotting set and index-as-hash problems',
          body: 'Use a **set** when the question is “have I seen this before?”, “is the next number there?” or “are any two the same?”. Use **index as hash** when the statement says values are **from 1 to n** (or 0 to n) and asks for missing or repeated numbers, especially with “no extra space” or “O(1) memory”.',
          analogy: 'If the puzzle is about checking names, use the guest list. If every ticket matches a seat number, use the seats.',
          deeper: '**Set clues:** “contains duplicate”, “unique”, “seen before”, “longest consecutive”, “O(n) required” on an unsorted array, “intersection of two arrays”, cycle detection on values (Happy Number).\n\n**Index-as-hash clues:** “array of n integers in the range **[1, n]**”, “find the missing / duplicate / disappeared numbers”, “**first missing positive**”, “O(1) extra space”, “without modifying… ” (if you may not modify, use Floyd’s cycle detection on `i → nums[i]`, as in Find the Duplicate Number).\n\n**When NOT to use them:**\n- Values are huge or unbounded → no index-as-hash; use a set.\n- You need counts, not just presence → use a counter/map.\n- The array must stay unchanged and space is O(1) → sum/XOR formulas or Floyd’s algorithm.',
          scene: {
            active: [
              'set',
              'ans',
            ],
            dim: [
              'i0',
              'i1',
              'i2',
              'i3',
              'i4',
              'i5',
            ],
            notes: [
              {
                at: 'set',
                text: 'seen before?',
                tone: 'req',
                pos: 'left',
              },
              {
                at: 'ans',
                text: 'values 1..n?\n→ use the seats',
                tone: 'ok',
                pos: 'top',
              },
            ],
          },
        },
        {
          label: 'Variants',
          tag: 'example',
          title: 'Problems to practise, easy to hard',
          body: 'Here is a ladder of practice problems. The first few use a plain set. The middle ones use seat-swapping or sign-flipping. The last ones are famous “hard” questions that become short once you see the trick. Before coding, always ask: do the values fit the seat numbers?',
          analogy: 'Same two tools, guest list or numbered seats, used on bigger and trickier parties.',
          deeper: '- **Contains Duplicate** (LC 217): set, stop at the first repeat.\n- **Intersection of Two Arrays** (LC 349): set of one, filter the other.\n- **Missing Number** (LC 268): sum formula, XOR, or cyclic sort on 0..n.\n- **Find All Numbers Disappeared** (LC 448): sign marking, report positive seats.\n- **Set Mismatch** (LC 645): cyclic sort, the wrong seat gives `[dup, missing]`.\n- **Find All Duplicates** (LC 442): sign marking.\n- **Longest Consecutive Sequence** (LC 128): set + run starts, O(n).\n- **First Missing Positive** (LC 41, hard): cyclic sort ignoring values outside `1..n`, answer = first wrong seat + 1.\n\n```python\ndef first_missing_positive(nums: list[int]) -> int:\n    n = len(nums)\n    for i in range(n):\n        while 1 <= nums[i] <= n and nums[nums[i] - 1] != nums[i]:\n            j = nums[i] - 1\n            nums[i], nums[j] = nums[j], nums[i]\n    for i in range(n):\n        if nums[i] != i + 1:\n            return i + 1\n    return n + 1\n```\n```cpp\nint firstMissingPositive(vector<int>& nums) {\n    int n = nums.size();\n    for (int i = 0; i < n; ++i)\n        while (nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] != nums[i])\n            swap(nums[i], nums[nums[i] - 1]);\n    for (int i = 0; i < n; ++i)\n        if (nums[i] != i + 1) return i + 1;\n    return n + 1;\n}\n```',
          scene: {
            active: [
              'i0',
              'i1',
              'i2',
              'i3',
            ],
            dim: [
              'set',
            ],
            tables: [
              {
                title: 'LC 41',
                cols: [
                  'idx',
                  '0',
                  '1',
                  '2',
                  '3',
                  '4',
                  '5',
                ],
                rows: [
                  [
                    'in',
                    '3',
                    '4',
                    '-1',
                    '1',
                    '–',
                    '–',
                  ],
                  [
                    'out',
                    '1',
                    '-1',
                    '3',
                    '4',
                    '–',
                    '–',
                  ],
                ],
                corner: 'bl',
                hi: [
                  1,
                ],
              },
            ],
            notes: [
              {
                at: 'i1',
                text: 'seat 1 wants 2\n→ answer 2',
                tone: 'ok',
                pos: 'bottom',
              },
            ],
          },
        },
        {
          label: 'Recap',
          tag: 'recap',
          title: 'Hash sets and index-as-hash in one breath',
          body: 'A hash set answers “is it here?” in one step, which solves duplicates and, with the run-start trick, the longest consecutive run in O(n). When values are 1 to n, the array’s own seats act as the table: swap each value home, or flip signs, and the wrong seats reveal what is missing or doubled.',
          deeper: '- **Contains Duplicate:** set, O(n) time, O(n) space (sort: O(n log n), O(1)).\n- **Longest Consecutive:** set + count only from `x` with `x − 1` absent → **O(n)** (≤ 2n lookups).\n- **Cyclic sort:** swap `v` to index `v − 1`; ≤ n swaps → **O(n) time, O(1) space**.\n- **Sign marking:** negate `nums[|v| − 1]`; a seat already negative means a duplicate.\n- **First Missing Positive:** cyclic sort ignoring out-of-range values, answer = first wrong seat + 1.\n- Index tricks **modify the input**; say so, or restore it afterwards.',
          scene: {
            active: [
              'i0',
              'i1',
              'i2',
              'i3',
              'i4',
              'i5',
              'set',
              'ans',
            ],
            hot: [
              'set-ans',
            ],
            tables: [
              {
                title: 'nums',
                cols: [
                  'idx',
                  '0',
                  '1',
                  '2',
                  '3',
                  '4',
                  '5',
                ],
                rows: [
                  [
                    'val',
                    '100',
                    '4',
                    '200',
                    '1',
                    '3',
                    '2',
                  ],
                ],
                corner: 'bl',
              },
            ],
          },
        },
      ],
      devNotes: [
        'When a problem demands O(n) on unsorted data, your first thought should be a hash set or map. Your second: “are the values bounded by n?”, which opens up O(1)-space index tricks.',
        'Iterate over the set, not the original array, in Longest Consecutive: with many duplicates, looping over the array can repeat the same run walk.',
        'Tell the interviewer that cyclic sort and sign marking **mutate the input**. If that is not allowed, offer the hash-set version or restore the signs at the end.',
        'C++: `x - 1` and `x + 1` can overflow at `INT_MIN`/`INT_MAX`; LeetCode bounds (±10⁹) are safe, but mention `long long` if the range is the full `int`.',
        'Python: `set(nums)` builds in O(n); `len(set(nums)) != len(nums)` is the one-line Contains Duplicate, but it does not stop early.',
      ],
      interview: [
        {
          q: 'Longest Consecutive Sequence in O(n). Why is your nested loop not O(n²)?',
          a: 'I put all values in a hash set. For each distinct `x`, I only start walking if `x − 1` is not in the set, i.e. `x` is the start of a run; then I extend `y` while `y + 1` is present and update the best length. The inner loop runs only from run starts, and each run is walked exactly once, so across the whole algorithm every element is touched by the inner loop at most once. Total work is at most about 2n O(1) lookups: **O(n) time, O(n) space**.',
        },
        {
          q: 'First Missing Positive in O(n) time and O(1) extra space.',
          a: 'The answer is always in `1..n+1`, so only values in `1..n` matter. I cyclic-sort: for each index, while `nums[i]` is in range and its home `nums[i] − 1` does not already hold the same value, swap it home. Out-of-range values stay put. Then I scan: the first index `i` with `nums[i] != i + 1` means `i + 1` is missing; if every seat is right the answer is `n + 1`. Each swap fixes one value for good, so there are at most n swaps: **O(n) time, O(1) extra space**. The `nums[home] != nums[i]` check prevents infinite loops on duplicates.',
        },
        {
          q: 'Find the duplicate and the missing number in an array of 1..n (Set Mismatch).',
          a: 'Three options. **Set/counter:** count values, the one with count 2 is the duplicate, the absent one is missing: O(n) time and space. **Cyclic sort:** swap each value to index `v − 1`; afterwards the single seat with the wrong value `v` at index `i` gives `[v, i + 1]` as [duplicate, missing]: **O(n) time, O(1) space**. **Math:** with `S = sum`, `Q = sum of squares`, the differences from `n(n+1)/2` and `n(n+1)(2n+1)/6` give `dup − miss` and `dup² − miss²`, which solve for both. I would code the cyclic sort and mention the others.',
        },
      ],
      pitfalls: [
        'Starting a run walk from every element in Longest Consecutive (no `x − 1 not in s` check), which makes it O(n²) on input like `1..n`.',
        'Cyclic sort without the `nums[i] != nums[j]` guard: two equal values keep swapping with each other forever.',
        'Using index tricks when values can be 0, negative or larger than n without a range check, which causes index errors.',
        'Forgetting `abs()` when reading values in sign-marking solutions: a negated value gives a negative index.',
      ],
    },
  ],
  quiz: [
    {
      q: 'You must return the indices of two numbers in an **unsorted** array that add up to a target. What is the best approach?',
      options: [
        'Sort, then two pointers',
        'One pass with a hash map from value to index',
        'Binary search for each element',
        'Two nested loops',
      ],
      answer: 1,
      explain: 'A value→index map finds target − x in O(1) average time, giving O(n) overall. Sorting costs O(n log n) and scrambles the original indices.',
    },
    {
      q: 'In the one-pass Two Sum, why do we check for `target − x` **before** inserting `x`?',
      options: [
        'It makes the lookup faster',
        'It is required by the hash function',
        'So an element cannot pair with itself',
        'So the answer comes out sorted',
      ],
      answer: 2,
      explain: 'If x were inserted first, target = 2x would find x itself. Checking first means the partner always has a smaller index.',
    },
    {
      q: 'What does Boyer–Moore voting return for `[2, 2, 1, 1, 1, 2, 2]`?',
      options: [
        '2',
        '1',
        '-1',
        'It needs a hash map',
      ],
      answer: 0,
      explain: '2 appears 4 times out of 7, more than half, so it survives every cancellation. Boyer–Moore needs only O(1) space.',
    },
    {
      q: 'Top K Frequent Elements in O(n) time uses which idea?',
      options: [
        'A max-heap of all elements',
        'Sorting the counter by value',
        'Binary search on frequency',
        'Buckets indexed by frequency (bucket sort)',
      ],
      answer: 3,
      explain: 'Frequencies lie in 1..n, so bucket[c] can collect values with count c; reading buckets from high to low takes O(n).',
    },
    {
      q: 'Which canonical key correctly groups anagrams?',
      options: [
        'The word’s length',
        'The sorted letters of the word, e.g. "eat" → "aet"',
        'The first letter of the word',
        'The sum of the character codes',
      ],
      answer: 1,
      explain: 'Sorted letters (or a 26-count tuple) are identical for anagrams and differ otherwise. Length and character sums collide across different groups.',
    },
    {
      q: 'Why is Longest Consecutive Sequence with a hash set O(n) even though it has a `while` loop inside a `for` loop?',
      options: [
        'The `while` loop only starts at run starts (x − 1 absent), so every element is walked once in total',
        'Hash sets keep elements sorted',
        'The `while` loop runs at most once per element',
        'It is actually O(n log n)',
      ],
      answer: 0,
      explain: 'Only run starts trigger the inner walk, and each run is walked once, so total inner work is at most n: amortised O(n).',
    },
    {
      q: 'An array of length n holds values in **1..n** with one duplicate and one missing value, and you must use **O(1) extra space**. Which pattern fits?',
      options: [
        'A hash set of seen values',
        'Sorting with merge sort',
        'Cyclic sort: swap each value v to index v − 1',
        'A frequency Counter',
      ],
      answer: 2,
      explain: 'When values map onto indices, the array is its own hash table: after cyclic sort the seat holding the wrong value reveals both the duplicate and the missing number.',
    },
  ],
};

export default chapter;
