/* ═════════════ SQL ═════════════ */
export const SQL_ORDER: [string, string, string][] = [
  ['1', 'FROM / JOIN', 'Pick the tables and combine rows'],
  ['2', 'WHERE', 'Filter rows (no aggregates, no SELECT aliases yet)'],
  ['3', 'GROUP BY', 'Collapse rows into groups'],
  ['4', 'HAVING', 'Filter groups (aggregates allowed)'],
  ['5', 'SELECT', 'Compute columns, aliases, window functions'],
  ['6', 'DISTINCT', 'Remove duplicate result rows'],
  ['7', 'ORDER BY', 'Sort (SELECT aliases allowed here)'],
  ['8', 'LIMIT / OFFSET', 'Keep the first N rows'],
];

export const SQL_JOINS: [string, string, string][] = [
  ['INNER JOIN', 'Only rows that match on both sides', 'Employees with their department'],
  ['LEFT JOIN', 'All left rows; NULLs where no right match', 'Departments incl. empty ones (Research)'],
  ['RIGHT JOIN', 'All right rows; NULLs where no left match', 'Rare: rewrite as LEFT JOIN'],
  ['FULL OUTER JOIN', 'Everything from both sides', 'Reconcile two lists'],
  ['CROSS JOIN', 'Every combination (rows × rows)', 'Calendars, all pairs'],
  ['Self join', 'A table joined to itself', 'Employee → manager'],
  ['Semi join (EXISTS)', 'Left rows that have a match (no duplicates)', 'Customers who ordered'],
  ['Anti join (NOT EXISTS)', 'Left rows with NO match', 'Customers who never ordered'],
];

export const SQL_WINDOWS: [string, string, string][] = [
  ['ROW_NUMBER()', '1,2,3,4 (ties broken arbitrarily)', 'De-duplicate, top-1 per group'],
  ['RANK()', '1,1,3,4 (gaps after ties)', 'Competition ranking'],
  ['DENSE_RANK()', '1,1,2,3 (no gaps)', 'Nth highest salary'],
  ['NTILE(n)', 'Split into n buckets', 'Quartiles'],
  ['LAG / LEAD', 'Value from the previous/next row', 'Month-over-month change'],
  ['SUM() OVER (ORDER BY …)', 'Running total', 'Cumulative revenue'],
  ['AVG() OVER (ROWS 6 PRECEDING)', 'Moving average', '7-day average'],
  ['FIRST_VALUE / LAST_VALUE', 'First/last in the frame (watch the default frame!)', 'First order per customer'],
];

export const SQL_ISOLATION: [string, string, string, string, string][] = [
  ['Read uncommitted*', 'possible*', 'possible', 'possible', 'Postgres treats it as Read committed'],
  ['Read committed (PG default)', 'no', 'possible', 'possible', 'Each statement sees fresh committed data'],
  ['Repeatable read', 'no', 'no', 'no in PG (snapshot)', 'Conflicting updates → serialization error'],
  ['Serializable', 'no', 'no', 'no', 'As if transactions ran one at a time; retry on error'],
];

export const SQL_INDEX_TIPS: [string, string][] = [
  ['B-tree (default)', '=, <, >, BETWEEN, ORDER BY, prefix LIKE \'abc%\''],
  ['Composite (a, b)', 'Helps WHERE a = … AND b = …, and WHERE a = …; NOT WHERE b = … alone'],
  ['Covering / INCLUDE', 'Index-only scan: no visit to the table'],
  ['Partial index', 'WHERE status = \'placed\', so the index stays small'],
  ['Expression index', 'ON lower(email) for WHERE lower(email) = …'],
  ['Not sargable', 'WHERE YEAR(d) = 2024, LIKE \'%x\', col + 1 = 5 → can’t use the index'],
  ['Cost', 'Every index slows INSERT/UPDATE and uses disk'],
];

export const SQL_DIALECTS: [string, string, string, string][] = [
  ['Top N', 'LIMIT 10', 'LIMIT 10', 'TOP 10 / OFFSET … FETCH'],
  ['Auto id', 'GENERATED ALWAYS AS IDENTITY', 'AUTO_INCREMENT', 'IDENTITY(1,1)'],
  ['NULL fallback', 'COALESCE(a, b)', 'COALESCE / IFNULL', 'COALESCE / ISNULL'],
  ['String concat', "a || b", 'CONCAT(a, b)', 'a + b / CONCAT'],
  ['Upsert', 'ON CONFLICT … DO UPDATE', 'ON DUPLICATE KEY UPDATE', 'MERGE'],
  ['Case-insensitive LIKE', 'ILIKE', 'LIKE (collation)', 'LIKE (collation)'],
];

export const SQL_INTERVIEW: [string, string][] = [
  ['Second highest salary', 'SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)'],
  ['Nth highest per group', 'DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) = N'],
  ['Duplicates', 'GROUP BY email HAVING COUNT(*) > 1'],
  ['Never ordered', 'NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)'],
  ['Earns more than manager', 'employees e JOIN employees m ON e.manager_id = m.emp_id WHERE e.salary > m.salary'],
  ['Consecutive days', 'login_date - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS grp'],
  ['Running total', 'SUM(amount) OVER (ORDER BY order_date)'],
  ['Median', 'PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary)'],
];

/* ═════════════ DSA ═════════════ */
export const DS_OPS: [string, string, string, string, string][] = [
  ['Array / list / vector', 'O(1)', 'O(n)', 'O(n) (O(1) at end*)', 'O(n) (O(1) at end)'],
  ['Hash map / set', '—', 'O(1) avg', 'O(1) avg', 'O(1) avg'],
  ['Balanced BST (std::map)', 'O(log n)', 'O(log n)', 'O(log n)', 'O(log n)'],
  ['Linked list', 'O(n)', 'O(n)', 'O(1) at a known node', 'O(1) at a known node'],
  ['Stack / queue / deque', 'top/front O(1)', 'O(n)', 'O(1)', 'O(1)'],
  ['Binary heap', 'min/max O(1)', 'O(n)', 'O(log n)', 'pop O(log n)'],
  ['Trie', '—', 'O(L)', 'O(L)', 'O(L)'],
];

export const SORTS: [string, string, string, string, string][] = [
  ['Bubble / selection', 'O(n²)', 'O(n²)', 'O(1)', 'bubble yes / selection no'],
  ['Insertion', 'O(n) best, O(n²)', 'O(n²)', 'O(1)', 'yes (great for nearly sorted)'],
  ['Merge', 'O(n log n)', 'O(n log n)', 'O(n)', 'yes'],
  ['Quick', 'O(n log n)', 'O(n²)', 'O(log n)', 'no'],
  ['Heap', 'O(n log n)', 'O(n log n)', 'O(1)', 'no'],
  ['Counting / radix', 'O(n + k)', 'O(n + k)', 'O(k)', 'yes'],
  ['Timsort (Python) / introsort (std::sort)', 'O(n log n)', 'O(n log n)', 'O(n) / O(log n)', 'Timsort yes / std::sort no (use stable_sort)'],
];

export const CONSTRAINTS: [string, string, string][] = [
  ['n ≤ 10', 'O(n!) or O(2ⁿ · n)', 'Permutations, brute force'],
  ['n ≤ 20', 'O(2ⁿ)', 'Subsets, bitmask DP'],
  ['n ≤ 500', 'O(n³)', 'Floyd–Warshall, interval DP'],
  ['n ≤ 5,000', 'O(n²)', '2D DP, all pairs'],
  ['n ≤ 10⁶', 'O(n log n)', 'Sorting, heaps, binary search'],
  ['n ≤ 10⁸', 'O(n)', 'Two pointers, sliding window, hashing'],
  ['n > 10⁸', 'O(log n) or O(1)', 'Binary search, math'],
];

export const PATTERN_MAP: [string, string, string][] = [
  ['Sorted array, find a pair / triplet', 'Two pointers', 'Two Sum II, 3Sum, Container With Most Water'],
  ['Contiguous subarray/substring, longest/shortest', 'Sliding window', 'Longest Substring Without Repeating, Min Window Substring'],
  ['Range sums / “subarray sum = K”', 'Prefix sum (+ hashmap)', 'Subarray Sum Equals K, Range Sum Query'],
  ['Seen-before / counts / anagrams', 'Hash map', 'Two Sum, Group Anagrams, Top K Frequent'],
  ['Cycle / middle in a list', 'Fast & slow pointers', 'Linked List Cycle II, Middle of the List'],
  ['Next greater / smaller', 'Monotonic stack', 'Daily Temperatures, Largest Rectangle in Histogram'],
  ['Sorted / monotonic answer space', 'Binary search', 'Search in Rotated Array, Koko Eating Bananas'],
  ['Overlapping ranges', 'Sort + merge / sweep', 'Merge Intervals, Meeting Rooms II'],
  ['All combinations / permutations', 'Backtracking', 'Subsets, Permutations, N-Queens'],
  ['Tree depth / paths / subtree info', 'Tree DFS', 'Diameter, Max Path Sum, LCA'],
  ['Level by level / nearest', 'BFS', 'Level Order, Rotting Oranges, Word Ladder'],
  ['Top K / K-th / running median', 'Heap(s)', 'Kth Largest, Merge K Lists, Median of Stream'],
  ['Dependencies / ordering', 'Topological sort', 'Course Schedule, Alien Dictionary'],
  ['Connected groups, merge sets', 'Union-Find / DFS', 'Number of Provinces, Redundant Connection'],
  ['Weighted shortest path', 'Dijkstra', 'Network Delay Time, Cheapest Flights'],
  ['Count ways / min-max with choices', 'Dynamic programming', 'Coin Change, House Robber, LCS, Edit Distance'],
  ['Prefix of many words', 'Trie', 'Implement Trie, Word Search II'],
  ['Single number / subsets as bits', 'Bit manipulation', 'Single Number, Counting Bits'],
];

export const STL: [string, string, string][] = [
  ['Dynamic array', 'list', 'std::vector'],
  ['Hash map / set', 'dict / set', 'std::unordered_map / unordered_set'],
  ['Ordered map / set', '(sortedcontainers) / sorted list + bisect', 'std::map / std::set'],
  ['Counter', 'collections.Counter', 'unordered_map<T,int>'],
  ['Stack', 'list (append / pop)', 'std::stack / vector'],
  ['Queue / deque', 'collections.deque', 'std::queue / std::deque'],
  ['Min-heap', 'heapq (min-heap)', 'priority_queue<T, vector<T>, greater<T>>'],
  ['Max-heap', 'heapq with negated values', 'std::priority_queue (max by default)'],
  ['Binary search', 'bisect_left / bisect_right', 'std::lower_bound / upper_bound'],
  ['Sort with key', 'sorted(a, key=…)', 'std::sort(a.begin(), a.end(), cmp)'],
];
