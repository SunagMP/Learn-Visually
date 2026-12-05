import type { Chapter, Lesson } from '../types';

/** Python + C++ snippet pair, rendered as tabs. */
const code = (py: string[], cpp: string[]) =>
  '```python\n' + py.join('\n') + '\n```\n```cpp\n' + cpp.join('\n') + '\n```';

/* ───────────────────────── Lesson: Two pointers ───────────────────────── */
const twoPointers: Lesson = {
  id: 'ds-two-pointers',
  title: 'Two Pointers',
  minutes: 16,
  level: 'Intermediate',
  summary: 'Two markers walk through an array, from both ends or in the same direction, so one pass replaces a slow pair-by-pair search.',
  bigIdea: 'Two pointers is like two friends searching a bookshelf from both ends: each look tells one of them which way to step, so together they never re-check a book.',
  learn: [
    'Why checking every pair is O(n²) and how two pointers make it O(n)',
    'Opposite-ends pointers: Two Sum II, Container With Most Water, Valid Palindrome',
    'Same-direction (slow/fast) pointers: Remove Duplicates, Move Zeroes',
    'Three pointers for the Dutch national flag (Sort Colors)',
    'The clues that say “use two pointers” and when not to',
  ],
  visual: { type: 'custom', widget: 'ArrayPointers' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Two Sum II: a pair in a sorted array',
      body:
        'You get a list of numbers sorted from small to big: 1, 2, 4, 6, 8, 9, 14, 15. Find two of them that add up to **13**. Return their positions. Easy for a few numbers, but what if the list has a million? We want to find the pair in **one walk** through the list.',
      analogy: 'Imagine two friends at opposite ends of a bookshelf sorted by price, trying to pick two books that cost exactly 13 coins together.',
      deeper:
        '**Two Sum II – Input Array Is Sorted** (LeetCode 167): given a non-decreasing array and a target, return the indices of the two numbers that sum to the target (exactly one solution exists).\n\nFor `[1,2,4,6,8,9,14,15]` and target 13, the answer is indices **(2, 5)**: 4 + 9 = 13.\n\nThe word **sorted** is the giveaway. It means the array carries order information we can use to throw away many candidate pairs at once.',
      scene: { mode: 'two-sum-sorted' },
    },
    {
      label: 'Brute force',
      tag: 'concept',
      title: 'Try every pair: too slow',
      body:
        'The obvious way: take the first number and try it with every other number. Then take the second number and do the same. That checks every **pair**. With 8 numbers that is 28 pairs. With 100,000 numbers it is about 5 billion pairs. Far too slow.',
      analogy: 'It’s like the friends trying every possible pair of books one by one, even pairs that are obviously far too expensive.',
      deeper:
        'Nested loops check n(n − 1)/2 pairs: **O(n²)** time, O(1) space. A hash map would give O(n) time but O(n) space, and it ignores the sortedness we were given. Two pointers get O(n) time **and** O(1) space. The brute force is still worth saying first in an interview: it shows you understand the problem before optimising.\n\n' +
        code(
          [
            'def two_sum_brute(nums: list[int], target: int) -> list[int]:',
            '    n = len(nums)',
            '    for i in range(n):',
            '        for j in range(i + 1, n):',
            '            if nums[i] + nums[j] == target:',
            '                return [i, j]',
            '    return []',
          ],
          [
            'std::vector<int> twoSumBrute(const std::vector<int>& nums, int target) {',
            '    int n = nums.size();',
            '    for (int i = 0; i < n; ++i)',
            '        for (int j = i + 1; j < n; ++j)',
            '            if (nums[i] + nums[j] == target) return {i, j};',
            '    return {};',
            '}',
          ],
        ),
      scene: { mode: 'two-sum-sorted', target: 20 },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'Each look rules out a whole row',
      body:
        'Put a pointer **L** on the smallest number and **R** on the biggest. Add them. Too big? Then R’s number is too big for **every** partner, because L is already the smallest. So R steps left. Too small? L’s number is too small for every partner, so L steps right. Each step throws away a whole number.',
      analogy: 'If the cheapest book plus the priciest book is already too expensive, the priciest book can never be part of the answer, so that friend puts it back and steps inward.',
      deeper:
        'With L at the minimum and R at the maximum of the remaining range:\n\n- `nums[L] + nums[R] > target` → every pair (k, R) with k ≥ L is also too big, so discard R: `R -= 1`.\n- `< target` → every pair (L, k) with k ≤ R is too small, so discard L: `L += 1`.\n\nEach comparison eliminates one index for good, so the loop runs at most n − 1 times: **O(n)**. Here, target 23 is found at indices (4, 7), 8 + 15, after five comparisons.',
      callout: { kind: 'key', text: 'Two pointers work when each comparison safely rules out one end for good. Sortedness (or another monotonic property) is what makes that safe.' },
      scene: { mode: 'two-sum-sorted', target: 23 },
    },
    {
      label: 'Opposite ends',
      tag: 'technique',
      title: 'Container With Most Water',
      body:
        'Each number is the height of a wall. Pick two walls to hold the most water. The water is the **shorter** wall times the distance between them. Start with the widest pair, L and R at the ends. Then move the **shorter** wall inward, because keeping it can never give more water. Best here: 49.',
      analogy: 'It’s like two friends holding a tarp between two poles: the water level is set by the shorter pole, so only swapping that pole could ever help.',
      deeper:
        'Area = `(R − L) × min(h[L], h[R])`. Moving the taller wall can only shrink the width while the height stays capped by the shorter wall, so it never helps; move the shorter one. O(n) time, O(1) space. For `[1,8,6,2,5,4,8,3,7]` the best is walls at indices 1 and 8: 7 × 7 = **49**.\n\n' +
        code(
          [
            'def max_area(h: list[int]) -> int:',
            '    l, r, best = 0, len(h) - 1, 0',
            '    while l < r:',
            '        best = max(best, (r - l) * min(h[l], h[r]))',
            '        if h[l] < h[r]:',
            '            l += 1',
            '        else:',
            '            r -= 1',
            '    return best',
          ],
          [
            'int maxArea(const std::vector<int>& h) {',
            '    int l = 0, r = (int)h.size() - 1, best = 0;',
            '    while (l < r) {',
            '        best = std::max(best, (r - l) * std::min(h[l], h[r]));',
            '        if (h[l] < h[r]) ++l; else --r;',
            '    }',
            '    return best;',
            '}',
          ],
        ),
      scene: { mode: 'container-water' },
    },
    {
      label: 'Palindrome',
      tag: 'technique',
      title: 'Valid Palindrome: compare the two ends',
      body:
        'A **palindrome** reads the same forwards and backwards, like “racecar”. Put L at the first letter and R at the last. If they match, step both inward. If they ever differ, it is not a palindrome. The same walk, with swapping, **reverses** a list in place: 1 to 6 becomes 6 to 1.',
      analogy: 'It’s like two friends reading a word from opposite ends, calling out letters, and meeting in the middle. One mismatch and the game is over.',
      deeper:
        '**Valid Palindrome** (LeetCode 125) ignores non-alphanumeric characters and case. Skip junk on either side before comparing. O(n) time, O(1) space; no reversed copy needed. The shortcut `s == s[::-1]` is also O(n) but builds a cleaned copy first, using O(n) memory. The same loop with a swap instead of a compare reverses an array in place.\n\n' +
        code(
          [
            'def is_palindrome(s: str) -> bool:',
            '    l, r = 0, len(s) - 1',
            '    while l < r:',
            '        if not s[l].isalnum():',
            '            l += 1',
            '        elif not s[r].isalnum():',
            '            r -= 1',
            '        elif s[l].lower() != s[r].lower():',
            '            return False',
            '        else:',
            '            l, r = l + 1, r - 1',
            '    return True',
          ],
          [
            'bool isPalindrome(const std::string& s) {',
            '    int l = 0, r = (int)s.size() - 1;',
            '    while (l < r) {',
            '        unsigned char a = s[l], b = s[r];',
            '        if (!std::isalnum(a)) ++l;',
            '        else if (!std::isalnum(b)) --r;',
            '        else if (std::tolower(a) != std::tolower(b)) return false;',
            '        else { ++l; --r; }',
            '    }',
            '    return true;',
            '}',
          ],
        ),
      scene: { mode: 'reverse' },
    },
    {
      label: 'Slow & fast',
      tag: 'technique',
      title: 'Same direction: Remove Duplicates',
      body:
        'Now both pointers start on the left and walk the **same** way. **Fast** reads every number. **Slow** marks where the next keeper goes. When fast finds a new value, copy it to slow and move slow forward. In the sorted list 1, 1, 2, 2, 3, 4, 4, the first **4** spots end up holding 1, 2, 3, 4.',
      analogy: 'It’s like one friend reading every book on the shelf while the other only places the books worth keeping onto a clean shelf, in order.',
      deeper:
        '**Remove Duplicates from Sorted Array** (LeetCode 26): modify in place and return k, the number of unique values. Invariant: `nums[0:slow]` holds the answer so far. O(n) time, O(1) space.\n\n' +
        code(
          [
            'def remove_duplicates(nums: list[int]) -> int:',
            '    if not nums:',
            '        return 0',
            '    slow = 1                        # next write position',
            '    for fast in range(1, len(nums)):',
            '        if nums[fast] != nums[slow - 1]:',
            '            nums[slow] = nums[fast]',
            '            slow += 1',
            '    return slow',
          ],
          [
            'int removeDuplicates(std::vector<int>& nums) {',
            '    if (nums.empty()) return 0;',
            '    int slow = 1;',
            '    for (int fast = 1; fast < (int)nums.size(); ++fast)',
            '        if (nums[fast] != nums[slow - 1]) nums[slow++] = nums[fast];',
            '    return slow;',
            '}',
          ],
        ) +
        '\n\n**Move Zeroes** is the same idea: copy (or swap) every non-zero to `slow`, so `[0,1,0,3,12]` becomes `[1,3,12,0,0]`.',
      scene: { mode: 'remove-duplicates' },
    },
    {
      label: 'Three pointers',
      tag: 'technique',
      title: 'Dutch national flag: sort 0s, 1s, 2s',
      body:
        'Sort a list of only 0s, 1s and 2s in one pass. Use three pointers. **Low** marks where the next 0 goes, **high** where the next 2 goes, and **mid** reads. Read a 0? Swap it to low. A 1? Leave it. A 2? Swap it to high. The list 2, 0, 2, 1, 1, 0 becomes 0, 0, 1, 1, 2, 2.',
      analogy: 'It’s like sorting red, white and blue socks from one pile: reds get tossed to the left basket, blues to the right one, and whites stay in the middle.',
      deeper:
        '**Sort Colors** (LeetCode 75). Invariants: `[0, low)` are 0s, `[low, mid)` are 1s, `(high, end]` are 2s, `[mid, high]` unknown. Loop while `mid <= high`. After swapping a 2 to `high`, do **not** advance mid: the value swapped in has not been checked yet. O(n) time, O(1) space, one pass.\n\n' +
        code(
          [
            'def sort_colors(nums: list[int]) -> None:',
            '    low, mid, high = 0, 0, len(nums) - 1',
            '    while mid <= high:',
            '        if nums[mid] == 0:',
            '            nums[low], nums[mid] = nums[mid], nums[low]',
            '            low += 1',
            '            mid += 1',
            '        elif nums[mid] == 1:',
            '            mid += 1',
            '        else:',
            '            nums[mid], nums[high] = nums[high], nums[mid]',
            '            high -= 1',
          ],
          [
            'void sortColors(std::vector<int>& nums) {',
            '    int low = 0, mid = 0, high = (int)nums.size() - 1;',
            '    while (mid <= high) {',
            '        if (nums[mid] == 0) std::swap(nums[low++], nums[mid++]);',
            '        else if (nums[mid] == 1) ++mid;',
            '        else std::swap(nums[mid], nums[high--]);',
            '    }',
            '}',
          ],
        ),
      callout: { kind: 'warn', text: 'After swapping with high, keep mid where it is. The number that just arrived has not been looked at yet.' },
      scene: { mode: 'dutch-flag' },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'The two templates',
      body:
        'Almost every two-pointer solution is one of two shapes. **Opposite ends**: L starts left, R starts right, and a rule decides which one moves inward until they meet. **Same direction**: fast reads everything, slow marks where to write. Learn both shapes and you only need to change the rule. Move Zeroes is shown here.',
      analogy: 'It’s like two dance routines: either partners start at opposite walls and step toward each other, or they walk side by side with one a few steps behind.',
      deeper:
        'Opposite ends needs a rule that tells you which side can be safely dropped (usually from sorted order). Same direction needs a rule for which elements to keep. Both are O(n) time and O(1) space. The comments mark what changes per problem.\n\n' +
        code(
          [
            'def opposite_ends(nums: list[int], target: int) -> list[int]:',
            '    l, r = 0, len(nums) - 1',
            '    while l < r:                     # stop when they meet',
            '        s = nums[l] + nums[r]        # CHANGES: what you measure',
            '        if s == target:              # CHANGES: success test',
            '            return [l, r]',
            '        if s < target:               # CHANGES: which side to drop',
            '            l += 1',
            '        else:',
            '            r -= 1',
            '    return []',
            '',
            'def same_direction(nums: list[int]) -> int:   # Move Zeroes',
            '    slow = 0                         # next write slot',
            '    for fast in range(len(nums)):    # fast reads everything',
            '        if nums[fast] != 0:          # CHANGES: keep rule',
            '            nums[slow], nums[fast] = nums[fast], nums[slow]',
            '            slow += 1',
            '    return slow',
          ],
          [
            'std::vector<int> oppositeEnds(const std::vector<int>& nums, int target) {',
            '    int l = 0, r = (int)nums.size() - 1;',
            '    while (l < r) {',
            '        int s = nums[l] + nums[r];        // CHANGES: what you measure',
            '        if (s == target) return {l, r};   // CHANGES: success test',
            '        if (s < target) ++l; else --r;    // CHANGES: which side to drop',
            '    }',
            '    return {};',
            '}',
            'int sameDirection(std::vector<int>& nums) {   // Move Zeroes',
            '    int slow = 0;',
            '    for (int fast = 0; fast < (int)nums.size(); ++fast)',
            '        if (nums[fast] != 0) std::swap(nums[slow++], nums[fast]);  // CHANGES',
            '    return slow;',
            '}',
          ],
        ),
      scene: { mode: 'move-zeroes' },
    },
    {
      label: 'When to use',
      tag: 'tradeoff',
      title: 'Spotting a two-pointer problem',
      body:
        'Think “two pointers” when you see a **sorted** array and the words **pair**, **triplet** or **sums to**. Also when you must **rearrange in place**, like removing items or moving zeros, or check a **palindrome**. If the list is not sorted and you need original positions, a hash map is usually better.',
      analogy: 'It’s like knowing when the two-friends trick works: only when the shelf is in price order, or when the job is tidying the shelf without a second shelf.',
      deeper:
        'Recognition checklist:\n\n- “sorted array”, “pair / triplet / quadruplet that sums to”, “closest sum”\n- “in place”, “O(1) extra space”, “remove / move / partition elements”\n- “palindrome”, “reverse”, compare from both ends\n- merging two sorted arrays or lists (one pointer per input)\n- linked list cycle or middle (fast/slow, in the linked-list chapter)\n\n**When NOT to use it**: unsorted input where you must return original indices (Two Sum I → hash map, O(n)); sub**array** sums with negative numbers (→ prefix sums); and when sorting first would cost O(n log n) but a hash set solves it in O(n).',
      callout: { kind: 'tip', text: 'If the input is unsorted but you only need values (not indices), sorting first and then using two pointers is often fine: O(n log n) total.' },
      scene: { mode: 'two-sum-sorted', target: 10 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Two pointers in one look',
      body:
        '- Opposite ends: L and R move inward; each step rules out one index.\n- Same direction: fast reads, slow writes; great for in-place edits.\n- Three pointers (low/mid/high) partition into three groups.\n- Clues: sorted, pair/triplet, in place, palindrome.\n- Usually O(n) time and O(1) space (plus O(n log n) if you sort first).',
      deeper:
        'Practice list, easy → hard (ask first: opposite ends or same direction? what rule moves a pointer?):\n\n- **Valid Palindrome** (125): skip non-alphanumerics, compare ends.\n- **Squares of a Sorted Array** (977): biggest square is at an end; fill from the back.\n- **Remove Duplicates** (26) / **Move Zeroes** (283): slow writes, fast reads.\n- **Two Sum II** (167) and **3Sum** (15): sort, fix i, two pointers on the rest.\n- **Container With Most Water** (11): move the shorter wall.\n- **Sort Colors** (75): low / mid / high.\n- **Trapping Rain Water** (42): move the side with the smaller max.\n\nTypical cost: O(n) time, O(1) space; 3Sum O(n²). Say aloud: “each move discards an index that cannot be part of a better answer.”',
      scene: { mode: 'remove-duplicates', data: [0, 0, 1, 1, 1, 2, 2, 3, 3, 4] },
    },
  ],
  devNotes: [
    'Say the invariant out loud (“everything left of slow is final”, “the answer is inside [L, R]”); it is your correctness proof.',
    'Loop condition is usually `while l < r` for pairs; Sort Colors uses `while mid <= high`. Choose deliberately.',
    'For 3Sum and 4Sum, skip duplicates after a match (`while l < r and nums[l] == nums[l-1]`) or you return repeated triplets.',
    'Sorting first is O(n log n) and loses original indices; if the problem needs indices from an unsorted array, use a hash map.',
    'C++: compute sums in `long long` when values can reach 10⁹; two ints can overflow.',
  ],
  interview: [
    {
      q: '3Sum: return all unique triplets that sum to zero.',
      a:
        'Sort, then fix each i and run opposite-end pointers on the rest. Skip equal values of i, and after a match skip equal values of l. O(n²) time, O(1) extra space (ignoring the output and sort).\n\n' +
        code(
          [
            'def three_sum(nums: list[int]) -> list[list[int]]:',
            '    nums.sort()',
            '    res = []',
            '    for i in range(len(nums) - 2):',
            '        if i > 0 and nums[i] == nums[i - 1]:',
            '            continue',
            '        l, r = i + 1, len(nums) - 1',
            '        while l < r:',
            '            s = nums[i] + nums[l] + nums[r]',
            '            if s < 0:',
            '                l += 1',
            '            elif s > 0:',
            '                r -= 1',
            '            else:',
            '                res.append([nums[i], nums[l], nums[r]])',
            '                l, r = l + 1, r - 1',
            '                while l < r and nums[l] == nums[l - 1]:',
            '                    l += 1',
            '    return res',
          ],
          [
            'std::vector<std::vector<int>> threeSum(std::vector<int>& nums) {',
            '    std::sort(nums.begin(), nums.end());',
            '    std::vector<std::vector<int>> res;',
            '    int n = nums.size();',
            '    for (int i = 0; i + 2 < n; ++i) {',
            '        if (i > 0 && nums[i] == nums[i - 1]) continue;',
            '        int l = i + 1, r = n - 1;',
            '        while (l < r) {',
            '            int s = nums[i] + nums[l] + nums[r];',
            '            if (s < 0) ++l;',
            '            else if (s > 0) --r;',
            '            else {',
            '                res.push_back({nums[i], nums[l], nums[r]});',
            '                ++l; --r;',
            '                while (l < r && nums[l] == nums[l - 1]) ++l;',
            '            }',
            '        }',
            '    }',
            '    return res;',
            '}',
          ],
        ),
    },
    {
      q: 'Two Sum on an unsorted array: would you sort and use two pointers?',
      a: 'Usually no. Sorting costs O(n log n) and scrambles the original indices, which the problem asks for (you would have to sort (value, index) pairs). A hash map of value → index solves it in one pass: O(n) time, O(n) space. Two pointers win when the array is already sorted (O(n), O(1) space) or when only values are needed and memory is tight.',
    },
    {
      q: 'Why is it safe to move the shorter wall in Container With Most Water?',
      a: 'Suppose h[L] < h[R]. Any container using wall L with some other wall k between L and R has width < R − L and height ≤ h[L], so its area is smaller than the current one. Wall L can therefore never be part of a better answer, and discarding it loses nothing. Each step discards one wall, so the scan is O(n) and still finds the optimum (49 for the classic input).',
    },
    {
      q: 'Squares of a Sorted Array in O(n).',
      a: 'The input can contain negatives, so the largest square is at either end. Put L at 0 and R at n − 1, and fill the output from the back: compare `abs(nums[L])` with `abs(nums[R])`, write the bigger square at position `pos`, move that pointer inward, and decrement pos. O(n) time, O(n) output space, no sort needed.',
    },
  ],
  pitfalls: [
    'Using two pointers on an unsorted array for a pair sum; the “move left or right” rule only works because of the order.',
    'Advancing `mid` after swapping with `high` in Sort Colors, skipping an unchecked value.',
    'Forgetting to skip duplicates in 3Sum, producing repeated triplets.',
    'Off-by-one loop bounds (`l <= r` for pairs lets an element pair with itself).',
  ],
};

/* ───────────────────────── Lesson: Fixed sliding window ───────────────────────── */
const slidingFixed: Lesson = {
  id: 'ds-sliding-window-fixed',
  title: 'Sliding Window: Fixed Size',
  minutes: 13,
  level: 'Intermediate',
  summary: 'For “every block of k neighbours” problems, slide a window one step at a time: add the new element on the right and drop the old one on the left.',
  bigIdea: 'A fixed sliding window is like a train window of exactly k seats moving along the platform: each step, one new person comes into view and one leaves.',
  learn: [
    'Why recomputing every window costs O(n·k)',
    'The slide: add the right element, drop the left one, O(1) per step',
    'Max sum of size k, averages of size k, and Find All Anagrams',
    'A reusable fixed-window template in Python and C++',
    'Clues that a problem wants a fixed window',
  ],
  visual: { type: 'custom', widget: 'ArrayPointers' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Maximum sum of k neighbours',
      body:
        'You have daily sales: 2, 1, 5, 1, 3, 2. What is the best total over any **3 days in a row**? The days must be next to each other. That is called a **contiguous subarray** (a block of neighbours with no gaps). The answer here is 9, from the days 5, 1, 3.',
      analogy: 'Imagine a train window that always shows exactly 3 people on the platform. As the train rolls, you want the moment when the 3 people visible are the tallest in total.',
      deeper:
        '**Maximum Sum Subarray of Size K** (and its LeetCode twin, **Maximum Average Subarray I**, 643): given `nums` and `k`, return the maximum sum of any contiguous subarray of length exactly k.\n\nFor `[2,1,5,1,3,2]`, k = 3, the windows are [2,1,5] = 8, [1,5,1] = 7, [5,1,3] = **9**, [1,3,2] = 6. There are n − k + 1 = 4 windows.\n\nKey words: **contiguous** and **fixed length k**.',
      scene: { mode: 'sliding-fixed' },
    },
    {
      label: 'Brute force',
      tag: 'concept',
      title: 'Adding up every window again',
      body:
        'The simple way: for each starting day, add up the next k days from scratch. With k = 2 here, that is 5 windows, each added up fully. With a million days and k = 1,000, that is about a billion additions. Most of that work is repeated, because neighbouring windows share almost all their numbers.',
      analogy: 'It’s like counting all the people in the train window again from zero every time the train moves one step, even though only one person changed.',
      deeper:
        'Recomputing each window costs O(k), and there are n − k + 1 windows: **O(n·k)** time, which is O(n²) when k ≈ n/2. Space is O(1), or O(k) in Python because the slice `nums[i:i + k]` copies the window each time. The repeated work is the clue: windows i and i + 1 share k − 1 elements.\n\n' +
        code(
          [
            'def max_sum_brute(nums: list[int], k: int) -> int:',
            '    best = float("-inf")',
            '    for i in range(len(nums) - k + 1):',
            '        best = max(best, sum(nums[i:i + k]))  # O(k) each time',
            '    return best',
          ],
          [
            'int maxSumBrute(const std::vector<int>& nums, int k) {',
            '    int best = INT_MIN;',
            '    for (int i = 0; i + k <= (int)nums.size(); ++i) {',
            '        int s = 0;',
            '        for (int j = i; j < i + k; ++j) s += nums[j];',
            '        best = std::max(best, s);',
            '    }',
            '    return best;',
            '}',
          ],
        ),
      scene: { mode: 'sliding-fixed', k: 2 },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'Neighbouring windows overlap',
      body:
        'Look at two windows side by side. They share all numbers except two: one new number joins on the right, and one old number leaves on the left. So the new total is just: **old total + new number − old number**. That is one quick step, no matter how big the window is.',
      analogy: 'When the train rolls one step, one person appears at the right edge of the window and one disappears at the left. Just add one and subtract one.',
      deeper:
        '`sum(i+1 .. i+k) = sum(i .. i+k−1) + nums[i+k] − nums[i]`. This **contiguity** property is what the pattern exploits: the state of the next window is derived from the previous one in O(1).\n\nFor `[4,2,1,7,8,1,2,8,1,0]` with k = 3, the window sums are 7, 10, 16, 16, 11, 11, 11, 9, so the best is **16**. Each value after the first comes from one addition and one subtraction.',
      callout: { kind: 'key', text: 'Sliding window = reuse the previous window’s answer. Add what enters, remove what leaves.' },
      scene: { mode: 'sliding-fixed', data: [4, 2, 1, 7, 8, 1, 2, 8, 1, 0], k: 3 },
    },
    {
      label: 'Slide',
      tag: 'technique',
      title: 'Build the first window, then slide',
      body:
        'Step one: add up the first k numbers. That is your first window. Step two: move one step at a time. Add the number entering on the right, subtract the one leaving on the left, and check if the new total beats the best. With k = 4 on our sales, the totals are 9, 10, 11, so the best is 11.',
      analogy: 'It’s like first counting the people in the train window once, then just updating the count as people enter and leave the view.',
      deeper:
        'Each element is added once and removed once: **O(n)** time, **O(1)** space. Assume 1 ≤ k ≤ n, or check it first and return early. The loop variable is the **right** edge; the element leaving is always at `right - k`.\n\n' +
        code(
          [
            'def max_sum_k(nums: list[int], k: int) -> int:',
            '    window = sum(nums[:k])          # first window',
            '    best = window',
            '    for right in range(k, len(nums)):',
            '        window += nums[right]       # add the element entering',
            '        window -= nums[right - k]   # drop the element leaving',
            '        best = max(best, window)',
            '    return best',
          ],
          [
            'int maxSumK(const std::vector<int>& nums, int k) {',
            '    int window = 0;',
            '    for (int i = 0; i < k; ++i) window += nums[i];',
            '    int best = window;',
            '    for (int right = k; right < (int)nums.size(); ++right) {',
            '        window += nums[right] - nums[right - k];',
            '        best = std::max(best, window);',
            '    }',
            '    return best;',
            '}',
          ],
        ),
      scene: { mode: 'sliding-fixed', k: 4 },
    },
    {
      label: 'Averages',
      tag: 'example',
      title: 'Averages of every window',
      body:
        'Sometimes you need an answer for **every** window, not just the best one. For example, the average of every 5 days in a row. Slide the window the same way. After each slide, divide the total by 5 and save it. You get one average per window position.',
      analogy: 'It’s like writing down, at every stop of the train, the average height of the people in the window.',
      deeper:
        'For `[1,3,2,6,-1,4,1,8,2]` and k = 5, the sums are 11, 14, 12, 18, 14, so the averages are **[2.2, 2.8, 2.4, 3.6, 2.8]**. O(n) time; O(n − k + 1) output. This version folds “build the first window” into the main loop: it only starts recording once `right` reaches k − 1, so there is no separate setup loop.\n\n' +
        code(
          [
            'def window_averages(nums: list[int], k: int) -> list[float]:',
            '    out, window = [], 0',
            '    for right, x in enumerate(nums):',
            '        window += x',
            '        if right >= k:',
            '            window -= nums[right - k]',
            '        if right >= k - 1:          # window is full',
            '            out.append(window / k)',
            '    return out',
          ],
          [
            'std::vector<double> windowAverages(const std::vector<int>& nums, int k) {',
            '    std::vector<double> out;',
            '    long long window = 0;',
            '    for (int right = 0; right < (int)nums.size(); ++right) {',
            '        window += nums[right];',
            '        if (right >= k) window -= nums[right - k];',
            '        if (right >= k - 1) out.push_back((double)window / k);',
            '    }',
            '    return out;',
            '}',
          ],
        ),
      scene: { mode: 'sliding-fixed', data: [1, 3, 2, 6, -1, 4, 1, 8, 2], k: 5 },
    },
    {
      label: 'Anagrams',
      tag: 'technique',
      title: 'Find All Anagrams: a window of letter counts',
      body:
        'The window does not have to hold a sum. In **Find All Anagrams**, you look for every spot in a text where some mix-up of a word appears, like “abc” hiding as “cba”. Keep a window as long as the word, plus a count of each letter inside it. Slide, update two counts, and compare.',
      analogy: 'It’s like a train window that shows 3 letters at a time, with a tally sheet of how many of each letter you see. When the tally matches the word’s tally, you found one.',
      deeper:
        '**Find All Anagrams in a String** (438) / **Permutation in String** (567). The window state is a 26-slot count array. Comparing two 26-arrays is O(26) = O(1), so the whole scan is **O(n)**. For s = "cbaebabacd", p = "abc" the answer is [0, 6].\n\n' +
        code(
          [
            'def find_anagrams(s: str, p: str) -> list[int]:',
            '    k, out = len(p), []',
            '    need, win = [0] * 26, [0] * 26',
            '    for ch in p:',
            '        need[ord(ch) - 97] += 1',
            '    for i, ch in enumerate(s):',
            '        win[ord(ch) - 97] += 1               # add entering letter',
            '        if i >= k:',
            '            win[ord(s[i - k]) - 97] -= 1     # drop leaving letter',
            '        if i >= k - 1 and win == need:',
            '            out.append(i - k + 1)',
            '    return out',
          ],
          [
            'std::vector<int> findAnagrams(const std::string& s, const std::string& p) {',
            '    int k = p.size();',
            '    std::vector<int> need(26, 0), win(26, 0), out;',
            '    for (char ch : p) need[ch - \'a\']++;',
            '    for (int i = 0; i < (int)s.size(); ++i) {',
            '        win[s[i] - \'a\']++;',
            '        if (i >= k) win[s[i - k] - \'a\']--;',
            '        if (i >= k - 1 && win == need) out.push_back(i - k + 1);',
            '    }',
            '    return out;',
            '}',
          ],
        ),
      scene: { mode: 'sliding-fixed', data: [5, -2, 4, -1, 3, 6, -7], k: 2 },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'The fixed-window template',
      body:
        'Every fixed-window problem follows the same shape. Walk `right` across the array. Add the entering element to your **state**. Once the window is bigger than k, remove the element that just left. Once the window is exactly k, record the answer. Only the state and the answer change between problems.',
      analogy: 'It’s like a ticket gate that always lets exactly k people stand on the platform: one in, one out, and you take a photo every time it is full.',
      deeper:
        'Three moves per step: add the entering element, remove the leaving one (once `right >= k`), and record once the window is full (`right >= k - 1`). The state can be anything that supports O(1) add and remove. The comments mark what changes per problem.\n\n' +
        code(
          [
            'def fixed_window(nums: list[int], k: int) -> int:',
            '    state = 0                        # CHANGES: sum, Counter, set, deque...',
            '    best = float("-inf")             # CHANGES: what you are collecting',
            '    for right, x in enumerate(nums):',
            '        state += x                   # 1. ADD the entering element',
            '        if right >= k:',
            '            state -= nums[right - k] # 2. REMOVE the element that left',
            '        if right >= k - 1:           # 3. window has exactly k elements',
            '            best = max(best, state)  # CHANGES: record the answer',
            '    return best',
          ],
          [
            'int fixedWindow(const std::vector<int>& nums, int k) {',
            '    long long state = 0;             // CHANGES: sum, counts, deque...',
            '    long long best = LLONG_MIN;      // CHANGES: what you collect',
            '    for (int right = 0; right < (int)nums.size(); ++right) {',
            '        state += nums[right];                    // 1. ADD',
            '        if (right >= k) state -= nums[right - k]; // 2. REMOVE',
            '        if (right >= k - 1) best = std::max(best, state); // 3. RECORD',
            '    }',
            '    return (int)best;',
            '}',
          ],
        ),
      callout: { kind: 'tip', text: 'Need the max or min inside each window (not the sum)? Use a monotonic deque as the state: Sliding Window Maximum runs in O(n).' },
      scene: { mode: 'sliding-fixed', data: [1, 3, 2, 6, -1, 4, 1, 8, 2], k: 3 },
    },
    {
      label: 'When to use',
      tag: 'tradeoff',
      title: 'Spotting a fixed window',
      body:
        'Look for **contiguous** (side by side) plus a **fixed length**: “every k days”, “subarray of size k”, “substring of length k”, “an anagram or permutation of p” (length is fixed by p). If the length is not given and you must find the **longest** or **shortest** block, you need the variable window from the next lesson.',
      analogy: 'It’s like checking the train’s window: if it is always the same size, slide it. If you are allowed to stretch or squeeze it, that’s a different trick.',
      deeper:
        'Recognition checklist:\n\n- “subarray / substring of length k”, “every window of size k”, “k consecutive”\n- “average / sum / max / number of distinct in each window”\n- “contains a permutation / anagram of p” (window length = len(p))\n\n**Not a fixed window** when: the elements need not be contiguous (subsequence → DP); the length is free (“longest”, “smallest” → variable window); or you answer many arbitrary range queries (→ prefix sums). Per-window max/min needs a monotonic deque, and per-window median needs two heaps.',
      scene: { mode: 'sliding-fixed' },
    },
    {
      label: 'Problems',
      tag: 'example',
      title: 'Practice list, easy to hard',
      body:
        'These classic problems all use a window of fixed size. For each one, decide what the window remembers: a sum, letter counts, a set of distinct values, or a queue that keeps the biggest number in front. Then follow the template: add, remove, record.',
      analogy: 'It’s like the same train window on different journeys: sometimes you count heads, sometimes hat colours, sometimes the tallest person.',
      deeper:
        '- **Maximum Average Subarray I** (643): running sum / k.\n- **Number of Sub-arrays of Size K and Average ≥ Threshold** (1343): compare sum with k × threshold.\n- **Maximum Number of Vowels in a Substring of Length K** (1456): count vowels in the window.\n- **Contains Duplicate II** (219): a set of the last k values.\n- **Permutation in String** (567) / **Find All Anagrams** (438): 26 counts.\n- **Maximum Sum of Distinct Subarrays With Length K** (2461): sum + a counter of values.\n- **Sliding Window Maximum** (239, hard): monotonic deque of indices.',
      scene: { mode: 'sliding-fixed', data: [4, 2, 1, 7, 8, 1, 2, 8, 1, 0], k: 3 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Fixed sliding window in one look',
      body:
        '- Use it for contiguous blocks of a fixed length k.\n- Build the first window, then add the entering element and drop the leaving one.\n- The state can be a sum, letter counts, a set or a deque.\n- O(n) time instead of O(n·k); O(1) space for sums, O(Σ) for counts.',
      deeper:
        'Complexities: max sum / averages O(n) time, O(1) space; anagram search O(n) time with O(26) space; Sliding Window Maximum O(n) amortized with an O(k) deque.\n\nTypical bugs: recording before the window is full (`right >= k - 1` guard), removing the wrong index (`right - k`), and integer overflow on big sums in C++ (use `long long`).',
      scene: { mode: 'sliding-fixed', k: 3 },
    },
  ],
  devNotes: [
    'Guard the record step with `right >= k - 1` so you never use a half-filled window; check `k > len(nums)` up front.',
    'Use `long long` for window sums in C++; values up to 10⁹ overflow `int` after just a few additions.',
    'For letter windows, a fixed array of 26 counts is faster and simpler than a `Counter` / `unordered_map`, and `win == need` is O(26).',
    'If the problem asks for the max/min of each window, reach for `collections.deque` / `std::deque` as a monotonic queue.',
  ],
  interview: [
    {
      q: 'Maximum Average Subarray I: find the contiguous subarray of length k with the maximum average.',
      a: 'Maximising the average of fixed-length windows is the same as maximising the sum, so slide a window sum: add `nums[i]`, subtract `nums[i - k]`, keep the best sum, and divide by k once at the end (avoids floating-point drift). O(n) time, O(1) space.',
    },
    {
      q: 'Permutation in String: does s2 contain a permutation of s1?',
      a:
        'A permutation has the same length and the same letter counts. Slide a window of length len(s1) across s2 with a 26-slot count array, and compare it with s1’s counts after each slide. O(len(s2)) time, O(1) space.\n\n' +
        code(
          [
            'def check_inclusion(s1: str, s2: str) -> bool:',
            '    k = len(s1)',
            '    need, win = [0] * 26, [0] * 26',
            '    for ch in s1:',
            '        need[ord(ch) - 97] += 1',
            '    for i, ch in enumerate(s2):',
            '        win[ord(ch) - 97] += 1',
            '        if i >= k:',
            '            win[ord(s2[i - k]) - 97] -= 1',
            '        if win == need:',
            '            return True',
            '    return False',
          ],
          [
            'bool checkInclusion(const std::string& s1, const std::string& s2) {',
            '    int k = s1.size();',
            '    std::vector<int> need(26, 0), win(26, 0);',
            '    for (char c : s1) need[c - \'a\']++;',
            '    for (int i = 0; i < (int)s2.size(); ++i) {',
            '        win[s2[i] - \'a\']++;',
            '        if (i >= k) win[s2[i - k] - \'a\']--;',
            '        if (win == need) return true;',
            '    }',
            '    return false;',
            '}',
          ],
        ),
    },
    {
      q: 'Sliding Window Maximum: return the max of every window of size k in O(n).',
      a: 'Keep a deque of indices whose values are in decreasing order. For each i: pop from the back while `nums[back] <= nums[i]` (they can never be a maximum again), push i, pop from the front if it has left the window (`front <= i - k`), and once `i >= k - 1` record `nums[front]`. Every index is pushed and popped at most once, so the total is O(n) time and O(k) space. A heap would give O(n log n).',
    },
  ],
  pitfalls: [
    'Recomputing each window from scratch (O(n·k)) instead of adding one and removing one.',
    'Recording an answer before the first window is full, or using `right - k + 1` where `right - k` is the element leaving.',
    'Using a fixed window when the problem asks for the longest/shortest block; that is a variable window.',
    'Comparing two hash maps that still hold zero counts (Python `Counter` equality ignores zeros only in 3.10+; arrays avoid the issue).',
  ],
};

/* ───────────────────────── Lesson: Variable sliding window ───────────────────────── */
const slidingVariable: Lesson = {
  id: 'ds-sliding-window-variable',
  title: 'Sliding Window: Variable Size',
  minutes: 17,
  level: 'Intermediate',
  summary: 'For “longest” or “shortest” contiguous block problems, grow the window on the right and shrink it from the left whenever it breaks the rule.',
  bigIdea: 'A variable window is like a stretchy caterpillar crawling along a branch: its head reaches forward to eat, and its tail pulls in whenever it gets too greedy.',
  learn: [
    'The expand → while(invalid) shrink → update template',
    'Longest Substring Without Repeating Characters and Minimum Size Subarray Sum',
    'Longest substring with at most k distinct characters',
    'Minimum Window Substring, the classic hard version',
    'Why negative numbers break the window (and prefix sums take over)',
  ],
  visual: { type: 'custom', widget: 'ArrayPointers' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Longest Substring Without Repeating Characters',
      body:
        'Given the text “abcabcbb”, find the longest block of letters in a row where **no letter repeats**. “abc” works. “abca” does not, because “a” appears twice. The answer is 3. This time, the block has no fixed size. We must find the best size ourselves.',
      analogy: 'Imagine a caterpillar crawling over letters. It may only cover letters that are all different. How long can it stretch at its best?',
      deeper:
        '**Longest Substring Without Repeating Characters** (LeetCode 3): return the length of the longest substring with all distinct characters.\n\nFor "abcabcbb" the answer is **3** ("abc"); for "bbbbb" it is 1; for "pwwkew" it is 3 ("wke"; "pwke" is not contiguous).\n\nThe words **longest** + **substring** (contiguous) + a **rule** the block must satisfy are the signature of a variable-size sliding window.',
      scene: { mode: 'longest-unique' },
    },
    {
      label: 'Brute force',
      tag: 'concept',
      title: 'Check every block: O(n²) or worse',
      body:
        'The obvious way: try every start, and from it, every end. For each block, check whether a letter repeats. There are about n × n / 2 blocks. Even with a clever repeat check, that is O(n²). For a text of 50,000 letters, that is over a billion steps.',
      analogy: 'It’s like a caterpillar that, after every bite, jumps back to the very start of the branch and crawls the whole way again.',
      deeper:
        'Naive: O(n²) substrings × O(n) duplicate check = **O(n³)**. Extending each start with a set and stopping at the first repeat gives **O(n²)** time (strictly O(n·Σ), since a repeat-free run is at most Σ letters long) and O(Σ) space:\n\n' +
        code(
          [
            'def longest_unique_brute(s: str) -> int:',
            '    best = 0',
            '    for i in range(len(s)):',
            '        seen = set()',
            '        for j in range(i, len(s)):',
            '            if s[j] in seen:',
            '                break',
            '            seen.add(s[j])',
            '            best = max(best, j - i + 1)',
            '    return best',
          ],
          [
            'int longestUniqueBrute(const std::string& s) {',
            '    int best = 0;',
            '    for (int i = 0; i < (int)s.size(); ++i) {',
            '        std::unordered_set<char> seen;',
            '        for (int j = i; j < (int)s.size() && !seen.count(s[j]); ++j) {',
            '            seen.insert(s[j]);',
            '            best = std::max(best, j - i + 1);',
            '        }',
            '    }',
            '    return best;',
            '}',
          ],
        ) +
        '\n\nThe waste: after a repeat, we restart from i + 1 and re-scan letters we already know are distinct.',
      scene: { mode: 'longest-unique', data: 'bbbbb' },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'Never move a pointer backwards',
      body:
        'Here is the trick. If a block breaks the rule, any **bigger** block containing it breaks it too. And if a block follows the rule, any smaller block inside it does too. So the left edge never needs to move back. Both edges only move **forward**. Each one crosses the list once, so the total work is small.',
      analogy: 'A caterpillar never crawls backwards: its head goes forward to grab more, its tail goes forward to let go, and each only travels the branch once.',
      deeper:
        'The pattern needs a **monotonic** validity rule: if window [L, R] is invalid, then [L, R+1] is also invalid (for “too many” rules), so we shrink L; we never need to revisit a smaller L. L and R each move at most n times, so the loop is **O(n)** even though there is an inner `while`.\n\nExample with sums: **Minimum Size Subarray Sum** (209), `[2,3,1,2,4,3]`, target 7. Grow R until the sum ≥ 7, then shrink L while it stays ≥ 7, recording the length. The shortest is **2** ([4, 3]).',
      callout: { kind: 'key', text: 'Both pointers only move forward, so the nested while loop is still O(n) in total (amortized).' },
      scene: { mode: 'sliding-variable' },
    },
    {
      label: 'Expand',
      tag: 'technique',
      title: 'Expand: grow the right edge',
      body:
        'Each step, the right edge **R** moves one place and the new number joins the window. We update what the window remembers, like its total. With a target of 11 on 2, 3, 1, 2, 4, 3, the window keeps growing until its total finally reaches 11 with five numbers: 2, 3, 1, 2, 4.',
      analogy: 'The caterpillar stretches its head forward one leaf at a time, eating until it has had enough.',
      deeper:
        'Expanding is always O(1): add `nums[R]` to the state (running sum, a counter, a last-seen map). Only after the update do we test validity.\n\nWith target 11, the first valid window is [2,3,1,2,4] (sum 12, length 5); shrinking it fails, and the next valid window [3,1,2,4,3] (sum 13) is also length 5. The answer is **5**: no shorter block reaches 11.\n\nFor “shortest” problems, the answer is recorded **while the window is valid** (inside the shrink loop). For “longest” problems it is recorded **after** shrinking back to valid.',
      scene: { mode: 'sliding-variable', target: 11 },
    },
    {
      label: 'Shrink',
      tag: 'technique',
      title: 'Shrink: pull the left edge in',
      body:
        'When the window breaks the rule, the left edge **L** moves forward, dropping numbers until the rule is fine again. In “pwwkew”, when the second “w” arrives, we drop letters from the left until the old “w” is gone. Then we measure the window. The longest stays 3.',
      analogy: 'When the caterpillar has two of the same leaf in its body, its tail pulls forward until one of them is out.',
      deeper:
        'With a map of each character’s **last index**, we can jump L directly instead of stepping: `L = max(L, last[ch] + 1)`. The `max` matters: an old occurrence to the left of L must not move L backwards (try "abba"). O(n) time, O(min(n, Σ)) space.\n\n' +
        code(
          [
            'def length_of_longest_substring(s: str) -> int:',
            '    last: dict[str, int] = {}',
            '    left = best = 0',
            '    for right, ch in enumerate(s):',
            '        if ch in last and last[ch] >= left:',
            '            left = last[ch] + 1        # shrink past the repeat',
            '        last[ch] = right',
            '        best = max(best, right - left + 1)',
            '    return best',
          ],
          [
            'int lengthOfLongestSubstring(const std::string& s) {',
            '    std::unordered_map<char, int> last;',
            '    int left = 0, best = 0;',
            '    for (int right = 0; right < (int)s.size(); ++right) {',
            '        auto it = last.find(s[right]);',
            '        if (it != last.end() && it->second >= left) left = it->second + 1;',
            '        last[s[right]] = right;',
            '        best = std::max(best, right - left + 1);',
            '    }',
            '    return best;',
            '}',
          ],
        ),
      scene: { mode: 'longest-unique', data: 'pwwkew' },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'The template: expand, shrink, update',
      body:
        'Every variable window uses the same three moves. One: **expand** by adding the right element. Two: **while** the window is invalid, **shrink** by removing the left element. Three: **update** the answer. Only three things change between problems: what the window remembers, what “invalid” means, and where you record the answer.',
      analogy: 'It’s the caterpillar’s whole life in three moves: reach forward, pull the tail in while uncomfortable, then measure yourself.',
      deeper:
        'Shown on “longest subarray with sum ≤ budget” (non-negative numbers). The state must support O(1) add and remove, and the invalid test must be monotonic: once invalid, growing the window cannot make it valid again. Comments mark what changes per problem.\n\n' +
        code(
          [
            'def longest_within_budget(nums: list[int], budget: int) -> int:',
            '    window = 0             # CHANGES: state (sum, Counter, set...)',
            '    left = best = 0',
            '    for right, x in enumerate(nums):',
            '        window += x                      # 1. EXPAND',
            '        while window > budget:           # 2. CHANGES: "invalid" test',
            '            window -= nums[left]         #    SHRINK: undo the left element',
            '            left += 1',
            '        best = max(best, right - left + 1)  # 3. UPDATE (longest)',
            '    return best',
          ],
          [
            'int longestWithinBudget(const std::vector<int>& nums, long long budget) {',
            '    long long window = 0;  // CHANGES: state',
            '    int left = 0, best = 0;',
            '    for (int right = 0; right < (int)nums.size(); ++right) {',
            '        window += nums[right];               // 1. EXPAND',
            '        while (window > budget)              // 2. CHANGES: invalid test',
            '            window -= nums[left++];          //    SHRINK',
            '        best = std::max(best, right - left + 1); // 3. UPDATE',
            '    }',
            '    return best;',
            '}',
          ],
        ) +
        '\n\nFor **shortest** problems flip it: `while window is VALID: record, then shrink`.',
      scene: { mode: 'sliding-variable', data: [1, 4, 4], target: 4 },
    },
    {
      label: 'Variants',
      tag: 'example',
      title: 'At most k distinct, and Minimum Window Substring',
      body:
        'Change the rule and the same caterpillar solves new problems. **At most k different letters**: keep a count of each letter, and shrink while there are more than k kinds. **Minimum Window Substring**: find the shortest block that contains all letters of a word. Grow until everything is covered, then shrink while it stays covered.',
      analogy: 'Same caterpillar, new diet: now it may only hold k kinds of leaves, or it must hold at least one of every leaf on a shopping list.',
      deeper:
        '**Longest Substring with At Most K Distinct Characters** (340): shrink while `len(count) > k`; "eceba", k = 2 → 3 ("ece"). **Minimum Window Substring** (76) is a “shortest” problem: `missing` counts letters of t not yet covered, so the window is valid when it hits 0. Record inside the while loop. O(|s| + |t|):\n\n' +
        code(
          [
            'from collections import Counter',
            'def min_window(s: str, t: str) -> str:',
            '    need, missing = Counter(t), len(t)',
            '    left = start = 0',
            '    best = float("inf")',
            '    for right, ch in enumerate(s):',
            '        if need[ch] > 0:',
            '            missing -= 1',
            '        need[ch] -= 1                   # expand',
            '        while missing == 0:             # valid: record, then shrink',
            '            if right - left + 1 < best:',
            '                best, start = right - left + 1, left',
            '            need[s[left]] += 1',
            '            if need[s[left]] > 0:',
            '                missing += 1',
            '            left += 1',
            '    return "" if best == float("inf") else s[start:start + best]',
          ],
          [
            'std::string minWindow(const std::string& s, const std::string& t) {',
            '    std::vector<int> need(128, 0);',
            '    for (char c : t) need[c]++;',
            '    int missing = t.size(), left = 0, start = 0, best = INT_MAX;',
            '    for (int right = 0; right < (int)s.size(); ++right) {',
            '        if (need[s[right]]-- > 0) missing--;',
            '        while (missing == 0) {',
            '            if (right - left + 1 < best) { best = right - left + 1; start = left; }',
            '            if (++need[s[left]] > 0) missing++;',
            '            left++;',
            '        }',
            '    }',
            '    return best == INT_MAX ? "" : s.substr(start, best);',
            '}',
          ],
        ),
      scene: { mode: 'longest-unique', data: 'abba' },
    },
    {
      label: 'When (not)',
      tag: 'tradeoff',
      title: 'When the window works, and when it breaks',
      body:
        'Use it for **longest / shortest contiguous** blocks with a rule. But watch out for **negative numbers** in sum problems. In 1, −1, 5 with target 5, the window stops at length 3, yet the block “5” alone has length 1. With negatives, adding a number can make the sum smaller, so shrinking is no longer safe. Use prefix sums instead.',
      analogy: 'The caterpillar trick assumes every leaf it eats makes it fuller. If some leaves make it hungrier (negative numbers), it can no longer tell when to pull its tail in.',
      deeper:
        'Recognition checklist:\n\n- “longest / shortest / minimum length **subarray or substring**”\n- “at most k”, “no repeating”, “contains all of”, “sum ≥ target” with **non-negative** numbers\n- “number of subarrays with at most k …” (count = sum of window lengths)\n\n**When NOT to use it**: the validity rule is not monotonic. Classic case: sums with negative numbers (“subarray sum equals k”, “shortest subarray with sum ≥ k” on 862) → **prefix sums + hash map** or a monotonic deque. Also not for subsequences (gaps allowed → DP) or “exactly k” directly (use atMost(k) − atMost(k − 1)).',
      callout: { kind: 'warn', text: 'Negative numbers break the sliding window for sums. If a problem allows them, reach for prefix sums.' },
      scene: { mode: 'sliding-variable', data: [1, -1, 5], target: 5 },
    },
    {
      label: 'Problems',
      tag: 'example',
      title: 'Practice list, easy to hard',
      body:
        'These problems all use the expand, shrink, update template. For each, answer three questions before coding. What does the window remember? What makes it invalid? Do I record the answer while it is valid (shortest) or after fixing it (longest)?',
      analogy: 'It’s like the caterpillar visiting different trees: the moves never change, only the rule about what it may hold.',
      deeper:
        '- **Minimum Size Subarray Sum** (209): sum ≥ target; record while valid.\n- **Longest Substring Without Repeating Characters** (3): last-index map.\n- **Max Consecutive Ones III** (1004): at most k zeros in the window.\n- **Fruit Into Baskets** (904): at most 2 distinct values.\n- **Longest Repeating Character Replacement** (424): invalid when `len − maxCount > k`.\n- **Subarray Product Less Than K** (713): count += right − left + 1.\n- **Subarrays with K Different Integers** (992): atMost(k) − atMost(k − 1).\n- **Minimum Window Substring** (76, hard): need counts + missing counter.',
      scene: { mode: 'sliding-variable', data: [1, 2, 3, 4, 5], target: 11 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Variable sliding window in one look',
      body:
        '- For longest/shortest contiguous blocks with a rule.\n- Expand right, while invalid shrink left, then update.\n- Both pointers only move forward: O(n) time.\n- State: sum, counter, set or last-index map: O(1) to O(Σ) space.\n- Negative numbers in sum problems break it; use prefix sums.',
      deeper:
        'Complexities: Longest Substring Without Repeating O(n) time, O(min(n, Σ)) space; Minimum Size Subarray Sum O(n) / O(1); Minimum Window Substring O(|s| + |t|) / O(Σ); at-most-k-distinct O(n) / O(k).\n\nSay in interviews: “each index enters the window once and leaves at most once, so the inner while loop is amortized O(1).”',
      scene: { mode: 'longest-unique' },
    },
  ],
  devNotes: [
    'Decide early: is it “longest” (update after the while loop) or “shortest” (update inside the while loop, while still valid)?',
    'Explain the amortized O(n) argument; interviewers often ask why a nested `while` is not O(n²).',
    'When deleting from a Python counter, remove keys that hit zero (`del count[c]`) so `len(count)` is the number of distinct items.',
    'In C++, index counts with `unsigned char` or use `std::array<int,128>` / `256`; a negative `char` index is undefined behaviour.',
    'For “exactly k”, compute `at_most(k) - at_most(k - 1)`; a window cannot track “exactly” directly.',
  ],
  interview: [
    {
      q: 'Longest Substring with At Most K Distinct Characters.',
      a:
        'Expand R and count characters; while the number of distinct keys exceeds k, decrement the count at L (deleting zeros) and move L; after that, update the best length. O(n) time, O(k) space.\n\n' +
        code(
          [
            'from collections import defaultdict',
            'def longest_k_distinct(s: str, k: int) -> int:',
            '    count: dict[str, int] = defaultdict(int)',
            '    left = best = 0',
            '    for right, ch in enumerate(s):',
            '        count[ch] += 1',
            '        while len(count) > k:',
            '            count[s[left]] -= 1',
            '            if count[s[left]] == 0:',
            '                del count[s[left]]',
            '            left += 1',
            '        best = max(best, right - left + 1)',
            '    return best',
          ],
          [
            'int longestKDistinct(const std::string& s, int k) {',
            '    std::unordered_map<char, int> count;',
            '    int left = 0, best = 0;',
            '    for (int right = 0; right < (int)s.size(); ++right) {',
            '        count[s[right]]++;',
            '        while ((int)count.size() > k) {',
            '            if (--count[s[left]] == 0) count.erase(s[left]);',
            '            ++left;',
            '        }',
            '        best = std::max(best, right - left + 1);',
            '    }',
            '    return best;',
            '}',
          ],
        ),
    },
    {
      q: 'Minimum Size Subarray Sum: shortest subarray with sum ≥ target (positive integers).',
      a: 'Expand R adding to a running sum; while the sum ≥ target, record `right - left + 1`, subtract `nums[left]` and move L. Return 0 if nothing was recorded. Positive numbers make the rule monotonic, so it is O(n) time, O(1) space. For `[2,3,1,2,4,3]` and 7 the answer is 2. Follow-up: an O(n log n) version uses prefix sums plus binary search.',
    },
    {
      q: 'Longest Repeating Character Replacement: you may change at most k letters.',
      a: 'A window is valid if `window_length - max_count <= k`, where max_count is the count of the most frequent letter in it (the letters we keep). Expand R, update counts and max_count; while invalid, decrement the count at L and move L; update the answer. max_count can be left stale (never decreased) because the answer only grows when a larger max_count appears. O(n) time, O(26) space.',
    },
    {
      q: 'Why does the sliding window fail for “Subarray Sum Equals K” and what do you use?',
      a: 'With negative numbers (or zeros, when counting), extending the window can lower the sum and shrinking can raise it, so there is no safe rule for when to move L. Use prefix sums: a subarray (i, j] sums to k exactly when `prefix[j] - prefix[i] == k`. Scan once, keep a hash map of how often each prefix sum has appeared, and add `count[prefix - k]` at each step. O(n) time, O(n) space.',
    },
  ],
  pitfalls: [
    'Using `if` instead of `while` to shrink, leaving the window invalid when several elements must leave.',
    'Moving L backwards in Longest Substring (forgetting `last[ch] >= left` / `max(left, …)`), which fails on "abba".',
    'Applying the window to sums with negative numbers; the answer silently comes out wrong.',
    'Recording the answer in the wrong place (outside the loop for shortest problems, inside it for longest).',
  ],
};

/* ───────────────────────── Lesson: Prefix sums ───────────────────────── */
const prefixSums: Lesson = {
  id: 'ds-prefix-sums',
  title: 'Prefix Sums & Difference Arrays',
  minutes: 15,
  level: 'Intermediate',
  summary: 'Store running totals once, and the sum of any range becomes one subtraction; add a hash map and you can count subarrays that sum to k.',
  bigIdea: 'A prefix sum is like the distance markers along a road: to know how far it is from marker 2 to marker 6, you subtract instead of measuring again.',
  learn: [
    'How a prefix-sum array answers any range sum in O(1)',
    'The off-by-one-proof formula `P[j+1] - P[i]`',
    'Subarray Sum Equals K with a hash map of prefix counts',
    '2D prefix sums for rectangle sums',
    'Difference arrays for many range updates',
  ],
  visual: { type: 'custom', widget: 'ArrayPointers' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Range Sum Query: many questions, one array',
      body:
        'You have the list 3, 1, 4, 1, 5, 9, 2, 6. People keep asking: “What is the sum from position 2 to position 5?” Then another range, and another, thousands of times. The list itself never changes. Here, positions 2 to 5 hold 4, 1, 5, 9, so the answer is 19.',
      analogy: 'Imagine a long road with distance markers. People keep asking “how far from marker 2 to marker 5?” and you don’t want to walk it with a tape measure every time.',
      deeper:
        '**Range Sum Query – Immutable** (LeetCode 303): implement `sumRange(i, j)` = nums[i] + … + nums[j] (inclusive), called many times on a fixed array.\n\nFor `[3,1,4,1,5,9,2,6]`, `sumRange(2, 5)` = 4 + 1 + 5 + 9 = **19**.\n\nThe clue is **many queries on data that does not change**: pay once to preprocess, then answer each query instantly.',
      scene: { mode: 'prefix-sum' },
    },
    {
      label: 'Brute force',
      tag: 'concept',
      title: 'Adding up each range again',
      body:
        'The simple way loops from i to j and adds up the numbers every time someone asks. One question can cost a full walk of the list. With 100,000 numbers and 100,000 questions, that is up to 10 billion additions. Positions 0 to 3 alone take four additions to get 9.',
      analogy: 'It’s like walking the road with a tape measure for every single question, even if you walked the same stretch a minute ago.',
      deeper:
        'Each query costs O(j − i + 1) = **O(n)** worst case; q queries cost O(n·q). That is fine for one query, but the moment a problem says “many queries” or “called up to 10⁴ times” on data that never changes, preprocessing pays for itself. Every query re-adds sums we already computed before.\n\n' +
        code(
          [
            'def range_sum_brute(nums: list[int], i: int, j: int) -> int:',
            '    return sum(nums[i:j + 1])   # O(n) per query',
          ],
          [
            'int rangeSumBrute(const std::vector<int>& nums, int i, int j) {',
            '    int s = 0;',
            '    for (int k = i; k <= j; ++k) s += nums[k];  // O(n) per query',
            '    return s;',
            '}',
          ],
        ),
      scene: { mode: 'prefix-sum', k: 0, target: 3 },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'Running totals, then subtract',
      body:
        'Make a second list of **running totals**: P[0] = 0, then add each number as you go. P[i] is the sum of everything **before** position i. Now the sum from i to j is just `P[j+1] − P[i]`: the total up to j, minus the part before i. One subtraction!',
      analogy: 'Distance markers along the road say how far each spot is from the start. Marker 6 minus marker 1 tells you the distance between them, with no walking.',
      deeper:
        'Define `P[0] = 0` and `P[i+1] = P[i] + nums[i]`, so P has n + 1 entries and `P[i] = sum(nums[0:i])`.\n\nFor `[3,1,4,1,5,9,2,6]`: P = `[0, 3, 4, 8, 9, 14, 23, 25, 31]`.\n\nThen `sum(i..j) = P[j+1] − P[i]`. For i = 1, j = 6: P[7] − P[1] = 25 − 3 = **22** (1 + 4 + 1 + 5 + 9 + 2). The leading 0 removes every special case for i = 0.',
      callout: { kind: 'key', text: 'Sum of nums[i..j] = P[j+1] − P[i], with P[0] = 0. Memorise this exact form; it avoids off-by-one bugs.' },
      scene: { mode: 'prefix-sum', k: 1, target: 6 },
    },
    {
      label: 'Build',
      tag: 'technique',
      title: 'Build once in O(n), query in O(1)',
      body:
        'Building the totals takes one walk through the list. After that, every question is answered with one subtraction, however long the range. For the short list 2, 4, 1, 3, the running totals are 0, 2, 6, 7, 10, and the sum of the whole list is 10 − 0 = 10.',
      analogy: 'It’s like painting the distance markers once when the road is built. Every traveller after that just reads two signs.',
      deeper:
        'Preprocessing O(n) time and O(n) space; each query **O(1)**. Total for q queries: O(n + q) instead of O(n·q). Store P as a member so it is built once in the constructor, not inside each query.\n\n' +
        code(
          [
            'class NumArray:',
            '    def __init__(self, nums: list[int]):',
            '        self.P = [0]',
            '        for x in nums:',
            '            self.P.append(self.P[-1] + x)',
            '',
            '    def sum_range(self, i: int, j: int) -> int:',
            '        return self.P[j + 1] - self.P[i]',
          ],
          [
            'class NumArray {',
            '    std::vector<long long> P;',
            'public:',
            '    NumArray(const std::vector<int>& nums) : P(nums.size() + 1, 0) {',
            '        for (size_t i = 0; i < nums.size(); ++i) P[i + 1] = P[i] + nums[i];',
            '    }',
            '    long long sumRange(int i, int j) { return P[j + 1] - P[i]; }',
            '};',
          ],
        ) +
        '\n\nPython shortcut: `list(itertools.accumulate(nums, initial=0))`; C++: `std::partial_sum`.',
      scene: { mode: 'prefix-sum', data: [2, 4, 1, 3], k: 0, target: 3 },
    },
    {
      label: 'Sum = k',
      tag: 'technique',
      title: 'Subarray Sum Equals K: prefix sums + hash map',
      body:
        'Now count blocks that add up to exactly k, even with **negative** numbers. A block from i to j sums to k when `P[j+1] − P[i] = k`, that is, when an earlier total equals the current total minus k. Keep a notebook (a hash map) of how many times each running total has appeared, and look it up as you go.',
      analogy: 'You are driving, and at each marker you ask: “Did I pass a marker exactly k kilometres ago?” A notebook of the markers you passed answers instantly.',
      deeper:
        '**Subarray Sum Equals K** (560). Seed the map with `{0: 1}` (the empty prefix), so blocks starting at index 0 are counted. Look up **before** inserting the current prefix. O(n) time, O(n) space. Works with negatives, where a sliding window fails.\n\n' +
        code(
          [
            'from collections import defaultdict',
            'def subarray_sum(nums: list[int], k: int) -> int:',
            '    seen: dict[int, int] = defaultdict(int)',
            '    seen[0] = 1                  # empty prefix',
            '    prefix = count = 0',
            '    for x in nums:',
            '        prefix += x',
            '        count += seen[prefix - k]  # earlier prefixes that make sum k',
            '        seen[prefix] += 1',
            '    return count',
          ],
          [
            'int subarraySum(const std::vector<int>& nums, int k) {',
            '    std::unordered_map<long long, int> seen{{0, 1}};',
            '    long long prefix = 0;',
            '    int count = 0;',
            '    for (int x : nums) {',
            '        prefix += x;',
            '        auto it = seen.find(prefix - k);',
            '        if (it != seen.end()) count += it->second;',
            '        seen[prefix]++;',
            '    }',
            '    return count;',
            '}',
          ],
        ) +
        '\n\n`subarray_sum([1, 1, 1], 2)` = 2 and `subarray_sum([1, -1, 0], 0)` = 3.',
      callout: { kind: 'tip', text: 'Same trick, different key: for “longest subarray with sum k” store the FIRST index of each prefix; for “divisible by k” store prefix % k.' },
      scene: { mode: 'prefix-sum', k: 2, target: 4 },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'The prefix-sum template',
      body:
        'Two templates cover most problems. **Range queries**: build P with a leading 0, answer with `P[j+1] − P[i]`. **Counting blocks**: walk once with a running total, and for each position look up “which earlier total would make this block work?” in a hash map, then record the current total.',
      analogy: 'Either paint all the road markers first and answer questions later, or keep a notebook while driving and check it at every marker.',
      deeper:
        'For range queries, use `NumArray` from the build step. For counting, the loop is: update the running prefix, look up the partner key, then record the current prefix. Look up before you record, or k = 0 would count empty blocks. The comments mark what changes per problem.\n\n' +
        code(
          [
            'def prefix_counting(nums: list[int], k: int) -> int:',
            '    seen = {0: 1}          # CHANGES: {0: -1} to store first index instead',
            '    prefix = ans = 0',
            '    for x in nums:',
            '        prefix += x        # CHANGES: x, or +1/-1, or x % 2...',
            '        key = prefix - k   # CHANGES: prefix % k for divisibility',
            '        ans += seen.get(key, 0)   # CHANGES: count, or max length',
            '        seen[prefix] = seen.get(prefix, 0) + 1',
            '    return ans',
          ],
          [
            'int prefixCounting(const std::vector<int>& nums, int k) {',
            '    std::unordered_map<long long, int> seen{{0, 1}};  // CHANGES',
            '    long long prefix = 0;',
            '    int ans = 0;',
            '    for (int x : nums) {',
            '        prefix += x;                     // CHANGES: what you add',
            '        auto it = seen.find(prefix - k); // CHANGES: the key you need',
            '        if (it != seen.end()) ans += it->second;',
            '        seen[prefix]++;',
            '    }',
            '    return ans;',
            '}',
          ],
        ),
      scene: { mode: 'prefix-sum', k: 4, target: 7 },
    },
    {
      label: '2D',
      tag: 'technique',
      title: '2D prefix sums: any rectangle in O(1)',
      body:
        'The same idea works on a grid. Each cell of a new table stores the total of the rectangle from the top-left corner to that cell. To get any rectangle’s total, take the big corner total, subtract the strip above and the strip to the left, then add back the small corner you subtracted twice.',
      analogy: 'It’s like knowing how many houses lie north-west of every crossroads. Any city block’s count is one big area minus two strips plus the overlap.',
      deeper:
        '**Range Sum Query 2D – Immutable** (304). With a padded (R+1) × (C+1) table:\n\n- build: `P[r+1][c+1] = M[r][c] + P[r][c+1] + P[r+1][c] − P[r][c]`\n- query (r1,c1)–(r2,c2): `P[r2+1][c2+1] − P[r1][c2+1] − P[r2+1][c1] + P[r1][c1]`\n\nBuild O(R·C) time and space, each query O(1). This is inclusion–exclusion.\n\n' +
        code(
          [
            'def build_2d(M: list[list[int]]) -> list[list[int]]:',
            '    R, C = len(M), len(M[0])',
            '    P = [[0] * (C + 1) for _ in range(R + 1)]',
            '    for r in range(R):',
            '        for c in range(C):',
            '            P[r + 1][c + 1] = M[r][c] + P[r][c + 1] + P[r + 1][c] - P[r][c]',
            '    return P',
            '',
            'def rect_sum(P, r1: int, c1: int, r2: int, c2: int) -> int:',
            '    return P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1]',
          ],
          [
            'std::vector<std::vector<int>> build2d(const std::vector<std::vector<int>>& M) {',
            '    int R = M.size(), C = M[0].size();',
            '    std::vector<std::vector<int>> P(R + 1, std::vector<int>(C + 1, 0));',
            '    for (int r = 0; r < R; ++r)',
            '        for (int c = 0; c < C; ++c)',
            '            P[r + 1][c + 1] = M[r][c] + P[r][c + 1] + P[r + 1][c] - P[r][c];',
            '    return P;',
            '}',
            'int rectSum(const std::vector<std::vector<int>>& P, int r1, int c1, int r2, int c2) {',
            '    return P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1];',
            '}',
          ],
        ),
      scene: { mode: 'prefix-sum', data: [1, 2, 3, 4, 5, 6], k: 1, target: 4 },
    },
    {
      label: 'Difference',
      tag: 'technique',
      title: 'Difference arrays: many range updates',
      body:
        'The reverse problem: you must **add** a number to many ranges, like “add 2 to positions 1 to 3”. Instead of touching every position, write +2 at the start and −2 just after the end, in a **difference array**. After all updates, one running total turns those marks into the final values.',
      analogy: 'It’s like putting a “speed up” sign where a stretch of road starts and a “slow down” sign right after it ends. Drivers figure out their speed by reading signs as they pass.',
      deeper:
        'Each update is O(1); one prefix pass at the end is O(n). Total O(n + u) for u updates instead of O(n·u). Used in **Range Addition** (370), **Corporate Flight Bookings** (1109) and **Car Pooling** (1094).\n\n' +
        code(
          [
            'def range_add(n: int, updates: list[tuple[int, int, int]]) -> list[int]:',
            '    diff = [0] * (n + 1)',
            '    for l, r, val in updates:     # inclusive range [l, r]',
            '        diff[l] += val',
            '        diff[r + 1] -= val',
            '    out, run = [], 0',
            '    for i in range(n):',
            '        run += diff[i]',
            '        out.append(run)',
            '    return out',
          ],
          [
            'std::vector<int> rangeAdd(int n, const std::vector<std::array<int, 3>>& updates) {',
            '    std::vector<int> diff(n + 1, 0), out(n);',
            '    for (auto [l, r, val] : updates) { diff[l] += val; diff[r + 1] -= val; }',
            '    int run = 0;',
            '    for (int i = 0; i < n; ++i) { run += diff[i]; out[i] = run; }',
            '    return out;',
            '}',
          ],
        ) +
        '\n\n`range_add(5, [(1,3,2), (2,4,3), (0,2,-2)])` returns `[-2, 0, 3, 5, 3]`.',
      scene: { mode: 'prefix-sum', data: [-2, 0, 3, 5, 3], k: 0, target: 4 },
    },
    {
      label: 'When to use',
      tag: 'tradeoff',
      title: 'Spotting a prefix-sum problem, and a practice list',
      body:
        'Think prefix sums when you see **many range-sum questions** on fixed data, or “count / longest subarray with sum equal to k”, especially with **negative numbers**. Also for “balanced” blocks (equal 0s and 1s) and grids with rectangle sums. If the data keeps changing between questions, use a Fenwick or segment tree instead.',
      analogy: 'Road markers are perfect for a road that never moves. If the road keeps being rebuilt, you need a smarter sign system that can update itself.',
      deeper:
        'Clues: “sum of range”, “many queries”, “subarray sum equals / divisible by k”, “equal number of 0s and 1s”, “pivot index”, “product except self”, “many range increments”.\n\nNot for: frequent point updates mixed with queries (→ Fenwick tree / segment tree, O(log n) each), or max/min over a range (→ sparse table or segment tree).\n\nPractice, easy → hard:\n\n- **Running Sum of 1d Array** (1480)\n- **Find Pivot Index** (724): left sum == total − left − nums[i]\n- **Range Sum Query – Immutable** (303)\n- **Product of Array Except Self** (238): prefix and suffix products\n- **Subarray Sum Equals K** (560)\n- **Contiguous Array** (525): map 0 → −1, longest sum 0\n- **Subarray Sums Divisible by K** (974): count prefix % k\n- **Range Sum Query 2D** (304)',
      scene: { mode: 'prefix-sum', k: 0, target: 7 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Prefix sums in one look',
      body:
        '- P[0] = 0 and P[i+1] = P[i] + nums[i]; sum(i..j) = P[j+1] − P[i].\n- Build O(n), each query O(1).\n- Hash map of prefix counts: subarray sum equals k in O(n), negatives OK.\n- 2D: add the corner area, subtract two strips, add back the overlap.\n- Difference arrays: O(1) per range update, one pass at the end.',
      deeper:
        'Complexities: 1D build O(n) time / O(n) space, query O(1); Subarray Sum Equals K O(n) / O(n); 2D build O(R·C), query O(1); difference array O(n + u).\n\nCommon bugs: forgetting the leading 0 (or the `{0: 1}` seed), inserting the current prefix before looking up (counts empty subarrays when k = 0), and int overflow in C++ (use `long long`).',
      scene: { mode: 'prefix-sum' },
    },
  ],
  devNotes: [
    'Always pad: `P` has n + 1 entries with `P[0] = 0`; it removes every special case for ranges starting at 0.',
    'For counting subarrays, seed the map with `{0: 1}` and look up `prefix - k` BEFORE inserting the current prefix.',
    'In Python, `itertools.accumulate(nums, initial=0)` builds P in one line; in C++, `std::partial_sum` writes running sums in place.',
    'Use `long long` for prefix sums in C++; n = 10⁵ values of 10⁹ overflow 32-bit ints.',
    'Python’s `%` is always non-negative for positive k, but C++’s can be negative: use `((p % k) + k) % k` for divisibility problems.',
  ],
  interview: [
    {
      q: 'Product of Array Except Self, without division, in O(n).',
      a:
        'It is prefix sums with multiplication. First pass: out[i] = product of everything left of i. Second pass from the right with a running suffix product: multiply it in. O(n) time, O(1) extra space besides the output.\n\n' +
        code(
          [
            'def product_except_self(nums: list[int]) -> list[int]:',
            '    n = len(nums)',
            '    out = [1] * n',
            '    for i in range(1, n):',
            '        out[i] = out[i - 1] * nums[i - 1]   # prefix product',
            '    suffix = 1',
            '    for i in range(n - 1, -1, -1):',
            '        out[i] *= suffix',
            '        suffix *= nums[i]',
            '    return out',
          ],
          [
            'std::vector<int> productExceptSelf(const std::vector<int>& nums) {',
            '    int n = nums.size();',
            '    std::vector<int> out(n, 1);',
            '    for (int i = 1; i < n; ++i) out[i] = out[i - 1] * nums[i - 1];',
            '    int suffix = 1;',
            '    for (int i = n - 1; i >= 0; --i) { out[i] *= suffix; suffix *= nums[i]; }',
            '    return out;',
            '}',
          ],
        ),
    },
    {
      q: 'Contiguous Array: longest subarray with equal numbers of 0s and 1s.',
      a: 'Replace 0 with −1; a balanced subarray now sums to 0, so two equal prefix sums mark its ends. Store the FIRST index where each prefix value appears, seeded with `{0: -1}`. At each index i, if the prefix was seen at j, the length is i − j; keep the maximum. O(n) time, O(n) space. A sliding window does not work because there is no monotonic rule for shrinking.',
    },
    {
      q: 'Subarray Sums Divisible by K.',
      a: 'Two prefixes with the same remainder mod k bound a subarray whose sum is divisible by k. Count remainders in a map seeded with `{0: 1}`; at each step add `count[prefix % k]` to the answer, then increment it. In C++ normalise negative remainders with `((p % k) + k) % k`. O(n) time, O(k) space.',
    },
  ],
  pitfalls: [
    'Off-by-one: writing `P[j] - P[i]` with an unpadded array, which drops an element or crashes when i = 0.',
    'Forgetting `seen[0] = 1`, so subarrays starting at index 0 are never counted.',
    'Reaching for a sliding window when the array has negative numbers; prefix sums + hash map is the right tool.',
    'Using prefix sums when values change between queries; each update would cost O(n) to rebuild.',
  ],
};

/* ───────────────────────── Lesson: Kadane ───────────────────────── */
const kadane: Lesson = {
  id: 'ds-kadane',
  title: 'Kadane’s Algorithm: Maximum Subarray',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Walk once, and at each number decide: add it to the current run, or start a fresh run here. The best run you ever saw is the answer.',
  bigIdea: 'Kadane’s algorithm is like a walker carrying a backpack of points: whenever the backpack is worth less than nothing, drop it and start fresh.',
  learn: [
    'Why checking every subarray is O(n²)',
    'The “extend or restart” rule and why it is correct',
    'Returning the start and end of the best subarray',
    'Maximum Product Subarray: track both max and min',
    'Maximum Sum Circular Subarray: total minus the worst block',
  ],
  visual: { type: 'custom', widget: 'ArrayPointers' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Maximum Subarray',
      body:
        'You get daily profits, some good and some bad: −2, 1, −3, 4, −1, 2, 1, −5, 4. Pick a block of days in a row with the **biggest total**. Picking only the good days is not allowed; the days must be next to each other. The best block is 4, −1, 2, 1, which totals 6.',
      analogy: 'Imagine walking along a trail picking up coins and paying tolls. You may choose where to start and stop walking, and want to end with the most money.',
      deeper:
        '**Maximum Subarray** (LeetCode 53): return the largest sum of a non-empty contiguous subarray.\n\nFor `[-2,1,-3,4,-1,2,1,-5,4]` the answer is **6** from `[4,-1,2,1]`. Note the −1 inside: a small loss is worth carrying if good days follow.\n\nKadane’s algorithm solves it in **O(n)** time and **O(1)** space. It is also the simplest example of dynamic programming.',
      scene: { mode: 'kadane' },
    },
    {
      label: 'Brute force',
      tag: 'concept',
      title: 'Try every block: O(n²)',
      body:
        'The simple way: for every start day, keep adding the next days and remember the biggest total. That checks every block once. With all-good days like 5, 4, −1, 7, 8, the best is the whole list, 23. But for 100,000 days, there are about 5 billion blocks.',
      analogy: 'It’s like walking the trail from every possible starting point, again and again, to see which walk earns the most.',
      deeper:
        'Three nested loops (start, end, sum) are O(n³); keeping a running sum per start gives **O(n²)**, still too slow for n = 10⁵. Notice the waste: when the sum from some start goes negative, every later block from that start would do better by starting after it. That observation is Kadane’s algorithm.\n\n' +
        code(
          [
            'def max_subarray_brute(nums: list[int]) -> int:',
            '    best = nums[0]',
            '    for i in range(len(nums)):',
            '        s = 0',
            '        for j in range(i, len(nums)):',
            '            s += nums[j]',
            '            best = max(best, s)',
            '    return best',
          ],
          [
            'int maxSubarrayBrute(const std::vector<int>& nums) {',
            '    int best = nums[0];',
            '    for (size_t i = 0; i < nums.size(); ++i) {',
            '        int s = 0;',
            '        for (size_t j = i; j < nums.size(); ++j) {',
            '            s += nums[j];',
            '            best = std::max(best, s);',
            '        }',
            '    }',
            '    return best;',
            '}',
          ],
        ),
      scene: { mode: 'kadane', data: [5, 4, -1, 7, 8] },
    },
    {
      label: 'Key insight',
      tag: 'concept',
      title: 'Extend or restart',
      body:
        'Ask a smaller question at each day: “What is the best block that **ends today**?” There are only two choices. Either add today to the best block that ended yesterday (**extend**), or start a new block with just today (**restart**). Pick the bigger one. If yesterday’s best was negative, restarting always wins.',
      analogy: 'At each step on the trail, look in your backpack. If it holds a debt, throw it away and start fresh; a debt can only drag down whatever comes next.',
      deeper:
        'Let `cur[i]` = best sum of a subarray **ending at i**. Then\n\n`cur[i] = max(nums[i], cur[i−1] + nums[i])`\n\nand the answer is `max over i of cur[i]`. This is a 1D DP where each state depends only on the previous one, so we keep a single variable.\n\nEquivalently: if `cur[i−1] < 0`, restart; otherwise extend.',
      callout: { kind: 'key', text: 'cur = max(x, cur + x); best = max(best, cur). That one line is Kadane’s algorithm.' },
      scene: { mode: 'kadane', data: [1, -2, 3, -2] },
    },
    {
      label: 'Walkthrough',
      tag: 'technique',
      title: 'Watching current and best',
      body:
        'Walk the profits. Start: current = −2, best = −2. Day 1: 1 beats −2 + 1, so restart: current 1. Then −3: extend to −2. Then 4 beats −2 + 4, restart: current 4. Then −1, 2, 1 extend it to 3, 5, 6. Best becomes 6. Then −5 and 4 never beat it.',
      analogy: 'You watch your backpack’s value rise and fall while a separate notebook records the richest moment so far.',
      deeper:
        'Trace on `[-2,1,-3,4,-1,2,1,-5,4]`:\n\n- cur: −2, 1, −2, 4, 3, 5, **6**, 1, 5\n- best: −2, 1, 1, 4, 4, 5, **6**, 6, 6\n\nOne pass, two variables: **O(n)** time, **O(1)** space.\n\n' +
        code(
          [
            'def max_subarray(nums: list[int]) -> int:',
            '    cur = best = nums[0]',
            '    for x in nums[1:]:',
            '        cur = max(x, cur + x)   # extend or restart',
            '        best = max(best, cur)',
            '    return best',
          ],
          [
            'int maxSubArray(const std::vector<int>& nums) {',
            '    int cur = nums[0], best = nums[0];',
            '    for (size_t i = 1; i < nums.size(); ++i) {',
            '        cur = std::max(nums[i], cur + nums[i]);',
            '        best = std::max(best, cur);',
            '    }',
            '    return best;',
            '}',
          ],
        ),
      scene: { mode: 'kadane', data: [-2, 1, -3, 4, -1, 2, 1, -5, 4] },
    },
    {
      label: 'Why it works',
      tag: 'concept',
      title: 'Why restarting never loses',
      body:
        'Why is it safe to throw away a negative run? Any block that includes that run would be **bigger without it**. So no best block ever starts with a negative prefix. And every block ends somewhere, so checking “the best block ending here” at every day covers all of them. With all-negative days, the answer is simply the least negative one.',
      analogy: 'Carrying a debt in your backpack never helps, no matter what treasure lies ahead: you would have more by dropping it.',
      deeper:
        'Proof sketch: the optimal subarray ends at some index i*. Among subarrays ending at i, the best either is `[nums[i]]` alone or extends the best one ending at i − 1 (any other extension could be swapped for that best one and be no worse). So `cur[i]` is correct by induction, and `best = max cur[i]` includes i*.\n\nFor `[-3,-1,-2]` the answer is **−1** (non-empty). Initialising `best = 0` would wrongly return 0; initialise with `nums[0]`.',
      callout: { kind: 'warn', text: 'Initialise with nums[0], not 0, unless the problem allows an empty subarray.' },
      scene: { mode: 'kadane', data: [-3, -1, -2] },
    },
    {
      label: 'Template',
      tag: 'technique',
      title: 'Template with start and end',
      body:
        'Interviewers often ask “and which days?”. Keep a `start` marker for the current run. When you restart, move `start` to today. When the current total beats the best, save `start` and today as the best block. It is the same walk, just remembering two more numbers.',
      analogy: 'It’s like writing down the trail sign where you last emptied your backpack, and copying it into your notebook whenever you hit a new record.',
      deeper:
        'Returns (sum, left, right). For the classic input: (6, 3, 6). This form uses “restart if cur < 0”, which is equivalent to `max(x, cur + x)` but makes the restart point explicit. Use `>` when updating best to keep the earliest best block. Comments mark what changes for variants.\n\n' +
        code(
          [
            'def max_subarray_range(nums: list[int]) -> tuple[int, int, int]:',
            '    cur = best = nums[0]',
            '    start = best_l = best_r = 0',
            '    for i in range(1, len(nums)):',
            '        if cur < 0:                  # CHANGES: restart rule',
            '            cur, start = nums[i], i  # restart here',
            '        else:',
            '            cur += nums[i]           # extend',
            '        if cur > best:               # CHANGES: what "better" means',
            '            best, best_l, best_r = cur, start, i',
            '    return best, best_l, best_r',
          ],
          [
            'std::tuple<int, int, int> maxSubarrayRange(const std::vector<int>& nums) {',
            '    int cur = nums[0], best = nums[0], start = 0, bl = 0, br = 0;',
            '    for (int i = 1; i < (int)nums.size(); ++i) {',
            '        if (cur < 0) { cur = nums[i]; start = i; }  // restart',
            '        else cur += nums[i];                        // extend',
            '        if (cur > best) { best = cur; bl = start; br = i; }',
            '    }',
            '    return {best, bl, br};',
            '}',
          ],
        ),
      scene: { mode: 'kadane', data: [2, -1, 2, -5, 3, 1] },
    },
    {
      label: 'Product',
      tag: 'technique',
      title: 'Maximum Product Subarray',
      body:
        'Now multiply instead of add: 2, 3, −2, 4. A negative number flips big into small and small into big. So keep **two** runs: the biggest product ending here and the **smallest** one. A very negative run times a negative number becomes very positive. Here the best is 2 × 3 = 6.',
      analogy: 'Your backpack now has a magic coin that flips debt into treasure. So you also keep your worst debt in a second pocket, in case a flip arrives.',
      deeper:
        '**Maximum Product Subarray** (152). At each x, the new max and min come from {x, hi·x, lo·x}; swapping hi and lo when x < 0 does the same. Zero resets both. O(n) time, O(1) space. Examples: `[2,3,-2,4]` → 6, `[-2,0,-1]` → 0, `[-2,3,-4]` → 24.\n\n' +
        code(
          [
            'def max_product(nums: list[int]) -> int:',
            '    hi = lo = best = nums[0]',
            '    for x in nums[1:]:',
            '        if x < 0:',
            '            hi, lo = lo, hi          # a negative flips max and min',
            '        hi = max(x, hi * x)',
            '        lo = min(x, lo * x)',
            '        best = max(best, hi)',
            '    return best',
          ],
          [
            'int maxProduct(const std::vector<int>& nums) {',
            '    int hi = nums[0], lo = nums[0], best = nums[0];',
            '    for (size_t i = 1; i < nums.size(); ++i) {',
            '        int x = nums[i];',
            '        if (x < 0) std::swap(hi, lo);',
            '        hi = std::max(x, hi * x);',
            '        lo = std::min(x, lo * x);',
            '        best = std::max(best, hi);',
            '    }',
            '    return best;',
            '}',
          ],
        ),
      scene: { mode: 'kadane', data: [2, 3, -2, 4] },
    },
    {
      label: 'Circular',
      tag: 'technique',
      title: 'Maximum Sum Circular Subarray',
      body:
        'What if the days loop around, so the last day connects back to the first? The best block might **wrap** around the end. Trick: a wrapping block is everything **except** some middle block. So its total is the full total minus the **worst** middle block. In 5, −3, 5 the normal best is 7, but wrapping skips the −3 and gives 10.',
      analogy: 'On a round trail, keeping the best loop is the same as finding the worst stretch and simply skipping it.',
      deeper:
        '**Maximum Sum Circular Subarray** (918). Run Kadane for the max (`best`) and a mirrored Kadane for the min (`worst`). Answer = `max(best, total − worst)`, except when every number is negative (`best < 0`): then `total − worst` would be the empty subarray, so return `best`. O(n) time, O(1) space.\n\n' +
        code(
          [
            'def max_circular(nums: list[int]) -> int:',
            '    cur_max = cur_min = total = 0',
            '    best, worst = nums[0], nums[0]',
            '    for x in nums:',
            '        cur_max = max(x, cur_max + x)',
            '        best = max(best, cur_max)',
            '        cur_min = min(x, cur_min + x)',
            '        worst = min(worst, cur_min)',
            '        total += x',
            '    return best if best < 0 else max(best, total - worst)',
          ],
          [
            'int maxSubarraySumCircular(const std::vector<int>& nums) {',
            '    int curMax = 0, curMin = 0, total = 0, best = nums[0], worst = nums[0];',
            '    for (int x : nums) {',
            '        curMax = std::max(x, curMax + x); best = std::max(best, curMax);',
            '        curMin = std::min(x, curMin + x); worst = std::min(worst, curMin);',
            '        total += x;',
            '    }',
            '    return best < 0 ? best : std::max(best, total - worst);',
            '}',
          ],
        ),
      scene: { mode: 'kadane', data: [5, -3, 5] },
    },
    {
      label: 'When to use',
      tag: 'tradeoff',
      title: 'Spotting Kadane, and a practice list',
      body:
        'Think Kadane when the problem says **maximum (or minimum) sum of a contiguous subarray**, or the best gain between a buy day and a later sell day. If the block must have an exact length, use a fixed sliding window. If you need a sum equal to k, use prefix sums. If gaps are allowed, it is a different DP.',
      analogy: 'The backpack walk fits whenever you choose one unbroken stretch of trail to maximise money and have no other rules to follow.',
      deeper:
        'Clues: “largest sum contiguous subarray”, “maximum profit with one transaction”, “best stretch”, “max/min subarray product”, “circular array max sum”.\n\nNot Kadane: fixed length k (→ fixed window), sum exactly k (→ prefix sums), length at least L (→ prefix sums + running min), non-contiguous picks (→ House Robber style DP).\n\nPractice, easy → hard:\n\n- **Best Time to Buy and Sell Stock** (121): track the min price so far (Kadane on daily differences)\n- **Maximum Subarray** (53)\n- **Maximum Product Subarray** (152)\n- **Maximum Sum Circular Subarray** (918)\n- **Maximum Absolute Sum of Any Subarray** (1749): max of Kadane-max and −Kadane-min\n- **Maximum Subarray Sum with One Deletion** (1186): two states, “deleted yet?”\n- **Max Sum of Rectangle No Larger Than K** (363, hard): 2D + sorted prefix sums',
      scene: { mode: 'kadane', data: [-6, 4, -2, 3, -2] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Kadane in one look',
      body:
        '- Best block ending here = max(today alone, yesterday’s best + today).\n- Answer = the best of those over all days.\n- Start with nums[0] so all-negative inputs work.\n- Products: track max and min; circular: total − worst block.\n- O(n) time, O(1) space.',
      deeper:
        'Kadane is DP with state `cur[i]` (best sum ending at i), transition `cur[i] = max(nums[i], cur[i−1] + nums[i])`, answer `max cur[i]`, compressed to O(1) memory.\n\nComplexities: Maximum Subarray, Maximum Product and Circular variants are all O(n) time, O(1) space. The divide-and-conquer alternative is O(n log n), a common follow-up question.',
      scene: { mode: 'kadane' },
    },
  ],
  devNotes: [
    'Initialise `cur` and `best` with `nums[0]`; `best = 0` silently breaks all-negative inputs.',
    'State the DP view in interviews: “cur is the best sum ending at i, so the transition is max(x, cur + x)”.',
    'Use `long long` in C++ when sums can exceed 2³¹; products in Maximum Product Subarray can overflow too.',
    'If asked for the subarray itself, track `start` on every restart and copy it when best improves.',
  ],
  interview: [
    {
      q: 'Best Time to Buy and Sell Stock (one transaction).',
      a:
        'Keep the lowest price seen so far; at each day the best profit selling today is `price - min_so_far`. This is Kadane on the daily differences. O(n) time, O(1) space.\n\n' +
        code(
          [
            'def max_profit(prices: list[int]) -> int:',
            '    lowest, best = float("inf"), 0',
            '    for p in prices:',
            '        lowest = min(lowest, p)',
            '        best = max(best, p - lowest)',
            '    return best',
          ],
          [
            'int maxProfit(const std::vector<int>& prices) {',
            '    int lowest = INT_MAX, best = 0;',
            '    for (int p : prices) {',
            '        lowest = std::min(lowest, p);',
            '        best = std::max(best, p - lowest);',
            '    }',
            '    return best;',
            '}',
          ],
        ) +
        '\n\nFor `[7,1,5,3,6,4]` it returns 5 (buy at 1, sell at 6).',
    },
    {
      q: 'Why does Maximum Product Subarray need to track the minimum too?',
      a: 'Multiplying by a negative number turns the smallest (most negative) product into the largest. If you keep only the max, `[-2, 3, -4]` gives 3, but the answer is −2 × 3 × −4 = 24. So at each step compute both `hi = max(x, hi·x, lo·x)` and `lo = min(x, hi·x, lo·x)` (or swap them when x < 0). Zeros naturally reset both to 0. O(n) time, O(1) space.',
    },
    {
      q: 'Maximum Sum Circular Subarray: what is the edge case?',
      a: 'A wrapping subarray equals the total minus a contiguous middle block, so the candidate is `total - min_subarray`. If every number is negative, the minimum subarray is the whole array and `total - min` = 0, an empty subarray, which is not allowed. So return the plain Kadane max when it is negative, else `max(kadane_max, total - kadane_min)`. For `[5,-3,5]` that is max(7, 10) = 10.',
    },
    {
      q: 'Can you solve Maximum Subarray with divide and conquer?',
      a: 'Yes: split at the middle; the best subarray is entirely left, entirely right, or crosses the middle. The crossing case is the best suffix of the left half plus the best prefix of the right half, found in O(n). T(n) = 2T(n/2) + O(n) = O(n log n). Returning (total, best prefix, best suffix, best) from each half gives O(n), and that is the idea behind segment trees for range max-subarray queries.',
    },
  ],
  pitfalls: [
    'Starting with `best = 0`, which returns 0 instead of the largest negative number.',
    'Tracking only the maximum in Maximum Product Subarray, missing negative × negative.',
    'Returning `total - worst` for an all-negative circular array (that is the empty subarray).',
    'Using Kadane when the subarray must have a fixed length or an exact sum; those need a window or prefix sums.',
  ],
};

const chapter: Chapter = {
  id: 'ds-arrpat',
  num: 5,
  title: 'Patterns: Two Pointers, Sliding Window & Prefix Sums',
  blurb: 'The array patterns that solve the most interview questions: two pointers, fixed and variable sliding windows, prefix sums and Kadane’s algorithm, with when to use each.',
  lessons: [twoPointers, slidingFixed, slidingVariable, prefixSums, kadane],
  quiz: [
    {
      q: '“Given a sorted array, find two numbers that add up to a target, using O(1) extra space.” Which pattern fits best?',
      options: ['Variable sliding window', 'Two pointers from opposite ends', 'Prefix sums with a hash map', 'Kadane’s algorithm'],
      answer: 1,
      explain: 'Sorted input plus “pair that sums to” is the two-pointer signature: move L right if the sum is too small and R left if too big, O(n) time and O(1) space.',
    },
    {
      q: '“Find the length of the longest substring with at most 2 distinct characters.” Which pattern fits?',
      options: ['Fixed-size sliding window', 'Prefix sums', 'Variable sliding window', 'Binary search'],
      answer: 2,
      explain: '“Longest” + “substring” + a rule (at most 2 distinct) means expand right, shrink left while invalid, update: a variable window in O(n).',
    },
    {
      q: '“Count the subarrays whose sum equals k. The array may contain negative numbers.” Which approach works?',
      options: [
        'Variable sliding window',
        'Two pointers after sorting',
        'Kadane’s algorithm',
        'Prefix sums with a hash map of prefix counts',
      ],
      answer: 3,
      explain: 'Negative numbers break the sliding window. A subarray sums to k when prefix − earlier_prefix = k, so count earlier prefixes equal to prefix − k: O(n).',
    },
    {
      q: '“Find the maximum average of any 4 consecutive days.” Which pattern and complexity?',
      options: ['Fixed sliding window, O(n)', 'Kadane, O(n)', 'Two pointers, O(n log n)', 'Brute force is required, O(n·k)'],
      answer: 0,
      explain: 'Fixed length k and contiguous days: slide the window, adding the entering day and dropping the leaving one, in O(n).',
    },
    {
      q: 'With P = [0, 3, 4, 8, 9, 14, 23, 25, 31] (prefix sums of [3,1,4,1,5,9,2,6]), what is the sum of nums[2..5] inclusive?',
      options: ['14', '19', '20', '23'],
      answer: 1,
      explain: 'sum(i..j) = P[j+1] − P[i] = P[6] − P[2] = 23 − 4 = 19 (that is 4 + 1 + 5 + 9).',
    },
    {
      q: 'The variable sliding window has a `while` loop inside a `for` loop. What is its time complexity?',
      options: ['O(n²)', 'O(n log n)', 'O(n), because each pointer only moves forward', 'O(n·k)'],
      answer: 2,
      explain: 'Each index enters the window once (R) and leaves at most once (L), so the total work over all iterations is at most 2n: amortized O(n).',
    },
    {
      q: 'Kadane’s algorithm on [-3, -1, -2] with `cur = best = nums[0]` returns what?',
      options: ['0', '-6', '-3', '-1'],
      answer: 3,
      explain: 'The best non-empty subarray is [-1]. Starting best at nums[0] (not 0) is what makes all-negative inputs return −1.',
    },
  ],
};

export default chapter;
