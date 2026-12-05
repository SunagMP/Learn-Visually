import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Linked lists (LinearDS) ───────────────────────── */
const linkedLists: Lesson = {
  id: 'ds-linked-lists',
  title: 'Linked Lists',
  minutes: 13,
  level: 'Beginner',
  summary: 'A linked list stores items in separate nodes joined by pointers, so inserting at a known spot is instant but reaching the k-th item means walking the chain.',
  bigIdea: 'A linked list is like a treasure hunt: each clue tells you where the next clue is hidden, so you can add a new clue anywhere easily, but you must follow them in order.',
  learn: [
    'What nodes and pointers are',
    'How to walk, insert and delete in a linked list',
    'Singly vs doubly linked lists',
    'Linked list vs array: which operations each makes cheap',
    'The dummy head trick that removes edge cases',
  ],
  visual: { type: 'custom', widget: 'LinearDS' },
  steps: [
    {
      label: 'The need',
      tag: 'problem',
      title: 'Arrays hate inserting at the front',
      body:
        'Imagine a music playlist where you keep adding songs at the start. With an array, every insert at the front shifts all the other songs one place: slow, O(n). What if each song simply knew which song comes **next**? Then adding a song would just mean changing one “next” link. That idea is a **linked list**.',
      analogy: 'A treasure hunt doesn’t need all the clues in one row. To add a new clue at the start, you just write “next clue: under the mat” on it.',
      deeper:
        'Arrays need contiguous memory, so inserting or deleting anywhere but the end shifts elements: O(n). A **linked list** gives up contiguity: each element lives in its own **node** anywhere in memory, and nodes are connected by **pointers** (references).\n\nThe result: inserting or deleting next to a node you already hold is **O(1)**, but there is no O(1) indexing. Reaching position k means following k pointers.',
      scene: { kind: 'linked-list' },
    },
    {
      label: 'Nodes',
      tag: 'concept',
      title: 'Nodes and pointers',
      body:
        'Each item lives in a **node**: a little box holding a value and a **pointer**, which is the memory address of the next node. The first node is called the **head**. The last node’s pointer is empty (**null**), which means “the end”. To keep the list, you only need to remember where the head is.',
      analogy: 'Each treasure-hunt card shows a prize and says where the next card is. The last card says “the end”. You only need to know where card one is.',
      deeper:
        '```python\nclass ListNode:\n    def __init__(self, val: int = 0, next: "ListNode | None" = None):\n        self.val = val\n        self.next = next\n\n# 3 -> 7 -> 1 -> None\nhead = ListNode(3, ListNode(7, ListNode(1)))\n```\n```cpp\nstruct ListNode {\n    int val;\n    ListNode* next;\n    ListNode(int v, ListNode* n = nullptr) : val(v), next(n) {}\n};\n\n// 3 -> 7 -> 1 -> nullptr\nListNode* head = new ListNode(3, new ListNode(7, new ListNode(1)));\n```\n\nEach node costs extra memory for the pointer (8 bytes on a 64-bit machine) plus allocator overhead, and nodes are scattered, so traversal is less cache-friendly than an array.',
      callout: { kind: 'key', text: 'Lose the head pointer and you lose the whole list. Most bugs come from overwriting a `next` pointer before saving it.' },
      scene: { kind: 'linked-list', data: [3, 7, 1] },
    },
    {
      label: 'Walk',
      tag: 'concept',
      title: 'Walking the list: search is O(n)',
      body:
        'To find a value, start at the head and follow the pointers one by one: check this node, then hop to the next, until you find it or reach the end. There is no shortcut. Even reaching the 5th node means hopping 4 times. So searching or getting item k is **O(n)**.',
      analogy: 'To reach clue number 5 of the treasure hunt, you must visit clues 1, 2, 3 and 4 first. No skipping ahead.',
      deeper:
        'Traversal uses a moving pointer `cur`, never the head itself (so the list isn’t lost). Search and index access are **O(n)**; there is no binary search on a linked list.\n\n```python\ndef contains(head: "ListNode | None", target: int) -> bool:\n    cur = head\n    while cur:                 # stop at None\n        if cur.val == target:\n            return True\n        cur = cur.next         # hop\n    return False\n```\n```cpp\nbool contains(ListNode* head, int target) {\n    for (ListNode* cur = head; cur; cur = cur->next)   // hop\n        if (cur->val == target) return true;\n    return false;\n}\n```',
      scene: { kind: 'linked-list', data: [3, 7, 1, 9] },
    },
    {
      label: 'Insert',
      tag: 'technique',
      title: 'Inserting at the head is O(1)',
      body:
        'To add a value at the front: make a new node, point it at the current head, then call the new node the head. Just two pointer changes, no matter how long the list is. Inserting after any node you already hold works the same way. That is **O(1)**, while an array needs O(n).',
      analogy: 'To add a clue at the start, write a new card that says “next clue: where card one is”, and hand that new card to the players.',
      deeper:
        'Insert after a known node `prev`: `node.next = prev.next; prev.next = node`. The **order matters**: set the new node’s pointer first, or you lose the rest of the list.\n\n```python\ndef push_front(head: "ListNode | None", val: int) -> ListNode:\n    return ListNode(val, head)           # new node points at old head\n\ndef insert_after(prev: ListNode, val: int) -> None:\n    prev.next = ListNode(val, prev.next) # O(1)\n```\n```cpp\nListNode* pushFront(ListNode* head, int val) {\n    return new ListNode(val, head);      // new node points at old head\n}\n\nvoid insertAfter(ListNode* prev, int val) {\n    prev->next = new ListNode(val, prev->next);  // O(1)\n}\n```\n\nInserting at the **tail** is O(n) unless you also keep a `tail` pointer, which makes it O(1).',
      scene: { kind: 'linked-list', data: [7, 1, 9] },
    },
    {
      label: 'Delete',
      tag: 'technique',
      title: 'Deleting: re-point around the node',
      body:
        'To delete a node, make the node **before** it skip over it: point it straight at the node after. The removed node is no longer in the chain. The catch: you need the node before. In a singly linked list, finding it means walking from the head, so deleting by value is O(n) overall.',
      analogy: 'To remove a clue, change the card before it to say “skip ahead to the clue after”. Nobody will ever reach the removed card.',
      deeper:
        'Unlink: `prev.next = prev.next.next`. That step is **O(1)**; finding `prev` is what costs O(n). Deleting the **head** is a special case (there is no previous node), which the dummy-head trick removes.\n\n```python\ndef delete_value(head: "ListNode | None", target: int) -> "ListNode | None":\n    if head and head.val == target:      # special case: head\n        return head.next\n    cur = head\n    while cur and cur.next:\n        if cur.next.val == target:\n            cur.next = cur.next.next     # skip over it\n            break\n        cur = cur.next\n    return head\n```\n```cpp\nListNode* deleteValue(ListNode* head, int target) {\n    if (head && head->val == target) {   // special case: head\n        ListNode* rest = head->next; delete head; return rest;\n    }\n    for (ListNode* cur = head; cur && cur->next; cur = cur->next)\n        if (cur->next->val == target) {\n            ListNode* gone = cur->next;\n            cur->next = gone->next;      // skip over it\n            delete gone;                 // free memory in C++\n            break;\n        }\n    return head;\n}\n```',
      scene: { kind: 'linked-list', data: [3, 7, 1, 9, 4] },
    },
    {
      label: 'Doubly',
      tag: 'concept',
      title: 'Singly vs doubly linked',
      body:
        'In a **singly linked** list, each node only knows the **next** node. In a **doubly linked** list, each node also knows the **previous** one. That costs a little more memory, but you can walk backwards and delete a node instantly, because it already knows its neighbours on both sides.',
      analogy: 'A singly linked hunt only says “next clue is…”. A doubly linked hunt says “next clue is… and the previous one was…”, so you can retrace your steps.',
      deeper:
        'Doubly linked nodes have `prev` and `next`. Deleting a node you hold is O(1): `node.prev.next = node.next; node.next.prev = node.prev`. This is what makes the **LRU cache** (hash map + doubly linked list) O(1) per operation.\n\n```python\nclass DNode:\n    def __init__(self, val: int):\n        self.val = val\n        self.prev: "DNode | None" = None\n        self.next: "DNode | None" = None\n```\n```cpp\nstruct DNode {\n    int val;\n    DNode* prev = nullptr;\n    DNode* next = nullptr;\n    DNode(int v) : val(v) {}\n};\n```\n\nLibrary versions: C++ `std::list` (doubly linked) and `std::forward_list` (singly). Python has no built-in linked list; `collections.deque` is a linked list of blocks.',
      scene: { kind: 'linked-list', data: [1, 2, 3] },
    },
    {
      label: 'Dummy head',
      tag: 'technique',
      title: 'The dummy head trick',
      body:
        'Deleting or inserting at the head is a special case, and special cases cause bugs. The fix: put a fake **dummy** node in front of the real head. Now every real node, even the first one, has a node before it. One loop handles everything. At the end, return `dummy.next` as the new head.',
      analogy: 'Add a blank “start here” card before the first real clue. Now every real clue has a card before it, so the same rule works for all of them.',
      deeper:
        'Remove Linked List Elements: delete every node with value `val`. With a dummy (sentinel) node, there is no head special case: **O(n) time, O(1) space**. Note: only advance `cur` when you did **not** delete, so consecutive matches are all removed.\n\n```python\ndef remove_elements(head: "ListNode | None", val: int) -> "ListNode | None":\n    dummy = ListNode(0, head)\n    cur = dummy\n    while cur.next:\n        if cur.next.val == val:\n            cur.next = cur.next.next     # delete, stay put\n        else:\n            cur = cur.next               # advance\n    return dummy.next\n```\n```cpp\nListNode* removeElements(ListNode* head, int val) {\n    ListNode dummy(0, head);\n    ListNode* cur = &dummy;\n    while (cur->next) {\n        if (cur->next->val == val) {\n            ListNode* gone = cur->next;\n            cur->next = gone->next;      // delete, stay put\n            delete gone;\n        } else {\n            cur = cur->next;             // advance\n        }\n    }\n    return dummy.next;\n}\n```',
      callout: { kind: 'tip', text: 'Whenever the head itself might change (delete, merge, partition, insert sorted), start with a dummy node.' },
      scene: { kind: 'linked-list', data: [6, 1, 6, 2] },
    },
    {
      label: 'vs array',
      tag: 'tradeoff',
      title: 'Linked list vs array',
      body:
        'Arrays win at jumping to item k (instant) and at scanning quickly. Linked lists win at adding or removing items at a spot you already hold, without shifting anything. In everyday code arrays are usually faster. In interviews, linked lists appear because their pointer puzzles test careful thinking.',
      analogy: 'Lockers in a row (array) let you jump to number 37. A treasure hunt (linked list) lets you slip in a new clue anywhere, but you must follow the trail.',
      deeper:
        'Array vs linked list:\n\n- **Access k-th**: O(1) vs O(n).\n- **Search**: O(n) vs O(n) (array is far faster in practice due to cache).\n- **Insert/delete at front**: O(n) vs **O(1)**.\n- **Insert/delete at a known node**: O(n) vs **O(1)** (doubly linked, or singly with `prev`).\n- **Append**: amortized O(1) vs O(1) with a tail pointer.\n- **Memory**: compact vs extra pointer(s) per node.\n\nReal uses: LRU caches, OS free lists and schedulers, adjacency lists, undo histories, and the building block for hash-table chaining.',
      scene: { kind: 'linked-list', data: [10, 20, 30, 40, 50, 60] },
    },
    {
      label: 'Preview',
      tag: 'example',
      title: 'Preview: reversing a list',
      body:
        'A classic interview puzzle: reverse a linked list. Walk along with three pointers: **prev**, **curr** and **next**. At each node, save the next node, flip the arrow to point back at prev, then step forward. When you fall off the end, prev is the new head. You will master this in Part 2.',
      analogy: 'Walk the treasure trail and, at each card, rewrite “next clue” to point back at the card you just came from. At the end, the trail runs backwards.',
      deeper:
        'Reverse Linked List, iteratively: **O(n) time, O(1) space**. The key is saving `nxt` before overwriting `cur.next`.\n\n```python\ndef reverse_list(head: "ListNode | None") -> "ListNode | None":\n    prev, cur = None, head\n    while cur:\n        nxt = cur.next      # 1. save\n        cur.next = prev     # 2. flip\n        prev = cur          # 3. step\n        cur = nxt\n    return prev\n```\n```cpp\nListNode* reverseList(ListNode* head) {\n    ListNode* prev = nullptr;\n    ListNode* cur = head;\n    while (cur) {\n        ListNode* nxt = cur->next;  // 1. save\n        cur->next = prev;           // 2. flip\n        prev = cur;                 // 3. step\n        cur = nxt;\n    }\n    return prev;\n}\n```\n\nOther classics: fast/slow pointers (middle node, cycle detection), merging two sorted lists, removing the n-th node from the end.',
      scene: { kind: 'reverse-list' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A linked list is a chain of nodes; each holds a value and a pointer to the next.\n- Reaching item k or searching means walking: O(n).\n- Inserting or deleting next to a node you hold is O(1).\n- Doubly linked nodes also point back.\n- A dummy head removes the “first node” special case.',
      deeper:
        '- Access/search O(n); insert/delete at head or at a known node O(1); tail insert O(1) with a tail pointer.\n- Always save `next` before rewiring; never move `head` while traversing.\n- Dummy (sentinel) nodes simplify head changes; return `dummy.next`.\n- C++: free removed nodes with `delete`; library `std::list` / `std::forward_list`. Python: write a `ListNode` class.',
      scene: { kind: 'linked-list', data: [1, 2, 3, 4] },
    },
  ],
  devNotes: [
    'Draw the boxes and arrows before coding any pointer manipulation, and update the drawing line by line as you trace.',
    'Test with an empty list (`None` / `nullptr`), a single node, two nodes, and when the head or tail is the node being changed.',
    'Loop guards: `while cur` to visit every node, `while cur and cur.next` (C++ `cur && cur->next`) when you look one ahead.',
    'In C++, `delete` nodes you unlink (or say you would) and never dereference a pointer after deleting it; in Python, unlinked nodes are garbage-collected.',
  ],
  interview: [
    {
      q: 'Merge two sorted linked lists into one sorted list.',
      a: 'Use a dummy head and a `tail` pointer. While both lists have nodes, attach the smaller head to `tail` and advance that list; then attach whatever remains. Nodes are reused, so **O(n + m) time, O(1) extra space**.\n\n```python\ndef merge(a: "ListNode | None", b: "ListNode | None") -> "ListNode | None":\n    dummy = tail = ListNode()\n    while a and b:\n        if a.val <= b.val:\n            tail.next, a = a, a.next\n        else:\n            tail.next, b = b, b.next\n        tail = tail.next\n    tail.next = a or b\n    return dummy.next\n```\n```cpp\nListNode* merge(ListNode* a, ListNode* b) {\n    ListNode dummy(0);\n    ListNode* tail = &dummy;\n    while (a && b) {\n        if (a->val <= b->val) { tail->next = a; a = a->next; }\n        else { tail->next = b; b = b->next; }\n        tail = tail->next;\n    }\n    tail->next = a ? a : b;\n    return dummy.next;\n}\n```',
    },
    {
      q: 'When would you use a linked list instead of an array?',
      a: 'When the workload is dominated by inserting and deleting at positions I already have a reference to (or at the front), and I rarely need random access. Examples: an LRU cache (doubly linked list + hash map gives O(1) move-to-front and eviction), free lists in allocators, and queues without amortized resize spikes. For most other cases, a dynamic array is faster because of contiguous memory and cache locality, even when Big-O looks the same.',
    },
    {
      q: 'Delete a node from a singly linked list when you are given only that node (not the head).',
      a: 'You cannot reach the previous node, so copy the **next** node’s value into this node and unlink the next node: `node.val = node.next.val; node.next = node.next.next`. That is **O(1)**. It only works if the node is not the tail, and it changes which node object holds which value, so mention that trade-off (external references to the next node now point to a removed node).',
    },
  ],
  pitfalls: [
    'Overwriting `cur.next` before saving it, which cuts off the rest of the list.',
    'Forgetting the head special case on delete or insert (use a dummy node).',
    'Advancing the pointer after a deletion in “remove all matches”, which skips consecutive matches.',
    'Dereferencing `None` / `nullptr`: check `cur.next` exists before using `cur.next.val`.',
  ],
};

/* ───────────────────────── Lesson: Stacks (LinearDS) ───────────────────────── */
const stacks: Lesson = {
  id: 'ds-stacks',
  title: 'Stacks',
  minutes: 11,
  level: 'Beginner',
  summary: 'A stack only lets you add and remove at the top: last in, first out. That simple rule powers undo buttons, the call stack and bracket matching.',
  bigIdea: 'A stack is like a pile of plates: you put new plates on top and always take the top one off first.',
  learn: [
    'What LIFO means',
    'The three operations: push, pop and peek, all O(1)',
    'How to use a stack in Python (`list`) and C++ (`std::stack`)',
    'Where stacks appear: undo, the call stack, matching brackets',
    'The edge cases that break stack code',
  ],
  visual: { type: 'custom', widget: 'LinearDS' },
  steps: [
    {
      label: 'Undo',
      tag: 'problem',
      title: 'How does the undo button know?',
      body:
        'You type “cat”, then delete it, then type “dog”. Press **undo** and the last thing you did is reversed first. Press again, and the one before that. Undo always reverses the **most recent** action. The structure that remembers things in that order is called a **stack**.',
      analogy: 'Think of a pile of plates. The last plate you put on the pile is the first one you take off.',
      deeper:
        'Many problems need the **most recent unfinished** item: the last action (undo), the last opened bracket (matching), the function that called you (the call stack), the last unvisited node (DFS).\n\nA **stack** is an abstract data type with exactly that access rule. The default demo: push 3, push 7, push 1, pop (removes 1), peek (sees 7), push 9.',
      scene: { kind: 'stack' },
    },
    {
      label: 'LIFO',
      tag: 'concept',
      title: 'Last in, first out (LIFO)',
      body:
        'A stack follows one rule: **last in, first out**, or **LIFO** for short. You can only add to the **top** and only remove from the top. You never reach into the middle. That sounds limiting, but it makes every action quick, and it matches lots of real problems.',
      analogy: 'You can’t pull a plate from the bottom of the pile without the pile crashing down. You always take the top one.',
      deeper:
        'LIFO contrasts with a queue’s FIFO (first in, first out). Because all work happens at one end, a stack is easily built on a dynamic array (top = the end) or a singly linked list (top = the head), with **O(1)** operations either way.\n\nThinking “what do I need most recently?” is the trigger: if the answer depends on the latest unmatched or unprocessed element, reach for a stack.',
      callout: { kind: 'key', text: 'Stack = LIFO: the newest item leaves first. Queue = FIFO: the oldest item leaves first.' },
      scene: { kind: 'stack', data: [3, 7] },
    },
    {
      label: 'Operations',
      tag: 'technique',
      title: 'push, pop and peek',
      body:
        'A stack has three main actions. **Push** puts a new item on top. **Pop** removes the top item and gives it to you. **Peek** (also called top) looks at the top item without removing it. You can also ask if it is empty. Each of these takes the same tiny time: **O(1)**.',
      analogy: 'Push: add a plate. Pop: take the top plate away. Peek: look at the top plate without lifting it.',
      deeper:
        '- `push(x)`: O(1) amortized (array) / O(1) (linked list).\n- `pop()`: O(1); **error on an empty stack**.\n- `peek()` / `top()`: O(1); also invalid when empty.\n- `isEmpty()`, `size()`: O(1).\n\nSearching a stack for an arbitrary value is not a stack operation; if you need it, you probably need a different structure (or an extra set).',
      scene: { kind: 'stack', data: [3, 7, 1] },
    },
    {
      label: 'In code',
      tag: 'technique',
      title: 'Stacks in Python and C++',
      body:
        'Python has no special stack type; a normal **list** works perfectly. `append` pushes on the end, `pop()` removes from the end, and `stack[-1]` peeks. C++ has **std::stack**, with `push`, `pop` and `top`. In C++, `pop()` removes the item but does not return it, so read `top()` first.',
      analogy: 'Any shelf can be a plate pile, as long as you only ever use one end of it.',
      deeper:
        '```python\nstack: list[int] = []\nstack.append(3)          # push\nstack.append(7)\ntop = stack[-1]          # peek -> 7\nx = stack.pop()          # pop  -> 7\nif not stack:            # empty check\n    pass\n```\n```cpp\n#include <stack>\n\nint main() {\n    std::stack<int> st;\n    st.push(3);              // push\n    st.push(7);\n    int top = st.top();      // peek -> 7\n    st.pop();                // pop (returns void!)\n    if (st.empty()) { }      // empty check\n}\n```\n\nA `std::vector` with `push_back` / `back` / `pop_back` also works and lets you iterate the contents. Never use `list.pop(0)` or `insert(0, x)` in Python for a stack: the top must be at the **end**.',
      callout: { kind: 'warn', text: 'Calling `pop()` or `top()` on an empty stack crashes in Python (IndexError) and is undefined behaviour in C++. Always check `empty` first.' },
      scene: { kind: 'stack', data: [5, 6] },
    },
    {
      label: 'Call stack',
      tag: 'example',
      title: 'The call stack inside every program',
      body:
        'When a function calls another function, the computer must remember where to come back to. It pushes a note, called a **frame**, onto the **call stack**. When the inner function finishes, its frame is popped and the program carries on where it left off. Recursion is just many frames piled up.',
      analogy: 'Reading a book, you look up a word in the dictionary, which sends you to an encyclopedia. You stack bookmarks, then return to each book in reverse order.',
      deeper:
        'Each frame holds the function’s local variables and its return address. `f(3)` calling `f(2)` calling `f(1)` gives a stack `[f(3), f(2), f(1)]`; they return in reverse order. Recursion depth is therefore **stack space**: O(depth).\n\nToo many frames overflow the stack (`RecursionError` in Python at about 1,000 frames, a crash in C++). Any recursive DFS can be rewritten with an explicit stack:\n\n```python\ndef dfs_order(graph: dict[str, list[str]], start: str) -> list[str]:\n    order, seen, stack = [], {start}, [start]\n    while stack:\n        node = stack.pop()\n        order.append(node)\n        for nb in reversed(graph[node]):\n            if nb not in seen:\n                seen.add(nb)\n                stack.append(nb)\n    return order\n```\n```cpp\n#include <algorithm>\n#include <map>\n#include <set>\n#include <stack>\n#include <string>\n#include <vector>\n\nstd::vector<std::string> dfsOrder(std::map<std::string, std::vector<std::string>>& g, const std::string& start) {\n    std::vector<std::string> order;\n    std::set<std::string> seen{start};\n    std::stack<std::string> st;\n    st.push(start);\n    while (!st.empty()) {\n        std::string node = st.top(); st.pop();\n        order.push_back(node);\n        for (auto it = g[node].rbegin(); it != g[node].rend(); ++it)\n            if (seen.insert(*it).second) st.push(*it);\n    }\n    return order;\n}\n```',
      scene: { kind: 'stack', data: [1, 2, 3, 4] },
    },
    {
      label: 'Brackets',
      tag: 'example',
      title: 'Matching brackets with a stack',
      body:
        'Is “({[]})” correctly bracketed? Read it left to right. Every **opening** bracket goes onto the stack. Every **closing** bracket must match the bracket on top: if it does, pop it. At the end, the stack must be empty. Here, everything matches, so the string is valid.',
      analogy: 'Like Russian dolls: the last doll you opened must be the first one you close again.',
      deeper:
        'Valid Parentheses: push openers; on a closer, the stack must be non-empty and its top must be the matching opener. Finally the stack must be empty. **O(n) time, O(n) space**.\n\n```python\ndef is_valid(s: str) -> bool:\n    pairs = {")": "(", "]": "[", "}": "{"}\n    stack: list[str] = []\n    for ch in s:\n        if ch in pairs:                       # closing bracket\n            if not stack or stack[-1] != pairs[ch]:\n                return False\n            stack.pop()\n        else:                                 # opening bracket\n            stack.append(ch)\n    return not stack                          # nothing left open\n```\n```cpp\n#include <stack>\n#include <string>\n\nbool isValid(const std::string& s) {\n    std::stack<char> st;\n    for (char ch : s) {\n        if (ch == \'(\' || ch == \'[\' || ch == \'{\') { st.push(ch); continue; }\n        if (st.empty()) return false;\n        char open = st.top(); st.pop();\n        if ((ch == \')\' && open != \'(\') || (ch == \']\' && open != \'[\') ||\n            (ch == \'}\' && open != \'{\')) return false;\n    }\n    return st.empty();                        // nothing left open\n}\n```',
      scene: { kind: 'valid-parens' },
    },
    {
      label: 'Crossed',
      tag: 'example',
      title: 'When brackets cross: “([)]”',
      body:
        'Now try “([)]”. Push “(”, push “[”. Next comes “)”. The top of the stack is “[”, which does **not** match “)”. So the string is invalid, even though it has the right number of each bracket. Just counting brackets is not enough: the **order** of opening and closing matters, and a stack checks it.',
      analogy: 'You opened the big doll and then the small doll. Trying to close the big doll first, while the small one is still open, doesn’t work.',
      deeper:
        'Counting alone (one counter per bracket type) would accept `([)]`, because each type has one opener and one closer. The stack enforces **proper nesting**: the most recently opened bracket must close first.\n\nWith a **single** bracket type, a counter is enough: increment on `(`, decrement on `)`, fail if it goes negative, and require 0 at the end (O(1) space). Different types need the stack.',
      scene: { kind: 'valid-parens', data: '([)]' },
    },
    {
      label: 'Uses',
      tag: 'tradeoff',
      title: 'Where stacks show up',
      body:
        'Stacks appear all over: undo and redo, the browser back button, checking brackets in code, working out maths like “3 + 4 × 2”, and exploring mazes deeply before backing up. A clever version, the **monotonic stack**, finds the next bigger number for every item in one pass.',
      analogy: 'Wherever you need to “go back to the most recent thing”, there is a pile of plates hiding in the solution.',
      deeper:
        'Stack signals in a problem:\n\n- **nesting / matching**: brackets, tags, decoding `3[a2[c]]`;\n- **most recent unresolved item**: next greater element, daily temperatures, stock span (monotonic stack);\n- **expression evaluation**: Reverse Polish Notation, basic calculator;\n- **backtracking / DFS** without recursion;\n- **undo / back** history (often two stacks for undo + redo).\n\nNext greater element of `[2, 1, 2, 4, 3]` is `[4, 2, 4, -1, -1]`, computed in O(n) because each index is pushed and popped at most once.',
      scene: { kind: 'monotonic-stack' },
    },
    {
      label: 'Edges',
      tag: 'concept',
      title: 'Edge cases that break stack code',
      body:
        'Most stack bugs happen at the edges. What if a closing bracket comes first, when the stack is empty? What if openers are left over at the end, like “(()”? What if the input is empty? A safe stack solution checks for an empty stack **before** every pop, and checks it is empty at the very end.',
      analogy: 'Before taking a plate, look: is there a plate at all? And when you finish, check that no plates were left behind.',
      deeper:
        'Test cases for Valid Parentheses:\n\n- `""` → valid (empty string, empty stack);\n- `")"` → invalid (closer on empty stack);\n- `"(()"` → invalid (an opener left over at the end);\n- `"([)]"` → invalid (wrong order);\n- `"({[]})"` → valid.\n\nAn odd-length string can be rejected immediately. In C++, calling `top()` / `pop()` on an empty `std::stack` is undefined behaviour, not an exception, so the empty check is mandatory.',
      scene: { kind: 'valid-parens', data: '(()' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A stack is LIFO: last in, first out.\n- Push, pop and peek are all O(1).\n- Python: use a list. C++: use `std::stack`.\n- Stacks power undo, the call stack and bracket matching.\n- Always check for an empty stack before popping, and at the end.',
      deeper:
        '- Push/pop/peek/empty O(1); built on a dynamic array (top = end) or a linked list (top = head).\n- Python `append` / `pop()` / `[-1]`; C++ `push` / `top` / `pop` (void).\n- Recursion = implicit call stack; depth costs O(depth) space.\n- Stack signals: nesting, most-recent-unresolved, expression evaluation, iterative DFS.',
      scene: { kind: 'stack', data: [9] },
    },
  ],
  devNotes: [
    'In Python, keep the top at the end of the list (`append` / `pop()`), never at index 0.',
    'C++ `std::stack::pop()` returns `void`; read `top()` first. Use `std::vector` as a stack if you need to iterate it.',
    'Push indices instead of values when you later need positions or distances (daily temperatures, largest rectangle in histogram).',
    'For a min-stack, store `(value, current_min)` pairs so `getMin()` is O(1).',
  ],
  interview: [
    {
      q: 'Design a stack that supports push, pop, top and getMin, all in O(1).',
      a: 'Store pairs `(value, min_so_far)`. On push, the new min is `min(value, current top’s min)`. Pop removes the pair, which automatically restores the previous minimum. Every operation is **O(1)** time, O(n) space.\n\n```python\nclass MinStack:\n    def __init__(self):\n        self.st: list[tuple[int, int]] = []\n\n    def push(self, x: int) -> None:\n        m = min(x, self.st[-1][1]) if self.st else x\n        self.st.append((x, m))\n\n    def pop(self) -> None:\n        self.st.pop()\n\n    def top(self) -> int:\n        return self.st[-1][0]\n\n    def get_min(self) -> int:\n        return self.st[-1][1]\n```\n```cpp\n#include <algorithm>\n#include <utility>\n#include <vector>\n\nclass MinStack {\n    std::vector<std::pair<int, int>> st;   // (value, min so far)\npublic:\n    void push(int x) { st.push_back({x, st.empty() ? x : std::min(x, st.back().second)}); }\n    void pop() { st.pop_back(); }\n    int top() { return st.back().first; }\n    int getMin() { return st.back().second; }\n};\n```',
    },
    {
      q: 'Evaluate an expression in Reverse Polish Notation, e.g. ["2","1","+","3","*"].',
      a: 'Scan tokens. Numbers are pushed. For an operator, pop `b` then `a` (order matters for `-` and `/`), compute `a op b` and push the result. The last value on the stack is the answer: (2 + 1) × 3 = 9. **O(n) time, O(n) space**. For division, truncate toward zero: `int(a / b)` in Python, plain `/` on ints in C++.',
    },
    {
      q: 'Why can recursion cause a stack overflow, and how do you avoid it?',
      a: 'Every call pushes a frame (locals, return address) on the call stack, which has a fixed size (often 1–8 MB; Python also caps depth at about 1,000 frames). Recursing once per element on a 10^5 element list or a degenerate tree overflows it. Fixes: rewrite with an explicit stack (iterative DFS), use iteration for tail-recursive logic, use a balanced structure to keep depth O(log n), or (Python) raise `sys.setrecursionlimit` carefully.',
    },
  ],
  pitfalls: [
    'Popping or peeking an empty stack (check first, especially when the input starts with a closer).',
    'Forgetting to check that the stack is empty at the end, which accepts inputs like "(()".',
    'Popping operands in the wrong order for non-commutative operators (`-`, `/`).',
    'Expecting `std::stack::pop()` to return the value.',
  ],
};

/* ───────────────────────── Lesson: Queues & deques (LinearDS) ───────────────────────── */
const queues: Lesson = {
  id: 'ds-queues-deques',
  title: 'Queues & Deques',
  minutes: 12,
  level: 'Beginner',
  summary: 'A queue serves items in arrival order (first in, first out); a deque lets you add and remove at both ends. Both power BFS, scheduling and sliding-window tricks.',
  bigIdea: 'A queue is like the line at a ticket counter: people join at the back and are served from the front, in the order they arrived.',
  learn: [
    'What FIFO means: enqueue at the back, dequeue at the front',
    'Why `list.pop(0)` is O(n), and what to use instead',
    'Python `collections.deque` vs C++ `std::queue` and `std::deque`',
    'How a circular buffer makes a fixed-size queue',
    'Where queues are used: BFS, scheduling, buffering',
  ],
  visual: { type: 'custom', widget: 'LinearDS' },
  steps: [
    {
      label: 'Line',
      tag: 'problem',
      title: 'Fair service: first come, first served',
      body:
        'A printer gets jobs from five people. Which job should it print first? The fair answer is the one that arrived **first**. A stack would serve the newest job first, which is unfair. We need a structure where items come out in the same order they went in. That is a **queue**.',
      analogy: 'At a ticket counter, the person who has waited longest is served next. Nobody pushes in at the front.',
      deeper:
        'A **queue** is an abstract data type with **FIFO** order: `enqueue` adds at the back (tail), `dequeue` removes from the front (head). It models anything processed in arrival order: print jobs, network packets, requests waiting for a worker, and the frontier of a breadth-first search.\n\nAll core operations should be **O(1)**, and that is exactly where a naive array implementation goes wrong.',
      scene: { kind: 'queue' },
    },
    {
      label: 'FIFO',
      tag: 'concept',
      title: 'FIFO: in at the back, out at the front',
      body:
        'A queue follows **first in, first out**, or **FIFO**. **Enqueue** means joining at the back. **Dequeue** means leaving from the front. **Peek** looks at who is at the front without removing them. Items in the middle wait their turn. Each action should take O(1) time.',
      analogy: 'New people join the back of the line. The person at the front buys a ticket and leaves. Everyone else shuffles forward.',
      deeper:
        '- `enqueue(x)` / `push` / `append`: add at the back, O(1).\n- `dequeue()` / `pop` / `popleft`: remove from the front, O(1).\n- `front()` / `peek`: O(1).\n- `empty()`, `size()`: O(1).\n\nEnqueue 1, 2, 3 then dequeue → 1 comes out first. Compare with a stack, where 3 would come out first.',
      callout: { kind: 'key', text: 'Queue = FIFO: oldest leaves first. Use it whenever order of arrival matters, or to explore level by level (BFS).' },
      scene: { kind: 'queue', data: [1, 2, 3] },
    },
    {
      label: 'pop(0)',
      tag: 'tradeoff',
      title: 'Why `list.pop(0)` is slow',
      body:
        'You could use a Python list as a queue: `append` to join, `pop(0)` to leave. But a list is an array, and removing item 0 makes every other item shift one place left. With a million items, each dequeue moves a million items! That is **O(n)** per dequeue, so a whole program can become O(n²).',
      analogy: 'Imagine everyone in a line of a thousand people taking one step forward every single time someone is served. It works, but it is a lot of shuffling.',
      deeper:
        '`list.pop(0)` and `list.insert(0, x)` are O(n) because of shifting. Processing n items with `pop(0)` costs `n + (n−1) + … ≈ n²/2` moves. A BFS over 10^5 nodes written with `pop(0)` can be dramatically slower than one using `deque.popleft()`.\n\nThe same applies in C++: `vector.erase(v.begin())` is O(n). Use a structure designed for O(1) removal at the front.',
      callout: { kind: 'warn', text: 'Never use `list.pop(0)` as a queue in Python interviews. Use `collections.deque` and `popleft()`.' },
      scene: { kind: 'queue', data: [5, 6, 7, 8] },
    },
    {
      label: 'deque',
      tag: 'technique',
      title: 'collections.deque, std::queue and std::deque',
      body:
        'Python’s **collections.deque** is built for this: `append` adds at the back and `popleft` removes from the front, both O(1). In C++, **std::queue** gives `push`, `front` and `pop`. Under the hood it uses **std::deque**, which can also add and remove at both ends quickly.',
      analogy: 'Instead of making everyone step forward, the ticket seller simply walks to the next person. Nobody moves; only the “front” marker does.',
      deeper:
        '```python\nfrom collections import deque\n\nq = deque()\nq.append(1)              # enqueue at back: O(1)\nq.append(2)\nfront = q[0]             # peek: O(1)\nx = q.popleft()          # dequeue front: O(1) -> 1\nsize = len(q)\n```\n```cpp\n#include <queue>\n\nint main() {\n    std::queue<int> q;\n    q.push(1);               // enqueue at back: O(1)\n    q.push(2);\n    int front = q.front();   // peek: O(1)\n    q.pop();                 // dequeue front (returns void)\n    size_t size = q.size();\n}\n```\n\n`deque` is implemented as a doubly linked list of fixed-size blocks (CPython) or an array of blocks (`std::deque`), so both ends are O(1). Indexing the middle of a Python deque is O(n).',
      scene: { kind: 'deque' },
    },
    {
      label: 'Both ends',
      tag: 'concept',
      title: 'A deque: a queue with two doors',
      body:
        'A **deque** (say “deck”, short for double-ended queue) lets you add or remove at **both** the front and the back, all in O(1). It can act as a stack, a queue, or both at once. Some clever patterns, like finding the biggest number in every window of a list, need exactly that.',
      analogy: 'A line where people can join or leave at either end, like a train carriage with doors at both ends.',
      deeper:
        '- Python: `append`, `appendleft`, `pop`, `popleft`, `q[0]`, `q[-1]`, `deque(maxlen=k)` (auto-drops from the other end).\n- C++: `push_back`, `push_front`, `pop_back`, `pop_front`, `front()`, `back()`; `std::deque` also has O(1) random access `d[i]`.\n\nUses: 0-1 BFS (push weight-0 edges to the front), the monotonic deque for Sliding Window Maximum, palindrome checks from both ends, work-stealing schedulers.',
      scene: { kind: 'deque', data: [2, 4, 6] },
    },
    {
      label: 'Circular',
      tag: 'technique',
      title: 'Circular buffers: a queue in a ring',
      body:
        'A neat trick for a fixed-size queue: use an array and treat it as a **ring**. Keep a **head** index for the front and a count of items. When the back reaches the end of the array, it wraps around to slot 0. Nothing ever shifts, so every action is O(1).',
      analogy: 'A sushi conveyor belt: plates go round in a loop. The chef puts plates on one spot and diners take them from another, and the belt never runs out of track.',
      deeper:
        'Indices wrap with `% capacity`. Track `head` and `size` (tracking `size` avoids the “full vs empty look the same” ambiguity of using only head and tail).\n\n```python\nclass CircularQueue:\n    def __init__(self, k: int):\n        self.buf = [0] * k\n        self.head = 0\n        self.size = 0\n\n    def enqueue(self, x: int) -> bool:\n        if self.size == len(self.buf):\n            return False                           # full\n        self.buf[(self.head + self.size) % len(self.buf)] = x\n        self.size += 1\n        return True\n\n    def dequeue(self) -> int | None:\n        if self.size == 0:\n            return None                            # empty\n        x = self.buf[self.head]\n        self.head = (self.head + 1) % len(self.buf)\n        self.size -= 1\n        return x\n```\n```cpp\n#include <vector>\n\nclass CircularQueue {\n    std::vector<int> buf;\n    int head = 0, size = 0;\npublic:\n    CircularQueue(int k) : buf(k) {}\n    bool enqueue(int x) {\n        if (size == (int)buf.size()) return false;   // full\n        buf[(head + size) % buf.size()] = x;\n        ++size;\n        return true;\n    }\n    bool dequeue(int& out) {\n        if (size == 0) return false;                 // empty\n        out = buf[head];\n        head = (head + 1) % buf.size();\n        --size;\n        return true;\n    }\n};\n```',
      scene: { kind: 'queue', data: [10, 20, 30, 40, 50] },
    },
    {
      label: 'BFS',
      tag: 'example',
      title: 'BFS: exploring in waves with a queue',
      body:
        '**Breadth-first search** (BFS) explores a map or network in waves: first the start, then everything one step away, then two steps, and so on. A queue makes that happen naturally. Take the oldest place out, add its unvisited neighbours to the back, repeat. This finds the **shortest path** when every step costs the same.',
      analogy: 'Like ripples spreading from a stone dropped in a pond: the nearest ring first, then the next ring out.',
      deeper:
        'BFS template: mark the start visited, enqueue it, then repeatedly dequeue, process and enqueue unvisited neighbours (mark when **enqueuing** so no node enters twice). **O(V + E)** time, O(V) space.\n\n```python\nfrom collections import deque\n\ndef bfs_dist(graph: dict[int, list[int]], start: int) -> dict[int, int]:\n    dist = {start: 0}\n    q = deque([start])\n    while q:\n        node = q.popleft()\n        for nb in graph[node]:\n            if nb not in dist:              # mark when enqueuing\n                dist[nb] = dist[node] + 1\n                q.append(nb)\n    return dist\n```\n```cpp\n#include <queue>\n#include <unordered_map>\n#include <vector>\n\nstd::unordered_map<int, int> bfsDist(std::unordered_map<int, std::vector<int>>& g, int start) {\n    std::unordered_map<int, int> dist{{start, 0}};\n    std::queue<int> q;\n    q.push(start);\n    while (!q.empty()) {\n        int node = q.front(); q.pop();\n        for (int nb : g[node])\n            if (!dist.count(nb)) {          // mark when enqueuing\n                dist[nb] = dist[node] + 1;\n                q.push(nb);\n            }\n    }\n    return dist;\n}\n```',
      scene: { kind: 'queue', data: [1, 2, 3, 4, 5, 6] },
    },
    {
      label: 'Uses',
      tag: 'example',
      title: 'Scheduling, buffers and sliding windows',
      body:
        'Queues are everywhere in computers. The operating system keeps a queue of programs waiting for the processor. Keyboards, printers and video streams use queues as **buffers** to smooth out bursts. A deque even helps find the biggest number in every stretch of k numbers, in one pass.',
      analogy: 'Like a waiting room: patients arrive in bursts, but the doctor sees them one at a time, in order.',
      deeper:
        'Real-world queues: CPU round-robin scheduling (a ready queue), message queues (Kafka, RabbitMQ), network router buffers, producer-consumer pipelines, rate limiters (“requests in the last 60 seconds”: enqueue timestamps, dequeue old ones).\n\nInterview uses: BFS on graphs, grids and trees (level-order traversal), multi-source BFS (rotting oranges), topological sort (Kahn’s algorithm), and the **monotonic deque** for Sliding Window Maximum: for `[1, 3, -1, -3, 5]` with window 3, the maxima are `[3, 3, 5]` in O(n).',
      scene: { kind: 'deque', data: [1, 3, -1, -3, 5] },
    },
    {
      label: 'Choose',
      tag: 'tradeoff',
      title: 'Stack, queue or deque?',
      body:
        'Ask one question: which item do I need next? If it is the **newest**, use a stack. If it is the **oldest**, use a queue. If you need both ends, use a deque. If you need the **smallest** or **biggest** each time, none of these fit: that is a job for a heap, coming later.',
      analogy: 'Plates (newest first), a ticket line (oldest first), a two-door train carriage (either end), or an emergency room that serves the most urgent patient first (a heap).',
      deeper:
        '- **Stack (LIFO)**: DFS, undo, matching, monotonic stack.\n- **Queue (FIFO)**: BFS, shortest path in unweighted graphs, scheduling, buffering.\n- **Deque**: both-end access, sliding window max/min, 0-1 BFS.\n- **Priority queue (heap)**: smallest/largest first; Dijkstra, top-K, merge K sorted lists. Python `heapq`, C++ `std::priority_queue`.\n\nAll of stack/queue/deque give O(1) end operations; a heap gives O(log n) push/pop.',
      scene: { kind: 'stack' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A queue is FIFO: join at the back, leave from the front.\n- `list.pop(0)` shifts everything: O(n). Use `collections.deque`.\n- C++: `std::queue` for queues, `std::deque` for both ends.\n- A circular buffer is a fixed-size queue in a ring.\n- Queues power BFS, scheduling and buffers.',
      deeper:
        '- Queue/deque end operations O(1); Python deque middle indexing O(n).\n- Python: `deque.append` / `popleft` / `appendleft` / `pop`, `maxlen`. C++: `std::queue` (`push`, `front`, `pop` returns void), `std::deque` (both ends + random access).\n- Circular buffer: `(head + size) % cap`, track size to tell full from empty.\n- BFS: mark visited when enqueuing; O(V + E).',
      scene: { kind: 'deque', data: [1] },
    },
  ],
  devNotes: [
    'Python: `from collections import deque`, then `append` / `popleft`. Never use `list.pop(0)` for a queue.',
    'In BFS, mark nodes as visited when you **enqueue** them, not when you dequeue, or the same node can be added many times.',
    'For level-by-level processing (level-order traversal, minimum steps), loop `for _ in range(len(q))` to handle exactly one level per round.',
    'C++ `std::queue::pop()` returns void; read `front()` first. `std::queue` has no iteration or `clear()`; swap with an empty queue to clear it.',
  ],
  interview: [
    {
      q: 'Implement a queue using two stacks.',
      a: 'Keep an `in` stack for enqueues and an `out` stack for dequeues. To dequeue or peek, if `out` is empty, pop everything from `in` and push it onto `out` (this reverses the order, so the oldest item ends up on top). Each element moves at most once between stacks, so every operation is **amortized O(1)**.\n\n```python\nclass MyQueue:\n    def __init__(self):\n        self.inp: list[int] = []\n        self.out: list[int] = []\n\n    def push(self, x: int) -> None:\n        self.inp.append(x)\n\n    def pop(self) -> int:\n        self.peek()\n        return self.out.pop()\n\n    def peek(self) -> int:\n        if not self.out:\n            while self.inp:\n                self.out.append(self.inp.pop())\n        return self.out[-1]\n```\n```cpp\n#include <stack>\n\nclass MyQueue {\n    std::stack<int> in, out;\npublic:\n    void push(int x) { in.push(x); }\n    int peek() {\n        if (out.empty())\n            while (!in.empty()) { out.push(in.top()); in.pop(); }\n        return out.top();\n    }\n    int pop() { int x = peek(); out.pop(); return x; }\n};\n```',
    },
    {
      q: 'Why does BFS find the shortest path in an unweighted graph, and why does it need a queue?',
      a: 'The FIFO queue makes BFS process nodes in non-decreasing order of distance: all nodes at distance d are dequeued before any node at distance d + 1, because they were enqueued earlier. So the first time a node is reached, it is reached by a shortest path. A stack would explore deep paths first (DFS) and could reach a node by a longer route first. Time is O(V + E). With weighted edges you need Dijkstra (a priority queue) instead.',
    },
    {
      q: 'Count the requests in the last 3000 ms (Number of Recent Calls).',
      a: 'Keep a deque of timestamps. On each `ping(t)` (timestamps increase), append `t`, then pop from the front while the front is `< t − 3000`; the deque length is the answer. Each timestamp is appended and removed once, so it is **amortized O(1)** per call and O(w) space for the window.\n\n```python\nfrom collections import deque\n\nclass RecentCounter:\n    def __init__(self):\n        self.q: deque[int] = deque()\n\n    def ping(self, t: int) -> int:\n        self.q.append(t)\n        while self.q[0] < t - 3000:\n            self.q.popleft()\n        return len(self.q)\n```\n```cpp\n#include <queue>\n\nclass RecentCounter {\n    std::queue<int> q;\npublic:\n    int ping(int t) {\n        q.push(t);\n        while (q.front() < t - 3000) q.pop();\n        return q.size();\n    }\n};\n```',
    },
  ],
  pitfalls: [
    'Using `list.pop(0)` (or `vector.erase(begin())`) for dequeues, which makes each one O(n).',
    'Marking BFS nodes visited only when dequeued, which lets duplicates flood the queue.',
    'Confusing full and empty in a circular buffer when tracking only head and tail; track the size too.',
    'Dequeuing from an empty queue: check `if q` / `!q.empty()` first.',
  ],
};

const chapter: Chapter = {
  id: 'ds-core2',
  num: 3,
  title: 'Core Structures: Linked Lists, Stacks & Queues',
  blurb: 'Chains of nodes, last-in-first-out stacks and first-in-first-out queues: how they work, what they cost, and where interviews use them.',
  lessons: [linkedLists, stacks, queues],
  quiz: [
    {
      q: 'What is the time complexity of inserting a new node at the head of a singly linked list?',
      options: ['O(n)', 'O(log n)', 'O(1)', 'O(n²)'],
      answer: 2,
      explain: 'Create the node, point it at the old head and make it the head: two pointer updates, independent of length.',
    },
    {
      q: 'Why do many linked-list solutions start with a dummy (sentinel) node?',
      options: [
        'It makes the list doubly linked',
        'It gives the real head a predecessor, so changing the head needs no special case',
        'It makes searching O(1)',
        'It stores the list’s length',
      ],
      answer: 1,
      explain: 'With a dummy before the head, deleting or inserting at the front uses the same code as anywhere else; return `dummy.next`.',
    },
    {
      q: 'A stack receives: push 3, push 7, push 1, pop, peek. What does peek return?',
      options: ['7', '3', '1', 'The stack is empty'],
      answer: 0,
      explain: 'After pushing 3, 7, 1 the top is 1; pop removes it, so the top is now 7.',
    },
    {
      q: 'Which string does a stack-based Valid Parentheses check reject, even though every bracket type is balanced in count?',
      options: ['"()[]{}"', '"({[]})"', '""', '"([)]"'],
      answer: 3,
      explain: 'When ")" arrives, the top of the stack is "[", which does not match. Correct nesting order matters, not just counts.',
    },
    {
      q: 'Why should you avoid `list.pop(0)` as a queue in Python?',
      options: [
        'It removes the last element, not the first',
        'It shifts every remaining element left, so each dequeue is O(n)',
        'It is not allowed on lists',
        'It sorts the list first',
      ],
      answer: 1,
      explain: 'A list is a dynamic array; removing index 0 moves all other elements. `collections.deque.popleft()` is O(1).',
    },
    {
      q: 'You need to explore a grid and find the minimum number of steps from start to exit, where every move costs 1. Which structure drives the search?',
      options: ['A stack (DFS)', 'A hash map only', 'A queue (BFS)', 'A sorted array'],
      answer: 2,
      explain: 'BFS with a FIFO queue visits cells in order of distance, so the first time it reaches the exit is via a shortest path.',
    },
    {
      q: 'A circular buffer of capacity 4 has head = 3 and size = 2. At which index does the next enqueue write?',
      options: ['1', '5', '0', '3'],
      answer: 0,
      explain: 'The write position is (head + size) % capacity = (3 + 2) % 4 = 1. The indices wrap around the ring.',
    },
  ],
  terms: {
    LIFO: { full: 'Last In, First Out', desc: 'The stack rule: the most recently added item is removed first.' },
    FIFO: { full: 'First In, First Out', desc: 'The queue rule: the oldest item is removed first.' },
    BFS: { full: 'Breadth-First Search', desc: 'Explores a graph level by level using a queue; finds shortest paths in unweighted graphs.' },
    DFS: { full: 'Depth-First Search', desc: 'Explores a graph as deep as possible before backtracking, using recursion or a stack.' },
    LRU: { full: 'Least Recently Used', desc: 'A cache eviction policy that removes the entry unused for the longest time; built from a hash map plus a doubly linked list.' },
  },
};

export default chapter;
