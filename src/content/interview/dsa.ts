import type { Scenario } from '../types';

const scenarios: Scenario[] = [
  // ───────────── ds-found ─────────────
  {
    id: 'iv-ds-big-o-nested-loop',
    chapter: 'ds-found',
    lesson: 'ds-analyzing-code',
    title: 'What is the complexity of this loop, and can you beat it?',
    kind: 'conceptual',
    difficulty: 'Beginner',
    minutes: 8,
    prompt:
      'An engineer wrote a function that, for each of n orders, scans the full list of n customers to find the matching customer by id. With n = 100,000 it takes about 10 seconds. Explain the time and space complexity, why it is slow, and how you would fix it.',
    clarify: [
      'Are customer ids unique?',
      'Is the customer list static or does it change between calls?',
      'Can we spend extra memory to make it faster?',
    ],
    hints: [
      'Count how many times the inner comparison runs in total.',
      'What structure answers "find by id" without scanning?',
    ],
    approach: [
      'State the cost: outer loop n times, inner scan up to n times, so O(n²) time and O(1) extra space.',
      'Sanity-check with numbers: n² = 10^10 comparisons, which matches roughly 10 seconds.',
      'Recognise the repeated search as a lookup problem.',
      'Build a hash map from id to customer once in O(n), then each order is an O(1) average lookup.',
      'Re-state the new cost: O(n) time, O(n) space; we traded memory for time.',
    ],
    tradeoffs: [
      'Hash map — O(1) average lookups, but O(n) extra memory and worst-case O(n) with bad hashes.',
      'Sort once then binary search — O(n log n) total with no hash overhead, but slower than a map and needs sorted data.',
    ],
    answer:
      'The outer loop runs **n** times and the inner scan runs up to **n** times, so the total work is **O(n²)** time with **O(1)** extra space. With n = 100,000 that is about 10^10 comparisons, which explains the ten seconds.\n\nThe real problem is that we repeat the same kind of search over and over. Whenever you see "find by key" inside a loop, think **hash map**. I would do one pass over the customers and build `byId[id] = customer`, which costs O(n) time and O(n) space. Then I loop over the orders once and look each customer up in O(1) on average. The total becomes **O(n)** time and **O(n)** space.\n\nSo I am deliberately trading memory for speed. If memory were tight I could sort the customers by id once, O(n log n), and use **binary search** per order, giving O(n log n) overall with no hash table.\n\nEdge cases: duplicate ids (decide whether the last one wins), orders whose customer is missing (return null, not crash), and an empty list.',
    followUps: [
      'What is the worst case of a hash map lookup and when does it happen?',
      'If the customer list is far too large for memory, what would you do?',
    ],
    mistakes: [
      'Saying the answer is O(n) because there is "only one loop" while ignoring the hidden inner scan.',
      'Forgetting to mention the extra O(n) space the hash map costs.',
    ],
  },
  {
    id: 'iv-ds-constraints-pick-algo',
    chapter: 'ds-found',
    lesson: 'ds-problem-solving-framework',
    title: 'Use the constraints to choose your algorithm',
    kind: 'scenario',
    difficulty: 'Beginner',
    minutes: 10,
    prompt:
      'You are given three problems: (a) n ≤ 20, find the best subset of items; (b) n ≤ 10^5, count pairs with a given difference; (c) n ≤ 10^9, find the smallest x satisfying a monotonic condition. A typical judge allows about 10^8 simple operations per second. For each, say what complexity you are aiming for and what technique that suggests.',
    clarify: [
      'What is the time limit?',
      'Is n the array length or a value range?',
      'Is the condition in (c) truly monotonic?',
    ],
    hints: [
      'Divide 10^8 by n to see how much work per element you can afford.',
      'n = 20 is a strangely small number. Why would a problem setter choose it?',
      'A value range of 10^9 means you cannot even loop over it once.',
    ],
    approach: [
      'Estimate the budget: roughly 10^8 operations in one second.',
      '(a) n ≤ 20 means 2^20 ≈ 10^6 subsets, so exponential brute force or backtracking is fine.',
      '(b) n ≤ 10^5 forces O(n log n) or O(n); n² = 10^10 is too slow. Use a hash set or sort plus two pointers.',
      '(c) 10^9 means you need O(log n): binary search on the answer.',
      'Mention that the constraint is a hint about the intended pattern, not just a limit.',
    ],
    tradeoffs: [
      'Hash set for (b) — O(n) but extra memory; sorting plus two pointers uses O(1) extra space but costs O(n log n).',
      'Brute force for (a) — simplest and safest, but breaks completely if n grows to 40.',
    ],
    answer:
      'I read the constraints first because they tell me the intended complexity. With about **10^8** simple operations per second, I can afford roughly the following.\n\n- **(a) n ≤ 20**: 2^20 is about a million subsets, so **exponential** brute force or backtracking is expected. Even 2^n times n is fine.\n- **(b) n ≤ 10^5**: n² would be 10^10 operations, far too slow. I need **O(n log n)** or **O(n)**. I would put the values in a **hash set** and for each x check whether `x + d` exists, or sort and use **two pointers**.\n- **(c) n ≤ 10^9**: I cannot touch every value, so I need **O(log n)**. If the condition flips from false to true exactly once, I use **binary search on the answer** with a feasibility check.\n\nThe habit is: constraint to complexity to pattern. I would also state my complexity out loud and confirm with the interviewer before coding, and note the edge cases such as duplicates in (b) and an answer that does not exist in (c).',
    followUps: [
      'What if n ≤ 5000 in problem (b)? Is O(n²) acceptable then?',
      'How does the answer change if the input is a stream you cannot store?',
    ],
    mistakes: [
      'Ignoring constraints and starting to code the first idea that comes to mind.',
      'Treating Big-O as exact time and forgetting that constant factors matter near the limit.',
    ],
  },

  // ───────────── ds-core1 ─────────────
  {
    id: 'iv-ds-dynamic-array-append',
    chapter: 'ds-core1',
    lesson: 'ds-arrays',
    title: 'Why is append O(1) when the array has to resize?',
    kind: 'conceptual',
    difficulty: 'Beginner',
    minutes: 8,
    prompt:
      'Your teammate says list append is O(n) because the array must be copied when it is full. Another says it is O(1). Who is right? Explain what happens under the hood, give the cost of n appends, and say when this guarantee breaks down.',
    clarify: [
      'Are we talking about appending at the end or inserting at the front?',
      'Is the growth factor fixed (for example doubling)?',
      'Do we care about worst-case latency of one call or total throughput?',
    ],
    hints: [
      'How often does a resize actually happen if capacity doubles each time?',
      'Add up the copy costs: 1 + 2 + 4 + 8 + ...',
    ],
    approach: [
      'Describe the structure: a contiguous buffer with a size and a capacity.',
      'When size equals capacity, allocate a buffer 2x larger and copy all elements in O(n).',
      'Sum the copies over n appends: 1 + 2 + 4 + ... + n/2 < n, so total copy work is O(n).',
      'Conclude amortised O(1) per append, worst-case O(n) for a single call.',
      'Mention insert at the front or middle is O(n) because everything shifts.',
    ],
    tradeoffs: [
      'Doubling — fewer resizes, but up to 50% wasted memory.',
      'Growing by a constant (+10) — little waste, but n appends become O(n²) total.',
      'Linked list — true O(1) worst-case insert at the head, but poor cache locality and no random access.',
    ],
    answer:
      'Both are partly right. A single append can cost **O(n)** when the buffer is full, because we allocate a new buffer and copy every element. But that happens rarely. If capacity **doubles** each time, the copies across n appends total 1 + 2 + 4 + ... + n/2, which is less than n. So n appends cost **O(n)** overall, and each append is **amortised O(1)**.\n\nThe amortised guarantee depends on **geometric growth**. If you grew by a fixed amount like 10, resizes would happen every 10 appends and the total would be O(n²). Doubling (or 1.5x in some runtimes) is the standard.\n\nWhere it breaks: inserting or deleting at the **front or middle** is O(n) every time because elements must shift, and in a real-time system the occasional O(n) pause can matter. In that case I would preallocate capacity, for example `reserve(n)` in C++, or use a different structure.\n\nSpace is O(n) with up to half of it unused right after a resize.',
    followUps: [
      'Does shrinking the array when it is half empty cause problems?',
      'How would you make front insertion O(1) amortised?',
    ],
    mistakes: [
      'Claiming append is O(1) worst-case without mentioning the resize.',
      'Not knowing why growth must be multiplicative.',
    ],
  },
  {
    id: 'iv-ds-first-unique-char-stream',
    chapter: 'ds-core1',
    lesson: 'ds-hash-maps-sets',
    title: 'First non-repeating character, then as a stream',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'Given a string s of lowercase letters with length up to 10^5, return the index of the first character that appears exactly once, or -1. Then extend it: characters arrive one at a time and after each arrival you must report the first non-repeating character so far in O(1).',
    clarify: [
      'Only lowercase letters, or full Unicode?',
      'For the stream, can queries be interleaved with arrivals at any rate?',
      'What should be returned when every character repeats?',
    ],
    hints: [
      'A first pass can record something about every character.',
      'For the stream, you need to remember the order in which candidates appeared.',
    ],
    approach: [
      'Brute force: for each index scan the rest for a duplicate, O(n²), too slow at 10^5.',
      'Pattern: frequency counting. Pass 1 builds counts in a 26-slot array or hash map.',
      'Pass 2 returns the first index whose count is 1. Time O(n), space O(1) for 26 letters.',
      'Stream version: keep counts plus a queue of candidate characters in arrival order.',
      'On each arrival, increment the count and push the char; before answering, pop the front while its count is greater than 1. Each char is popped at most once, so amortised O(1).',
      'Edge cases: empty string, all repeats, single char.',
    ],
    tradeoffs: [
      'Array of 26 — fastest and tiny, but only works for a small fixed alphabet.',
      'Hash map — handles any alphabet, but more memory and hashing overhead.',
      'Queue plus counts for streams — O(1) amortised, versus rescanning on each query which is O(n).',
    ],
    answer:
      'The brute force checks each character against all others, **O(n²)**, which is 10^10 at the upper bound, so I reject it. This is a **frequency counting** problem.\n\nPass one: count occurrences into an array of 26 (or a hash map for Unicode). Pass two: walk the string and return the first index whose count is 1, else -1. That is **O(n) time** and **O(1) space** since the alphabet is fixed.\n\nFor the stream I cannot rescan, so I keep two things: the counts, and a **queue** of characters in arrival order. On each new character `c`, I do `count[c] += 1` and push `c`. To answer, I pop from the front while `count[front] > 1`, then the front is the answer, or none if the queue is empty. Every character is pushed once and popped at most once, so the cost is **amortised O(1)** per event.\n\nEdge cases: empty input, all characters repeated, and returning the index versus the character. I would test with `"leetcode"` (answer 0), `"aabb"` (answer -1) and a one-character string.',
    followUps: [
      'How would you support deleting characters from the front of the stream?',
      'What changes if the alphabet is all of Unicode?',
    ],
    mistakes: [
      'Relying on hash map iteration order to be insertion order in every language.',
      'Rescanning the whole string on every stream query.',
    ],
  },

  // ───────────── ds-core2 ─────────────
  {
    id: 'iv-ds-stack-vs-queue-choice',
    chapter: 'ds-core2',
    lesson: 'ds-stacks',
    title: 'Stack or queue? Pick the right one for each task',
    kind: 'conceptual',
    difficulty: 'Beginner',
    minutes: 8,
    prompt:
      'For each of these, say whether you would use a stack, a queue or a deque and why: (1) browser back button, (2) print jobs, (3) validating nested brackets, (4) a sliding window maximum, (5) evaluating a postfix expression. Also explain why a queue backed by a plain array can be a performance trap.',
    clarify: [
      'Is there any priority between items?',
      'Is the language Python, where list.pop(0) is O(n)?',
      'Do we need access to both ends?',
    ],
    hints: [
      'Ask: does the most recent item or the oldest item need to be handled next?',
      'Which operation on an array is slow: the end, or the front?',
    ],
    approach: [
      'Stack means LIFO: the most recent item is handled first.',
      'Queue means FIFO: the oldest item is handled first, which is fairness or ordering.',
      'Map each case: back button stack, print jobs queue, brackets stack, postfix stack, sliding max deque.',
      'Explain the sliding max deque keeps indices in decreasing value order, popping from both ends.',
      'Explain the array trap: dequeue from index 0 shifts everything, O(n); use a deque, linked list or circular buffer for O(1).',
    ],
    tradeoffs: [
      'Circular buffer queue — O(1) both ends and cache-friendly, but fixed capacity unless resized.',
      'Linked-list queue — O(1) and unbounded, but allocation per node and poor locality.',
    ],
    answer:
      'The test is: which item must be handled next, the newest or the oldest?\n\n- **Back button**: **stack**. The latest page is the first to go back to.\n- **Print jobs**: **queue**. First come, first served.\n- **Nested brackets**: **stack**. The most recent opener must match the next closer.\n- **Postfix evaluation**: **stack**. Push operands, and when you meet an operator pop two, apply, push the result.\n- **Sliding window maximum**: **deque** of indices with values in decreasing order. Pop from the back while the new value is bigger, pop from the front when the index leaves the window. That gives **O(n)** total.\n\nThe array trap: a queue implemented with `list.pop(0)` shifts every remaining element, so each dequeue is **O(n)** and n operations become O(n²). In Python use `collections.deque`; in C++ use `std::queue` or `std::deque`. A **circular buffer** with head and tail indices also gives O(1) at both ends.\n\nAll of these structures give O(1) push and pop at their working ends, which is the whole point of choosing them over a general list.',
    followUps: [
      'Implement a queue using two stacks. What is the amortised cost?',
      'How would you add a getMin in O(1) to a stack?',
    ],
    mistakes: [
      'Using list.pop(0) as a queue in Python and calling it O(1).',
      'Choosing a stack for BFS or a queue for DFS and getting the wrong traversal order.',
    ],
  },
  {
    id: 'iv-ds-remove-nth-from-end',
    chapter: 'ds-core2',
    lesson: 'ds-linked-lists',
    title: 'Remove the n-th node from the end in one pass',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'Given the head of a singly linked list and an integer n, remove the n-th node from the end and return the head. The list has up to 3 x 10^4 nodes, 1 ≤ n ≤ length. Do it in a single pass and O(1) extra space.',
    clarify: [
      'Is n always valid, or can it exceed the length?',
      'May we modify the list in place?',
      'Do we know the length in advance?',
    ],
    hints: [
      'If you knew the length L, which index from the front would you remove?',
      'Two pointers separated by a fixed gap move together.',
      'What if the node to remove is the head itself?',
    ],
    approach: [
      'Brute force: pass one to count the length, pass two to stop at length - n - 1 and unlink. Two passes, O(n) time, O(1) space.',
      'Optimise to one pass with **fast and slow pointers**: advance fast n steps ahead.',
      'Use a dummy node before head so removing the head is not a special case.',
      'Move fast and slow together until fast.next is null; slow now sits just before the target.',
      'Unlink with `slow.next = slow.next.next` and return `dummy.next`.',
      'Edge cases: single node list, removing head, removing tail.',
    ],
    tradeoffs: [
      'Two-pass length count — simple and obviously correct, but touches the list twice.',
      'Gap pointers — one pass and O(1) space, but the off-by-one is easier to get wrong.',
    ],
    answer:
      'The brute force counts the length L in one pass, then walks L - n nodes in a second pass and unlinks. That is **O(n)** time and **O(1)** space but needs two passes. The follow-up asks for one pass, which signals the **two-pointer gap** technique.\n\nI create a **dummy** node whose next is `head`; this removes the special case when the node to delete is the head. Set `fast = dummy` and `slow = dummy`. Advance `fast` exactly **n** steps. Then move both pointers one step at a time until `fast.next` is null. Because the gap between them is n, `slow` now points to the node **just before** the one to remove. Finish with `slow.next = slow.next.next` and return `dummy.next`.\n\nTime is **O(L)**, space **O(1)**.\n\nEdge cases I would test: a one-node list with n = 1 (result is empty), n equal to the length (head is removed), n = 1 (tail is removed), and a two-node list. In C++ I would also free the removed node.',
    followUps: [
      'How would you do this for a doubly linked list?',
      'How do you find the middle node, and why does the same trick work?',
    ],
    mistakes: [
      'Skipping the dummy node and crashing when the head is removed.',
      'Off-by-one on the gap, leaving slow on the target instead of before it.',
    ],
  },

  // ───────────── ds-core3 ─────────────
  {
    id: 'iv-ds-autocomplete-trie-vs-hash',
    chapter: 'ds-core3',
    lesson: 'ds-tries',
    title: 'Autocomplete: trie, hash map or sorted array?',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 12,
    prompt:
      'Your search box must suggest completions as the user types. You have 1 million product names averaging 20 characters. Suggestions must appear within 50 ms and return the top 5 matches. Which data structure would you choose, how does a lookup work, and what are the costs?',
    clarify: [
      'Is the dictionary static or updated frequently?',
      'How are matches ranked: alphabetical, popularity?',
      'Is memory constrained on the server?',
    ],
    hints: [
      'A hash map is great for exact keys. What does it lack for prefixes?',
      'Words sharing a prefix could share storage.',
    ],
    approach: [
      'Hash map: O(1) exact lookup but prefix search needs a full scan, O(N·L) per keystroke, too slow.',
      'Sorted array plus binary search: find the prefix range in O(L log N), compact memory, but inserts are O(N).',
      'Trie: walk p characters for a prefix of length p in O(p), independent of N.',
      'Store at each node a precomputed list of the top 5 completions so the lookup returns them in O(p + 5).',
      'Memory: up to N·L = 20 million nodes worst case; compress with a radix tree or share via a DAWG if needed.',
      'Updates: insert a word in O(L) and refresh top-5 lists along its path.',
    ],
    tradeoffs: [
      'Trie — prefix lookup independent of dictionary size, but heavy memory from many pointers.',
      'Sorted array plus binary search — memory-light and simple, but slow updates and no cheap top-k per prefix.',
      'Hash map of prefix to top-5 — O(1) lookup, but stores every prefix of every word, roughly L times the data.',
    ],
    answer:
      'A **hash map** is the wrong tool: it answers exact keys, so a prefix query means scanning all 1 million names every keystroke, about 20 million character comparisons, too slow for 50 ms.\n\nI would use a **trie**. Each node is a character; words sharing a prefix share a path. To handle a prefix of length p I walk p nodes, **O(p)**, regardless of whether the dictionary has a thousand or a million entries. To meet "top 5", I **cache the top-5 completions at every node**, ranked by popularity, so after reaching the prefix node I just return that list. Otherwise I would DFS the subtree, which can be huge for short prefixes like "a".\n\nCost: worst case about 20 million nodes. Real names share prefixes, and I would use a **compressed (radix) trie** and compact child storage, for example sorted arrays instead of 26 pointers.\n\nIf the data is static and memory is tight, a **sorted array** with binary search for the prefix range is a solid alternative: O(L log N) lookup.\n\nUpdates: insert in O(L) and refresh top-5 along the path, possibly batched offline.',
    followUps: [
      'How would you support typo tolerance?',
      'How would you shard a trie across machines?',
    ],
    mistakes: [
      'Proposing a hash map and not noticing that prefix queries need a scan.',
      'Doing a full subtree DFS on every keystroke for short prefixes.',
    ],
  },
  {
    id: 'iv-ds-validate-bst-bounds',
    chapter: 'ds-core3',
    lesson: 'ds-trees-bst',
    title: 'Validate a binary search tree',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'Given the root of a binary tree with up to 10^4 nodes and values that fit in a 32-bit int, return true if it is a valid BST: for every node, all values in the left subtree are strictly smaller and all in the right subtree strictly larger. A teammate checks only node.left.val < node.val < node.right.val. Is that enough?',
    clarify: [
      'Are duplicate values allowed?',
      'Can node values equal INT_MIN or INT_MAX?',
      'Is recursion depth a concern for a skewed tree?',
    ],
    hints: [
      'Build a tree where a node in the right subtree is smaller than the root but bigger than its own parent.',
      'Each node must lie inside an allowed range inherited from its ancestors.',
    ],
    approach: [
      'Show the teammate is wrong: root 5, right child 7, whose left child is 3. Local checks pass but 3 is in the right subtree of 5.',
      'Approach A: pass down `(low, high)` bounds; the left child gets `(low, node.val)`, the right child `(node.val, high)`.',
      'Return false if a node falls outside its open interval.',
      'Approach B: in-order traversal of a BST is strictly increasing; track the previous value.',
      'Both are O(n) time, O(h) space for recursion depth h (O(n) when skewed).',
      'Use null bounds or long to avoid INT_MIN edge cases.',
    ],
    tradeoffs: [
      'Bounds recursion — a single clear pass, but deep recursion can overflow on skewed trees.',
      'Iterative in-order with a stack — avoids the recursion limit, but needs a prev variable and explicit stack.',
    ],
    answer:
      'The teammate’s check is **not enough**. Take root 5 with right child 7, and 7 has a left child 3. Every parent-child pair looks fine locally, but 3 sits in the right subtree of 5 and is smaller than 5, so it is not a BST. The rule applies to the **entire subtree**, not just the immediate children.\n\nSo each node must lie inside an **open interval** inherited from its ancestors. I write `check(node, low, high)`:\n\n- if node is null, return true\n- if `node.val <= low` or `node.val >= high`, return false\n- return `check(node.left, low, node.val)` and `check(node.right, node.val, high)`\n\nStart with `low = -infinity` and `high = +infinity` (use `None` or `long`, so a node holding INT_MIN is handled).\n\nAlternative: an **in-order traversal** of a valid BST is strictly increasing, so I keep a `prev` and fail if `node.val <= prev`.\n\nBoth run in **O(n)** time and **O(h)** space for the call stack, which is O(n) for a skewed tree; for that I would convert to an iterative in-order with an explicit stack. Tests: empty tree, single node, duplicates, and the 5-7-3 example above.',
    followUps: [
      'How do you find the k-th smallest element in a BST?',
      'How would you recover a BST where exactly two nodes were swapped?',
    ],
    mistakes: [
      'Only comparing a node to its direct children.',
      'Using int bounds and failing when a node holds INT_MIN or INT_MAX.',
    ],
  },

  // ───────────── ds-arrpat ─────────────
  {
    id: 'iv-ds-longest-substring-no-repeat',
    chapter: 'ds-arrpat',
    lesson: 'ds-sliding-window-variable',
    title: 'Longest substring without repeating characters',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'Given a string s of up to 5 x 10^4 characters (any ASCII), return the length of the longest substring with all distinct characters. For "abcabcbb" the answer is 3. Walk through brute force, the optimisation and its complexity.',
    clarify: [
      'Substring (contiguous) or subsequence?',
      'Which character set: ASCII, Unicode?',
      'What should an empty string return?',
    ],
    hints: [
      'A window [left, right] that is always valid can slide forward.',
      'When a repeat appears, how far must left jump?',
    ],
    approach: [
      'Brute force: check every substring for uniqueness, O(n²) substrings times O(n) check = O(n³); with a set per start it is O(n²).',
      'Pattern: variable-size sliding window, since we want the longest contiguous block that obeys a rule.',
      'Expand right one char at a time; keep `last[c]` = most recent index of c.',
      'If `last[c] >= left`, move `left = last[c] + 1` to drop the earlier duplicate.',
      'Update `last[c] = right` and best = max(best, right - left + 1).',
      'Time O(n), space O(min(n, alphabet size)). Test empty string, all same, all distinct, "abba".',
    ],
    tradeoffs: [
      'Jump left via last-seen index — single pass with O(1) work per char, but needs the guard `last[c] >= left`.',
      'Shrink with a while loop and a set — easier to reason about, still O(n) amortised, but each char may be touched twice.',
    ],
    answer:
      'Brute force enumerates all substrings and checks each for duplicates: O(n²) substrings, so **O(n²)** to **O(n³)**, too slow for 5 x 10^4. The phrase "longest contiguous block satisfying a rule" is the signature of a **variable sliding window**.\n\nI keep a window `[left, right]` that never contains duplicates. I also keep a map `last` from character to its most recent index. For each `right`, if the character was seen at an index `>= left`, I move `left` to `last[c] + 1`, which instantly drops the previous copy. Then I set `last[c] = right` and update `best = max(best, right - left + 1)`.\n\nThe guard `last[c] >= left` matters: in `"abba"`, when the second `a` arrives, its old index 0 is already left of the window and must be ignored; without the guard `left` would move backwards and give a wrong answer.\n\nEach index is visited once by `right`, and `left` only moves forward, so time is **O(n)**. Space is **O(k)** where k is the alphabet size, at most 128 for ASCII.\n\nTests: `""` gives 0, `"bbbb"` gives 1, `"abcabcbb"` gives 3, `"pwwkew"` gives 3.',
    followUps: [
      'How would you return the substring itself, not just the length?',
      'Now allow at most k distinct characters. What changes?',
    ],
    mistakes: [
      'Moving left backwards because the stale last-seen index was not guarded.',
      'Reporting O(n²) because of the while loop, without amortising both pointers.',
    ],
  },
  {
    id: 'iv-ds-range-sum-updates',
    chapter: 'ds-arrpat',
    lesson: 'ds-prefix-sums',
    title: 'Many range-sum queries, then range updates',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 15,
    prompt:
      'A dashboard stores 10^6 daily revenue numbers. Analysts issue 10^5 queries of the form "sum from day l to day r". Later the product team adds a feature: "add a bonus x to every day from l to r", also 10^5 times, and the sums are read only once at the end. Which technique handles each case and what does it cost?',
    clarify: [
      'Are the data points static between queries, or do updates interleave with queries?',
      'Do values overflow 32 bits?',
      'Is each query answered immediately, or can updates be batched?',
    ],
    hints: [
      'Total work for naive range sums: 10^5 queries x 10^6 length.',
      'Store a running total once; what does a range sum become?',
      'For range adds, record only where the change starts and where it stops.',
    ],
    approach: [
      'Naive: each query loops over up to 10^6 elements, giving 10^11 operations in the worst case.',
      'Build prefix sums `P[i] = P[i-1] + a[i]` in O(n); each query is `P[r] - P[l-1]` in O(1).',
      'Total: O(n + q) instead of O(n·q).',
      'For batched range adds use a difference array: `D[l] += x` and `D[r+1] -= x`; one prefix-sum pass reconstructs the final values in O(n + q).',
      'If updates and queries interleave online, neither alone works; name Fenwick tree or segment tree with O(log n) for both.',
    ],
    tradeoffs: [
      'Prefix sums — O(1) queries, but any point update forces an O(n) rebuild.',
      'Difference array — O(1) range updates, but values can only be read after a full pass.',
      'Fenwick or segment tree — O(log n) for interleaved updates and queries, but more complex code.',
    ],
    answer:
      'The naive loop costs up to **10^6 per query x 10^5 queries = 10^11** operations, which is too slow. For static data with many range-sum queries I build a **prefix sum** array once: `P[i] = P[i-1] + a[i]`. Then the sum of days l to r is `P[r] - P[l-1]`, **O(1)** per query, **O(n)** to build, so about 1.1 x 10^6 operations in total. I use 64-bit integers because the totals can exceed 2^31.\n\nFor the second feature, adding x to every day in `[l, r]` naively costs O(n) per update. Since I only need the final numbers, I use a **difference array**: `D[l] += x` and `D[r+1] -= x`, each **O(1)**. At the end one prefix-sum pass over D reconstructs every day’s total in **O(n)**, so 10^5 updates cost O(n + q).\n\nThe limit: this only works when updates are batched and reads happen after. If updates and queries **interleave**, prefix sums need a rebuild on every update. Then I would reach for a **Fenwick tree** or **segment tree**, giving O(log n) per update and per query, about 20 steps each for n = 10^6.',
    followUps: [
      'Show how a 2D prefix sum answers a rectangle-sum query.',
      'How would you count subarrays whose sum equals k using prefix sums?',
    ],
    mistakes: [
      'Using int and silently overflowing on large totals.',
      'Forgetting the `r+1` boundary or sizing the difference array one slot too short.',
    ],
  },

  // ───────────── ds-hashpat ─────────────
  {
    id: 'iv-ds-subarray-sum-k',
    chapter: 'ds-hashpat',
    lesson: 'ds-complement-lookup',
    title: 'Count subarrays that sum to k',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 18,
    prompt:
      'Given an integer array nums of length up to 2 x 10^4 (values can be negative) and an integer k, return the number of contiguous subarrays whose sum equals k. Why does the sliding window fail here, and what is the optimal solution?',
    clarify: [
      'Can numbers be negative or zero?',
      'Do we count different index ranges separately even if values repeat?',
      'Can the answer overflow an int?',
    ],
    hints: [
      'A window only works when growing it always increases the sum. Is that true here?',
      'Express a subarray sum as a difference of two prefix sums.',
    ],
    approach: [
      'Brute force: all (i, j) pairs with a running sum, O(n²), about 4 x 10^8 at the limit, risky.',
      'Explain why a window fails: negatives break monotonicity, so shrinking may not reduce the sum.',
      'Let `prefix[j] - prefix[i] = k`, so for each j count earlier prefixes equal to `prefix[j] - k`.',
      'Keep a hash map of prefix value to count, seeded with `{0: 1}` for subarrays starting at index 0.',
      'For each element: update running sum, add `map[sum - k]` to the answer, then record the sum.',
      'Time O(n), space O(n). Test with negatives, zeros and k = 0.',
    ],
    tradeoffs: [
      'Prefix map — O(n) for any values, but O(n) extra memory.',
      'Sliding window — O(1) space, but only valid for non-negative values.',
    ],
    answer:
      'The brute force tries every start and end with a running sum, **O(n²)**, which is borderline. A **sliding window** is tempting but wrong here: with negative numbers, extending the window can lower the sum and shrinking can raise it, so there is no rule for moving the pointers.\n\nThe right idea is **prefix sums plus a hash map**. A subarray from i+1 to j has sum `prefix[j] - prefix[i]`. I want that to equal k, so for each j I need the number of earlier prefixes equal to `prefix[j] - k`.\n\nI keep `seen = {0: 1}`, the 1 accounting for subarrays that start at index 0. Then, scanning left to right:\n\n- `sum += x`\n- `ans += seen.get(sum - k, 0)`\n- `seen[sum] += 1`\n\nOrder matters: I query before inserting the current prefix, otherwise k = 0 would count empty subarrays.\n\nThis is **O(n)** time and **O(n)** space. Tests: `[1, 1, 1]` with k = 2 gives 2; `[1, -1, 0]` with k = 0 gives 3; a single element equal to k gives 1.',
    followUps: [
      'How would you find the longest subarray with sum k?',
      'How does this adapt to "subarray sum divisible by k"?',
    ],
    mistakes: [
      'Forgetting to seed the map with {0: 1} and missing subarrays starting at index 0.',
      'Inserting the current prefix before querying and miscounting when k = 0.',
    ],
  },
  {
    id: 'iv-ds-group-anagrams-scale',
    chapter: 'ds-hashpat',
    lesson: 'ds-grouping-by-key',
    title: 'Group anagrams, and make it fast for long words',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'Given a list of up to 10^4 lowercase words, each up to 100 characters, group the words that are anagrams of each other. Compare two possible grouping keys and their complexity, and say which you would ship.',
    clarify: [
      'Lowercase letters only?',
      'Does group order or order within a group matter?',
      'Can there be duplicates in the input?',
    ],
    hints: [
      'What do all anagrams of a word have in common?',
      'The key must be identical for anagrams and different otherwise.',
    ],
    approach: [
      'Brute force: compare every pair of words by sorting each, O(n² · L log L), far too slow.',
      'Pattern: group by a canonical key in a hash map from key to list of words.',
      'Key option 1: the sorted word, cost O(L log L) per word.',
      'Key option 2: a tuple of 26 letter counts, cost O(L) per word.',
      'Total: O(n · L log L) or O(n · L); space O(n · L).',
      'Use a tuple (not a list) as the key in Python, since keys must be hashable.',
    ],
    tradeoffs: [
      'Sorted-string key — trivial to write and readable, but O(L log L) per word.',
      'Count-tuple key — O(L) per word, but a 26-element key uses more memory and only fits a small alphabet.',
    ],
    answer:
      'Comparing every pair is **O(n²)** comparisons and is hopeless at 10^4 words. The pattern is **grouping by a canonical key**: find a representation that is identical for all anagrams, and use it as a hash map key.\n\nOption one: the **sorted letters** of the word, so `"eat"`, `"tea"` and `"ate"` all become `"aet"`. Cost is **O(L log L)** per word. Option two: a **count signature**, a tuple of 26 counts, built in **O(L)** per word.\n\nI would code the simpler sorted key first: `groups[tuple(sorted(w))]` or `"".join(sorted(w))`, appending `w` to the list. Then return `groups.values()`. Total time is **O(n · L log L)** with a sorted key, or **O(n · L)** with counts; space is **O(n · L)** for all stored words.\n\nFor L = 100 the difference is small (100 x 7 versus 100 + 26 per word), so I would explain both and keep the readable one unless profiling says otherwise.\n\nEdge cases: an empty string forms its own group, duplicates stay in the same group, and in Python a list cannot be a key, so convert the count list to a tuple.',
    followUps: [
      'How would you handle Unicode words?',
      'What is the key if you want to group strings that are rotations of each other?',
    ],
    mistakes: [
      'Using a mutable list as a hash map key in Python.',
      'Sorting each word inside a pairwise comparison loop.',
    ],
  },

  // ───────────── ds-listpat ─────────────
  {
    id: 'iv-ds-linked-list-cycle-start',
    chapter: 'ds-listpat',
    lesson: 'ds-fast-slow-pointers',
    title: 'Detect a cycle and find where it starts',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 18,
    prompt:
      'Given the head of a singly linked list with up to 10^5 nodes, determine whether it has a cycle and, if so, return the node where the cycle begins. You must use O(1) extra space. Explain why the algorithm works, not just the steps.',
    clarify: [
      'Can the list be empty or a single node pointing to itself?',
      'May we modify the nodes (for example mark visited)?',
      'Do we return the node or its index?',
    ],
    hints: [
      'A hash set of visited nodes works but costs O(n) memory.',
      'If one runner moves twice as fast as another inside a loop, what happens?',
      'After they meet, where should a new pointer start?',
    ],
    approach: [
      'Baseline: store visited nodes in a set, O(n) time and space.',
      'Floyd: slow moves 1 step, fast moves 2. If they ever meet there is a cycle; if fast hits null there is none.',
      'Let the head-to-cycle-start distance be a and the cycle length be c. At the meeting point slow has walked a + b, fast 2(a + b), and the difference is a multiple of c.',
      'This implies a = (k·c - b), so a pointer from head and one from the meeting point, each stepping by 1, meet at the cycle start.',
      'Reset one pointer to head; advance both by one until they are equal; return that node.',
      'Time O(n), space O(1).',
    ],
    tradeoffs: [
      'Hash set — simple and obviously correct, but O(n) memory.',
      'Floyd’s tortoise and hare — O(1) memory, but the start-finding step needs the math to be explained.',
    ],
    answer:
      'The easy way is a **hash set** of visited nodes: the first node seen twice is the cycle start. It is O(n) time but also **O(n)** space, so I would use **Floyd’s algorithm** to get O(1).\n\nPhase one: move `slow` one step and `fast` two steps. If `fast` reaches null, there is no cycle. If they meet, there is a cycle, because inside a loop the fast pointer gains one node per step on the slow one.\n\nPhase two, finding the start. Let **a** be the distance from head to the cycle start, **b** the distance from the start to the meeting point, and **c** the cycle length. When they meet, slow walked `a + b` and fast walked `2(a + b)`. Fast has done extra whole laps, so `a + b = k·c`, which means `a = k·c - b`. Walking **a** steps from the meeting point therefore lands exactly on the cycle start. So I put one pointer at `head`, keep one at the meeting point, move both one step at a time, and they meet at the **start of the cycle**.\n\nTime **O(n)**, space **O(1)**. Edge cases: empty list, one node with no cycle, one node pointing to itself.',
    followUps: [
      'How would you compute the cycle length?',
      'Find a duplicate in an array of n+1 numbers in range 1..n without modifying it.',
    ],
    mistakes: [
      'Advancing fast without checking fast.next for null.',
      'Claiming the pointers meet at the cycle start after phase one.',
    ],
  },
  {
    id: 'iv-ds-daily-temperatures-monotonic',
    chapter: 'ds-listpat',
    lesson: 'ds-monotonic-stack',
    title: 'Next warmer day for every day',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'Given daily temperatures for up to 10^5 days, return an array where answer[i] is the number of days you must wait after day i for a warmer temperature, or 0 if none. The same pattern powers "next greater element" and stock span problems. Explain the optimal approach and prove it is linear.',
    clarify: [
      'Strictly warmer, or warmer-or-equal?',
      'Are temperatures bounded (for example 30 to 100)?',
      'Do we return distances or the values?',
    ],
    hints: [
      'A day waiting for a warmer day is "unresolved". What do all unresolved days have in common?',
      'Keep unresolved days in a structure where the most recent is checked first.',
    ],
    approach: [
      'Brute force: for each day scan forward for a warmer one, O(n²), 10^10 in the worst case (a decreasing sequence).',
      'Maintain a stack of indices whose answers are still unknown; their temperatures are non-increasing from bottom to top.',
      'For each new day i: while the stack is non-empty and `temps[i] > temps[top]`, pop j and set `ans[j] = i - j`.',
      'Push i. Whatever remains on the stack has answer 0.',
      'Each index is pushed once and popped at most once, so time is O(n) and space O(n).',
    ],
    tradeoffs: [
      'Monotonic stack — O(n) time and general for any "next greater" problem, but uses O(n) space.',
      'Iterate from the right using next-warmer jumps — O(n) with O(1) extra, but trickier to write and to justify.',
    ],
    answer:
      'The brute force scans forward from every day, which for a strictly decreasing sequence is about n²/2, roughly **5 x 10^9** operations at n = 10^5. Too slow.\n\nThe key observation: while processing days left to right, the days still waiting for a warmer day form a group whose temperatures are **non-increasing**, and the one I care about is always the **most recent**. That is a **monotonic stack** of indices.\n\nFor each day `i`:\n\n- while the stack is non-empty and `temps[i] > temps[stack.top]`, pop `j` and set `ans[j] = i - j`\n- push `i`\n\nAnything left on the stack never found a warmer day and keeps the default **0**.\n\nWhy it is linear: every index is **pushed once and popped at most once**, so the inner while loop does O(n) total work across the whole run, even though it sits inside a for loop. Time **O(n)**, space **O(n)**.\n\nTest cases: `[73,74,75,71,69,72,76,73]` gives `[1,1,4,2,1,1,0,0]`; a strictly decreasing array gives all zeros; equal values need the strict `>` so they stay on the stack; a single element gives `[0]`.',
    followUps: [
      'How do you solve "largest rectangle in a histogram" with the same idea?',
      'What changes for a circular array?',
    ],
    mistakes: [
      'Storing temperatures instead of indices and losing the distance.',
      'Calling it O(n²) because of the nested loop without amortised reasoning.',
    ],
  },

  // ───────────── ds-search ─────────────
  {
    id: 'iv-ds-ship-packages-binary-search-answer',
    chapter: 'ds-search',
    lesson: 'ds-binary-search-on-answer',
    title: 'Ship packages within D days',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 20,
    prompt:
      'A conveyor belt has up to 5 x 10^4 packages in a fixed order with weights up to 500. You must ship all of them within D days; each day the ship loads packages in order up to its capacity. Return the minimum ship capacity. Walk through how you recognise binary search on the answer, the feasibility check, and the bounds.',
    clarify: [
      'Must packages be shipped in the given order?',
      'Can a package be split across days?',
      'What are the limits on D versus the number of packages?',
    ],
    hints: [
      'If capacity 30 works, does capacity 31 work? What does that imply?',
      'What is the smallest possible capacity, and what is the largest you would ever need?',
    ],
    approach: [
      'Brute force: try capacities 1, 2, 3, ... with a greedy simulation each time. Up to 2.5 x 10^7 capacities x 5 x 10^4 is far too slow.',
      'Notice monotonicity: feasible(cap) is false...false then true...true, so binary search the capacity.',
      'Bounds: low = max(weights) (must fit the heaviest), high = sum(weights) (ship all in one day).',
      'feasible(cap): greedily load packages, start a new day when the next one does not fit; return days <= D. This is O(n).',
      'Binary search for the first feasible cap: if feasible(mid) then high = mid else low = mid + 1.',
      'Total O(n log(sum)), space O(1).',
    ],
    tradeoffs: [
      'Binary search on answer — O(n log S) with tiny code, but depends on the feasibility being monotonic.',
      'DP partitioning — also exact, but O(n²·D) and unnecessary here.',
    ],
    answer:
      'The signal is "find the **minimum** value such that a condition holds" where the answer lives in a numeric range rather than an array index. Brute forcing every capacity with a simulation is far too slow, so I check **monotonicity**: if capacity c can ship everything in D days, then any larger capacity can too. So `feasible(c)` is a step from false to true, and I can **binary search the answer**.\n\nBounds: the capacity must be at least `max(weights)` or the heaviest package never fits, and at most `sum(weights)`, which ships everything in a day. With weights up to 500 and 5 x 10^4 packages, sum is at most 2.5 x 10^7, so about **25 iterations**.\n\nFeasibility check, a greedy simulation in **O(n)**: keep `days = 1` and `load = 0`; for each weight, if `load + w > cap` then `days += 1` and `load = 0`; add `w`. Return `days <= D`.\n\nSearch: `while low < high`, `mid = (low + high) / 2`, if `feasible(mid)` then `high = mid` else `low = mid + 1`. The result is `low`.\n\nTotal **O(n log S)** time, **O(1)** space. Edge cases: D = 1 gives the sum, D = n gives the maximum weight.',
    followUps: [
      'How is this related to the "split array largest sum" problem?',
      'How would you handle a floating-point answer, such as the minimum speed to reach a destination?',
    ],
    mistakes: [
      'Setting low to 1 or 0 instead of the maximum weight, so feasibility check fails.',
      'Using `high = mid - 1` when searching for the minimum feasible value, skipping the answer.',
    ],
  },
  {
    id: 'iv-ds-kth-largest-quickselect',
    chapter: 'ds-search',
    lesson: 'ds-sorting-algorithms',
    title: 'K-th largest element: sort, heap or quickselect?',
    kind: 'conceptual',
    difficulty: 'Advanced',
    minutes: 15,
    prompt:
      'Find the k-th largest element in an unsorted array of n = 10^6 numbers. Compare sorting, a min-heap of size k and quickselect: time, space, and worst-case behaviour. Which would you use in production and why?',
    clarify: [
      'Is k small (like 10) or large (like n/2)?',
      'May we modify the input array?',
      'Is the data a stream or fully in memory?',
    ],
    hints: [
      'You do not need the whole array in order, only one position.',
      'Partitioning around a pivot puts the pivot in its final sorted position.',
    ],
    approach: [
      'Sort: O(n log n), 10^6 x 20 = 2 x 10^7 steps; simple but does more work than needed.',
      'Min-heap of size k: push each element, pop when size exceeds k; O(n log k), O(k) space; ideal for streams.',
      'Quickselect: partition around a pivot; recurse into only the side containing index n - k.',
      'Quickselect average O(n) (n + n/2 + n/4 ...) but worst-case O(n²) on adversarial pivots; mitigate with a random pivot or median-of-medians.',
      'Quickselect modifies the array in place, O(1) extra space (O(log n) recursion).',
      'Recommend the heap for streams or small k; quickselect for one-off in-memory queries.',
    ],
    tradeoffs: [
      'Sorting — dead simple and robust, but O(n log n) for a single order statistic.',
      'Heap of size k — streaming friendly and O(n log k), but slower than quickselect for large k.',
      'Quickselect — O(n) on average and in place, but O(n²) worst case and it mutates the input.',
    ],
    answer:
      'Three options.\n\n**Sorting**: O(n log n), about 2 x 10^7 steps for a million items. It works but does more than necessary since we only need one position.\n\n**Min-heap of size k**: scan the array, push each number, and pop the minimum when the heap has more than k items. The root is the k-th largest. Time is **O(n log k)** and space **O(k)**. This is the right choice when data is a **stream** or when k is small, say 10: each element costs about 3 or 4 steps.\n\n**Quickselect**: partition around a pivot as in quicksort, but recurse only into the side holding target index `n - k`. Work is n + n/2 + n/4 + ..., so **O(n) average**, with **O(1)** extra space. The danger is a bad pivot sequence giving **O(n²)** worst case. I would pick a **random pivot** (or median-of-medians for a guaranteed O(n), at a higher constant).\n\nIn production I would use the heap for streaming or small k, and quickselect for a one-off query over an in-memory array where mutating is allowed (`std::nth_element` in C++). I would only sort if I also needed the sorted order afterwards.\n\nEdge cases: k = 1, k = n, duplicate values, and many equal pivots, which need three-way partitioning.',
    followUps: [
      'How does three-way partitioning avoid O(n²) on many duplicates?',
      'How would you find the median of a stream?',
    ],
    mistakes: [
      'Claiming quickselect is always O(n) without mentioning the worst case.',
      'Using a max-heap of all n elements, costing O(n) memory for no benefit.',
    ],
  },

  // ───────────── ds-backtrack ─────────────
  {
    id: 'iv-ds-subsets-with-duplicates',
    chapter: 'ds-backtrack',
    lesson: 'ds-subsets-combinations',
    title: 'Generate all subsets when the input has duplicates',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 18,
    prompt:
      'Given an integer array nums of length up to 10 that may contain duplicates, return all possible subsets without duplicate subsets. For [1,2,2] the answer has 6 subsets, not 8. Explain the recursion tree, how you avoid duplicates, and the complexity.',
    clarify: [
      'May the input be reordered (sorted)?',
      'Does the order of subsets in the output matter?',
      'Is the empty subset included?',
    ],
    hints: [
      'First solve it for distinct numbers: at each index, take it or skip it.',
      'Duplicates only cause trouble when sorted equal values are tried at the same position of the recursion.',
    ],
    approach: [
      'Sort nums so equal values are adjacent.',
      'Use backtracking with a start index: record the current path as a subset, then loop `i` from start to n-1.',
      'Skip duplicates: if `i > start` and `nums[i] == nums[i-1]`, continue.',
      'Choose `nums[i]`, recurse with `i + 1`, then undo (pop) the choice.',
      'Copy the path when recording it, since the path list is reused.',
      'Complexity: up to 2^n subsets, each copied in O(n), so O(n · 2^n) time; O(n) recursion depth.',
    ],
    tradeoffs: [
      'Sort-and-skip — no extra memory and clean pruning, but requires sorting (O(n log n)).',
      'Generate everything into a set of tuples — simple to write, but builds all duplicates first and wastes time.',
    ],
    answer:
      'Without duplicates, subsets are a classic **choose or skip** recursion producing 2^n results. With duplicates, naively generating them produces repeated subsets like `[1,2]` twice.\n\nSo I **sort** first, which puts equal numbers next to each other, then use backtracking with a `start` index:\n\n- append a **copy** of the current `path` to the answer\n- for `i` from `start` to `n - 1`: if `i > start` and `nums[i] == nums[i-1]`, **skip it**; otherwise push `nums[i]`, recurse with `i + 1`, then pop\n\nThe rule `i > start` is the key: it says "do not use the same value twice as the first choice at this level", but still allows `[2,2]` by using the second 2 at a deeper level where it is not at the start of the loop.\n\nFor `[1,2,2]` this yields `[], [1], [1,2], [1,2,2], [2], [2,2]`, exactly 6.\n\nComplexity: **O(n · 2^n)** time in the worst case, because there can be 2^n subsets and each is copied in O(n); **O(n)** auxiliary space for the recursion path (output excluded). With n ≤ 10 that is at most about 10,000 operations, fine.',
    followUps: [
      'How would you do this iteratively with bitmasks, and why do duplicates complicate it?',
      'How does the approach change for combination sum where numbers may be reused?',
    ],
    mistakes: [
      'Appending the path list itself instead of a copy, so every result ends up empty.',
      'Using `i > 0` instead of `i > start` for the duplicate skip, which wrongly removes [2,2].',
    ],
  },
  {
    id: 'iv-ds-sudoku-pruning',
    chapter: 'ds-backtrack',
    lesson: 'ds-backtracking-pruning',
    title: 'Solve Sudoku efficiently',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 25,
    prompt:
      'Write a solver for a 9x9 Sudoku board with some empty cells. Brute force tries all digits in all empty cells. Explain how backtracking with constraint tracking and a smart cell order makes it practical, and give the complexity.',
    clarify: [
      'Is a valid solution guaranteed to exist, and is it unique?',
      'May we modify the board in place?',
      'Do we need to detect puzzles with no solution?',
    ],
    hints: [
      'Brute force over e empty cells has up to 9^e possibilities. How can you reject a branch early?',
      'How do you check in O(1) whether a digit conflicts with a row, column or box?',
    ],
    approach: [
      'Brute force: 9^e assignments, with e up to about 60, astronomically large.',
      'Backtrack: fill one empty cell at a time, try digits 1-9, recurse, undo on failure.',
      'Prune immediately: reject a digit that conflicts with its row, column or 3x3 box.',
      'Track used digits in `rows[9]`, `cols[9]`, `boxes[9]` as bitmasks so a conflict check is O(1); box index is `(r/3)*3 + c/3`.',
      'Heuristic: always choose the empty cell with the fewest legal digits (MRV), failing fast when a cell has none.',
      'Worst case is still exponential, but practical boards solve in milliseconds.',
    ],
    tradeoffs: [
      'Plain scan-order backtracking — easy to write, but can be slow on hard puzzles.',
      'MRV cell choice plus bitmasks — dramatically fewer branches, but more code and bookkeeping.',
      'Exact cover (Dancing Links) — fastest for general puzzles, but heavy machinery for an interview.',
    ],
    answer:
      'Trying every digit in every empty cell is up to **9^e** assignments, which is hopeless, so I use **backtracking with pruning**: build the solution cell by cell and abandon a branch as soon as it breaks a rule.\n\nSetup: three arrays of 9 **bitmasks**, `rows`, `cols`, `boxes`, marking digits already used. The box of cell `(r, c)` is `(r // 3) * 3 + c // 3`. Checking whether digit d is legal is then `O(1)`: `not ((rows[r] | cols[c] | boxes[b]) >> d & 1)`.\n\nRecursion: find the next empty cell; for each legal digit, place it, update the masks, recurse, and if the recursion fails, **undo** the placement. If no empty cells remain, we have solved it and return true.\n\nBig improvement: choose the empty cell with the **fewest legal digits** (the minimum remaining values heuristic). A cell with zero candidates fails immediately, and one with a single candidate is forced, which prunes huge parts of the tree.\n\nWorst case is still exponential, but typical 9x9 puzzles solve in milliseconds. Space is **O(1)** since the board is fixed at 81 cells and recursion depth is at most 81.',
    followUps: [
      'How would you count all solutions rather than find one?',
      'How does N-Queens prune using diagonal sets?',
    ],
    mistakes: [
      'Re-scanning the entire row, column and box for each candidate instead of tracking masks.',
      'Forgetting to undo state on backtrack, leaving stale digits marked as used.',
    ],
  },

  // ───────────── ds-treepat ─────────────
  {
    id: 'iv-ds-lowest-common-ancestor',
    chapter: 'ds-treepat',
    lesson: 'ds-tree-path-problems',
    title: 'Lowest common ancestor in a binary tree',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 18,
    prompt:
      'Given the root of a binary tree (not necessarily a BST) with up to 10^5 nodes and two nodes p and q that exist in the tree, return their lowest common ancestor. Discuss a path-comparison solution, the single-pass recursive solution, and what changes if it is a BST.',
    clarify: [
      'Is it a BST or a general binary tree?',
      'Are p and q guaranteed to exist?',
      'Does a node count as its own ancestor?',
    ],
    hints: [
      'What does each recursive call need to tell its parent?',
      'The LCA is the first node where p and q are found in different subtrees (or the node is p or q itself).',
    ],
    approach: [
      'Path approach: find root-to-p and root-to-q paths, then compare them to find the last shared node. O(n) time, O(h) space but two traversals.',
      'Recursive: `lca(node)` returns null if node is null, node if it equals p or q, otherwise recurse left and right.',
      'If both sides return non-null, the current node is the LCA; otherwise return whichever side is non-null.',
      'This is one post-order pass: O(n) time, O(h) space.',
      'BST shortcut: walk down; if both values are smaller go left, if both larger go right, otherwise the current node splits them. O(h) time, O(1) iteratively.',
      'Edge: p is an ancestor of q: the function returns p when it reaches it.',
    ],
    tradeoffs: [
      'Recursive post-order — single pass and elegant, but O(h) stack which is O(n) when skewed.',
      'Parent pointers plus ancestor set — works iteratively and answers repeated queries, but needs O(n) extra memory.',
      'Binary lifting — O(log n) per query after O(n log n) preprocessing, but only worth it for many queries.',
    ],
    answer:
      'One option is to compute the **root-to-p** and **root-to-q** paths and find the last common node. That works in O(n) time and O(h) space, but it takes two traversals and extra lists.\n\nThe cleaner solution is one **post-order** recursion. Define `lca(node)`:\n\n- if `node` is null, or equals p or q, return `node`\n- `left = lca(node.left)`, `right = lca(node.right)`\n- if both `left` and `right` are non-null, p and q were found in different subtrees, so `node` is the LCA\n- otherwise return whichever one is non-null\n\nIf p is an ancestor of q, the call returns p as soon as it reaches it, and the answer correctly bubbles up because the other side returns null.\n\nComplexity is **O(n)** time, visiting each node once, and **O(h)** space for the recursion stack.\n\nIf the tree is a **BST**, I exploit ordering: from the root, if both p and q are smaller go left, if both are larger go right, otherwise the current node is the split point and the LCA. That is **O(h)** time and **O(1)** space iteratively.\n\nFor many queries on the same tree I would precompute parent pointers and depths, or use binary lifting.',
    followUps: [
      'What if p or q might not be in the tree?',
      'How would you answer one million LCA queries on the same tree quickly?',
    ],
    mistakes: [
      'Using the BST ordering shortcut on a general tree.',
      'Forgetting that a node can be its own ancestor and returning its parent instead.',
    ],
  },
  {
    id: 'iv-ds-tree-serialize-bfs',
    chapter: 'ds-treepat',
    lesson: 'ds-tree-bfs',
    title: 'Serialize and deserialize a binary tree',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 20,
    prompt:
      'Design an encoding that turns a binary tree of up to 10^4 nodes (values up to 10^4, possibly negative) into a string and back, losslessly. The tree is not necessarily a BST. Compare preorder with null markers to level-order, and say which one you would ship.',
    clarify: [
      'Is the tree a BST? (A BST can skip null markers because order determines structure.)',
      'Must the format be human readable?',
      'How big can the tree get, and is compactness important?',
    ],
    hints: [
      'A traversal alone is ambiguous. What extra information fixes that?',
      'Marking absent children explicitly makes the structure unambiguous.',
    ],
    approach: [
      'Observe that preorder values alone do not determine a general tree; need null markers like `#`.',
      'Preorder serialize: emit value, then recurse left and right; emit `#` for null. Join with commas.',
      'Deserialize with an iterator over tokens: read one token; if `#` return null; else build node, then build left, then right recursively.',
      'Level-order alternative: BFS with a queue, emitting `#` for missing children; rebuild by reading two tokens per dequeued node.',
      'Both are O(n) time and O(n) space; there are at most 2n + 1 tokens.',
      'Choose preorder for brevity of code; choose BFS to avoid deep recursion on skewed trees.',
    ],
    tradeoffs: [
      'Preorder with markers — about ten lines of code, but recursion depth up to n on a skewed tree.',
      'Level-order with markers — iterative and matches how LeetCode shows trees, but a little more bookkeeping.',
      'BST preorder without markers — most compact, but only valid for BSTs.',
    ],
    answer:
      'A single traversal like preorder cannot reconstruct a general tree on its own, because many trees share the same value sequence. The fix is to record **null children explicitly** with a marker such as `#`. Then the structure is unambiguous.\n\n**Preorder version**: `serialize(node)` emits `val`, then serialises left, then right, and emits `#` for null. The tree `1 (2, 3 (4, 5))` becomes `1,2,#,#,3,4,#,#,5,#,#`. To deserialize, I split on commas into an iterator and call `build()`: read a token; if it is `#` return null; otherwise create a node, set `left = build()`, `right = build()`. Because tokens are consumed in the same order they were written, it reconstructs exactly.\n\n**Level-order version**: use a queue; emit each node’s value or `#`, enqueue its children. To rebuild, dequeue a node and read the next two tokens as its children.\n\nBoth are **O(n)** time and space, with at most **2n + 1** tokens. I would ship preorder for simplicity but switch to the BFS version if depth could hit the recursion limit, since 10^4 nodes in a chain would overflow Python’s default depth of 1000.\n\nI should handle negative values (the comma separator avoids ambiguity), the empty tree, and a single node.',
    followUps: [
      'How would you serialize an N-ary tree?',
      'If the tree is a BST, how do you shorten the encoding?',
    ],
    mistakes: [
      'Serialising only values and assuming the structure can be rebuilt.',
      'Using no separator, so values like 12 and 1,2 become indistinguishable.',
    ],
  },

  // ───────────── ds-heapgreedy ─────────────
  {
    id: 'iv-ds-leaderboard-top-k',
    chapter: 'ds-heapgreedy',
    lesson: 'ds-top-k',
    title: 'Real-time leaderboard: top 10 of a million players',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'A game has 1 million players. Scores change roughly 5,000 times per second, and the home screen must show the current top 10 on every refresh, about 2,000 refreshes per second. Sorting all scores on each refresh is too slow. What data structures would you use, and what are the costs?',
    clarify: [
      'Do scores only increase, or can they decrease?',
      'Must the top 10 be exact in real time, or may it lag by a second?',
      'Is a single machine enough, or is the data distributed?',
    ],
    hints: [
      'Estimate the cost of sorting 10^6 items 2,000 times a second.',
      'You only need the best 10; a small structure might be enough if scores only go up.',
    ],
    approach: [
      'Estimate: sorting costs about 10^6 x 20 = 2 x 10^7 per refresh; at 2,000 per second that is 4 x 10^10. Impossible.',
      'If scores only increase: keep a min-heap of size 10 plus a set of members; on an update compare against the heap minimum, O(log 10) per update.',
      'Serve refreshes from the cached top 10 in O(1) (or O(k log k) to sort 10 items).',
      'If scores can decrease, a size-k heap is not enough; use a balanced tree or skip list keyed by (score, id) giving O(log n) update and O(k) top-k read.',
      'Redis sorted sets implement exactly this (skip list plus hash map).',
      'At larger scale: shard by player, keep per-shard top-k, then merge the k-way results.',
    ],
    tradeoffs: [
      'Min-heap of size k — tiny memory and fast, but cannot handle score decreases or removals easily.',
      'Balanced BST or skip list — supports arbitrary updates in O(log n), but more memory and constant factors.',
      'Periodic recompute with caching — simplest, but the leaderboard is stale up to the refresh interval.',
    ],
    answer:
      'First the arithmetic. Sorting a million scores is roughly **2 x 10^7** operations; doing it 2,000 times a second is about **4 x 10^10** per second, far beyond one core. We must avoid recomputing from scratch.\n\nIf scores **only increase**, I keep a **min-heap of size 10** holding the current top ten, plus a hash map from player to their entry. On an update: if the player is already in the heap, update their entry; otherwise, if the new score beats the heap root, pop the root and push the player. Each update costs **O(log 10)**, about three steps. Refreshes just read the maintained top 10, so they cost **O(1)** to **O(k log k)**.\n\nIf scores can **go down**, a fixed-size heap loses information (a dropped player might re-enter). Then I keep all players in a **sorted structure** keyed by `(score, id)`, such as a balanced tree or **skip list**, giving **O(log n)** updates (about 20 steps for a million) and O(k) top-k reads. This is what a Redis sorted set (`ZADD`, `ZREVRANGE 0 9`) provides.\n\nIf the load outgrows one node, I shard players, keep each shard’s top 10, and **merge** them with a k-way merge. I would also cache the top 10 for around a second, since users cannot perceive that staleness.',
    followUps: [
      'How would you return a player’s own rank in O(log n)?',
      'How would you compute the top 10 over the last 24 hours only?',
    ],
    mistakes: [
      'Using a max-heap of all players and popping 10 on each refresh.',
      'Ignoring that decreases break a fixed-size heap.',
    ],
  },
  {
    id: 'iv-ds-task-scheduler-greedy',
    chapter: 'ds-heapgreedy',
    lesson: 'ds-greedy',
    title: 'Task scheduler with cooldown',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 22,
    prompt:
      'You are given tasks labelled A to Z (up to 10^4 of them) and a cooldown n: two identical tasks must be separated by at least n intervals, and the CPU may idle. Return the minimum number of intervals to finish all tasks. For tasks = [A,A,A,B,B,B] and n = 2 the answer is 8. Give the greedy insight, a formula, and a heap-based simulation.',
    clarify: [
      'May tasks run in any order?',
      'Is the cooldown measured in intervals, with idle intervals counting?',
      'Is n possibly 0?',
    ],
    hints: [
      'The most frequent task determines the skeleton of the schedule.',
      'Think about the rows of length n + 1 that the most frequent task creates.',
    ],
    approach: [
      'Count frequencies; let maxF be the highest and maxCount how many tasks share that frequency.',
      'The most frequent task forces (maxF - 1) full blocks of size n + 1, plus a final partial block of maxCount tasks.',
      'Formula: `ans = max(total, (maxF - 1) * (n + 1) + maxCount)`.',
      'Check with the example: maxF = 3, maxCount = 2, n = 2: (3-1)*3 + 2 = 8, and total = 6, so 8.',
      'Simulation alternative: max-heap of counts and a cooldown queue; each tick run the highest-count available task. O(T log 26).',
      'The max with total handles the case where there are enough distinct tasks to fill all idle slots.',
    ],
    tradeoffs: [
      'Formula — O(T) time and O(1) space, but the derivation is subtle and easy to misremember.',
      'Heap simulation — obvious and extensible to also output the schedule, but more code and O(T log 26).',
    ],
    answer:
      'The **greedy insight**: the most frequent task is the bottleneck, so I schedule it first and fill the gaps with others.\n\nLet `maxF` be the highest frequency and `maxCount` the number of tasks that have that frequency. Place the most frequent task `maxF` times; between consecutive copies there must be at least `n` other slots, which creates `maxF - 1` blocks of width `n + 1`, plus a last row containing just the `maxCount` tasks that tie for the maximum. So the minimum length is `(maxF - 1) * (n + 1) + maxCount`. If we have so many different tasks that no idle is needed, the answer is simply the number of tasks. Hence:\n\n`ans = max(len(tasks), (maxF - 1) * (n + 1) + maxCount)`.\n\nFor `[A,A,A,B,B,B]`, n = 2: `(3-1) * 3 + 2 = 8`, matching `A B _ A B _ A B`.\n\nI can also **simulate** with a max-heap of remaining counts and a queue of tasks cooling down: each tick, run the task with the largest remaining count if one is available, otherwise idle. That is **O(T log 26)** and can print the schedule.\n\nThe formula is **O(T)** to count and **O(1)** space. Tests: n = 0 gives the task count; a single task type gives `(T - 1) * (n + 1) + 1`.',
    followUps: [
      'How would you output the actual schedule?',
      'How does this change if the cooldown differs per task type?',
    ],
    mistakes: [
      'Forgetting the max with the total number of tasks and returning a too-small answer.',
      'Ignoring ties for the maximum frequency, which adds maxCount rather than 1 to the last row.',
    ],
  },

  // ───────────── ds-graphpat ─────────────
  {
    id: 'iv-ds-course-schedule-topo',
    chapter: 'ds-graphpat',
    lesson: 'ds-topological-sort',
    title: 'Course schedule: can everything be finished, and in what order?',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 20,
    prompt:
      'There are numCourses up to 2000 courses and up to 5000 prerequisite pairs [a, b] meaning you must take b before a. Return a valid order to take all courses, or an empty list if impossible. Explain how you model it, detect impossibility, and the complexity. How is this the same problem as ordering build steps in a CI pipeline?',
    clarify: [
      'Can there be duplicate prerequisite pairs?',
      'Is any valid order acceptable, or must it be unique or lexicographically smallest?',
      'Can a course be its own prerequisite?',
    ],
    hints: [
      'Draw courses as nodes and prerequisites as arrows. What would make ordering impossible?',
      'Which courses can you take first?',
    ],
    approach: [
      'Model as a directed graph: edge b -> a. A valid order exists exactly when the graph is acyclic (a DAG).',
      'Kahn’s algorithm: compute in-degree for every node and put all in-degree-0 nodes in a queue.',
      'Pop a node, append it to the order, decrement the in-degree of each neighbour and enqueue those reaching 0.',
      'If the output has fewer than numCourses nodes, a cycle exists: return an empty list.',
      'Alternative: DFS with three colours (unvisited, in-progress, done) and reverse postorder; a back edge to an in-progress node means a cycle.',
      'Time O(V + E), space O(V + E).',
    ],
    tradeoffs: [
      'Kahn’s BFS — iterative, easy cycle detection by count, and naturally gives layers for parallel builds, but needs in-degree bookkeeping.',
      'DFS postorder — compact recursion, but depth up to V and cycle detection needs the extra state.',
    ],
    answer:
      'I model this as a **directed graph**: for each pair `[a, b]` add an edge `b -> a`. A full ordering exists if and only if the graph has **no cycle**, because a cycle means courses that all wait on each other.\n\nI use **Kahn’s algorithm**, a BFS **topological sort**:\n\n- build adjacency lists and an `indegree` array\n- put every course with `indegree == 0` in a queue (they have no prerequisites)\n- repeatedly pop a course, append it to `order`, and for each course that depends on it decrement its indegree, enqueueing it when it reaches 0\n\nIf `len(order) == numCourses`, return it. Otherwise some nodes were never freed, which proves a **cycle**, so return an empty list.\n\nTime **O(V + E)**, about 7,000 operations here, and space **O(V + E)**.\n\nThe same idea orders CI build steps or package installs: tasks are nodes, "depends on" edges, and the in-degree-0 nodes at each round are exactly the jobs that can **run in parallel**.\n\nTests: no prerequisites (any order), a two-course cycle (empty list), duplicate pairs (the indegree still works if counted consistently), and disconnected components.',
    followUps: [
      'How would you return the lexicographically smallest valid order?',
      'How do you compute the minimum number of semesters if you can take any number of courses per term?',
    ],
    mistakes: [
      'Reversing the edge direction and returning the order backwards without noticing.',
      'Detecting a cycle with a plain visited set in DFS, which flags shared descendants as cycles.',
    ],
  },
  {
    id: 'iv-ds-network-connectivity-union-find',
    chapter: 'ds-graphpat',
    lesson: 'ds-union-find',
    title: 'Dynamic connectivity: are these two machines connected?',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 18,
    prompt:
      'A data centre has 10^6 machines. Links come up over time (about 10^6 link events), and between events engineers ask "are machine A and machine B currently connected, directly or indirectly?" and "how many separate clusters exist?". Links never go down in this scenario. Compare BFS per query with a Union-Find, and give the exact costs.',
    clarify: [
      'Do links ever get removed? (Union-Find does not support deletions.)',
      'How many queries versus link events?',
      'Do we need the actual path or only a yes or no?',
    ],
    hints: [
      'Running BFS for each query costs O(V + E) each time. How many queries are there?',
      'You only need group membership, not a path.',
    ],
    approach: [
      'BFS/DFS per query: O(V + E) = about 2 x 10^6 per query; times 10^6 queries is 2 x 10^12. Too slow.',
      'Union-Find: each machine starts as its own set with count = V.',
      '`find(x)` returns the representative with path compression; `union(a, b)` merges by rank or size.',
      'On a link event, call union; if two different roots were merged, decrement the cluster count.',
      'Answer connectivity by comparing `find(A) == find(B)`.',
      'Cost: near-constant O(α(n)) per operation, where α is the inverse Ackermann function (less than 5 in practice); O(n) memory.',
    ],
    tradeoffs: [
      'Union-Find — practically O(1) per operation and tiny memory, but supports only merging, not deletions, and gives no paths.',
      'Recompute components with BFS — simple and supports deletions, but far too slow for frequent queries.',
      'Offline reverse processing or link-cut trees — handle deletions, but much more complex.',
    ],
    answer:
      'Running a BFS per question costs **O(V + E)**, about 2 x 10^6 operations. With 10^6 queries that is **2 x 10^12**, which is impossible. The queries only need to know whether two machines are in the same **group**, which is exactly what **Union-Find** (disjoint set union) provides.\n\nI keep an array `parent` where each machine starts as its own root, and a `size` or `rank` array, plus a counter `clusters = 10^6`.\n\n- `find(x)`: follow parents up to the root, using **path compression** (point nodes directly at the root while walking).\n- `union(a, b)`: find both roots; if different, attach the smaller tree under the larger (**union by size**) and decrement `clusters`.\n- connected query: `find(A) == find(B)`.\n\nWith both optimisations each operation costs **O(α(n))**, the inverse Ackermann function, below 5 for any realistic n, so about 2 x 10^6 near-constant operations in total versus 2 x 10^12. Memory is two int arrays of 10^6 entries, about 8 MB.\n\nThe limitation is that Union-Find **cannot delete** a link. If links could fail, I would process queries **offline in reverse** (turning deletions into unions), or use a more advanced structure such as a link-cut tree.',
    followUps: [
      'How would you use Union-Find in Kruskal’s minimum spanning tree algorithm?',
      'How do you detect a redundant connection (the edge that creates a cycle)?',
    ],
    mistakes: [
      'Implementing find without path compression and ending up with long chains.',
      'Counting clusters by running a full scan after every union.',
    ],
  },

  // ───────────── ds-dp ─────────────
  {
    id: 'iv-ds-coin-change-dp',
    chapter: 'ds-dp',
    lesson: 'ds-dp-1d',
    title: 'Coin change: why greedy fails and DP works',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 20,
    prompt:
      'Given coin denominations (up to 12 distinct values) and an amount up to 10^4, return the fewest coins needed to make the amount, or -1 if impossible. With coins [1, 3, 4] and amount 6, explain why taking the largest coin first fails, and build the solution from recursion to a bottom-up table.',
    clarify: [
      'Is each coin type available in unlimited quantity?',
      'Is amount 0 valid (answer 0)?',
      'Do we need the combination itself or only the count?',
    ],
    hints: [
      'Try greedy on [1,3,4] with 6: 4+1+1 uses three coins. Is there a better one?',
      'If you knew the best answer for every smaller amount, how would you get the answer for amount a?',
    ],
    approach: [
      'Show greedy fails: 4+1+1 = 3 coins, but 3+3 = 2 coins.',
      'Recurrence: `f(a) = 1 + min(f(a - c))` over coins c ≤ a, with `f(0) = 0` and impossible = infinity.',
      'Plain recursion branches by the number of coins at each level: exponential because it recomputes the same amounts (overlapping subproblems).',
      'Memoise with an array of size amount + 1, or build bottom-up for a from 1 to amount.',
      'Complexity O(amount x coins) = about 1.2 x 10^5 operations; space O(amount).',
      'Return -1 if `dp[amount]` is still infinity. Edge: amount 0 returns 0.',
    ],
    tradeoffs: [
      'Bottom-up table — no recursion limit and cache-friendly, but computes all amounts even if not needed.',
      'Top-down memoisation — only computes reachable states and mirrors the recurrence, but recursion depth can reach the amount.',
      'BFS over amounts — also gives the minimum coins as shortest path, but uses a queue and is no faster asymptotically.',
    ],
    answer:
      'Greedy, always taking the largest coin that fits, **fails**: for `[1,3,4]` and 6 it picks 4+1+1 (three coins), while 3+3 uses two. Locally best choices do not give a global optimum here, so I use **dynamic programming**.\n\nDefine `dp[a]` as the minimum coins to make amount `a`. The recurrence is `dp[a] = 1 + min(dp[a - c])` for every coin `c <= a`, with `dp[0] = 0`. The plain recursion recomputes the same amounts again and again (**overlapping subproblems**), which is exponential; storing results fixes that.\n\nBottom-up: create `dp` of size `amount + 1` filled with infinity, set `dp[0] = 0`, then for `a` from 1 to amount and each coin, update `dp[a] = min(dp[a], dp[a - c] + 1)`. At the end return `dp[amount]`, or **-1** if it is still infinity.\n\nTime is **O(amount x coins)**, at most 10^4 x 12 = 1.2 x 10^5, and space **O(amount)**.\n\nEdge cases: amount 0 returns 0; a coin larger than the amount is skipped; no solution such as coins `[2]` with amount 3 returns -1.',
    followUps: [
      'How many distinct combinations make the amount (coin change II)? What changes in the loop order?',
      'How would you reconstruct which coins were used?',
    ],
    mistakes: [
      'Using 0 or amount as the "impossible" sentinel and producing wrong minimums.',
      'Presenting a greedy answer without testing a counterexample.',
    ],
  },
  {
    id: 'iv-ds-edit-distance-dp',
    chapter: 'ds-dp',
    lesson: 'ds-dp-strings',
    title: 'Edit distance between two strings',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 25,
    prompt:
      'Given two strings word1 and word2, each up to 500 characters, return the minimum number of single-character insertions, deletions or replacements needed to turn word1 into word2. A spell-checker will call this against many dictionary words, so memory matters too. Derive the DP, give the table and the space-optimised version.',
    clarify: [
      'Do all three operations cost 1?',
      'Do we need the sequence of edits or only the distance?',
      'Are the strings case-sensitive?',
    ],
    hints: [
      'Compare the last characters of the two prefixes. If they match, what is the cost?',
      'If they differ, you have three options. Which subproblem does each leave you with?',
    ],
    approach: [
      'State: `dp[i][j]` = minimum edits to turn the first i chars of word1 into the first j chars of word2.',
      'Base cases: `dp[i][0] = i` (delete all) and `dp[0][j] = j` (insert all).',
      'If `word1[i-1] == word2[j-1]` then `dp[i][j] = dp[i-1][j-1]`.',
      'Otherwise `dp[i][j] = 1 + min(dp[i-1][j] (delete), dp[i][j-1] (insert), dp[i-1][j-1] (replace))`.',
      'Time and space O(m·n) = 250,000 cells for 500 x 500.',
      'Each row depends only on the previous row, so keep two rows: O(min(m, n)) space. Walk back from `dp[m][n]` to recover edits if needed (needs the full table).',
    ],
    tradeoffs: [
      'Full table — easy to reconstruct the edit script, but O(m·n) memory.',
      'Two rolling rows — O(min(m, n)) memory, but you lose the ability to backtrack the actual edits.',
      'Early cutoff by threshold k (banded DP) — O(k·n) when only small distances matter, but more complex.',
    ],
    answer:
      'This is a classic **2D DP on two strings**. Define `dp[i][j]` as the minimum edits to convert the first `i` characters of `word1` into the first `j` characters of `word2`.\n\nBase cases: `dp[i][0] = i` because we delete i characters, and `dp[0][j] = j` because we insert j characters.\n\nTransition: if the last characters match, no edit is needed, so `dp[i][j] = dp[i-1][j-1]`. Otherwise take `1 + min` of three options:\n\n- `dp[i-1][j]`: **delete** a character from word1\n- `dp[i][j-1]`: **insert** a character into word1\n- `dp[i-1][j-1]`: **replace** a character\n\nThe answer is `dp[m][n]`. For `"horse"` to `"ros"` the answer is 3.\n\nComplexity: **O(m·n)** time, about 250,000 cell updates at 500 x 500, and **O(m·n)** space for the table.\n\nBecause row i only reads row i-1 and the current row, I can keep **two rows** (or one row plus a saved diagonal value), reducing space to **O(min(m, n))**. That matters for a spell-checker calling it thousands of times. The trade-off is that I lose the ability to **reconstruct** the edit sequence, which needs the full table or Hirschberg’s algorithm.',
    followUps: [
      'How does this differ from the longest common subsequence DP?',
      'How would you make it faster if you only care whether the distance is at most 2?',
    ],
    mistakes: [
      'Swapping the insert and delete transitions, or using i and j as string indices instead of prefix lengths.',
      'Forgetting the base row and column, which breaks the empty-string cases.',
    ],
  },

  // ───────────── ds-adv ─────────────
  {
    id: 'iv-ds-single-number-bits',
    chapter: 'ds-adv',
    lesson: 'ds-bit-manipulation',
    title: 'Find the unique number with O(1) space',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'In an array of up to 3 x 10^4 integers every value appears exactly twice except one that appears once. Find it in O(n) time and O(1) extra space. Then extend: every value appears three times except one that appears once. Explain the bit-level reasoning for both.',
    clarify: [
      'Are the values 32-bit signed integers?',
      'Is it guaranteed that exactly one value is unique?',
      'May we modify the array?',
    ],
    hints: [
      'What is x XOR x? What is x XOR 0?',
      'For the triple case, count how many times each bit position is set across all numbers.',
    ],
    approach: [
      'A hash set or sorted array solves it in O(n) space or O(n log n) time; both break the O(1) space rule.',
      'XOR properties: it is commutative and associative, `a ^ a = 0`, `a ^ 0 = a`.',
      'XOR all numbers; pairs cancel and the unique number remains. O(n) time, O(1) space.',
      'Triple case: for each of 32 bit positions, sum the bits across the array modulo 3; the remainder is that bit of the unique number.',
      'Cost O(32·n) time, O(1) space; handle the sign bit when rebuilding a negative number in Python.',
      'Optimised version uses two variables `ones` and `twos` as a base-3 counter per bit.',
    ],
    tradeoffs: [
      'XOR trick — O(n) time and O(1) space, but only works for the exactly-twice case.',
      'Per-bit counting modulo 3 — generalises to any repeat count m, but costs 32 passes of work.',
      'Hash map of counts — works for any pattern, but O(n) extra memory.',
    ],
    answer:
      'A hash set or counting map would work in **O(n)** time but needs **O(n)** space, and sorting needs O(n log n). To reach **O(1)** space I use **XOR**.\n\nXOR has three useful properties: `a ^ a = 0`, `a ^ 0 = a`, and it is commutative and associative, so the order does not matter. If I XOR every number, each pair cancels itself to 0 and only the unique number is left. So `result = 0; for x in nums: result ^= x`. Time **O(n)**, space **O(1)**.\n\nFor the "three times except one" version, XOR no longer cancels. Instead I think **per bit position**: for each of the 32 bits, count how many numbers have that bit set. Numbers appearing three times contribute a multiple of 3 to each bit’s count, so `count % 3` equals the unique number’s bit. I rebuild the answer from those bits. That is **O(32 · n)** time and **O(1)** space. In Python I must convert the result back to a negative number if bit 31 is set; in C++ using `int` handles it.\n\nThere is also a compact version using two variables, `ones` and `twos`, acting as a base-3 counter on all bits at once.\n\nTests: `[2,2,1]` gives 1, a single element, and negative values.',
    followUps: [
      'Find the two unique numbers when every other value appears twice.',
      'Count the set bits in an integer with Brian Kernighan’s trick.',
    ],
    mistakes: [
      'Using a hash set and claiming O(1) space.',
      'Forgetting sign handling for the negative unique number in languages with unbounded ints.',
    ],
  },
  {
    id: 'iv-ds-lru-cache-design',
    chapter: 'ds-adv',
    lesson: 'ds-design-structures',
    title: 'Design an LRU cache with O(1) operations',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 25,
    prompt:
      'Design a cache with capacity up to 10^4 supporting `get(key)` and `put(key, value)`, both in O(1) average time. When the cache is full, `put` must evict the least recently used entry. Both `get` and `put` count as a use. Explain the data structures, why each alone is not enough, and how you would make it thread-safe.',
    clarify: [
      'Are keys and values integers or arbitrary objects?',
      'Is it accessed by multiple threads?',
      'Should a put on an existing key refresh its recency?',
    ],
    hints: [
      'A hash map gives O(1) lookup but no order. What structure gives O(1) ordering updates?',
      'Removing a node from the middle of a list in O(1) needs a particular kind of list.',
    ],
    approach: [
      'Requirements: O(1) lookup, O(1) update of recency, O(1) eviction of the oldest.',
      'Hash map alone: lookup yes, but finding the least recent needs a scan, O(n).',
      'Linked list alone: ordering yes, but finding a key needs a scan.',
      'Combine: hash map from key to node in a doubly linked list; head side most recent, tail side least recent.',
      '`get`: look up the node, move it to the head, return value. `put`: update and move to head, or insert at head; if size exceeds capacity remove the tail node and its map entry.',
      'Use dummy head and tail sentinels to simplify edge cases. Thread-safety: a lock (a read also mutates order, so it needs the write lock) or a sharded cache.',
    ],
    tradeoffs: [
      'Hash map plus doubly linked list — exact LRU with O(1) operations, but per-entry pointer overhead and a lock bottleneck.',
      'Approximate LRU (sampling or CLOCK) — cheaper and more concurrent, but evicts less precisely.',
      'Sharded caches with per-shard locks — higher throughput, but global recency is no longer exact.',
    ],
    answer:
      'I need three things in **O(1)**: find an entry, mark it as most recently used, and evict the least recently used. A **hash map** alone finds entries but has no ordering, so finding the oldest costs O(n). A **linked list** alone orders them but finding a key is O(n). Combining them solves both.\n\nStructure: a **doubly linked list** ordered by recency (head is the most recent, tail the least) and a **hash map** from key to its list node. I add **sentinel** head and tail nodes so insertion and removal need no null checks.\n\n- `get(k)`: if absent return -1; otherwise unlink the node, insert it after the head, return its value.\n- `put(k, v)`: if present, update the value and move to the head. Otherwise create a node at the head and add it to the map; if size now exceeds capacity, remove the node before the tail sentinel and delete its key from the map.\n\nEvery step is pointer rewiring plus a map operation, so **O(1)** average; space is **O(capacity)**. The doubly linked part is essential, since unlinking a middle node needs its previous pointer.\n\nFor **thread safety**, note that even `get` mutates order, so a read lock is insufficient. I would use a single mutex for simplicity, or **shard** keys across several independent caches to reduce contention, accepting approximate global LRU.',
    followUps: [
      'How would you add a TTL to each entry?',
      'How would LFU (least frequently used) differ and what is its O(1) design?',
    ],
    mistakes: [
      'Using a singly linked list, making removal from the middle O(n).',
      'Forgetting to delete the evicted key from the hash map, leaking stale entries.',
    ],
  },

  // ───────────── ds-playbook ─────────────
  {
    id: 'iv-ds-unknown-problem-strategy',
    chapter: 'ds-playbook',
    lesson: 'ds-pattern-recognition',
    title: 'You are stuck on an unfamiliar problem. What do you do?',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 12,
    prompt:
      'Ten minutes into a 45-minute coding interview you are given: "Find the length of the longest subarray of 0s and 1s with an equal number of 0s and 1s", n up to 10^5. You have not seen it before and nothing comes to mind immediately. Narrate how you make progress and what you say to the interviewer.',
    clarify: [
      'Is the input only 0s and 1s?',
      'Do we return a length, or the indices of the subarray?',
      'What if there is no balanced subarray?',
    ],
    hints: [
      'Start with a brute force you can state in one sentence.',
      'Replace 0 with -1. What does "equal numbers" become?',
      'A prefix sum plus a hash map solves another subarray-sum problem; can you reuse it?',
    ],
    approach: [
      'Clarify and give a brute force: for every pair (i, j) count zeros and ones, O(n²) or O(n³); n = 10^5 rules it out.',
      'Use the constraint: n = 10^5 means an O(n) or O(n log n) target.',
      'Transform: map 0 to -1 so "equal zeros and ones" becomes "sum equals 0".',
      'Recognise the pattern: subarray with a target sum means prefix sums plus a hash map.',
      'Store the first index where each prefix sum appears (seed `{0: -1}`); when the same prefix reappears at j, the subarray (first+1..j) sums to 0; track the max length.',
      'Time O(n), space O(n). Test: `[0,1]` gives 2, `[0,0,1,0,0,0,1,1]` gives 6, all ones gives 0.',
    ],
    tradeoffs: [
      'Prefix sum map — O(n) time and O(n) space, but needs the 0 to -1 transformation insight.',
      'Brute force — trivially correct and a good fallback to state first, but O(n²) at best.',
    ],
    answer:
      'I would first **think out loud**. I restate the problem and ask a couple of clarifying questions, then offer a brute force: try every start and end, counting zeros and ones. That is **O(n²)** with running counts, which is too slow for n = 10^5, but it gives us a correct baseline and shows I can make progress.\n\nThe constraint tells me I need roughly **O(n)**. So I look for a transformation: if I replace every 0 with **-1**, then "equal zeros and ones" is the same as "the subarray sums to 0". Now the problem is a known pattern: **subarray with a target sum**, solved with **prefix sums and a hash map**.\n\nI keep a running sum and a map from prefix value to the **first index** it appeared, seeded with `{0: -1}`. When the same prefix value appears again at index `j`, the elements between sum to zero, so the length is `j - first[sum]`. I only store the first occurrence because I want the longest. I update the best length as I go.\n\nTime **O(n)**, space **O(n)**.\n\nI would then dry-run `[0,1,0]` (answer 2), a case with no balance (answer 0), and mention that if I got stuck earlier I would say so and try small examples to find the pattern.',
    followUps: [
      'How would you adapt this to the equal number of 0s, 1s and 2s?',
      'What if you needed the number of such subarrays instead of the longest?',
    ],
    mistakes: [
      'Going silent for several minutes instead of voicing a brute force and trying small examples.',
      'Overwriting the stored index on repeat, which finds the shortest instead of the longest subarray.',
    ],
  },
  {
    id: 'iv-ds-estimate-before-coding',
    chapter: 'ds-playbook',
    lesson: 'ds-constraints-to-complexity',
    title: 'Pick the algorithm from the limits before writing code',
    kind: 'conceptual',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'You get "given n points in a plane, n up to 2 x 10^5, find the closest pair", then "given a 1000 x 1000 grid, find the shortest path through open cells", then "given n ≤ 40 numbers, can a subset sum to T?". For each, estimate the operation counts of the naive and the intended solution, and name the technique. Why is the third one tricky even though 2^40 looks huge?',
    clarify: [
      'What is the time limit and what hardware does the judge assume?',
      'Are coordinates integers, and can points coincide?',
      'Are the numbers in the subset-sum problem large, making DP over sums impossible?',
    ],
    hints: [
      'Budget roughly 10^8 to 10^9 simple operations per second.',
      'For n = 40, think about splitting the set in two halves.',
    ],
    approach: [
      'Closest pair: naive all pairs is n²/2 = 2 x 10^10, too slow. Intended: sort by x and use divide and conquer or a sweep line with a sorted set, O(n log n) ≈ 3.5 x 10^6.',
      'Grid shortest path: 10^6 cells with unit cost, so BFS is O(V + E) ≈ 4 x 10^6; Dijkstra would be unnecessary unless weights differ.',
      'Subset sum n = 40: brute force 2^40 ≈ 10^12, too slow.',
      'Meet in the middle: enumerate subsets of each half (2^20 ≈ 10^6 each), sort one list, and for each sum in the other look up T - s by binary search or hash: about 2 x 10^6 x 20 operations.',
      'DP over sums needs T small; with large values it is not viable.',
      'The habit: state naive count, compare with budget, then choose the pattern whose complexity fits.',
    ],
    tradeoffs: [
      'Meet in the middle — turns 2^n into 2^(n/2) time, but needs O(2^(n/2)) memory.',
      'Sweep line with a balanced tree — O(n log n) and exact, but fiddly to implement correctly in an interview.',
      'Pseudo-polynomial DP — simple, but only when the target sum is small.',
    ],
    answer:
      'I convert each constraint into an operation count and compare with a budget of about **10^8 to 10^9** simple operations per second.\n\n**Closest pair, n = 2 x 10^5**: the naive all-pairs check is n²/2 ≈ **2 x 10^10**, too slow. The intended solution is **divide and conquer** (or a sweep line with a sorted structure) at **O(n log n)**, roughly 2 x 10^5 x 18 = 3.6 x 10^6 steps.\n\n**Grid of 10^6 cells**: with unit moves, a **BFS** visits each cell once and checks four neighbours, about 4 x 10^6 operations. Dijkstra is only needed with weighted cells.\n\n**Subset sum, n ≤ 40**: brute force is 2^40 ≈ **10^12**, too slow, and the usual DP over sums fails if T is huge. The trick is **meet in the middle**: split into two halves of 20, generate all 2^20 ≈ 10^6 subset sums of each, sort one list, and for each sum `s` in the other check whether `T - s` exists via binary search or a hash set. That is about 2 x 10^6 x 20 ≈ 4 x 10^7 operations, with O(2^20) memory.\n\nThe lesson: constraints are hints. Odd numbers like 40 or 20 point to exponential or meet-in-the-middle; 10^5 to 10^6 points to O(n log n); 10^9 points to logarithmic.',
    followUps: [
      'How would you extend meet in the middle to count the number of subsets that hit T?',
      'When is Dijkstra needed instead of BFS on a grid?',
    ],
    mistakes: [
      'Dismissing 2^40 entirely instead of recognising the n/2 split.',
      'Choosing Dijkstra for an unweighted grid and paying an unnecessary log factor.',
    ],
  },
];

export default scenarios;
