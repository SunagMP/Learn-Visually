import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Arrays (topology: memory cells) ───────────────────────── */
const ROW_B = ['b0', 'b1', 'b2', 'b3', 'b4'];
const ROW_A = ['a0', 'a1', 'a2', 'a3', 'a4'];

const arrays: Lesson = {
  id: 'ds-arrays',
  title: 'Arrays & Dynamic Arrays',
  minutes: 12,
  level: 'Beginner',
  summary: 'An array stores items side by side in memory, which makes jumping to any position instant but inserting in the middle slow.',
  bigIdea: 'An array is like a row of numbered lockers in a school corridor: you can walk straight to locker 37, but squeezing a new locker into the middle means shifting all the others.',
  learn: [
    'How an array sits in memory and why indexing is O(1)',
    'Why inserting or deleting in the middle costs O(n)',
    'How dynamic arrays grow by doubling',
    'Python `list` vs C++ `std::vector`, and 2D arrays',
    'When an array is the right choice',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'a0', kind: 'ram', x: 100, y: 170, label: '[0] = 10', sub: '@1000', info: 'Index 0 lives at the start address of the array.' },
      { id: 'a1', kind: 'ram', x: 240, y: 170, label: '[1] = 20', sub: '@1004', info: 'Each int takes 4 bytes, so the next one starts 4 bytes later.' },
      { id: 'a2', kind: 'ram', x: 380, y: 170, label: '[2] = 30', sub: '@1008', info: 'Address = start + index × element size.' },
      { id: 'a3', kind: 'ram', x: 520, y: 170, label: '[3] = 40', sub: '@1012', info: '1000 + 3 × 4 = 1012: one multiplication, no searching.' },
      { id: 'a4', kind: 'ram', x: 660, y: 170, label: '[4] = 50', sub: '@1016', info: 'The last element. Appending writes right after it, if there is room.' },
      { id: 'b0', kind: 'ram', x: 100, y: 340, label: 'new [0]', sub: '@2000', info: 'A new, twice-as-big block somewhere else in memory.' },
      { id: 'b1', kind: 'ram', x: 240, y: 340, label: 'new [1]', sub: '@2004' },
      { id: 'b2', kind: 'ram', x: 380, y: 340, label: 'new [2]', sub: '@2008' },
      { id: 'b3', kind: 'ram', x: 520, y: 340, label: 'new [3]', sub: '@2012' },
      { id: 'b4', kind: 'ram', x: 660, y: 340, label: 'new [4]', sub: '+ 5 free slots', info: 'Spare capacity: the next appends are cheap again.' },
    ],
    links: [
      { from: 'a0', to: 'a1' },
      { from: 'a1', to: 'a2' },
      { from: 'a2', to: 'a3' },
      { from: 'a3', to: 'a4' },
      { from: 'b0', to: 'b1' },
      { from: 'b1', to: 'b2' },
      { from: 'b2', to: 'b3' },
      { from: 'b3', to: 'b4' },
      { from: 'a0', to: 'b0', dashed: true },
      { from: 'a1', to: 'b1', dashed: true },
      { from: 'a2', to: 'b2', dashed: true },
      { from: 'a3', to: 'b3', dashed: true },
      { from: 'a4', to: 'b4', dashed: true },
    ],
  },
  steps: [
    {
      label: 'The need',
      tag: 'problem',
      title: 'Storing a thousand scores',
      body:
        'A game needs to keep 1,000 player scores. Making 1,000 separate variables would be silly. We want one name, like `scores`, and a way to say “give me score number 37”. That is exactly what an **array** does: it keeps many values in order, each with a position number called an **index**.',
      analogy: 'A school doesn’t give every student a random hiding place for their bag. It builds one long corridor of numbered lockers.',
      deeper:
        'An **array** is a fixed-size sequence of elements of the same type, stored **contiguously** (one after another) in memory. Positions are numbered from **0** in Python, C++ and most languages, so an array of length `n` has indices `0 … n−1`.\n\nThe array is the most important structure in interviews: strings, matrices, heaps, hash tables and DP tables are all built on it.',
      scene: { hide: ROW_B, notes: [{ at: 'a2', text: 'scores: one name,\nmany numbered slots', tone: 'req', pos: 'top' }] },
    },
    {
      label: 'Memory',
      tag: 'concept',
      title: 'Side by side in memory',
      body:
        'Computer memory is like a giant street of tiny boxes, each with an **address** (a number saying where it is). An array grabs a block of boxes that sit **right next to each other**. If each number takes 4 boxes and the array starts at 1000, item 0 is at 1000, item 1 at 1004, item 2 at 1008, and so on.',
      analogy: 'The lockers are in one unbroken row. Nobody puts locker 5 in the gym and locker 6 in the library.',
      deeper:
        'Memory (RAM) is byte-addressable. An `int` array of length 5 starting at address 1000 occupies bytes 1000–1019, with element `i` at `1000 + 4i`.\n\nContiguity also makes arrays **cache-friendly**: the CPU loads memory in 64-byte cache lines, so reading `a[0]` brings `a[1] … a[15]` along for free. That is why scanning an array is much faster in practice than walking a linked list, even though both are O(n).',
      scene: { active: ROW_A, hide: ROW_B, hot: ['a0-a1', 'a1-a2', 'a2-a3', 'a3-a4'] },
    },
    {
      label: 'Index',
      tag: 'concept',
      title: 'Jump straight to any index: O(1)',
      body:
        'Want item 3? The computer does one small sum: start + 3 × 4 = 1000 + 12 = 1012. It goes straight to box 1012. No searching! It takes the same time for item 3 or item 3,000,000. That is why reading or changing `a[i]` is **O(1)**, constant time.',
      analogy: 'Locker 37 is always 37 lockers from the start. You walk straight there; you don’t open lockers 1 to 36 first.',
      deeper:
        '`address(a[i]) = base + i × sizeof(element)`: one multiply and one add, so **random access is O(1)**. Negative indices in Python (`a[-1]`) are just `a[len(a) - 1]`.\n\n```python\nscores = [10, 20, 30, 40, 50]\nx = scores[3]        # 40, O(1)\nlast = scores[-1]    # 50, the last element\nscores[0] = 15       # O(1) overwrite\n```\n```cpp\n#include <vector>\n\nint main() {\n    std::vector<int> scores = {10, 20, 30, 40, 50};\n    int x = scores[3];         // 40, O(1), no bounds check\n    int last = scores.back();  // 50\n    scores[0] = 15;            // O(1) overwrite\n    int safe = scores.at(3);   // bounds-checked access\n}\n```',
      callout: { kind: 'key', text: 'Arrays are the only basic structure where “give me item i” is instant. Many tricks (binary search, two pointers) depend on it.' },
      scene: { active: ['a3'], hide: ROW_B, notes: [{ at: 'a3', text: '1000 + 3 × 4 = 1012', tone: 'ok', pos: 'top' }] },
    },
    {
      label: 'Search',
      tag: 'concept',
      title: 'Searching means checking one by one',
      body:
        'Knowing the **position** is fast. But what if you only know the **value**? To find where 40 is, the computer must check item 0, then item 1, then item 2… until it finds it. In the worst case it checks every item. So searching an unsorted array is **O(n)**.',
      analogy: 'If you know the locker number, you walk straight to it. If you only know “the locker with the red bag”, you must open them one by one.',
      deeper:
        'Linear search is O(n). Python’s `x in a`, `a.index(x)` and `a.count(x)` and C++’s `std::find` are all linear scans.\n\nIf the array is **sorted**, binary search finds a value in O(log n) (`bisect.bisect_left`, `std::lower_bound`). If you search many times, build a **hash set** once (O(n)) and then each lookup is O(1) on average.',
      scene: { active: ['a3'], hide: ROW_B, packets: [{ path: ['a0', 'a1', 'a2', 'a3'], label: 'is it 40?', tone: 'data', speed: 0.9 }] },
    },
    {
      label: 'Shifting',
      tag: 'tradeoff',
      title: 'Insert and delete: everyone shifts',
      body:
        'To squeeze 99 into position 1, every item from position 1 onwards must move one place right to make room. Deleting from the middle is the same, but everyone moves left to close the gap. With n items, that is up to n moves: **O(n)**. Adding or removing at the **end** needs no shifting, so it is fast.',
      analogy: 'To fit a new locker between locker 1 and 2, you must slide every locker after it one place down the corridor.',
      deeper:
        '- `insert(i, x)` / `erase(i)`: shift `n − i` elements → **O(n)** (worst case at index 0).\n- `append` / `push_back`: **amortized O(1)**.\n- `pop()` / `pop_back()` at the end: **O(1)**.\n\n```python\na = [10, 20, 30, 40, 50]\na.insert(1, 99)   # shifts 20..50 right: O(n)\na.pop(1)          # shifts back left:    O(n)\na.append(60)      # at the end: amortized O(1)\na.pop()           # at the end: O(1)\n```\n```cpp\n#include <vector>\n\nint main() {\n    std::vector<int> a = {10, 20, 30, 40, 50};\n    a.insert(a.begin() + 1, 99);  // O(n) shift right\n    a.erase(a.begin() + 1);       // O(n) shift left\n    a.push_back(60);              // amortized O(1)\n    a.pop_back();                 // O(1)\n}\n```\n\nIf order doesn’t matter, delete from the middle in O(1): swap with the last element, then pop.',
      scene: { active: ['a1', 'a2', 'a3', 'a4'], hide: ROW_B, packets: [{ path: ['a1', 'a2', 'a3', 'a4'], label: 'shift →', tone: 'bad' }], notes: [{ at: 'a1', text: 'insert 99 here', tone: 'bad', pos: 'top' }] },
    },
    {
      label: 'Growing',
      tag: 'concept',
      title: 'Dynamic arrays grow by doubling',
      body:
        'A plain array has a fixed size. So how does a Python list keep growing? When it is full, it asks for a **new block twice as big**, copies every item across, and frees the old block. Copying is slow, but because the size doubles, it happens rarely. On average each append is cheap: **amortized O(1)**.',
      analogy: 'When the corridor runs out of lockers, the school builds a new corridor twice as long and moves every bag over. Painful, but they won’t need to do it again for a long time.',
      deeper:
        'A **dynamic array** tracks `size` (used slots) and `capacity` (allocated slots). When `size == capacity`, it allocates a larger buffer (CPython grows by about 1.125×, many `std::vector` implementations by 1.5× or 2×), copies, and frees the old one. Geometric growth makes n appends cost O(n) in total.\n\nIn C++, `v.reserve(n)` pre-allocates to avoid repeated copies; `v.size()` vs `v.capacity()` shows the difference. A resize also **invalidates** pointers and iterators into the old buffer.',
      callout: { kind: 'warn', text: 'In C++, a `push_back` that triggers a resize invalidates every pointer, reference and iterator into the vector.' },
      scene: { active: ROW_B, packets: ROW_A.map((a, i) => ({ path: [a, ROW_B[i]], label: 'copy', tone: 'data' as const, delay: i * 0.3 })) },
    },
    {
      label: 'list vs vector',
      tag: 'technique',
      title: 'Python list vs C++ vector',
      body:
        'Python’s **list** and C++’s **vector** are both dynamic arrays. A Python list can mix types, like a number next to a word, because each slot really holds a pointer to an object. A C++ vector holds the values themselves, all of one type, packed tightly. Both give instant indexing and cheap appends.',
      analogy: 'A Python list is a row of lockers holding notes that say where each bag is. A C++ vector keeps the bags right inside the lockers.',
      deeper:
        'A CPython `list` is an array of pointers to objects, so it can hold mixed types, and every element costs a pointer plus the object itself. A `std::vector<int>` stores the ints inline, which is more compact and faster to scan. Both are dynamic arrays with the same Big-O costs.\n\n```python\na = [3, 1, 2]\na.append(4)            # amortized O(1)\na.sort()               # O(n log n), in place\nb = a[1:3]             # slice COPIES: O(k)\nn = len(a)             # O(1)\nfound = 2 in a         # O(n) linear scan\n```\n```cpp\n#include <algorithm>\n#include <vector>\n\nint main() {\n    std::vector<int> a = {3, 1, 2};\n    a.push_back(4);                           // amortized O(1)\n    std::sort(a.begin(), a.end());            // O(n log n)\n    std::vector<int> b(a.begin() + 1, a.begin() + 3);  // copy: O(k)\n    size_t n = a.size();                      // O(1)\n    bool found = std::find(a.begin(), a.end(), 2) != a.end();  // O(n)\n}\n```',
      scene: {
        active: ROW_A,
        hide: ROW_B,
        tables: [{ title: 'Array costs', cols: ['Operation', 'Cost', 'Python / C++'], rows: [['read a[i]', 'O(1)', 'a[i] / v[i]'], ['append', 'O(1)*', 'append / push_back'], ['pop end', 'O(1)', 'pop() / pop_back()'], ['insert at i', 'O(n)', 'insert / insert'], ['search', 'O(n)', 'in / std::find']], hi: [0], corner: 'bl' }],
      },
    },
    {
      label: '2D',
      tag: 'concept',
      title: '2D arrays: grids',
      body:
        'Many problems use a **grid**, like a chessboard or a map. A grid is an array of rows, where each row is itself an array. `grid[r][c]` means row r, column c. Grids appear in maze, island and game-board questions, where you move up, down, left and right from a cell.',
      analogy: 'Think of a block of lockers with several floors. You find one by its floor number and then its locker number on that floor.',
      deeper:
        'A grid of `R × C` cells costs O(R · C) to scan. In C/C++ a true 2D array is stored **row-major** (row 0, then row 1…), so looping row by row is cache-friendly.\n\n```python\nrows, cols = 3, 4\ngrid = [[0] * cols for _ in range(rows)]   # NOT [[0] * cols] * rows\ngrid[1][2] = 7\nDIRS = [(1, 0), (-1, 0), (0, 1), (0, -1)]\nfor dr, dc in DIRS:                         # neighbours of (1, 2)\n    r, c = 1 + dr, 2 + dc\n    if 0 <= r < rows and 0 <= c < cols:\n        grid[r][c] += 1\n```\n```cpp\n#include <vector>\n\nint main() {\n    int rows = 3, cols = 4;\n    std::vector<std::vector<int>> grid(rows, std::vector<int>(cols, 0));\n    grid[1][2] = 7;\n    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};\n    for (auto& d : dirs) {                   // neighbours of (1, 2)\n        int r = 1 + d[0], c = 2 + d[1];\n        if (r >= 0 && r < rows && c >= 0 && c < cols) grid[r][c] += 1;\n    }\n}\n```',
      callout: { kind: 'warn', text: 'In Python, `[[0] * cols] * rows` makes every row the SAME list: changing one row changes them all. Use a list comprehension.' },
      scene: {
        active: ['a1'],
        hide: ROW_B,
        tables: [{ title: 'grid (3 × 4)', cols: ['r\\c', '0', '1', '2', '3'], rows: [['0', '0', '1', '0', '0'], ['1', '1', '0', '7', '1'], ['2', '0', '0', '1', '0']], hi: [1], corner: 'br' }],
      },
    },
    {
      label: 'Choose',
      tag: 'tradeoff',
      title: 'When to choose an array',
      body:
        'Pick an array when you read items by position a lot, add or remove mostly at the end, or loop over everything in order. Avoid it when you often insert or delete at the **front** or in the middle, or when you need to find items by value quickly. Then a deque, linked list or hash map fits better.',
      analogy: 'Lockers are perfect when everyone knows their number. They are a poor fit if new students keep needing lockers squeezed into the middle.',
      deeper:
        '**Choose an array** for: index access, iteration, append/pop at the end, sorting, binary search, two pointers, sliding windows, prefix sums, DP tables, and as the backing store of heaps and hash tables.\n\n**Choose something else** when you need:\n\n- fast insert/remove at the front → `collections.deque` / `std::deque`;\n- O(1) splicing with a known node → linked list;\n- lookup by value → hash set/map;\n- sorted order with inserts → heap, `std::set` or a sorted container.',
      scene: { active: ['a0', 'a4'], hide: ROW_B, notes: [{ at: 'a0', text: 'front: slow', tone: 'bad', pos: 'top' }, { at: 'a4', text: 'end: fast', tone: 'ok', pos: 'top' }] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- An array keeps items side by side in memory.\n- Reading `a[i]` is O(1): one quick sum finds the address.\n- Searching by value is O(n).\n- Inserting or deleting in the middle shifts items: O(n).\n- Dynamic arrays double when full, so append is amortized O(1).',
      deeper:
        '- Access O(1), search O(n) (O(log n) if sorted), insert/delete middle O(n), append amortized O(1), pop end O(1).\n- Contiguity = cache-friendly scans.\n- Python list stores object pointers; `std::vector<int>` stores values; `reserve()` avoids reallocations.\n- Grids: `grid[r][c]`, R × C cells, 4-direction neighbour loop with bounds checks.',
      scene: { active: [...ROW_A, ...ROW_B] },
    },
  ],
  devNotes: [
    'Python slicing (`a[i:j]`, `a[::-1]`) copies: O(k) time and space. Pass indices instead of slices into recursive functions.',
    'C++ `v[i]` has no bounds check (out of range is undefined behaviour); use `v.at(i)` while debugging. Watch `v.size() - 1` when `v` is empty: `size()` is unsigned and wraps to a huge number.',
    'Pre-size when you know the length: `[0] * n` in Python, `std::vector<int> v(n)` or `v.reserve(n)` in C++.',
    'Removing items while iterating forward shifts later items and skips elements; iterate backwards, build a new list, or use the read/write two-pointer trick.',
  ],
  interview: [
    {
      q: 'Reverse an array in place.',
      a: 'Use two pointers: `L` at the start, `R` at the end. Swap `a[L]` and `a[R]`, move `L` right and `R` left, and stop when they meet. Each element is touched once: **O(n) time, O(1) extra space**.\n\n```python\ndef reverse(a: list[int]) -> None:\n    l, r = 0, len(a) - 1\n    while l < r:\n        a[l], a[r] = a[r], a[l]\n        l += 1\n        r -= 1\n```\n```cpp\n#include <utility>\n#include <vector>\n\nvoid reverseInPlace(std::vector<int>& a) {\n    int l = 0, r = (int)a.size() - 1;\n    while (l < r) std::swap(a[l++], a[r--]);\n}\n```',
    },
    {
      q: 'Why is reading `a[i]` O(1) but inserting at the front O(n)?',
      a: 'Elements are stored contiguously, so the address of `a[i]` is computed directly as `base + i × elementSize`: constant time regardless of `i`. Inserting at index 0 must keep the elements contiguous and in order, so every existing element moves one slot right: `n` moves, O(n). If you need cheap front inserts use a deque (`collections.deque`, `std::deque`), which is O(1) at both ends.',
    },
    {
      q: 'How does a dynamic array achieve amortized O(1) append, and what are the downsides?',
      a: 'It keeps spare capacity. When full, it allocates a buffer a constant factor larger (1.5×–2×), copies everything and frees the old one. Since capacity grows geometrically, the total copying over n appends is O(n), so each append is O(1) amortized. Downsides: an individual append can take O(n) (a latency spike), up to about half the memory may be unused, and in C++ reallocation invalidates pointers, references and iterators into the vector.',
    },
  ],
  pitfalls: [
    'Off-by-one errors: the last valid index is `n − 1`, and loops like `range(1, n)` skip index 0.',
    'Creating a Python grid with `[[0] * c] * r`, which aliases one row r times.',
    'Calling `list.insert(0, x)` or `list.pop(0)` inside a loop, which turns an O(n) algorithm into O(n²).',
    'Keeping a C++ pointer or iterator into a vector across a `push_back` that may reallocate.',
  ],
};

/* ───────────────────────── Lesson: Strings (topology: char cells) ───────────────────────── */
const CH_B = ['b0', 'b1', 'b2', 'b3', 'b4'];
const CH_A = ['c0', 'c1', 'c2', 'c3', 'c4'];

const strings: Lesson = {
  id: 'ds-strings',
  title: 'Strings',
  minutes: 11,
  level: 'Beginner',
  summary: 'A string is an array of characters. Knowing that characters are numbers, and which string operations copy, unlocks most string interview questions.',
  bigIdea: 'A string is like a row of letter tiles on a Scrabble rack: each tile has a position and a number behind it, and in Python the tiles are glued down.',
  learn: [
    'Why a string is just an array of characters',
    'How characters are stored as numbers (char codes)',
    'Immutable Python strings vs mutable C++ `std::string`',
    'How to build strings efficiently and count letters with a size-26 array',
    'The cost of common string operations',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'c0', kind: 'ram', x: 100, y: 170, label: "[0] 'h'", sub: 'code 104', info: 'Index 0 holds the first character.' },
      { id: 'c1', kind: 'ram', x: 240, y: 170, label: "[1] 'e'", sub: 'code 101' },
      { id: 'c2', kind: 'ram', x: 380, y: 170, label: "[2] 'l'", sub: 'code 108' },
      { id: 'c3', kind: 'ram', x: 520, y: 170, label: "[3] 'l'", sub: 'code 108', info: 'Same letter, same code: that is how we can count letters.' },
      { id: 'c4', kind: 'ram', x: 660, y: 170, label: "[4] 'o'", sub: 'code 111', info: 'The last character. len("hello") is 5.' },
      { id: 'b0', kind: 'ram', x: 100, y: 340, label: "new 'h'", sub: 'copy', info: 'A brand-new string built from the old one.' },
      { id: 'b1', kind: 'ram', x: 240, y: 340, label: "new 'e'", sub: 'copy' },
      { id: 'b2', kind: 'ram', x: 380, y: 340, label: "new 'l'", sub: 'copy' },
      { id: 'b3', kind: 'ram', x: 520, y: 340, label: "new 'l'", sub: 'copy' },
      { id: 'b4', kind: 'ram', x: 660, y: 340, label: "new 'O'", sub: 'changed', info: 'In Python, “changing” one letter really builds a whole new string.' },
    ],
    links: [
      { from: 'c0', to: 'c1' },
      { from: 'c1', to: 'c2' },
      { from: 'c2', to: 'c3' },
      { from: 'c3', to: 'c4' },
      { from: 'b0', to: 'b1' },
      { from: 'b1', to: 'b2' },
      { from: 'b2', to: 'b3' },
      { from: 'b3', to: 'b4' },
      { from: 'c0', to: 'b0', dashed: true },
      { from: 'c1', to: 'b1', dashed: true },
      { from: 'c2', to: 'b2', dashed: true },
      { from: 'c3', to: 'b3', dashed: true },
      { from: 'c4', to: 'b4', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Text',
      tag: 'problem',
      title: 'Text is everywhere',
      body:
        'Usernames, messages, DNA, web pages: all text. Interviews love text puzzles. Are “listen” and “silent” made of the same letters? Is “racecar” the same backwards? To solve these quickly, you need to know how a computer stores text. A piece of text in code is called a **string**.',
      analogy: 'Before playing word games, you need to know how your letter tiles work: how many you have and what is written on each.',
      deeper:
        'String problems are some of the most common interview questions: anagrams, palindromes, longest substring without repeats, string compression, parsing, and pattern matching.\n\nAlmost all of them reduce to array techniques (two pointers, sliding window, hashing, counting) once you treat the string as an array of characters and know which operations are O(1) and which secretly copy.',
      scene: { hide: CH_B, notes: [{ at: 'c2', text: 'listen vs silent?\nracecar backwards?', tone: 'req', pos: 'top' }] },
    },
    {
      label: 'Chars',
      tag: 'concept',
      title: 'A string is an array of characters',
      body:
        'The word “hello” is stored as five **characters** (single letters or symbols) in a row, numbered from 0. So `s[0]` is “h” and `s[4]` is “o”. Just like an array, reading any position is instant, O(1), and the **length** tells you how many characters there are.',
      analogy: 'Five Scrabble tiles on the rack: h, e, l, l, o. Tile 0 is h, tile 4 is o.',
      deeper:
        'A string of length n is a sequence of n characters stored like an array (Python `str`, C++ `std::string`, which is a dynamic array of `char`). Indexing is O(1) and `len(s)` / `s.size()` is O(1), because the length is stored, not counted. Looping over every character is O(n).\n\n```python\ns = "hello"\nfirst = s[0]           # "h"\nlast = s[-1]           # "o"\nn = len(s)             # 5\nfor i, ch in enumerate(s):\n    pass               # visit each char: O(n)\n```\n```cpp\n#include <string>\n\nint main() {\n    std::string s = "hello";\n    char first = s[0];        // \'h\'\n    char last = s.back();     // \'o\'\n    size_t n = s.size();      // 5\n    for (char ch : s) { }     // visit each char: O(n)\n}\n```',
      scene: { active: CH_A, hide: CH_B, hot: ['c0-c1', 'c1-c2', 'c2-c3', 'c3-c4'] },
    },
    {
      label: 'Codes',
      tag: 'concept',
      title: 'Characters are really numbers',
      body:
        'Computers only store numbers, so every character has a number called its **character code**. Small “a” is 97, “b” is 98, all the way to “z” at 122. “h” is 104. Because the letters are in order, “c” minus “a” is 2. That gives every lowercase letter a position from 0 to 25.',
      analogy: 'Each Scrabble tile has a little number printed on the back. The letters of the alphabet have numbers in a neat row.',
      deeper:
        'ASCII assigns `\'A\'`–`\'Z\'` = 65–90, `\'a\'`–`\'z\'` = 97–122, `\'0\'`–`\'9\'` = 48–57. Python strings are Unicode (`ord`/`chr` give code points); a C++ `char` is one byte, so non-ASCII text in UTF-8 takes several `char`s.\n\n```python\nord("a")              # 97\nchr(98)               # "b"\nord("c") - ord("a")   # 2  (letter index 0..25)\nint("7")              # 7\n```\n```cpp\nint a = \'a\';             // 97\nchar b = \'a\' + 1;        // \'b\'\nint idx = \'c\' - \'a\';     // 2  (letter index 0..25)\nint d = \'7\' - \'0\';       // 7\n```',
      callout: { kind: 'tip', text: '`ch - \'a\'` (C++) or `ord(ch) - ord("a")` (Python) turns a lowercase letter into a number from 0 to 25. You will use this constantly.' },
      scene: { active: ['c0', 'c4'], hide: CH_B, notes: [{ at: 'c0', text: "'h' = 104", tone: 'data', pos: 'top' }, { at: 'c4', text: "'o' − 'a' = 14", tone: 'data', pos: 'top' }] },
    },
    {
      label: 'Immutable',
      tag: 'tradeoff',
      title: 'Python strings can’t change; C++ strings can',
      body:
        'In Python, a string is **immutable**: once made, it can never be changed. To “change” the last letter to a capital O, Python builds a whole new string and copies every letter. In C++, a `std::string` is **mutable**: you can change one letter in place, instantly.',
      analogy: 'Python tiles are glued to the rack: to change one, you build a new rack. C++ tiles are loose: you just swap one.',
      deeper:
        '`s[4] = "O"` raises `TypeError` in Python; you must build a new string, an **O(n)** copy. Immutability makes strings hashable (usable as dict keys) and safe to share.\n\nTo edit a Python string many times, convert to a list, edit in O(1) per change, then join once.\n\n```python\ns = "hello"\nt = s[:4] + "O"            # new string: O(n)\nchars = list(s)            # mutable copy\nchars[4] = "O"             # O(1)\nu = "".join(chars)         # "hellO"\n```\n```cpp\n#include <string>\n\nint main() {\n    std::string s = "hello";\n    s[4] = \'O\';                // in place: O(1)\n}\n```',
      scene: { active: CH_B, packets: CH_A.map((c, i) => ({ path: [c, CH_B[i]], label: 'copy', tone: 'data' as const, delay: i * 0.3 })) },
    },
    {
      label: 'Building',
      tag: 'technique',
      title: 'Building strings efficiently',
      body:
        'Building a long string by adding one letter at a time with `+` looks harmless. But in Python each `+` can copy everything built so far. For a long string, that adds up to O(n²) work. The fix: put the pieces in a list, then glue them together **once** with `join`, which is O(n).',
      analogy: 'Instead of re-gluing the whole rack every time you add a tile, you collect all the tiles in a bag and lay them out once at the end.',
      deeper:
        'Repeated `s += piece` copies 1 + 2 + … + n characters in the worst case: **O(n²)**. `"".join(parts)` computes the total length and copies once: **O(n)**. In C++, `std::string` grows like a vector, so `+=` / `push_back` is amortized O(1); avoid `s = s + x`, which creates a temporary copy each time.\n\n```python\ndef build(words: list[str]) -> str:\n    parts = []\n    for w in words:\n        parts.append(w.upper())     # O(1) amortized each\n    return " ".join(parts)          # one O(n) copy\n```\n```cpp\n#include <cctype>\n#include <string>\n#include <vector>\n\nstd::string build(const std::vector<std::string>& words) {\n    std::string out;\n    for (const auto& w : words) {\n        if (!out.empty()) out += \' \';\n        for (char c : w) out += (char)std::toupper((unsigned char)c);  // amortized O(1)\n    }\n    return out;\n}\n```',
      callout: { kind: 'warn', text: 'String `+=` inside a loop is a classic hidden O(n²) in Python. Use a list and `"".join()`.' },
      scene: { active: ['b4'], packets: [{ path: ['b0', 'b1', 'b2', 'b3', 'b4'], label: 'join once', tone: 'ok' }] },
    },
    {
      label: 'Counting',
      tag: 'technique',
      title: 'Counting letters with an array of 26',
      body:
        'To count letters, make an array of 26 zeros, one box per letter a to z. For each character, find its position (letter minus “a”) and add one to that box. For “hello”, the box for “l” ends at 2, and h, e and o end at 1. This **frequency array** is fast and tiny.',
      analogy: 'It’s like 26 little jars labelled a to z. For every tile, you drop a bean into the matching jar, then count the beans.',
      deeper:
        'A fixed-size count array is O(n) time and **O(1) space** (26 is a constant), and faster than a hash map. Use a `Counter`/`unordered_map` when the alphabet is large or unknown (Unicode, words).\n\n```python\ndef letter_counts(s: str) -> list[int]:\n    counts = [0] * 26\n    for ch in s:                       # lowercase a-z assumed\n        counts[ord(ch) - ord("a")] += 1\n    return counts\n```\n```cpp\n#include <array>\n#include <string>\n\nstd::array<int, 26> letterCounts(const std::string& s) {\n    std::array<int, 26> counts{};      // all zeros\n    for (char ch : s) counts[ch - \'a\']++;\n    return counts;\n}\n```',
      scene: {
        active: ['c2', 'c3'],
        hide: CH_B,
        tables: [{ title: 'counts for "hello"', cols: ['letter', 'index', 'count'], rows: [['e', '4', '1'], ['h', '7', '1'], ['l', '11', '2'], ['o', '14', '1']], hi: [2], corner: 'bl' }],
      },
    },
    {
      label: 'Anagram',
      tag: 'example',
      title: 'Example: are two words anagrams?',
      body:
        '“listen” and “silent” are **anagrams**: the same letters in a different order. Count the letters of the first word, then subtract the letters of the second. If every box ends at zero, they match. One pass over each word, so it is O(n), much faster than trying every rearrangement.',
      analogy: 'Pour both words’ tiles into the 26 jars: add a bean for the first word, take one out for the second. All jars empty? Same letters.',
      deeper:
        'Valid Anagram: if lengths differ, return false. Otherwise count up for `s`, down for `t`, and check all zeros: **O(n) time, O(1) space**. Sorting both strings and comparing also works in O(n log n).\n\n```python\ndef is_anagram(s: str, t: str) -> bool:\n    if len(s) != len(t):\n        return False\n    counts = [0] * 26\n    for a, b in zip(s, t):\n        counts[ord(a) - ord("a")] += 1\n        counts[ord(b) - ord("a")] -= 1\n    return all(c == 0 for c in counts)\n```\n```cpp\n#include <string>\n\nbool isAnagram(const std::string& s, const std::string& t) {\n    if (s.size() != t.size()) return false;\n    int counts[26] = {0};\n    for (size_t i = 0; i < s.size(); ++i) {\n        counts[s[i] - \'a\']++;\n        counts[t[i] - \'a\']--;\n    }\n    for (int c : counts) if (c != 0) return false;\n    return true;\n}\n```',
      scene: {
        active: CH_A,
        hide: CH_B,
        tables: [{ title: 'listen − silent', cols: ['letter', '+s', '−t', 'net'], rows: [['e', '1', '1', '0'], ['i', '1', '1', '0'], ['l', '1', '1', '0'], ['n', '1', '1', '0'], ['s', '1', '1', '0'], ['t', '1', '1', '0']], corner: 'bl' }],
      },
    },
    {
      label: 'Costs',
      tag: 'concept',
      title: 'Common operations and what they cost',
      body:
        'Some string actions look tiny but secretly do a lot of work. Getting one letter or the length is instant. But taking a piece of a string (a **substring**), searching for a word inside it, or comparing two strings looks at many letters, so those are O(n) or more.',
      analogy: 'Glancing at one tile is instant. Copying a whole word onto a new rack, or checking where “cat” appears on a long rack, means looking at many tiles.',
      deeper:
        '- `s[i]`, `len(s)`: **O(1)**.\n- Slice / `substr(i, k)`: **O(k)** (copies).\n- `s == t`: **O(n)** worst case.\n- `t in s` / `s.find(t)`: about **O(n · m)** worst case in general (C++ `find` is naive; KMP guarantees O(n + m)).\n- `s.split()`, `s.replace()`, `s.lower()`, `"".join()`: **O(n)**.\n- `sorted(s)` / `std::sort`: **O(n log n)**.\n- Hashing a string (dict key): **O(n)** to compute.\n\nIn C++, pass strings as `const std::string&` to avoid copies; `std::string_view` gives O(1) substrings without copying.',
      scene: {
        active: ['c1', 'c2', 'c3'],
        hide: CH_B,
        tables: [{ title: 'String costs', cols: ['Operation', 'Cost'], rows: [['s[i], len', 'O(1)'], ['slice / substr', 'O(k)'], ['s == t', 'O(n)'], ['find substring', 'O(n·m)'], ['join / split', 'O(n)']], hi: [1], corner: 'bl' }],
      },
    },
    {
      label: 'Teaser',
      tag: 'example',
      title: 'Teaser: strings meet patterns',
      body:
        'Later you will solve harder string puzzles with patterns. **Two pointers** check a palindrome by comparing the first and last letters and moving inwards. A **sliding window** finds the longest stretch without a repeated letter: in “abcabcbb”, that is “abc”, length 3. Both treat the string as an array.',
      analogy: 'Reading a word from both ends at once to see if it is the same backwards, or sliding a little frame along the rack to find the longest run of different tiles.',
      deeper:
        'Valid Palindrome with two pointers, O(n) time and O(1) space:\n\n```python\ndef is_palindrome(s: str) -> bool:\n    l, r = 0, len(s) - 1\n    while l < r:\n        if s[l] != s[r]:\n            return False\n        l += 1\n        r -= 1\n    return True\n```\n```cpp\n#include <string>\n\nbool isPalindrome(const std::string& s) {\n    int l = 0, r = (int)s.size() - 1;\n    while (l < r)\n        if (s[l++] != s[r--]) return false;\n    return true;\n}\n```\n\nLongest Substring Without Repeating Characters uses a sliding window plus a char → last-index map: O(n). Both patterns get full lessons in Part 2.',
      scene: { active: ['c0', 'c4'], hide: CH_B, notes: [{ at: 'c0', text: 'L →', tone: 'req', pos: 'top' }, { at: 'c4', text: '← R', tone: 'res', pos: 'top' }] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A string is an array of characters, so `s[i]` is instant.\n- Every character is a number; letter minus “a” gives 0 to 25.\n- Python strings can’t be changed; C++ strings can.\n- Build long strings with a list and `join`, not `+` in a loop.\n- A 26-box count array solves many letter puzzles.',
      deeper:
        '- Access/len O(1); slice, compare, join, split O(n); naive substring search O(n·m).\n- Python: immutable `str`, edit via `list` + `"".join`; `collections.Counter` for counts.\n- C++: mutable `std::string`, amortized O(1) `+=`, `std::string_view` for cheap substrings.\n- Frequency array of size 26: O(n) time, O(1) space.',
      scene: { active: [...CH_A, ...CH_B] },
    },
  ],
  devNotes: [
    'Ask whether input is lowercase a–z only, ASCII, or full Unicode: it decides between a size-26 array, a size-128/256 array or a hash map.',
    'Python: `collections.Counter(s)` counts characters in one line; `s.isalnum()`, `s.lower()`, `"".join(reversed(s))` and `s[::-1]` are handy (all O(n)).',
    'C++: use `std::isalnum((unsigned char)c)` and `std::tolower` from `<cctype>`; cast to `unsigned char` to avoid undefined behaviour on negative chars.',
    'Avoid creating substrings inside loops (`s[i:j]`, `substr`): pass start/end indices instead to keep the solution O(n).',
  ],
  interview: [
    {
      q: 'Check whether two strings are anagrams.',
      a: 'If lengths differ, return false. Otherwise count characters: increment for each char of `s`, decrement for each char of `t`, and verify all counts are zero. With a size-26 array this is **O(n) time and O(1) space**; for arbitrary Unicode use a hash map (O(k) space for k distinct chars). Sorting both and comparing is O(n log n), simpler but slower.\n\n```python\nfrom collections import Counter\n\ndef is_anagram(s: str, t: str) -> bool:\n    return Counter(s) == Counter(t)\n```\n```cpp\n#include <algorithm>\n#include <string>\n\nbool isAnagram(std::string s, std::string t) {\n    std::sort(s.begin(), s.end());\n    std::sort(t.begin(), t.end());\n    return s == t;          // O(n log n)\n}\n```',
    },
    {
      q: 'Why can building a string with `+=` in a loop be O(n²) in Python, and how do you fix it?',
      a: 'Python strings are immutable, so `s += x` generally allocates a new string and copies the old content plus `x`. Over n appends the copying totals `1 + 2 + … + n` = O(n²). CPython sometimes optimises this in place, but that is an implementation detail. The fix is to append pieces to a list (amortized O(1) each) and call `"".join(parts)` once at the end, O(n) total. In C++, `std::string::operator+=` is amortized O(1), like `vector::push_back`.',
    },
    {
      q: 'Reverse the words in a sentence: "the sky is blue" → "blue is sky the".',
      a: 'Split on whitespace, reverse the list of words, and join with single spaces: **O(n) time, O(n) space**. `split()` with no argument also drops extra spaces. In C++, read words with a `std::istringstream` and build the result back to front (or reverse the whole string, then reverse each word for an in-place O(1)-extra-space version).\n\n```python\ndef reverse_words(s: str) -> str:\n    return " ".join(reversed(s.split()))\n```\n```cpp\n#include <sstream>\n#include <string>\n\nstd::string reverseWords(const std::string& s) {\n    std::istringstream in(s);\n    std::string word, out;\n    while (in >> word) out = out.empty() ? word : word + " " + out;\n    return out;\n}\n```',
    },
  ],
  pitfalls: [
    'Assuming only lowercase letters when the input may contain capitals, digits, spaces or Unicode.',
    'Building strings with `+` in a Python loop, or slicing inside a loop, which hides O(n²) work.',
    'In C++, comparing `s.size() - 1` with an int when `s` is empty (unsigned wrap-around).',
    'Forgetting that `in` / `find` on strings is not O(1): it scans the text.',
  ],
};

/* ───────────────────────── Lesson: Hash maps & sets (HashTableViz) ───────────────────────── */
const hashMaps: Lesson = {
  id: 'ds-hash-maps-sets',
  title: 'Hash Maps & Hash Sets',
  minutes: 14,
  level: 'Beginner',
  summary: 'A hash map turns a key into an array position with a hash function, giving average O(1) insert, lookup and delete: the most-used tool in coding interviews.',
  bigIdea: 'A hash map is like a coat check: your coat’s ticket number tells the attendant exactly which hook to go to, so nobody searches the whole room.',
  learn: [
    'What a hash function does and what buckets are',
    'Why collisions happen, and how chaining and probing handle them',
    'What the load factor is and why tables resize',
    'Why lookups are O(1) on average but O(n) in the worst case',
    'When to use dict/set, unordered_map/unordered_set, or the ordered std::map',
  ],
  visual: { type: 'custom', widget: 'HashTableViz' },
  steps: [
    {
      label: 'The need',
      tag: 'problem',
      title: 'Find anything instantly, by name',
      body:
        'An array finds items fast by **position**, but we often know a **name** instead: a username, a word, a product code. Searching a list by name means checking every item, which is O(n). A **hash map** stores pairs of a **key** (the name) and a **value** (the data), and finds any key almost instantly.',
      analogy: 'At a coat check you don’t say “find my blue coat” and wait while they search every hook. You hand over a ticket, and they go straight to the right hook.',
      deeper:
        'A **hash map** (dictionary, associative array) supports `insert(key, value)`, `get(key)` and `delete(key)` in **O(1) average** time. A **hash set** is the same idea with keys only, answering “is x present?”.\n\nInside, it is just an **array of buckets** plus a function that turns any key into a bucket index. Nearly every “have I seen this before?”, counting or grouping problem uses one.',
      scene: { keys: ['apple', 'banana', 'cherry'], buckets: 8, method: 'chaining' },
    },
    {
      label: 'Hash',
      tag: 'concept',
      title: 'A hash function turns a key into a number',
      body:
        'A **hash function** is a recipe that turns any key into a number. Our simple one adds up the character codes of the letters, then keeps the remainder after dividing by the number of buckets. For “cat”: 99 + 97 + 116 = 312, and 312 divided by 8 leaves 0. So “cat” goes in bucket 0.',
      analogy: 'The attendant has a rule that turns your name into a hook number. The same name always gives the same hook.',
      deeper:
        'Index = `hash(key) mod numBuckets`. Here `hash("cat") = 312 → 312 % 8 = 0` and `hash("dog") = 314 → 314 % 8 = 2`.\n\nA good hash function is **deterministic** (same key → same number), **fast**, and **spreads keys evenly**. Our character-sum hash is deliberately weak so you can see collisions: every anagram (“cat”, “act”) gets the same value. Real tables use stronger mixing (Python uses SipHash for strings, randomised per process).',
      scene: { keys: ['cat', 'dog'], buckets: 8 },
    },
    {
      label: 'Buckets',
      tag: 'concept',
      title: 'Buckets: an array underneath',
      body:
        'The hash map keeps an ordinary array of **buckets** (slots). After hashing, the key and value are stored in the bucket with that number. To look a key up later, hash it again, jump to that bucket, done. Hashing plus an array jump is why lookups are so fast: no searching through the other keys.',
      analogy: 'The coat room is one long rail of numbered hooks. The ticket rule picks the hook, and reaching a hook is instant.',
      deeper:
        'With 8 buckets: apple (530) → 2, banana (609) → 1, cherry (653) → 5, date (414) → 6.\n\nLookup = compute the hash (O(length of key)) + one O(1) array access + compare the key stored there. Because the key length is usually small and bounded, we call this O(1). Storing the full key is essential: different keys can land in the same bucket, so the table must check which one it found.',
      scene: { keys: ['apple', 'banana', 'cherry', 'date'], buckets: 8 },
    },
    {
      label: 'Collision',
      tag: 'concept',
      title: 'Collisions: two keys, one bucket',
      body:
        'There are endless possible keys but only a few buckets, so sometimes two keys land in the **same** bucket. That is a **collision**. “cat” and “act” have the same letters, so our letter-sum hash gives both bucket 0. Collisions can’t be avoided completely, so every hash map needs a plan for them.',
      analogy: 'Two guests whose names turn into the same hook number. The attendant needs a rule for hanging both coats.',
      deeper:
        'By the **pigeonhole principle**, mapping a huge key space onto `m` buckets must produce collisions. Even with a perfect random hash, the birthday paradox means collisions show up after only about `√m` insertions.\n\nThe two standard strategies:\n\n- **Separate chaining**: each bucket holds a small list of entries.\n- **Open addressing**: on a collision, probe other slots in the same array (linear probing: try the next slot).',
      callout: { kind: 'key', text: 'A collision is normal, not an error. What matters is that collisions stay rare and short.' },
      scene: { keys: ['cat', 'act', 'dog'], buckets: 8, method: 'chaining' },
    },
    {
      label: 'Chaining',
      tag: 'technique',
      title: 'Chaining: a little list in each bucket',
      body:
        'With **chaining**, each bucket holds a small list. When two keys collide, the second one just joins the list. With our 8 fruits in 8 buckets, “date” and “fig” both land in bucket 6, so bucket 6 holds both. A lookup goes to the bucket, then checks the few keys in its list.',
      analogy: 'Each hook can hold a small bundle of coats. If two tickets point to hook 6, both coats hang there, and the attendant checks the name tags.',
      deeper:
        'Default keys, 8 buckets: apple 2, banana 1, cherry 5, date 6, **fig 6**, grape 7, kiwi 4, lemon 3. Only bucket 6 has a chain of length 2.\n\nWith `n` keys in `m` buckets the average chain length is `α = n/m`, so a lookup costs O(1 + α). Java’s `HashMap` turns long chains into balanced trees; C++ `std::unordered_map` uses chaining with linked nodes.\n\n```python\nclass ChainedMap:\n    def __init__(self, m: int = 8):\n        self.buckets = [[] for _ in range(m)]\n\n    def _bucket(self, key: str) -> list:\n        return self.buckets[sum(map(ord, key)) % len(self.buckets)]\n\n    def put(self, key: str, val: int) -> None:\n        b = self._bucket(key)\n        for pair in b:\n            if pair[0] == key:\n                pair[1] = val\n                return\n        b.append([key, val])\n\n    def get(self, key: str) -> int | None:\n        for k, v in self._bucket(key):\n            if k == key:\n                return v\n        return None\n```\n```cpp\n#include <list>\n#include <string>\n#include <utility>\n#include <vector>\n\nclass ChainedMap {\n    using Bucket = std::list<std::pair<std::string, int>>;\n    std::vector<Bucket> buckets;\n    Bucket& bucket(const std::string& key) {\n        int s = 0;\n        for (char c : key) s += c;\n        return buckets[s % buckets.size()];\n    }\npublic:\n    ChainedMap(int m = 8) : buckets(m) {}\n    void put(const std::string& key, int val) {\n        for (auto& p : bucket(key)) if (p.first == key) { p.second = val; return; }\n        bucket(key).push_back({key, val});\n    }\n    int* get(const std::string& key) {\n        for (auto& p : bucket(key)) if (p.first == key) return &p.second;\n        return nullptr;\n    }\n};\n```',
      scene: { method: 'chaining', buckets: 8 },
    },
    {
      label: 'Probing',
      tag: 'technique',
      title: 'Open addressing: try the next slot',
      body:
        'With **open addressing**, each bucket holds only one key. If the bucket is taken, try the next one, and the next, until you find an empty slot. This is called **linear probing**. “fig” wants bucket 6, but “date” is there, so fig moves to 7. Then “grape” wants 7, finds it full, and wraps around to bucket 0.',
      analogy: 'Each hook holds one coat. If your hook is taken, the attendant uses the next free hook along the rail, wrapping round to the start at the end.',
      deeper:
        'Insert order apple 2, banana 1, cherry 5, date 6, fig 6 → **7**, grape 7 → **0** (wraps), kiwi 4, lemon 3. All 8 slots are now full.\n\nA lookup follows the same probe sequence until it finds the key or an empty slot. Deletion needs **tombstones** (a “deleted” marker) so later probes don’t stop early. Probing is cache-friendly but suffers **clustering** (runs of full slots), so open-addressing tables resize at a lower load factor. Python’s `dict` uses open addressing with a pseudo-random probe sequence.',
      scene: { method: 'probing', buckets: 8 },
    },
    {
      label: 'Resize',
      tag: 'concept',
      title: 'Load factor and resizing',
      body:
        'The **load factor** is how full the table is: number of keys divided by number of buckets. As it rises, collisions pile up and lookups slow down. So when it passes a limit, like 0.75, the table doubles its buckets and puts every key in its new place. With 16 buckets, our 8 fruits have no collisions at all.',
      analogy: 'When the coat room gets crowded, the venue opens a second room twice as big and re-hangs every coat by the new rule.',
      deeper:
        'Load factor `α = n / m`. Typical limits: about 0.75 (Java `HashMap`), 1.0 (C++ `unordered_map` default `max_load_factor`), about 2/3 (Python `dict`).\n\nResizing allocates about `2m` buckets and **rehashes** every key, because `hash mod m` changes when `m` changes. With 16 buckets: apple 2, banana 1, cherry 13, date 14, fig 6, grape 15, kiwi 4, lemon 11. A rehash is O(n), but like a dynamic array it happens geometrically rarely, so insert stays **amortized O(1)**.',
      callout: { kind: 'tip', text: 'If you know the final size, pre-size the table (`reserve(n)` in C++) to skip all the intermediate rehashes.' },
      scene: { method: 'chaining', buckets: 8, resize: true },
    },
    {
      label: 'Worst case',
      tag: 'tradeoff',
      title: 'Average O(1), worst case O(n)',
      body:
        'Usually each bucket holds zero, one or two keys, so a lookup is **O(1) on average**. But with a bad hash, or too few buckets, many keys pile into the same bucket. Then a lookup checks a long list, which is **O(n)** in the worst case. Squeeze the 8 fruits into 4 buckets and one bucket holds 3 of them.',
      analogy: 'If the ticket rule sent everyone to hook 2, the attendant would be digging through a giant heap again.',
      deeper:
        'With 4 buckets: kiwi 0; banana, cherry 1; **apple, date, fig 2**; grape, lemon 3. Load factor 2.0.\n\nWorst case, all `n` keys collide and every operation degrades to O(n). Attackers can exploit predictable hashes (hash-flooding denial of service), which is why Python randomises string hashing and competitive programmers sometimes add a custom hash for `unordered_map`.\n\nSay it precisely in interviews: “O(1) average, O(n) worst case”. Hash maps also give **no ordering** of keys.',
      scene: { method: 'chaining', buckets: 4 },
    },
    {
      label: 'In code',
      tag: 'technique',
      title: 'dict and set vs unordered_map, unordered_set and map',
      body:
        'Python gives you **dict** (keys with values) and **set** (keys only). C++ gives you **unordered_map** and **unordered_set**, which are hash tables, and also **map** and **set**, which keep keys **sorted** using a tree. The sorted ones are slower, O(log n), but let you walk keys in order or find the next bigger key.',
      analogy: 'A hash map is the coat check: fast but in no particular order. A C++ `std::map` is a filing cabinet kept in alphabetical order: a bit slower, but tidy.',
      deeper:
        'All hash containers give O(1) average insert, lookup and delete. `Counter` and `defaultdict` are dict subclasses that save boilerplate. `std::map` / `std::set` are red-black trees: O(log n) per operation, but keys stay sorted and you get `lower_bound` / `upper_bound`.\n\n```python\nfrom collections import Counter, defaultdict\n\nphone = {"ana": 123}\nphone["bo"] = 456                  # insert/update O(1) avg\nif "ana" in phone:                 # lookup O(1) avg\n    del phone["ana"]               # delete O(1) avg\ncounts = Counter("banana")         # {"a": 3, "n": 2, "b": 1}\ngroups = defaultdict(list)\ngroups[len("hi")].append("hi")\nseen = {1, 2}\nseen.add(3)\n```\n```cpp\n#include <map>\n#include <string>\n#include <unordered_map>\n#include <unordered_set>\n\nint main() {\n    std::unordered_map<std::string, int> phone{{"ana", 123}};\n    phone["bo"] = 456;                    // O(1) avg (inserts if missing!)\n    if (phone.count("ana")) phone.erase("ana");\n    std::unordered_map<char, int> counts;\n    for (char c : std::string("banana")) counts[c]++;\n    std::unordered_set<int> seen{1, 2};\n    seen.insert(3);\n    std::map<int, std::string> ordered{{3, "c"}, {1, "a"}};  // sorted, O(log n)\n    auto it = ordered.lower_bound(2);     // first key >= 2 -> 3\n}\n```\n\nPython `dict` preserves **insertion** order (3.7+), but is not sorted.',
      scene: { keys: ['apple', 'kiwi', 'fig'], buckets: 16 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A hash function turns a key into a bucket number.\n- Collisions are normal: chain them in a list, or probe for the next free slot.\n- When the table gets too full, it doubles and re-sorts every key.\n- Lookups are O(1) on average, O(n) in the worst case.\n- dict/set and unordered_map/unordered_set are hash tables; C++ map/set are sorted trees.',
      deeper:
        '- Index = `hash(key) mod m`; load factor `α = n/m`; resize + rehash keeps α bounded → amortized O(1).\n- Chaining: lists per bucket, O(1 + α). Open addressing: probe sequence, tombstones on delete, clustering.\n- Keys must be hashable and must not change while stored (Python: immutable keys; tuples OK, lists not).\n- `std::map`/`std::set`: red-black tree, O(log n), ordered iteration and `lower_bound`.',
      scene: { method: 'chaining', buckets: 16 },
    },
  ],
  devNotes: [
    'In C++, `m[key]` inserts a default value when the key is missing; use `m.find(key)` or `m.count(key)` to test membership without side effects.',
    'Python dict keys must be hashable: use a tuple (or a frozenset, or a sorted-letters string) as a composite key, never a list. Grouping anagrams uses `tuple(sorted(word))` or a 26-count tuple as the key.',
    'Reach for `collections.Counter` (frequencies, `most_common(k)`) and `collections.defaultdict(list)` (grouping) to keep code short.',
    'Use `std::map` / `std::set` (or Python’s `sortedcontainers`, if allowed) when you need sorted keys, predecessor/successor or range queries; otherwise prefer the hash versions.',
    'Say “O(1) average” for hash operations and mention the O(n) worst case if asked about guarantees.',
  ],
  interview: [
    {
      q: 'How does a hash map work internally?',
      a: 'It keeps an array of `m` buckets. To insert or look up a key, it computes `hash(key) mod m` to pick a bucket, then stores or searches there, comparing full keys to resolve collisions. Collisions are handled by **chaining** (a list per bucket) or **open addressing** (probing other slots). The table tracks the load factor `n/m`, and when it exceeds a threshold it allocates about twice as many buckets and rehashes everything. With a good hash that gives O(1) average per operation (amortized for inserts) and O(n) worst case.',
    },
    {
      q: 'Group a list of words into anagram groups.',
      a: 'Anagrams share the same sorted letters, so use that as a hash map key and append each word to its group. **O(n · k log k)** time for n words of length k (or O(n · k) with a 26-count tuple key), O(n · k) space.\n\n```python\nfrom collections import defaultdict\n\ndef group_anagrams(words: list[str]) -> list[list[str]]:\n    groups = defaultdict(list)\n    for w in words:\n        groups["".join(sorted(w))].append(w)\n    return list(groups.values())\n```\n```cpp\n#include <algorithm>\n#include <string>\n#include <unordered_map>\n#include <vector>\n\nstd::vector<std::vector<std::string>> groupAnagrams(const std::vector<std::string>& words) {\n    std::unordered_map<std::string, std::vector<std::string>> groups;\n    for (const auto& w : words) {\n        std::string key = w;\n        std::sort(key.begin(), key.end());\n        groups[key].push_back(w);\n    }\n    std::vector<std::vector<std::string>> out;\n    for (auto& [k, g] : groups) out.push_back(g);\n    return out;\n}\n```',
    },
    {
      q: 'When would you choose `std::map` over `std::unordered_map`?',
      a: 'When I need keys **in sorted order** or ordered queries: iterate keys ascending, find the first key ≥ x (`lower_bound`), the predecessor of a key, or a range of keys. `std::map` is a balanced BST (red-black tree) with O(log n) guaranteed operations and no hashing needed, so it also avoids worst-case hash collisions and works for keys without a hash function. For plain lookups and counting, `unordered_map` is faster on average (O(1)).',
    },
    {
      q: 'Why are lists not allowed as dictionary keys in Python?',
      a: 'A key’s hash decides its bucket. If the key could change after insertion, its hash would change and the map could no longer find it in its old bucket. Lists are mutable, so Python makes them unhashable. Use a tuple (immutable) instead, for example `tuple(sorted(word))` or `(row, col)` for grid coordinates. In C++, `std::pair` works as a key for `std::map`, but `unordered_map` needs a custom hash for pairs.',
    },
  ],
  pitfalls: [
    'Using `m[key]` in C++ just to check existence, which silently inserts zero-valued entries and changes the size.',
    'Assuming hash map iteration order is sorted (it isn’t; Python dicts keep insertion order, C++ unordered maps have no meaningful order).',
    'Mutating an object that is used as a key (or using a list as a key in Python).',
    'Claiming hash operations are O(1) guaranteed; they are O(1) average, O(n) worst case.',
  ],
};

const chapter: Chapter = {
  id: 'ds-core1',
  num: 2,
  title: 'Core Structures: Arrays, Strings & Hashing',
  blurb: 'How arrays, strings and hash tables sit in memory, what each operation really costs, and how to use them in Python and C++.',
  lessons: [arrays, strings, hashMaps],
  quiz: [
    {
      q: 'Why is reading `a[i]` from an array O(1)?',
      options: [
        'The computer caches every element',
        'The array is sorted',
        'The address is computed directly as base + i × element size',
        'Arrays are stored as hash tables',
      ],
      answer: 2,
      explain: 'Elements are contiguous, so one multiply and one add give the exact address of element i.',
    },
    {
      q: 'What is the cost of `a.insert(0, x)` on a Python list of n elements?',
      options: ['O(n)', 'O(1)', 'O(log n)', 'O(1) amortized'],
      answer: 0,
      explain: 'All n existing elements must shift one slot to the right to keep the array contiguous.',
    },
    {
      q: 'In Python, what does `grid = [[0] * 3] * 2; grid[0][0] = 5; print(grid)` print?',
      options: ['[[5, 0, 0], [0, 0, 0]]', '[[5, 0, 0], [5, 0, 0]]', '[[5, 5, 5], [0, 0, 0]]', 'An error'],
      answer: 1,
      explain: 'The outer `* 2` repeats a reference to the SAME inner list, so both rows change. Use `[[0] * 3 for _ in range(2)]`.',
    },
    {
      q: 'You must build a 1,000,000-character string from pieces in Python. What is the efficient way?',
      options: [
        'Use `s += piece` in a loop',
        'Use recursion to concatenate halves',
        'Convert each piece to an int first',
        'Append pieces to a list and call `"".join(parts)` once',
      ],
      answer: 3,
      explain: 'Strings are immutable, so repeated `+=` may copy everything each time (O(n²)); `join` copies once (O(n)).',
    },
    {
      q: 'With the hash “sum of character codes mod 8”, why do "cat" and "act" always collide?',
      options: [
        'They contain the same letters, so their code sums are equal',
        'They have the same length',
        'Hash tables only store 3-letter words in bucket 0',
        'Their first letters are both vowels',
      ],
      answer: 0,
      explain: 'Addition ignores order, so every anagram has the same sum (312) and the same bucket. Real hash functions mix in position to avoid this.',
    },
    {
      q: 'A hash table holds 12 keys in 16 buckets and its limit is 0.75. What happens on the next insert?',
      options: [
        'Nothing; the load factor is still under 1',
        'The new key is rejected',
        'The load factor would exceed 0.75, so it grows to about 32 buckets and rehashes every key',
        'Only the colliding bucket is enlarged',
      ],
      answer: 2,
      explain: '13 / 16 ≈ 0.81 > 0.75, so the table doubles and recomputes every key’s bucket, because the modulus changed.',
    },
    {
      q: 'You need to store scores by player name and frequently ask “which player name comes next alphabetically after X?”. Which C++ container fits best?',
      options: ['std::unordered_map', 'std::vector', 'std::unordered_set', 'std::map'],
      answer: 3,
      explain: '`std::map` keeps keys sorted (a balanced tree), so `upper_bound(X)` finds the next name in O(log n). Hash maps have no order.',
    },
  ],
  terms: {
    ASCII: { full: 'American Standard Code for Information Interchange', desc: 'A 7-bit character code: ‘A’ = 65, ‘a’ = 97, ‘0’ = 48.' },
  },
};

export default chapter;
