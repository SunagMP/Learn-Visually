import type { Chapter, Lesson } from '../types';

/** Python + C++ snippet pair, rendered as tabs. */
const code = (py: string[], cpp: string[]) =>
  '```python\n' + py.join('\n') + '\n```\n```cpp\n' + cpp.join('\n') + '\n```';

/* ───────────────────────── Lesson: Trees & binary search trees ───────────────────────── */
const treesBst: Lesson = {
  id: 'ds-trees-bst',
  title: 'Trees & Binary Search Trees',
  minutes: 14,
  level: 'Beginner',
  summary: 'A tree stores data in parent–child levels, and a binary search tree keeps it sorted so every lookup only walks one path down.',
  bigIdea: 'A binary search tree is like a “guess the number” game: every question (smaller or bigger?) throws away half of what is left.',
  learn: [
    'Tree words: root, child, leaf, edge, depth and height',
    'What a binary tree is and how to code a node',
    'The BST rule: smaller on the left, bigger on the right',
    'How search and insert walk one path in O(h) time',
    'Why skewed trees are slow and balanced trees stay O(log n)',
  ],
  visual: { type: 'custom', widget: 'TreeViz' },
  steps: [
    {
      label: 'The need',
      tag: 'problem',
      title: 'A sorted list that keeps changing',
      body:
        'Imagine a phone book that gets new names all day. A sorted list lets you search fast by jumping to the middle. But adding a name means shifting every name after it. That is slow. We want fast search **and** fast adding. A **tree** gives us both.',
      analogy: 'It’s like a guessing game: “Is it smaller or bigger than 50?” Each answer throws half the options away, and you never have to rewrite the whole list.',
      deeper:
        'A sorted array gives O(log n) binary search but O(n) insert/delete (elements must shift). A linked list gives O(1) insert once you are at the spot, but O(n) search because you cannot jump to the middle.\n\nA **binary search tree** (BST) combines both: search, insert and delete are all O(h), where h is the tree’s height. If the tree stays balanced, h ≈ log₂ n, so 1,000,000 keys need only about 20 comparisons per operation.',
      callout: { kind: 'key', text: 'Sorted array: fast search, slow insert. Linked list: fast insert, slow search. Balanced BST: both in O(log n).' },
      scene: { mode: 'bst-insert' },
    },
    {
      label: 'Tree words',
      tag: 'concept',
      title: 'Root, children and leaves',
      body:
        'A tree is made of **nodes** (boxes holding a value) joined by **edges** (lines). The top node is the **root**. A node below another is its **child**; the one above is its **parent**. A node with no children is a **leaf**. Every node except the root has exactly one parent.',
      analogy: 'Think of a family tree drawn upside down: the great-grandparent sits at the top, and the youngest children with no kids of their own are the leaves.',
      deeper:
        'Formally, a tree is a connected graph with no cycles: n nodes and exactly n − 1 edges, with exactly one path between any two nodes.\n\n- **Root**: the only node with no parent (here 50).\n- **Leaf**: a node with no children (20, 40, 60, 80).\n- **Internal node**: any non-leaf (50, 30, 70).\n- **Subtree**: a node plus all its descendants.\n- **Siblings**: nodes with the same parent (30 and 70).\n\nLevel-order (top to bottom, left to right) here is 50, 30, 70, 20, 40, 60, 80.',
      scene: { mode: 'level-order' },
    },
    {
      label: 'Depth & height',
      tag: 'concept',
      title: 'How deep, how tall',
      body:
        'The **depth** of a node is how many edges you walk down from the root to reach it. The root has depth 0. The **height** of the tree is the depth of its deepest leaf. A **binary tree** is a tree where every node has at most two children, a left one and a right one.',
      analogy: 'Depth is like which floor of a building you are on, counting the top floor as 0 and going down. Height is how many floors the building has below the top.',
      deeper:
        'Our tree has height 2: the leaves 20, 40, 60, 80 sit at depth 2. (Some books count nodes instead of edges and would say 3, so state your convention in interviews.)\n\nA binary tree of height h holds at most 2^(h+1) − 1 nodes, so n nodes need height at least ⌊log₂ n⌋.\n\n' +
        code(
          [
            'class TreeNode:',
            '    def __init__(self, val: int):',
            '        self.val = val',
            '        self.left: "TreeNode | None" = None',
            '        self.right: "TreeNode | None" = None',
            '',
            'def height(root: "TreeNode | None") -> int:',
            '    if root is None:',
            '        return -1  # empty tree; a single node has height 0',
            '    return 1 + max(height(root.left), height(root.right))',
          ],
          [
            'struct TreeNode {',
            '    int val;',
            '    TreeNode* left = nullptr;',
            '    TreeNode* right = nullptr;',
            '    explicit TreeNode(int v) : val(v) {}',
            '};',
            '',
            'int height(TreeNode* root) {',
            '    if (!root) return -1;  // empty tree',
            '    return 1 + std::max(height(root->left), height(root->right));',
            '}',
          ],
        ),
      callout: { kind: 'tip', text: 'Most tree interview questions are solved by asking: “What do I need from my left child and my right child?” and then recursing.' },
      scene: { mode: 'preorder' },
    },
    {
      label: 'BST rule',
      tag: 'concept',
      title: 'Smaller left, bigger right',
      body:
        'A **binary search tree** (BST) adds one rule. Everything in a node’s **left** side is smaller than it. Everything in its **right** side is bigger. This rule holds at every node, not just the root. A nice bonus: visiting left side, then the node, then the right side gives the values in sorted order.',
      analogy: 'It’s like a library where every shelf sign says “earlier letters to the left, later letters to the right”, and every smaller shelf inside follows the same sign.',
      deeper:
        'The BST invariant: for every node x, all keys in x.left < x.val < all keys in x.right. It is about whole **subtrees**, not only direct children: in our tree, 40 sits in 50’s left subtree, so it must be < 50.\n\nIn-order traversal (left, node, right) of a BST yields keys in sorted order: 20, 30, 40, 50, 60, 70, 80.\n\n' +
        code(
          [
            'def inorder(root: "TreeNode | None", out: list[int]) -> None:',
            '    if root:',
            '        inorder(root.left, out)',
            '        out.append(root.val)',
            '        inorder(root.right, out)',
          ],
          [
            'void inorder(TreeNode* root, std::vector<int>& out) {',
            '    if (!root) return;',
            '    inorder(root->left, out);',
            '    out.push_back(root->val);',
            '    inorder(root->right, out);',
            '}',
          ],
        ),
      callout: { kind: 'warn', text: 'Checking only “left child < node < right child” is not enough. The rule applies to the whole left and right subtrees.' },
      scene: { mode: 'inorder' },
    },
    {
      label: 'Search',
      tag: 'technique',
      title: 'Searching walks one path',
      body:
        'To find 60, start at the root, 50. Is 60 smaller or bigger? Bigger, so go right to 70. Is 60 smaller than 70? Yes, so go left. Found 60! We looked at only three nodes. Each step goes one level down, so the work equals the tree’s height.',
      analogy: 'It’s like the guessing game again: “bigger than 50?” yes, “bigger than 70?” no, “is it 60?” yes. Three questions, done.',
      deeper:
        'Search compares the target with the current node and moves to exactly one child, so it visits at most h + 1 nodes: **O(h)** time, O(1) extra space for the iterative version. The recursive version is just as short but uses O(h) call-stack space, which matters on a skewed tree. Return the node itself (not just True) so callers can read or update its data.\n\n' +
        code(
          [
            'def search(root: "TreeNode | None", target: int) -> "TreeNode | None":',
            '    node = root',
            '    while node and node.val != target:',
            '        node = node.left if target < node.val else node.right',
            '    return node  # None if not found',
          ],
          [
            'TreeNode* search(TreeNode* root, int target) {',
            '    TreeNode* node = root;',
            '    while (node && node->val != target)',
            '        node = target < node->val ? node->left : node->right;',
            '    return node;  // nullptr if not found',
            '}',
          ],
        ),
      scene: { mode: 'bst-search', target: 60 },
    },
    {
      label: 'Not found',
      tag: 'example',
      title: 'When the value is missing',
      body:
        'Now look for 45. Bigger than 50? No, go left to 30. Bigger than 30? Yes, go right to 40. Bigger than 40? Yes, go right. But there is nothing there! An empty spot means 45 is not in the tree. We still only checked three nodes.',
      analogy: 'It’s like following the signs in the library to the exact spot where the book would be, and finding an empty gap on the shelf. You know for sure it isn’t anywhere else.',
      deeper:
        'An unsuccessful search ends at a null child, which is exactly the position where the key **would** be inserted. That is why insert is “search, then attach a new leaf at the null spot”.\n\nThe path here is 50 → 30 → 40 → null. Also useful: the last node on the path that you turned left at is the **successor** candidate (50, the smallest key > 45), and the last node you turned right at is the **predecessor** candidate (40, the largest key < 45). This is how floor/ceiling queries work on a BST.',
      scene: { mode: 'bst-search', target: 45 },
    },
    {
      label: 'Insert',
      tag: 'technique',
      title: 'Insert = search, then attach a leaf',
      body:
        'To add 65, we search for it. 65 is bigger than 50, go right. Smaller than 70, go left. Bigger than 60, go right. The spot is empty, so 65 becomes a new **leaf** there. Nothing else moves. That is why adding to a tree is fast.',
      analogy: 'It’s like finding the empty gap on the library shelf where the new book belongs and simply sliding it in, without moving any other book.',
      deeper:
        'Insert walks the same path as search and hangs a new node at the null child: **O(h)** time. The recursive version uses O(h) stack space.\n\n' +
        code(
          [
            'def insert(root: "TreeNode | None", val: int) -> TreeNode:',
            '    if root is None:',
            '        return TreeNode(val)',
            '    if val < root.val:',
            '        root.left = insert(root.left, val)',
            '    else:',
            '        root.right = insert(root.right, val)',
            '    return root',
          ],
          [
            'TreeNode* insert(TreeNode* root, int val) {',
            '    if (!root) return new TreeNode(val);',
            '    if (val < root->val) root->left = insert(root->left, val);',
            '    else root->right = insert(root->right, val);',
            '    return root;',
            '}',
          ],
        ) +
        '\n\n**Delete** has three cases: a leaf (just remove it), one child (link the child up), two children (copy the in-order successor’s value, then delete the successor).',
      scene: { mode: 'bst-insert', values: [50, 30, 70, 20, 40, 60, 80, 65] },
    },
    {
      label: 'Skewed',
      tag: 'tradeoff',
      title: 'The bad case: a stick, not a bush',
      body:
        'What if the numbers arrive already sorted: 10, 20, 30, 40, 50? Each new one is bigger, so it always goes right. The “tree” turns into a long line. Its height equals the number of nodes, and searching becomes as slow as checking a list one by one.',
      analogy: 'It’s like a guessing game where your friend only ever answers “bigger”. You end up guessing every number in order, one at a time.',
      deeper:
        'A plain BST’s shape depends on insertion order. Sorted input creates a **skewed** (degenerate) tree with h = n − 1, so every operation degrades to **O(n)**. Here the five keys give a chain of height 4.\n\n**Self-balancing BSTs** fix this by rotating nodes after inserts/deletes to keep h = O(log n):\n\n- **AVL trees** keep left/right subtree heights within 1 of each other (stricter, faster lookups).\n- **Red-black trees** colour nodes and allow a little imbalance (fewer rotations, used by most standard libraries).\n\nYou are almost never asked to code one; know that they exist and what they guarantee.',
      callout: { kind: 'warn', text: 'Always say “O(h)” for a plain BST, then add: O(log n) if balanced, O(n) in the worst case.' },
      scene: { mode: 'bst-insert', values: [10, 20, 30, 40, 50] },
    },
    {
      label: 'Libraries',
      tag: 'tradeoff',
      title: 'Balanced trees you already have',
      body:
        'You rarely build a balanced tree yourself. C++ gives you `std::map` and `std::set`, which stay balanced on their own. Python has no built-in one, but the `sortedcontainers` package gives `SortedList`. Use them when you need items kept **in order**, like “the smallest price above 100”.',
      analogy: 'It’s like buying a self-tidying bookshelf: you just drop books in, and it keeps them sorted and easy to find for you.',
      deeper:
        '`std::map` / `std::set` are red-black trees: insert, erase, find and `lower_bound` are O(log n), and iteration is in sorted order. A hash map (`unordered_map`, `dict`) is O(1) average but has **no order**, so it cannot answer floor/ceiling, range or “k-th smallest” queries.\n\n' +
        code(
          [
            'from sortedcontainers import SortedList  # pip package, often allowed',
            'prices = SortedList([120, 80, 150])',
            'prices.add(100)                 # O(log n)',
            'i = prices.bisect_left(101)     # first index with value >= 101',
            'print(prices[i])                # 120',
          ],
          [
            'std::set<int> prices{120, 80, 150};',
            'prices.insert(100);                // O(log n)',
            'auto it = prices.lower_bound(101); // first value >= 101',
            'std::cout << *it << "\\n";          // 120',
          ],
        ),
      scene: { mode: 'bst-search', target: 80 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Trees & BSTs in one look',
      body:
        '- A tree has a root, children, leaves; depth counts edges down from the root.\n- A BST keeps smaller values left and bigger values right, at every node.\n- In-order traversal of a BST gives sorted values.\n- Search, insert and delete cost O(h): O(log n) balanced, O(n) skewed.\n- Use `std::map`/`std::set` or `SortedList` for ordered data.',
      deeper:
        'Costs, written as balanced BST / skewed BST / sorted array / hash map:\n\n- search: O(log n) / O(n) / O(log n) / O(1) average\n- insert or delete: O(log n) / O(n) / O(n) / O(1) average\n- min, max, floor, ceiling and sorted iteration: easy for a BST or sorted array, not possible quickly with a hash map\n\nSpace is O(n) for the nodes, plus O(h) recursion stack for recursive operations.',
      scene: { mode: 'inorder' },
    },
  ],
  devNotes: [
    'Clarify the height convention (edges vs nodes) and say “O(h), which is O(log n) if balanced” out loud.',
    'Test edge cases: empty tree (`None`/`nullptr`), a single node, a fully skewed tree, and duplicate keys (decide: reject, count, or send right).',
    'Recursive tree code uses O(h) stack; on a skewed tree of 10⁵ nodes Python hits its recursion limit (default 1000), so prefer iterative search/insert or raise the limit.',
    'In C++, `std::set`/`std::map` give `lower_bound`/`upper_bound` in O(log n); in Python use `bisect` on a sorted list (O(n) insert) or `sortedcontainers.SortedList`.',
  ],
  interview: [
    {
      q: 'Validate Binary Search Tree: given a binary tree, decide whether it is a valid BST.',
      a:
        'Pass down an allowed range (lo, hi). Each node must satisfy lo < val < hi; the left child gets (lo, val) and the right child gets (val, hi). Checking only direct children is the classic bug. O(n) time, O(h) space.\n\n' +
        code(
          [
            'def is_valid_bst(root, lo=float("-inf"), hi=float("inf")) -> bool:',
            '    if root is None:',
            '        return True',
            '    if not (lo < root.val < hi):',
            '        return False',
            '    return (is_valid_bst(root.left, lo, root.val) and',
            '            is_valid_bst(root.right, root.val, hi))',
          ],
          [
            'bool valid(TreeNode* n, long long lo, long long hi) {',
            '    if (!n) return true;',
            '    if (n->val <= lo || n->val >= hi) return false;',
            '    return valid(n->left, lo, n->val) && valid(n->right, n->val, hi);',
            '}',
            '// call: valid(root, LLONG_MIN, LLONG_MAX)',
          ],
        ),
    },
    {
      q: 'Kth Smallest Element in a BST.',
      a: 'In-order traversal visits keys in sorted order, so stop at the k-th visited node. Do it iteratively with an explicit stack: push all left children, pop, decrement k, then move to the right child. Time O(h + k), space O(h). Follow-up (frequent inserts): store each node’s subtree size so you can pick left/right in O(h) without traversing.',
    },
    {
      q: 'Lowest Common Ancestor of two nodes p and q in a BST.',
      a: 'Use the ordering. Start at the root: if both p and q are smaller, go left; if both are bigger, go right; otherwise the current node is where their paths split, so it is the LCA (this also covers one of them being the current node). O(h) time, O(1) space iteratively. For a general binary tree (no ordering) you need the recursive “found in left/right” approach, O(n).',
    },
    {
      q: 'When would you use a balanced BST instead of a hash map?',
      a: 'When you need **order**: sorted iteration, min/max, floor/ceiling (“largest key ≤ x”), range queries, or a sliding window that needs its median or max. A hash map gives O(1) average lookups but no ordering and can degrade with bad hashes; a balanced BST guarantees O(log n) worst case. Examples: `std::map` for an event calendar, `SortedList` for “Contains Duplicate III”.',
    },
  ],
  pitfalls: [
    'Validating a BST by comparing a node only with its direct children; a deep grandchild can still break the rule.',
    'Assuming every BST is O(log n). A plain BST built from sorted input is a linked list with O(n) operations.',
    'Forgetting to return/assign the (possibly new) root in recursive insert/delete, so new nodes never get attached.',
    'Ignoring duplicates: decide up front whether equal keys go left, go right, or are counted in the node.',
  ],
};

/* ───────────────────────── Lesson: Heaps & priority queues ───────────────────────── */
const heaps: Lesson = {
  id: 'ds-heaps',
  title: 'Heaps & Priority Queues',
  minutes: 14,
  level: 'Intermediate',
  summary: 'A heap always keeps the smallest (or biggest) item on top, so you can grab it instantly and add or remove items in O(log n).',
  bigIdea: 'A heap is like a hospital waiting room: whoever is most urgent is always seen next, no matter when they arrived.',
  learn: [
    'The heap rule: every parent is smaller than its children (min-heap)',
    'Why a heap fits in a plain array, with children at 2i+1 and 2i+2',
    'Push with sift-up and pop with sift-down, both O(log n)',
    'Why building a heap from a list is only O(n)',
    'Using `heapq` in Python and `std::priority_queue` in C++',
  ],
  visual: { type: 'custom', widget: 'TreeViz' },
  steps: [
    {
      label: 'The need',
      tag: 'problem',
      title: 'Always serve the most urgent first',
      body:
        'A hospital gets patients all day. The doctor must always see the **most urgent** one next. Sorting the whole list after every new patient is slow. A plain list makes finding the most urgent slow too. We need a structure that keeps the top item ready and handles new arrivals quickly.',
      analogy: 'Think of a waiting room where a nurse keeps the most serious patient right by the door. When someone new arrives, the nurse only shuffles a few chairs, not the whole room.',
      deeper:
        'This is the **priority queue** abstract data type: `push(item)`, `pop()` the min (or max), and `peek()`. Options:\n\n- unsorted list: push O(1), pop O(n)\n- sorted list: push O(n), pop O(1)\n- **binary heap**: push O(log n), pop O(log n), peek O(1)\n\nThe heap wins whenever pushes and pops are mixed, which is almost every real use (schedulers, Dijkstra, top-K, merging sorted streams).',
      callout: { kind: 'key', text: 'Priority queue is the idea (what it does). Heap is the usual way to build it (how it works).' },
      scene: { mode: 'heap-push', values: [5, 3, 8] },
    },
    {
      label: 'Heap rule',
      tag: 'concept',
      title: 'Parents are never bigger than children',
      body:
        'A **min-heap** is a binary tree with two rules. First, every parent is smaller than or equal to its children, so the smallest value is always at the top. Second, the tree is filled level by level, left to right, with no gaps. It is not fully sorted. Brothers and sisters can be in any order.',
      analogy: 'It’s like a company chart where every boss is more senior than the people under them, but two people on the same level can be in any order.',
      deeper:
        'Two invariants:\n\n- **Heap order**: parent ≤ child (min-heap) or parent ≥ child (max-heap).\n- **Shape**: a **complete** binary tree; every level is full except possibly the last, which fills from the left.\n\nThe shape rule guarantees height ⌊log₂ n⌋, so every root-to-leaf path is short. The order rule is weaker than a BST’s: here 3 and 8 are siblings, and 5 and 4 under 3 are not sorted between themselves. That weakness is what makes heaps cheap to maintain.',
      scene: { mode: 'heap-push', values: [1, 3, 8, 5, 4] },
    },
    {
      label: 'Array view',
      tag: 'concept',
      title: 'A tree hiding in an array',
      body:
        'Because the tree has no gaps, we can store it in a simple list, level by level. The root sits at position 0. For any position i, its children are at `2i+1` and `2i+2`, and its parent is at `(i-1)/2` rounded down. No arrows or pointers are needed.',
      analogy: 'It’s like seats in a theatre numbered row by row: if you know your seat number, a simple rule tells you exactly which two seats are “behind” you.',
      deeper:
        'For the array `[1, 3, 8, 5, 4, 9, 10]`:\n\n- index 0 (1) has children at 1 and 2 (3 and 8)\n- index 1 (3) has children at 3 and 4 (5 and 4)\n- index 2 (8) has children at 5 and 6 (9 and 10)\n- parent of index 4 is (4 − 1) // 2 = 1\n\nThis layout is cache-friendly and needs no pointer memory.\n\n' +
        code(
          [
            'def left(i: int) -> int: return 2 * i + 1',
            'def right(i: int) -> int: return 2 * i + 2',
            'def parent(i: int) -> int: return (i - 1) // 2',
          ],
          [
            'int left(int i)   { return 2 * i + 1; }',
            'int right(int i)  { return 2 * i + 2; }',
            'int parent(int i) { return (i - 1) / 2; }',
          ],
        ),
      scene: { mode: 'heap-push', values: [1, 3, 8, 5, 4, 9, 10] },
    },
    {
      label: 'Push',
      tag: 'technique',
      title: 'Push: add at the end, bubble up',
      body:
        'To add a value, put it in the next free spot at the bottom. Then compare it with its parent. If it is smaller, swap them. Keep doing this until the parent is smaller or you reach the top. This is called **sift-up**. Pushing 5, 3, 8, 1, 4 gives the array 1, 3, 8, 5, 4.',
      analogy: 'It’s like a new patient taking the last chair, then swapping forward with whoever is less urgent, one chair at a time, until they are behind someone more urgent.',
      deeper:
        'Sift-up moves at most one level per swap, so push is **O(log n)**. Pushing 1 into `[3, 5, 8]`: it lands at index 3, swaps with 5 (index 1), then with 3 (index 0). Only the path from the new leaf to the root is touched; siblings are never compared, because the heap rule already held for them before the push.\n\n' +
        code(
          [
            'def push(heap: list[int], x: int) -> None:',
            '    heap.append(x)',
            '    i = len(heap) - 1',
            '    while i > 0 and heap[(i - 1) // 2] > heap[i]:',
            '        p = (i - 1) // 2',
            '        heap[i], heap[p] = heap[p], heap[i]',
            '        i = p',
          ],
          [
            'void push(std::vector<int>& h, int x) {',
            '    h.push_back(x);',
            '    int i = (int)h.size() - 1;',
            '    while (i > 0 && h[(i - 1) / 2] > h[i]) {',
            '        std::swap(h[i], h[(i - 1) / 2]);',
            '        i = (i - 1) / 2;',
            '    }',
            '}',
          ],
        ),
      scene: { mode: 'heap-push' },
    },
    {
      label: 'Pop',
      tag: 'technique',
      title: 'Pop: take the top, sink the last one',
      body:
        'The smallest value is at the top, so we take it. To fill the hole, move the **last** value up to the top. It is probably too big there, so swap it with its **smaller** child. Repeat until both children are bigger. This is **sift-down**. Popping from 1, 3, 8, 5, 4 returns 1 and leaves 3, 4, 8, 5.',
      analogy: 'It’s like the top patient going into the doctor’s room. The patient from the last chair moves to the front, then swaps back past anyone more urgent until the order is right again.',
      deeper:
        'Always swap with the **smaller** child; swapping with the larger one would put a bigger value above a smaller one. Pop is **O(log n)**; peek is O(1) (`heap[0]`). Moving the last element to the root keeps the tree complete (no gap), and sift-down then repairs the order along one root-to-leaf path.\n\n' +
        code(
          [
            'def pop(heap: list[int]) -> int:',
            '    top, last = heap[0], heap.pop()',
            '    if heap:',
            '        heap[0] = last',
            '        i, n = 0, len(heap)',
            '        while True:',
            '            s, l, r = i, 2 * i + 1, 2 * i + 2',
            '            if l < n and heap[l] < heap[s]: s = l',
            '            if r < n and heap[r] < heap[s]: s = r',
            '            if s == i: break',
            '            heap[i], heap[s] = heap[s], heap[i]',
            '            i = s',
            '    return top',
          ],
          [
            'int pop(std::vector<int>& h) {',
            '    int top = h[0];',
            '    h[0] = h.back(); h.pop_back();',
            '    int i = 0, n = (int)h.size();',
            '    while (true) {',
            '        int s = i, l = 2 * i + 1, r = 2 * i + 2;',
            '        if (l < n && h[l] < h[s]) s = l;',
            '        if (r < n && h[r] < h[s]) s = r;',
            '        if (s == i) break;',
            '        std::swap(h[i], h[s]);',
            '        i = s;',
            '    }',
            '    return top;',
            '}',
          ],
        ),
      callout: { kind: 'warn', text: 'A heap only promises the top is smallest. Printing the array does not give sorted order; you must pop repeatedly.' },
      scene: { mode: 'heap-pop' },
    },
    {
      label: 'Heapify',
      tag: 'tradeoff',
      title: 'Building a heap in O(n)',
      body:
        'If you already have a full list, you can push items one by one. That costs O(n log n). There is a faster trick called **heapify**. Start from the last parent and sift-down each node, moving backward to the root. Most nodes are near the bottom and barely move, so the total is only O(n).',
      analogy: 'It’s like tidying a pyramid of boxes from the bottom rows up: the many small bottom groups are fixed in a moment, and only a few boxes near the top travel far.',
      deeper:
        'Pushing 9, 7, 5, 3, 1 one at a time (shown) does a sift-up per item, O(n log n) total, ending as `[1, 3, 7, 9, 5]`.\n\n**Bottom-up heapify** sifts down indices n//2 − 1 down to 0. About n/2 nodes are leaves (0 work), n/4 move at most 1 level, n/8 at most 2… The sum n·Σ k/2^(k+1) converges to O(n).\n\n' +
        code(
          [
            'import heapq',
            'nums = [9, 7, 5, 3, 1]',
            'heapq.heapify(nums)   # in place, O(n)',
            'print(nums[0])        # 1',
          ],
          [
            'std::vector<int> nums{9, 7, 5, 3, 1};',
            '// O(n) build; greater<> makes it a min-heap',
            'std::priority_queue<int, std::vector<int>, std::greater<int>>',
            '    pq(std::greater<int>(), nums);',
            'std::cout << pq.top();  // 1',
          ],
        ),
      scene: { mode: 'heap-push', values: [9, 7, 5, 3, 1] },
    },
    {
      label: 'heapq',
      tag: 'example',
      title: 'Python: heapq is a min-heap',
      body:
        'Python’s `heapq` module works on a normal list. `heappush` adds, `heappop` removes the smallest, and `heap[0]` peeks. It is **only** a min-heap. Need the biggest first? Push the **negative** of each number, and flip the sign back when you pop. You can also push tuples like (priority, task).',
      analogy: 'It’s like a waiting room that only knows how to call the smallest ticket number. To call the biggest first, hand out tickets with minus signs.',
      deeper:
        'All functions take a plain list: `heappush` and `heappop` are O(log n), `heapify` is O(n), and `nlargest`/`nsmallest` are O(n log k). Tuples compare element by element, so `(priority, counter, item)` gives a stable tie-break and avoids comparing items that are not comparable.\n\n' +
        code(
          [
            'import heapq',
            'h: list[int] = []',
            'for x in [5, 1, 8]:',
            '    heapq.heappush(h, -x)    # max-heap via negation',
            'print(-heapq.heappop(h))     # 8',
            'print(-h[0])                 # 5 (peek)',
            'tasks = [(2, "write"), (1, "test")]',
            'heapq.heapify(tasks)',
            'print(heapq.heappop(tasks))  # (1, \'test\')',
            'print(heapq.nlargest(2, [4, 9, 1, 7]))  # [9, 7]',
          ],
          [
            '// C++ shown in the next step: priority_queue is a MAX-heap by default',
            'std::priority_queue<int> pq;',
            'for (int x : {5, 1, 8}) pq.push(x);',
            'std::cout << pq.top();  // 8',
            'pq.pop();',
            'std::cout << pq.top();  // 5',
          ],
        ),
      scene: { mode: 'heap-pop', values: [1, 3, 7, 9, 5] },
    },
    {
      label: 'C++ pq',
      tag: 'example',
      title: 'C++: priority_queue is a max-heap',
      body:
        'C++ gives `std::priority_queue`. Watch out: it is the **opposite** of Python. By default the **biggest** value is on top. To get a min-heap, add `std::greater<int>` in the angle brackets. Its methods are `push`, `top` to peek and `pop`, which removes the top but returns nothing.',
      analogy: 'It’s like two waiting rooms in different countries: one calls the smallest ticket first, the other the biggest. Always check which country you are in.',
      deeper:
        '`pop()` returns void, so read `top()` first. For custom ordering pass a comparator; note that it means “a has **lower** priority than b”, which is why `std::greater` gives a min-heap. Costs match Python: push and pop O(log n), top O(1), and the range constructor builds in O(n).\n\n' +
        code(
          [
            'import heapq  # Python equivalent of a pair min-heap',
            'pq = [(3, "c"), (1, "a")]',
            'heapq.heapify(pq)',
            'dist, node = heapq.heappop(pq)  # (1, "a")',
          ],
          [
            '#include <queue>',
            'std::priority_queue<int, std::vector<int>, std::greater<int>> minH;',
            'minH.push(4); minH.push(1); minH.push(7);',
            'int smallest = minH.top();   // 1',
            'minH.pop();                  // returns void',
            '// pairs compare by first, then second: great for (dist, node)',
            'using P = std::pair<int, int>;',
            'std::priority_queue<P, std::vector<P>, std::greater<P>> pq;',
          ],
        ),
      callout: { kind: 'tip', text: 'Python `heapq`: min-heap. C++ `priority_queue`: max-heap. Mixing these up is one of the most common interview slips.' },
      scene: { mode: 'heap-push', values: [4, 1, 7] },
    },
    {
      label: 'When',
      tag: 'tradeoff',
      title: 'When to reach for a heap',
      body:
        'Use a heap when the problem keeps asking for “the smallest so far” or “the biggest so far” while new items arrive. Clue words: **top K**, **K-th largest**, **closest K**, **merge K sorted lists**, **schedule the next task**, and **shortest path with weights**. If you need everything in order once, just sort instead.',
      analogy: 'It’s like a waiting room that never closes: people keep arriving, and you only ever need to know who is next, not the full order of everyone.',
      deeper:
        '**Top K largest** in a stream: keep a **min-heap of size k**; push each item and pop when size > k. The root is the k-th largest. O(n log k) time, O(k) space, better than sorting (O(n log n)) when k ≪ n.\n\n' +
        code(
          [
            'import heapq',
            'def kth_largest(nums: list[int], k: int) -> int:',
            '    h: list[int] = []',
            '    for x in nums:',
            '        heapq.heappush(h, x)',
            '        if len(h) > k:',
            '            heapq.heappop(h)  # drop the smallest',
            '    return h[0]',
          ],
          [
            'int kthLargest(std::vector<int>& nums, int k) {',
            '    std::priority_queue<int, std::vector<int>, std::greater<int>> h;',
            '    for (int x : nums) {',
            '        h.push(x);',
            '        if ((int)h.size() > k) h.pop();',
            '    }',
            '    return h.top();',
            '}',
          ],
        ),
      scene: { mode: 'heap-pop', values: [2, 4, 3, 9, 6] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Heaps in one look',
      body:
        '- A min-heap keeps every parent ≤ its children, so the smallest is on top.\n- It lives in an array: children at `2i+1`, `2i+2`, parent at `(i-1)//2`.\n- Push sifts up and pop sifts down: both O(log n); peek is O(1).\n- Heapify builds a heap in O(n).\n- Python `heapq` is a min-heap; C++ `priority_queue` is a max-heap.',
      deeper:
        'Costs: peek O(1), push O(log n), pop O(log n), heapify O(n), search for an arbitrary value O(n), space O(n).\n\nHeap sort = heapify + n pops = O(n log n), in place, not stable. Patterns built on heaps: top-K (size-k heap), two heaps for a running median, k-way merge, Dijkstra / Prim, and greedy scheduling (meeting rooms, task scheduler).',
      scene: { mode: 'heap-push' },
    },
  ],
  devNotes: [
    'State which heap you use: “a min-heap of size k, so O(n log k)”. Interviewers love hearing why k, not n.',
    'Python `heapq` has no max-heap and no decrease-key: negate values, and for Dijkstra push duplicates and skip stale entries when popped.',
    'In C++, `pop()` returns void and `priority_queue` is a max-heap; for a min-heap write `std::priority_queue<int, std::vector<int>, std::greater<int>>`.',
    'Push tuples `(priority, counter, item)` in Python so ties never fall through to comparing unorderable items like dicts or nodes.',
    'Use `heapq.nlargest(k, it)` / `nsmallest` for one-off top-K; `heapq.merge(*sorted_lists)` for a lazy k-way merge.',
  ],
  interview: [
    {
      q: 'Kth Largest Element in an Array: why a size-k min-heap rather than a max-heap?',
      a: 'A min-heap of size k keeps the k largest seen so far, with the smallest of them, the k-th largest, at the root. Each new item costs O(log k), total O(n log k) time and O(k) space, and it works on a stream. A max-heap of all n items also works (heapify O(n) + k pops O(k log n)) but uses O(n) memory. Quickselect gives O(n) average, O(n²) worst case.',
    },
    {
      q: 'Merge k Sorted Lists.',
      a:
        'Push the head of each list into a min-heap keyed by value. Pop the smallest, append it to the result and push that node’s next. The heap never holds more than k items, so the time is O(N log k) for N total nodes and space O(k).\n\n' +
        code(
          [
            'import heapq',
            'def merge_k(lists: list[list[int]]) -> list[int]:',
            '    h = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]',
            '    heapq.heapify(h)',
            '    out = []',
            '    while h:',
            '        val, i, j = heapq.heappop(h)',
            '        out.append(val)',
            '        if j + 1 < len(lists[i]):',
            '            heapq.heappush(h, (lists[i][j + 1], i, j + 1))',
            '    return out',
          ],
          [
            'std::vector<int> mergeK(std::vector<std::vector<int>>& lists) {',
            '    using T = std::tuple<int, int, int>;  // value, list, index',
            '    std::priority_queue<T, std::vector<T>, std::greater<T>> h;',
            '    for (int i = 0; i < (int)lists.size(); ++i)',
            '        if (!lists[i].empty()) h.emplace(lists[i][0], i, 0);',
            '    std::vector<int> out;',
            '    while (!h.empty()) {',
            '        auto [v, i, j] = h.top(); h.pop();',
            '        out.push_back(v);',
            '        if (j + 1 < (int)lists[i].size()) h.emplace(lists[i][j + 1], i, j + 1);',
            '    }',
            '    return out;',
            '}',
          ],
        ),
    },
    {
      q: 'Find Median from Data Stream.',
      a: 'Keep two heaps: a max-heap `low` for the smaller half and a min-heap `high` for the larger half, with len(low) equal to len(high) or one more. To add, push into `low`, move low’s max into `high`, and if `high` became bigger move its min back. The median is low’s top (odd count) or the average of both tops. addNum is O(log n), findMedian O(1).',
    },
    {
      q: 'Why is heapify O(n) but n pushes O(n log n)?',
      a: 'Sift-down cost depends on a node’s height, not its depth. In bottom-up heapify about half the nodes are leaves (no work), a quarter move at most one level, an eighth at most two, and so on; the total n·Σ h/2^(h+1) is bounded by n. Pushing one at a time uses sift-up, whose cost is the depth, and most nodes are deep (≈ log n), giving O(n log n).',
    },
  ],
  pitfalls: [
    'Assuming C++ `priority_queue` is a min-heap like Python’s `heapq` (it is a max-heap by default).',
    'Swapping with the larger child during sift-down, which breaks the heap order.',
    'Treating the heap array as sorted; only `heap[0]` is guaranteed to be the minimum.',
    'Using a max-heap of all n items for top-K when a size-k min-heap is cheaper in time and memory.',
  ],
};

/* ───────────────────────── Lesson: Tries ───────────────────────── */
const tries: Lesson = {
  id: 'ds-tries',
  title: 'Tries (Prefix Trees)',
  minutes: 12,
  level: 'Intermediate',
  summary: 'A trie stores words letter by letter in a tree, so words that start the same share the same path and prefix searches are instant.',
  bigIdea: 'A trie is like a dictionary’s thumb tabs: you follow C, then A, then T, and every word starting with “ca” lives down the same path.',
  learn: [
    'How a trie stores words one letter per level',
    'Why each node needs an “end of word” flag',
    'Insert, search and startsWith in O(L) for a word of length L',
    'The memory cost of tries and how to reduce it',
    'Where tries shine: autocomplete, spell check, word games',
  ],
  visual: { type: 'custom', widget: 'TreeViz' },
  steps: [
    {
      label: 'The need',
      tag: 'problem',
      title: 'Autocomplete as you type',
      body:
        'You type “ca” in a search box, and it suggests “cat”, “car” and “care”. How can it find every word that **starts with** some letters so fast? A hash set can tell you if “car” is a word, but it cannot list words that start with “ca” without checking them all.',
      analogy: 'It’s like a giant dictionary with thumb tabs: you flip to C, then the A section, and every word starting with “ca” is right there together.',
      deeper:
        'Problem: “Implement Trie (Prefix Tree)” (LeetCode 208) asks for `insert(word)`, `search(word)` and `startsWith(prefix)`.\n\nWith a hash set of n words: `search` is O(L) average (hashing the word), but `startsWith` needs a scan of all words, O(n·L). Sorting the words and binary searching for the prefix gets O(L log n) per query but O(n) inserts. A **trie** does all three operations in **O(L)**, independent of how many words are stored.',
      scene: { mode: 'trie' },
    },
    {
      label: 'Shared paths',
      tag: 'concept',
      title: 'One letter per step',
      body:
        'A **trie** (say “try”) is a tree where each edge is a letter. The root is empty. To store “cat”, we go root → c → a → t. Now store “car”: it shares “c” and “a”, so only a new “r” branch is added. Words that start the same share the same path.',
      analogy: 'It’s like street directions that branch: “Go to C Street, then A Avenue, then turn to T or R.” Friends who live on the same avenue share most of the directions.',
      deeper:
        'The name comes from re**trie**val. Each node represents a **prefix**: the path from the root to it spells that prefix. The node for “ca” is shared by every word beginning with “ca”.\n\nThe height of the trie is the length of the longest word, not log n. Each node has up to Σ children, where Σ is the alphabet size (26 for lowercase English letters).',
      callout: { kind: 'key', text: 'In a trie, a node is a prefix. All words with the same prefix live below the same node.' },
      scene: { mode: 'trie', values: ['cat', 'car'] },
    },
    {
      label: 'End flag',
      tag: 'concept',
      title: 'Marking where a word ends',
      body:
        'Now add “care”. It walks c → a → r and adds an “e”. But wait: is “car” still a word, or only the start of “care”? We need a little flag on each node saying “a word ends here”. The “r” node and the “e” node both get the flag.',
      analogy: 'It’s like putting a gold star on the house where a friend actually lives, so you know the street corner on the way is not the destination.',
      deeper:
        'Each node stores a map of children and a boolean `is_end`. Without it you cannot tell `search("car")` (a word) from `startsWith("car")` (a prefix of “care”).\n\n' +
        code(
          [
            'class TrieNode:',
            '    def __init__(self) -> None:',
            '        self.children: dict[str, "TrieNode"] = {}',
            '        self.is_end = False',
          ],
          [
            'struct TrieNode {',
            '    TrieNode* children[26] = {};  // one slot per letter a..z',
            '    bool isEnd = false;',
            '};',
          ],
        ) +
        '\n\nA dict uses memory only for letters that exist; a fixed array of 26 gives O(1) indexing but wastes slots.',
      scene: { mode: 'trie', values: ['cat', 'car', 'care'] },
    },
    {
      label: 'Insert',
      tag: 'technique',
      title: 'Insert: walk, create, mark',
      body:
        'To insert a word, start at the root. For each letter, follow the branch if it exists. If not, create a new node. After the last letter, set the “word ends here” flag. Adding “dog” creates a whole new branch d → o → g, because no word started with “d” before.',
      analogy: 'It’s like walking the streets on your directions and building a new road only where none exists yet, then putting a gold star on the last house.',
      deeper:
        'Insert visits exactly L nodes (L = word length): **O(L)** time, and it creates at most L new nodes: O(L) space. The cost does not depend on how many words are already stored. `setdefault` either returns the existing child or creates and returns a new one in a single call.\n\n' +
        code(
          [
            'class Trie:',
            '    def __init__(self) -> None:',
            '        self.root = TrieNode()',
            '',
            '    def insert(self, word: str) -> None:',
            '        node = self.root',
            '        for ch in word:',
            '            node = node.children.setdefault(ch, TrieNode())',
            '        node.is_end = True',
          ],
          [
            'class Trie {',
            '    TrieNode* root = new TrieNode();',
            'public:',
            '    void insert(const std::string& word) {',
            '        TrieNode* node = root;',
            '        for (char ch : word) {',
            '            int i = ch - \'a\';',
            '            if (!node->children[i]) node->children[i] = new TrieNode();',
            '            node = node->children[i];',
            '        }',
            '        node->isEnd = true;',
            '    }',
            '};',
          ],
        ),
      scene: { mode: 'trie', values: ['cat', 'car', 'care', 'dog'] },
    },
    {
      label: 'Search',
      tag: 'technique',
      title: 'Search: follow the letters',
      body:
        'To check if “car” is a word, follow c → a → r from the root. Every branch exists, and the “r” node has the “word ends here” flag. So yes, “car” is a word! If any letter were missing on the way, we would stop right away and answer no.',
      analogy: 'It’s like following directions to a house: if every street exists and the last house has a gold star, your friend really lives there.',
      deeper:
        'Both queries share a helper that walks the prefix and returns the last node (or None). `search` also requires `is_end`. Time is **O(L)** with no extra space. These two methods sit inside the `Trie` class from the previous step.\n\n' +
        code(
          [
            '    def _walk(self, s: str) -> "TrieNode | None":',
            '        node = self.root',
            '        for ch in s:',
            '            node = node.children.get(ch)',
            '            if node is None:',
            '                return None',
            '        return node',
            '',
            '    def search(self, word: str) -> bool:',
            '        node = self._walk(word)',
            '        return node is not None and node.is_end',
          ],
          [
            '    TrieNode* walk(const std::string& s) {',
            '        TrieNode* node = root;',
            '        for (char ch : s) {',
            '            node = node->children[ch - \'a\'];',
            '            if (!node) return nullptr;',
            '        }',
            '        return node;',
            '    }',
            '    bool search(const std::string& w) {',
            '        TrieNode* n = walk(w);',
            '        return n && n->isEnd;',
            '    }',
          ],
        ),
      scene: { mode: 'trie', target: 'car' },
    },
    {
      label: 'startsWith',
      tag: 'technique',
      title: 'startsWith: the path is enough',
      body:
        'Now ask: does any word start with “ca”? Walk c → a. The path exists, so the answer is yes, even though “ca” itself has no flag. That is the trie’s superpower. And everything below the “a” node (cat, car, care) is exactly the list of suggestions for autocomplete.',
      analogy: 'It’s like asking “does anyone live on A Avenue?” If the avenue exists and has houses, yes, and you can knock on every door along it.',
      deeper:
        '`startsWith(prefix)` is the same walk without the `is_end` check: **O(L)**.\n\n' +
        code(
          [
            '    def starts_with(self, prefix: str) -> bool:',
            '        return self._walk(prefix) is not None',
          ],
          [
            '    bool startsWith(const std::string& p) {',
            '        return walk(p) != nullptr;',
            '    }',
          ],
        ) +
        '\n\nTo **list** completions, walk to the prefix node, then DFS below it collecting words: O(L + size of that subtree). Real autocomplete stores the top few suggestions at each node so it can answer without the DFS.',
      callout: { kind: 'tip', text: 'search = path exists AND end flag. startsWith = path exists. That one difference is most trie bugs.' },
      scene: { mode: 'trie', target: 'ca' },
    },
    {
      label: 'Missing',
      tag: 'example',
      title: 'Stopping early on a missing letter',
      body:
        'Search for “cap”. We follow c → a, then look for a “p” branch. There is none! We can stop right there and say no. We never had to look at “dog” or any other part of the trie. The search only ever touches the letters of the word we typed.',
      analogy: 'It’s like a road that just ends: as soon as there is no P Street, you know the address doesn’t exist and you turn back.',
      deeper:
        'Unsuccessful searches are often even faster than O(L): they end at the first missing letter. The cost never depends on n, the number of stored words, which is the key contrast with a sorted list (O(L log n)) or a scan (O(n·L)).\n\nThe same “walk until stuck” idea powers **Word Search II**: put all target words in a trie, DFS the grid, and abandon a path the moment its prefix is not in the trie.',
      scene: { mode: 'trie', target: 'cap' },
    },
    {
      label: 'Memory',
      tag: 'tradeoff',
      title: 'The price: lots of little nodes',
      body:
        'Tries are fast, but they can use a lot of memory. Every letter can be its own node, and each node may keep room for 26 children. Words that share prefixes save space, like car, card, care and cart here. Words with nothing in common, like random IDs, waste it.',
      analogy: 'It’s like a road network: a neighbourhood with shared streets is cheap to build, but giving every house its own private road gets expensive fast.',
      deeper:
        'Worst-case space is O(N·Σ) with array children, where N is the total number of characters inserted and Σ the alphabet size. With dict/hash-map children it is O(N) nodes, but each node has hash-map overhead.\n\nThe five words car, card, care, cart, cat need only 7 nodes below the root (c, a, r, d, e, t under r, t under a) instead of 18 characters.\n\nReducing memory:\n\n- dict children instead of arrays of 26\n- **compressed (radix) tries**: merge chains of single-child nodes into one edge label\n- store a count at each node instead of whole strings',
      scene: { mode: 'trie', values: ['car', 'card', 'care', 'cart', 'cat'] },
    },
    {
      label: 'When',
      tag: 'tradeoff',
      title: 'When to use a trie',
      body:
        'Use a trie when the problem is about **prefixes**: autocomplete, “words starting with”, spell check suggestions, or searching many words at once in a grid. If you only need “is this exact word in the set?”, a hash set is simpler and uses less memory.',
      analogy: 'It’s like choosing a dictionary with thumb tabs only when you browse by first letters. For checking a single exact word, a simple list of words is fine.',
      deeper:
        'Recognition clues: “prefix”, “starts with”, “autocomplete / search suggestions”, “dictionary of words + board”, “replace words with their shortest root”, “longest common prefix”, and also **bitwise tries** for “maximum XOR of two numbers” (each level is a bit).\n\nClassic problems:\n\n- Implement Trie (208)\n- Longest Common Prefix (14): walk while one child\n- Search Suggestions System (1268)\n- Design Add and Search Words (211): `.` wildcard = try all children\n- Replace Words (648)\n- Word Search II (212)\n- Maximum XOR of Two Numbers (421)',
      scene: { mode: 'trie', values: ['app', 'apple', 'apply', 'ape'], target: 'ap' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Tries in one look',
      body:
        '- A trie stores words letter by letter; each node is a prefix.\n- An “end of word” flag separates words from mere prefixes.\n- insert, search and startsWith are all O(L), whatever the number of words.\n- Memory can be large; dict children or radix tries help.\n- Reach for it on prefix, autocomplete and many-words-in-a-grid problems.',
      deeper:
        'Time: insert / search / startsWith O(L). Listing all completions of a prefix: O(L + k) where k is the size of the output subtree. Space: O(N) nodes for N total characters (times Σ pointers with array children).\n\nCompared with a hash set: same O(L) exact lookup, but the trie also answers prefix queries and gives words in sorted order through a DFS that visits children alphabetically.',
      scene: { mode: 'trie', target: 'care' },
    },
  ],
  devNotes: [
    'Ask about the alphabet first: lowercase only (array of 26) or any Unicode (dict / `unordered_map<char, TrieNode*>`).',
    'Put the end-of-word flag (or a stored word / count) on the node; storing the full word at the end node simplifies Word Search II.',
    'In C++ tries built with `new` leak unless you free them; in interviews say so, or use `std::unique_ptr` / a node pool vector.',
    'For deletion, decrement a pass-through count on each node rather than physically removing nodes.',
  ],
  interview: [
    {
      q: 'Implement Trie with insert, search and startsWith. What are the complexities?',
      a: 'Each node holds a children map and an `is_end` flag. insert walks the letters, creating missing children, and marks the last node. search walks and returns true only if every letter exists and the final node has `is_end`. startsWith only needs the walk to succeed. All three are O(L) time; insert uses O(L) extra space in the worst case. Total space is O(total characters).',
    },
    {
      q: 'Design Add and Search Words, where search may contain `.` matching any letter.',
      a:
        'Use a trie. For a normal letter follow that child; for `.` try every child recursively. Exact words cost O(L); the worst case with many dots is O(Σ^L), still fine because words are short.\n\n' +
        code(
          [
            'def search(node: TrieNode, word: str, i: int = 0) -> bool:',
            '    if i == len(word):',
            '        return node.is_end',
            '    if word[i] == ".":',
            '        return any(search(c, word, i + 1) for c in node.children.values())',
            '    nxt = node.children.get(word[i])',
            '    return nxt is not None and search(nxt, word, i + 1)',
          ],
          [
            'bool search(TrieNode* node, const std::string& w, int i = 0) {',
            '    if (i == (int)w.size()) return node->isEnd;',
            '    if (w[i] == \'.\') {',
            '        for (TrieNode* c : node->children)',
            '            if (c && search(c, w, i + 1)) return true;',
            '        return false;',
            '    }',
            '    TrieNode* nxt = node->children[w[i] - \'a\'];',
            '    return nxt && search(nxt, w, i + 1);',
            '}',
          ],
        ),
    },
    {
      q: 'Word Search II: find all dictionary words in a letter grid.',
      a: 'Searching each word separately repeats work. Insert all words into a trie, then DFS from every cell, moving down the trie as you move in the grid. Stop as soon as the current letter is not a child (prune), record a word when you reach a node with a stored word, and clear it to avoid duplicates. Removing exhausted leaves keeps later searches fast. Time is roughly O(R·C·4·3^(L−1)) worst case.',
    },
  ],
  pitfalls: [
    'Returning true from `search` just because the path exists; “ca” is a prefix, not a word, unless its end flag is set.',
    'Using a trie when only exact-match lookups are needed; a hash set is simpler and lighter.',
    'Indexing `ch - \'a\'` in C++ when the input can contain uppercase letters or other characters (out-of-bounds).',
    'Forgetting that memory grows with total characters times alphabet size when using fixed-size child arrays.',
  ],
};

/* ───────────────────────── Lesson: Graphs & representations ───────────────────────── */
const graphs: Lesson = {
  id: 'ds-graphs-representation',
  title: 'Graphs & How to Store Them',
  minutes: 13,
  level: 'Beginner',
  summary: 'A graph is dots joined by lines; how you store those lines (list, matrix or edge list) decides how fast your graph code runs.',
  bigIdea: 'A graph is like a map of friendships: people are dots, friendships are lines, and you can store it as a contact list, a big yes/no grid, or a plain list of pairs.',
  learn: [
    'Vertices and edges, directed vs undirected, weighted vs unweighted',
    'Adjacency list, adjacency matrix and edge list, and what each costs',
    'How to build an adjacency list from an input edge list in Python and C++',
    'Why a grid is a graph in disguise',
    'Which representation to pick in an interview',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'a', kind: 'user', x: 100, y: 220, label: 'Asha', sub: 'vertex 0', info: 'Vertex 0. Neighbours: 1 (Ben) and 2 (Cara). Degree 2.' },
      { id: 'b', kind: 'user', x: 250, y: 100, label: 'Ben', sub: 'vertex 1', info: 'Vertex 1. Neighbours: 0 (Asha) and 3 (Dev). Degree 2.' },
      { id: 'c', kind: 'user', x: 250, y: 340, label: 'Cara', sub: 'vertex 2', info: 'Vertex 2. Neighbours: 0 (Asha) and 3 (Dev). Degree 2.' },
      { id: 'd', kind: 'user', x: 400, y: 220, label: 'Dev', sub: 'vertex 3', info: 'Vertex 3. Neighbours: 1 (Ben), 2 (Cara) and 4 (Eli). Degree 3.' },
      { id: 'e', kind: 'user', x: 530, y: 340, label: 'Eli', sub: 'vertex 4', info: 'Vertex 4. Only neighbour: 3 (Dev). Degree 1.' },
    ],
    links: [
      { from: 'a', to: 'b' },
      { from: 'a', to: 'c' },
      { from: 'b', to: 'd' },
      { from: 'c', to: 'd' },
      { from: 'd', to: 'e' },
    ],
  },
  steps: [
    {
      label: 'The need',
      tag: 'problem',
      title: 'Data that is not a line or a tree',
      body:
        'Some data is all about **connections**: friends on a social app, roads between cities, or which class you must take before another. These do not fit in a list or a tree, because anything can connect to anything, and there can be loops. Can a message from Asha reach Eli? We need a **graph**.',
      analogy: 'Think of a map of friendships drawn on a whiteboard: each person is a dot, each friendship is a line, and you ask questions like “can gossip from Asha reach Eli?”.',
      deeper:
        'A **graph** G = (V, E) is a set of vertices V and edges E between them. Trees are a special case (connected, no cycles); linked lists are a special case of trees.\n\nInterview problems that are secretly graphs: social networks, flight routes, course prerequisites (a DAG), word ladders (words differing by one letter), states of a puzzle, and 2D grids. The first skill is spotting the graph; the second is storing it well, because every algorithm (BFS, DFS, Dijkstra, topological sort) starts by looping over neighbours.',
      callout: { kind: 'key', text: 'Before any graph algorithm, answer: what are the vertices, what are the edges, and how will I store them?' },
      scene: {
        active: ['a', 'e'],
        packets: [{ path: ['a', 'b', 'd', 'e'], label: 'gossip', tone: 'req' }],
        notes: [{ at: 'e', text: 'Can Asha\'s message\nreach Eli?', pos: 'right' }],
      },
    },
    {
      label: 'V and E',
      tag: 'concept',
      title: 'Vertices, edges and degree',
      body:
        'The dots are called **vertices** (or nodes). The lines are **edges**. Two vertices joined by an edge are **neighbours**. The number of edges touching a vertex is its **degree**. Here we have 5 vertices and 5 edges. Dev has degree 3, the most friends. Eli has degree 1.',
      analogy: 'Vertices are the people at a party, edges are handshakes, and someone’s degree is how many hands they shook.',
      deeper:
        'We write V = number of vertices (5) and E = number of edges (5). Graph complexities are stated in both, e.g. BFS is O(V + E).\n\nUseful facts:\n\n- In an undirected graph, the sum of all degrees = 2E (each edge counts at both ends): 2 + 2 + 2 + 3 + 1 = 10 = 2 × 5.\n- E can be at most V(V − 1)/2 (undirected, no self-loops). **Sparse** graphs have E close to V; **dense** graphs have E close to V².\n- A **path** is a sequence of edges; a **cycle** returns to its start (0 → 1 → 3 → 2 → 0 here).\n- **Connected**: every vertex can reach every other.',
      scene: {
        active: ['a', 'b', 'c', 'd', 'e'],
        hot: ['a-b', 'a-c', 'b-d', 'c-d', 'd-e'],
        notes: [
          { at: 'd', text: 'degree 3', tone: 'data', pos: 'top' },
          { at: 'e', text: 'degree 1', tone: 'data', pos: 'right' },
        ],
      },
    },
    {
      label: 'Directed',
      tag: 'concept',
      title: 'One-way or two-way?',
      body:
        'In an **undirected** graph, an edge works both ways: if Asha is friends with Ben, Ben is friends with Asha. In a **directed** graph, each edge has an arrow, like “Asha follows Ben” on a photo app. Ben might not follow back. Directed edges are written as ordered pairs, like (0 → 1).',
      analogy: 'An undirected edge is a two-way street. A directed edge is a one-way street: you can drive from Asha’s house to Ben’s, but not back the same way.',
      deeper:
        'Directed graphs have an **in-degree** (arrows coming in) and an **out-degree** (arrows going out) per vertex. Course prerequisites, web links, task dependencies and “follows” are directed. A directed graph with no cycles is a **DAG**, the input to topological sort.\n\nIn code, an undirected edge (u, v) is stored **twice**, `adj[u].append(v)` and `adj[v].append(u)`; a directed edge u → v only once. Forgetting the second line is the most common graph bug.',
      callout: { kind: 'warn', text: 'Read the problem carefully: “prerequisite”, “depends on”, “follows”, “one-way” mean directed edges, stored once.' },
      scene: {
        active: ['a', 'b'],
        hot: ['a-b'],
        packets: [{ path: ['a', 'b'], label: 'follows →', tone: 'ctrl' }],
        notes: [{ at: 'b', text: 'Ben may not\nfollow back', pos: 'top', tone: 'ctrl' }],
      },
    },
    {
      label: 'Weights',
      tag: 'concept',
      title: 'Edges with a cost',
      body:
        'Sometimes an edge carries a number, called a **weight**. It might be the distance between two towns, the price of a flight, or the time a road takes. A graph like that is **weighted**. The shortest route is then the one with the smallest total weight, not the fewest edges.',
      analogy: 'It’s like a road map with travel times written on each road: two short hops of 2 minutes beat one long road of 8 minutes.',
      deeper:
        'Store weighted edges as (neighbour, weight) pairs: `adj[u].append((v, w))` in Python, `std::vector<std::vector<std::pair<int,int>>>` in C++.\n\nWith the weights in the table, going 0 → 1 → 3 costs 4 + 5 = 9 and 0 → 2 → 3 costs 2 + 8 = 10, so the cheapest route from Asha to Dev goes via Ben. Unweighted shortest path uses **BFS**; non-negative weights need **Dijkstra**; negative weights need Bellman-Ford.',
      scene: {
        active: ['a', 'd'],
        hot: ['a-b', 'b-d'],
        packets: [{ path: ['a', 'b', 'd'], label: '4 + 5 = 9', tone: 'ok' }],
        tables: [
          {
            title: 'Weighted edge list',
            cols: ['u', 'v', 'weight'],
            rows: [
              ['0', '1', '4'],
              ['0', '2', '2'],
              ['1', '3', '5'],
              ['2', '3', '8'],
              ['3', '4', '3'],
            ],
            hi: [0, 2],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Matrix',
      tag: 'technique',
      title: 'Adjacency matrix: a yes/no grid',
      body:
        'One way to store a graph is a big grid called an **adjacency matrix**. Row i, column j holds 1 if there is an edge from vertex i to vertex j, and 0 if not. Checking “are 1 and 3 friends?” is instant: just look at one box. But the grid has V × V boxes, even if most are 0.',
      analogy: 'It’s like a class chart with every name across the top and down the side, and a tick wherever two people are friends. Easy to check, but mostly empty boxes.',
      deeper:
        'Space **O(V²)**. Edge check `m[u][v]` is O(1). Listing u’s neighbours means scanning a whole row: O(V). For an undirected graph the matrix is symmetric (`m[u][v] == m[v][u]`); for weighted graphs store the weight (or infinity for no edge).\n\n' +
        code(
          [
            'n = 5',
            'edges = [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)]',
            'm = [[0] * n for _ in range(n)]  # not [[0]*n]*n !',
            'for u, v in edges:',
            '    m[u][v] = m[v][u] = 1',
            'print(m[1][3])  # 1',
          ],
          [
            'int n = 5;',
            'std::vector<std::pair<int,int>> edges{{0,1},{0,2},{1,3},{2,3},{3,4}};',
            'std::vector<std::vector<int>> m(n, std::vector<int>(n, 0));',
            'for (auto [u, v] : edges) m[u][v] = m[v][u] = 1;',
          ],
        ) +
        '\n\nGood for dense graphs, small V (≤ ~1000), or Floyd–Warshall.',
      scene: {
        active: ['b', 'd'],
        hot: ['b-d'],
        tables: [
          {
            title: 'Adjacency matrix',
            cols: ['', '0', '1', '2', '3', '4'],
            rows: [
              ['0', '0', '1', '1', '0', '0'],
              ['1', '1', '0', '0', '1', '0'],
              ['2', '1', '0', '0', '1', '0'],
              ['3', '0', '1', '1', '0', '1'],
              ['4', '0', '0', '0', '1', '0'],
            ],
            hi: [1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'List',
      tag: 'technique',
      title: 'Adjacency list: everyone’s contact list',
      body:
        'The most common way is an **adjacency list**. Each vertex keeps a short list of its neighbours. Dev’s list is Ben, Cara, Eli. Nothing is stored for people who are not friends, so it saves lots of space. Most graph algorithms just say “for each neighbour of this vertex”, and this list gives exactly that.',
      analogy: 'It’s like everyone carrying their own phone contacts: to find Dev’s friends, you just open Dev’s contact list instead of scanning a giant chart.',
      deeper:
        'Space **O(V + E)**. Iterating u’s neighbours is O(deg(u)), so a full BFS/DFS is O(V + E). Checking whether a specific edge (u, v) exists is O(deg(u)) unless you use sets: `adj[u]` as a `set` gives O(1) average.\n\nThis is the default choice for interviews, because input graphs are usually sparse (E ≈ V to a few × V), and V can be 10⁵, where a matrix would need 10¹⁰ cells.\n\nIn Python use `list[list[int]]` (vertices 0..n−1) or `defaultdict(list)` (labels like strings); in C++ `std::vector<std::vector<int>>` or `std::unordered_map<std::string, std::vector<std::string>>`.',
      callout: { kind: 'tip', text: 'Default to an adjacency list. Switch to a matrix only when the graph is dense or you need O(1) edge checks on a small V.' },
      scene: {
        active: ['d'],
        hot: ['b-d', 'c-d', 'd-e'],
        tables: [
          {
            title: 'Adjacency list',
            cols: ['vertex', 'neighbours'],
            rows: [
              ['0 Asha', '1, 2'],
              ['1 Ben', '0, 3'],
              ['2 Cara', '0, 3'],
              ['3 Dev', '1, 2, 4'],
              ['4 Eli', '3'],
            ],
            hi: [3],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Costs',
      tag: 'tradeoff',
      title: 'Edge list, and the cost table',
      body:
        'The simplest storage is an **edge list**: just a list of pairs, like (0,1), (0,2) and so on. Problems usually give you the graph this way. It is tiny, but finding someone’s friends means reading the whole list. So we usually turn it into an adjacency list first. The table compares all three.',
      analogy: 'An edge list is like a pile of handshake photos: complete, but to find who Dev shook hands with you must flip through every photo.',
      deeper:
        'Edge lists are ideal when an algorithm processes edges, not neighbours: **Kruskal’s MST** sorts the edge list by weight, and **Bellman-Ford** relaxes every edge V − 1 times. Union-find also consumes edges one by one.\n\nSummary (V vertices, E edges):\n\n- Space: list O(V + E), matrix O(V²), edge list O(E)\n- Is (u, v) an edge?: list O(deg u), matrix O(1), edge list O(E)\n- Neighbours of u: list O(deg u), matrix O(V), edge list O(E)\n- Add an edge: O(1) for all three\n- Full traversal: list O(V + E), matrix O(V²)',
      scene: {
        dim: ['a', 'b', 'c', 'e'],
        active: ['d'],
        tables: [
          {
            title: 'Cost of each storage',
            cols: ['', 'Adj list', 'Matrix', 'Edge list'],
            rows: [
              ['space', 'V+E', 'V²', 'E'],
              ['edge u-v?', 'deg(u)', '1', 'E'],
              ['neighbours', 'deg(u)', 'V', 'E'],
              ['add edge', '1', '1', '1'],
            ],
            hi: [0],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Build it',
      tag: 'example',
      title: 'From input edges to an adjacency list',
      body:
        'Most interview problems hand you `n` (the number of vertices) and a list of edges. Your first three lines of code are almost always the same: make an empty list for each vertex, then for each edge add each end to the other’s list. For a directed graph, add it one way only.',
      analogy: 'It’s like getting the pile of handshake photos and writing each person’s contact list from them, once, before the party game starts.',
      deeper:
        'Building takes O(V + E) time and space. Count vertices from 0 to n − 1; if the input is 1-indexed, subtract 1 or size the list n + 1. For weighted input `[u, v, w]`, append `(v, w)` instead of `v`. Isolated vertices still get an empty list, which keeps loops over `range(n)` safe.\n\n' +
        code(
          [
            'def build(n: int, edges: list[list[int]], directed: bool = False) -> list[list[int]]:',
            '    adj: list[list[int]] = [[] for _ in range(n)]',
            '    for u, v in edges:',
            '        adj[u].append(v)',
            '        if not directed:',
            '            adj[v].append(u)',
            '    return adj',
            '',
            'adj = build(5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]])',
            'print(adj[3])  # [1, 2, 4]',
          ],
          [
            'std::vector<std::vector<int>> build(int n, const std::vector<std::vector<int>>& edges,',
            '                                    bool directed = false) {',
            '    std::vector<std::vector<int>> adj(n);',
            '    for (const auto& e : edges) {',
            '        adj[e[0]].push_back(e[1]);',
            '        if (!directed) adj[e[1]].push_back(e[0]);',
            '    }',
            '    return adj;',
            '}',
          ],
        ),
      scene: {
        active: ['a', 'b', 'c', 'd', 'e'],
        packets: [
          { path: ['a', 'b'], label: '(0,1)', tone: 'data' },
          { path: ['a', 'c'], label: '(0,2)', tone: 'data', delay: 0.8 },
          { path: ['b', 'd'], label: '(1,3)', tone: 'data', delay: 1.6 },
          { path: ['c', 'd'], label: '(2,3)', tone: 'data', delay: 2.4 },
          { path: ['d', 'e'], label: '(3,4)', tone: 'data', delay: 3.2 },
        ],
        tables: [
          {
            title: 'Input',
            cols: ['n', 'edges'],
            rows: [['5', '[[0,1],[0,2],[1,3],[2,3],[3,4]]']],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Grids',
      tag: 'concept',
      title: 'A grid is a graph in disguise',
      body:
        'A map made of squares, like a maze or a picture of land and water, is also a graph. Each square is a vertex. Its neighbours are the squares directly up, down, left and right. You never build a list of edges; you work out the neighbours on the fly with a little loop.',
      analogy: 'It’s like a chess piece that may only step one square straight: from any square you instantly know the four squares it can reach, no list needed.',
      deeper:
        'An R × C grid is an **implicit graph** with V = R·C vertices and up to 4 edges each, so BFS/DFS is O(R·C). Cell (r, c) can be numbered `r * C + c` if you need a single id (e.g. for union-find).\n\n' +
        code(
          [
            'DIRS = [(1, 0), (-1, 0), (0, 1), (0, -1)]',
            'def neighbours(grid: list[str], r: int, c: int):',
            '    R, C = len(grid), len(grid[0])',
            '    for dr, dc in DIRS:',
            '        nr, nc = r + dr, c + dc',
            '        if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == "1":',
            '            yield nr, nc',
          ],
          [
            'const int DR[4] = {1, -1, 0, 0}, DC[4] = {0, 0, 1, -1};',
            'std::vector<std::pair<int,int>> neighbours(const std::vector<std::string>& g, int r, int c) {',
            '    std::vector<std::pair<int,int>> out;',
            '    int R = g.size(), C = g[0].size();',
            '    for (int k = 0; k < 4; ++k) {',
            '        int nr = r + DR[k], nc = c + DC[k];',
            '        if (nr >= 0 && nr < R && nc >= 0 && nc < C && g[nr][nc] == \'1\')',
            '            out.push_back({nr, nc});',
            '    }',
            '    return out;',
            '}',
          ],
        ),
      scene: {
        dim: ['a', 'b', 'c', 'd', 'e'],
        tables: [
          {
            title: 'Grid: each cell is a vertex',
            cols: ['', 'c0', 'c1', 'c2', 'c3'],
            rows: [
              ['r0', '1', '1', '0', '0'],
              ['r1', '1', '1', '0', '0'],
              ['r2', '0', '0', '1', '0'],
              ['r3', '0', '0', '0', '1'],
            ],
            hi: [1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Graphs in one look',
      body:
        '- A graph is vertices joined by edges; edges can be directed and/or weighted.\n- Adjacency list: O(V + E) space, the default choice.\n- Adjacency matrix: O(V²) space, O(1) edge checks, for small dense graphs.\n- Edge list: what inputs give you, and what Kruskal and Bellman-Ford use.\n- Grids are implicit graphs: neighbours come from a direction loop.',
      deeper:
        'Checklist when you meet a graph problem:\n\n- What is a vertex? (person, cell, word, state)\n- What is an edge, and is it directed or weighted?\n- Build an adjacency list in O(V + E), remembering both directions for undirected edges.\n- Then choose the algorithm: BFS (unweighted shortest path, levels), DFS (connectivity, cycles), topological sort (DAG ordering), Dijkstra (non-negative weights), union-find (dynamic connectivity).',
      scene: {
        active: ['a', 'b', 'c', 'd', 'e'],
        hot: ['a-b', 'a-c', 'b-d', 'c-d', 'd-e'],
      },
    },
  ],
  devNotes: [
    'Ask early: directed or undirected? weighted? 0- or 1-indexed? can there be self-loops, duplicate edges, or disconnected parts?',
    'Python gotcha: `[[]] * n` creates n references to the same list; always use `[[] for _ in range(n)]`.',
    'With string labels (words, airports) use `defaultdict(list)` in Python or `unordered_map<string, vector<string>>` in C++.',
    'Always loop over all vertices as starting points when the graph may be disconnected (e.g. counting components).',
    'State complexity in V and E: building the list is O(V + E); a matrix costs O(V²) memory even for a handful of edges.',
  ],
  interview: [
    {
      q: 'You are given n = 100,000 vertices and 200,000 edges. Which representation do you use and why?',
      a: 'An adjacency list. It needs O(V + E) ≈ 300,000 entries, while a matrix would need V² = 10¹⁰ cells (tens of gigabytes). Traversals on the list cost O(V + E). A matrix only makes sense when the graph is dense (E close to V²) or V is small and you need O(1) edge-existence checks, e.g. Floyd–Warshall on a few hundred vertices.',
    },
    {
      q: 'Number of Connected Components in an Undirected Graph.',
      a:
        'Build an adjacency list, then start a DFS/BFS from every unvisited vertex; each start is a new component. O(V + E) time and space. Union-find is an alternative that needs only the edge list.\n\n' +
        code(
          [
            'def count_components(n: int, edges: list[list[int]]) -> int:',
            '    adj = [[] for _ in range(n)]',
            '    for u, v in edges:',
            '        adj[u].append(v); adj[v].append(u)',
            '    seen, count = [False] * n, 0',
            '    for s in range(n):',
            '        if seen[s]: continue',
            '        count += 1',
            '        stack, seen[s] = [s], True',
            '        while stack:',
            '            u = stack.pop()',
            '            for v in adj[u]:',
            '                if not seen[v]:',
            '                    seen[v] = True; stack.append(v)',
            '    return count',
          ],
          [
            'int countComponents(int n, std::vector<std::vector<int>>& edges) {',
            '    std::vector<std::vector<int>> adj(n);',
            '    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }',
            '    std::vector<bool> seen(n, false);',
            '    int count = 0;',
            '    for (int s = 0; s < n; ++s) {',
            '        if (seen[s]) continue;',
            '        ++count;',
            '        std::vector<int> st{s}; seen[s] = true;',
            '        while (!st.empty()) {',
            '            int u = st.back(); st.pop_back();',
            '            for (int v : adj[u]) if (!seen[v]) { seen[v] = true; st.push_back(v); }',
            '        }',
            '    }',
            '    return count;',
            '}',
          ],
        ),
    },
    {
      q: 'Find if Path Exists in Graph, but the input is a grid of 0s and 1s. How do you model it?',
      a: 'Treat every open cell as a vertex and connect it to its up/down/left/right open neighbours. Do not build an explicit adjacency list; generate neighbours with a direction array and bounds checks. Run BFS or DFS from the source cell, marking visited cells (or overwriting them in the grid). Time O(R·C), space O(R·C) for the visited set or queue.',
    },
    {
      q: 'What is the difference between a tree and a graph?',
      a: 'A tree is a connected, acyclic, undirected graph: exactly V − 1 edges and exactly one path between any two vertices, usually with a chosen root. A general graph may have cycles, be disconnected, have directions and weights. So graph traversals need a **visited** set to avoid looping forever, while tree traversals from the root do not (they only avoid going back to the parent). Check “is this graph a tree?” with E == V − 1 plus connectivity.',
    },
  ],
  pitfalls: [
    'Adding only `adj[u].append(v)` for an undirected edge, so traversals miss half the connections.',
    'Building an O(V²) matrix for a large sparse graph and running out of memory.',
    'Using `[[]] * n` in Python, which makes every vertex share one neighbour list.',
    'Mixing 1-indexed input with 0-indexed arrays (off-by-one or out-of-range on vertex n).',
  ],
};

const chapter: Chapter = {
  id: 'ds-core3',
  num: 4,
  title: 'Core Structures: Trees, Heaps, Tries & Graphs',
  blurb: 'Meet the non-linear structures behind most interview problems: binary search trees, heaps, tries and graphs, with how each is stored and what it costs.',
  lessons: [treesBst, heaps, tries, graphs],
  quiz: [
    {
      q: 'You insert 10, 20, 30, 40, 50 (in that order) into an empty plain BST. What is the cost of searching it now?',
      options: ['O(1)', 'O(log n)', 'O(n), because the tree became a chain', 'O(n log n)'],
      answer: 2,
      explain: 'Sorted input makes every key go right, so the BST is a chain of height n − 1. Search is O(h) = O(n). Self-balancing trees prevent this.',
    },
    {
      q: 'What does an in-order traversal (left, node, right) of a valid BST produce?',
      options: ['The keys in sorted order', 'The keys level by level', 'The root first, then leaves', 'A random order'],
      answer: 0,
      explain: 'Everything left of a node is smaller and everything right is bigger, so left–node–right visits keys in ascending order.',
    },
    {
      q: 'In a binary heap stored as an array, where are the children of the node at index 4?',
      options: ['Indices 5 and 6', 'Indices 8 and 9', 'Indices 9 and 10', 'Indices 2 and 3'],
      answer: 2,
      explain: 'Children of index i are at 2i + 1 and 2i + 2: 2·4 + 1 = 9 and 2·4 + 2 = 10.',
    },
    {
      q: 'What does this print? Start with `h = []`, run `heapq.heappush(h, -x)` for each x in `[4, 9, 1, 7]`, then `print(-heapq.heappop(h))`.',
      options: ['1', '4', '7', '9'],
      answer: 3,
      explain: 'Pushing negatives turns Python’s min-heap into a max-heap. The smallest stored value is −9, so the pop returns −9 and the print shows 9.',
    },
    {
      q: 'You need the 10 largest scores from a stream of 10 million. Which approach is best?',
      options: [
        'Sort all scores: O(n log n)',
        'A min-heap of size 10: O(n log 10)',
        'A max-heap of all n scores, then 10 pops',
        'A trie of the scores',
      ],
      answer: 1,
      explain: 'A size-k min-heap keeps the k largest seen so far; each item costs O(log k), and memory stays O(k), which also works for streams.',
    },
    {
      q: 'A trie holds “car” and “care”. Which call returns false?',
      options: ['search("car")', 'search("care")', 'startsWith("ca")', 'search("ca")'],
      answer: 3,
      explain: 'The path c → a exists, so startsWith("ca") is true, but no word ends at the “a” node, so search("ca") is false.',
    },
    {
      q: 'A graph has 100,000 vertices and 150,000 edges. Which representation should you build?',
      options: ['Adjacency matrix', 'Adjacency list', 'A single sorted array of vertices', 'A 2D grid'],
      answer: 1,
      explain: 'The graph is sparse. An adjacency list uses O(V + E) memory and gives O(deg) neighbour iteration; a matrix would need V² = 10¹⁰ cells.',
    },
  ],
  terms: {
    BST: { full: 'Binary Search Tree', desc: 'A binary tree where every left subtree holds smaller keys and every right subtree bigger keys, giving O(h) search.' },
    AVL: { full: 'Adelson-Velsky–Landis tree', desc: 'A self-balancing BST that keeps the heights of every node’s two subtrees within 1 of each other.' },
    BFS: { full: 'Breadth-First Search', desc: 'Graph traversal that explores level by level using a queue; finds shortest paths in unweighted graphs.' },
    DFS: { full: 'Depth-First Search', desc: 'Graph traversal that goes as deep as possible before backtracking, using recursion or a stack.' },
    DAG: { full: 'Directed Acyclic Graph', desc: 'A directed graph with no cycles, such as course prerequisites; it can be topologically sorted.' },
  },
};

export default chapter;
