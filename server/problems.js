export const PROBLEMS = [
  {
    id: 'two-sum',
    title: '1. Two Sum',
    difficulty: 'Easy',
    category: 'Arrays & Hashing',
    tags: ['Array', 'Hash Table'],
    acceptanceRate: '54.2%',
    description: `Given an array of integers \`nums\` and an integer \`target\`, return the **indices** of the two numbers such that they add up to \`target\`.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice.

**Input Format (Standard I/O):**
- Line 1: Space-separated integers representing \`nums\`
- Line 2: Integer \`target\`

**Output Format:**
- Two space-separated indices \`i j\` (0-indexed, \`i < j\`).`,
    examples: [
      {
        input: '2 7 11 15\n9',
        output: '0 1',
        explanation: 'Because nums[0] + nums[1] == 9, we return 0 1.',
      },
      {
        input: '3 2 4\n6',
        output: '1 2',
        explanation: 'nums[1] + nums[2] == 2 + 4 == 6.',
      },
    ],
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Only one valid answer exists.',
    ],
    solutionWalkthrough: {
      intuition:
        'A brute-force nested loop checks every pair in O(n²) time. Instead, as we scan each number x, we only need to know if (target - x) has already been seen!',
      approach: [
        'Initialize an empty hash map `seen` mapping `value -> index`.',
        'Iterate through `nums` with index `i` and value `num`.',
        'Compute `complement = target - num`.',
        'If `complement` is in `seen`, return `seen[complement]` and `i`.',
        'Otherwise, store `seen[num] = i` and continue.',
      ],
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(n)',
      visualSteps: [
        {
          step: 1,
          title: 'Initialize Hash Map',
          state: 'nums = [2, 7, 11, 15], target = 9, seen = {}',
          detail: 'We start with an empty dictionary to store visited numbers and their indices.',
        },
        {
          step: 2,
          title: 'Inspect i = 0 (num = 2)',
          state: 'complement = 9 - 2 = 7 | 7 in seen? No',
          detail: '7 is not in `seen` yet. Record `seen[2] = 0`.',
        },
        {
          step: 3,
          title: 'Inspect i = 1 (num = 7)',
          state: 'complement = 9 - 7 = 2 | 2 in seen? YES (index 0)',
          detail: 'Found complement `2` at index 0! Return `0 1`.',
        },
      ],
      optimalCode: {
        python: `import sys

data = sys.stdin.read().strip().splitlines()
nums = list(map(int, data[0].split()))
target = int(data[1])

seen = {}
for i, num in enumerate(nums):
    comp = target - num
    if comp in seen:
        print(seen[comp], i)
        break
    seen[num] = i`,
        javascript: `const fs = require('fs');
const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
const nums = lines[0].trim().split(/\\s+/).map(Number);
const target = Number(lines[1].trim());

const seen = new Map();
for (let i = 0; i < nums.length; i++) {
  const comp = target - nums[i];
  if (seen.has(comp)) {
    console.log(seen.get(comp), i);
    break;
  }
  seen.set(nums[i], i);
}`,
      },
    },
    starterCode: {
      python: `import sys

def solve():
    lines = sys.stdin.read().strip().splitlines()
    if len(lines) < 2:
        return
    nums = list(map(int, lines[0].split()))
    target = int(lines[1])

    # Write your solution here
    seen = {}
    for i, num in enumerate(nums):
        comp = target - num
        if comp in seen:
            print(f"{seen[comp]} {i}")
            return
        seen[num] = i

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
  if (lines.length < 2) return;
  const nums = lines[0].trim().split(/\\s+/).map(Number);
  const target = Number(lines[1].trim());

  // Write your solution here
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (seen.has(comp)) {
      console.log(seen.get(comp) + ' ' + i);
      return;
    }
    seen.set(nums[i], i);
  }
}

solve();
`,
      typescript: `import * as fs from 'fs';

function solve(): void {
  const lines: string[] = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
  if (lines.length < 2) return;
  const nums: number[] = lines[0].trim().split(/\\s+/).map(Number);
  const target: number = Number(lines[1].trim());

  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (seen.has(comp)) {
      console.log(\`\${seen.get(comp)} \${i}\`);
      return;
    }
    seen.set(nums[i], i);
  }
}

solve();
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextLine()) return;
        String[] parts = sc.nextLine().trim().split("\\\\s+");
        int[] nums = new int[parts.length];
        for (int i = 0; i < parts.length; i++) {
            nums[i] = Integer.parseInt(parts[i]);
        }
        int target = Integer.parseInt(sc.nextLine().trim());

        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) {
                System.out.println(seen.get(comp) + " " + i);
                return;
            }
            seen.put(nums[i], i);
        }
    }
}
`,
      rust: `use std::collections::HashMap;
use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    let mut lines = input.lines();
    let nums: Vec<i64> = lines
        .next()
        .unwrap_or("")
        .split_whitespace()
        .map(|s| s.parse().unwrap())
        .collect();
    let target: i64 = lines.next().unwrap_or("0").trim().parse().unwrap();

    let mut seen = HashMap::new();
    for (i, &num) in nums.iter().enumerate() {
        let comp = target - num;
        if let Some(&j) = seen.get(&comp) {
            println!("{} {}", j, i);
            return;
        }
        seen.insert(num, i);
    }
}
`,
      cpp: `#include <iostream>
#include <sstream>
#include <vector>
#include <unordered_map>
using namespace std;

int main() {
    string line;
    getline(cin, line);
    stringstream ss(line);
    vector<long long> nums;
    long long x;
    while (ss >> x) nums.push_back(x);
    long long target;
    cin >> target;

    unordered_map<long long, int> seen;
    for (int i = 0; i < (int)nums.size(); i++) {
        long long comp = target - nums[i];
        if (seen.count(comp)) {
            cout << seen[comp] << " " << i << "\\n";
            return 0;
        }
        seen[nums[i]] = i;
    }
    return 0;
}
`,
      c: `#include <stdio.h>

int main() {
    int nums[1000], n = 0;
    while (scanf("%d", &nums[n]) == 1) {
        n++;
        if (getchar() == '\\n') break;
    }
    int target;
    scanf("%d", &target);
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (nums[i] + nums[j] == target) {
                printf("%d %d\\n", i, j);
                return 0;
            }
        }
    }
    return 0;
}
`,
      go: `package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	parts := strings.Fields(scanner.Text())
	scanner.Scan()
	target, _ := strconv.Atoi(strings.TrimSpace(scanner.Text()))

	seen := make(map[int]int)
	for i, p := range parts {
		num, _ := strconv.Atoi(p)
		if j, ok := seen[target-num]; ok {
			fmt.Printf("%d %d\\n", j, i)
			return
		}
		seen[num] = i
	}
}
`,
    },
    testCases: [
      { id: 1, label: 'Sample 1', input: '2 7 11 15\n9', expectedOutput: '0 1', isSample: true },
      { id: 2, label: 'Sample 2', input: '3 2 4\n6', expectedOutput: '1 2', isSample: true },
      { id: 3, label: 'Duplicates', input: '3 3\n6', expectedOutput: '0 1', isSample: false },
      { id: 4, label: 'Negative Numbers', input: '-3 4 3 90\n0', expectedOutput: '0 2', isSample: false },
    ],
  },
  {
    id: 'valid-parentheses',
    title: '2. Valid Parentheses',
    difficulty: 'Easy',
    category: 'Stack',
    tags: ['String', 'Stack'],
    acceptanceRate: '41.8%',
    description: `Given a string \`s\` containing just the characters \`(\`, \`)\`, \`{\`, \`}\`, \`[\` and \`]\`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.

**Output Format:**
- Print \`true\` if valid, otherwise \`false\`.`,
    examples: [
      { input: '()[]{}', output: 'true', explanation: 'Every opening bracket is matched in order.' },
      { input: '(]', output: 'false', explanation: 'Mismatched bracket types.' },
    ],
    constraints: ['1 <= s.length <= 10^4', 's consists of parentheses only ()[]{}.'],
    solutionWalkthrough: {
      intuition:
        'The most recently opened bracket must be the first one closed (LIFO). A stack naturally models this nesting structure.',
      approach: [
        'Create a stack and a map of closing-to-opening brackets.',
        'For each character in `s`: if it is an opening bracket, push it onto the stack.',
        'If it is a closing bracket, check if the stack is non-empty and its top matches the expected opening bracket.',
        'At the end, the string is valid if and only if the stack is empty.',
      ],
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(n)',
      visualSteps: [
        { step: 1, title: 'Read "("', state: 'stack = ["("]', detail: 'Opening bracket -> push onto stack.' },
        { step: 2, title: 'Read "["', state: 'stack = ["(", "["]', detail: 'Opening bracket -> push onto stack.' },
        { step: 3, title: 'Read "]"', state: 'stack = ["("]', detail: 'Matches top "[" -> pop.' },
        { step: 4, title: 'Read ")"', state: 'stack = []', detail: 'Matches top "(" -> pop. Stack empty -> true!' },
      ],
      optimalCode: {
        python: `import sys
s = sys.stdin.read().strip()
stack = []
pairs = {')': '(', ']': '[', '}': '{'}
valid = True
for ch in s:
    if ch in '([{':
        stack.append(ch)
    elif not stack or stack.pop() != pairs.get(ch):
        valid = False
        break
print('true' if valid and not stack else 'false')`,
        javascript: `const fs = require('fs');
const s = fs.readFileSync(0, 'utf8').trim();
const stack = [];
const pairs = { ')': '(', ']': '[', '}': '{' };
let valid = true;
for (const ch of s) {
  if ('([{'.includes(ch)) stack.push(ch);
  else if (!stack.length || stack.pop() !== pairs[ch]) {
    valid = false;
    break;
  }
}
console.log(valid && stack.length === 0 ? 'true' : 'false');`,
      },
    },
    starterCode: {
      python: `import sys

def is_valid(s: str) -> bool:
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif not stack or stack.pop() != pairs.get(ch):
            return False
    return len(stack) == 0

s = sys.stdin.read().strip()
print("true" if is_valid(s) else "false")
`,
      javascript: `const fs = require('fs');
const s = fs.readFileSync(0, 'utf8').trim();

function isValid(str) {
  const stack = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  for (const ch of str) {
    if ('([{'.includes(ch)) {
      stack.push(ch);
    } else if (stack.length === 0 || stack.pop() !== pairs[ch]) {
      return false;
    }
  }
  return stack.length === 0;
}

console.log(isValid(s) ? 'true' : 'false');
`,
      typescript: `import * as fs from 'fs';
const s: string = fs.readFileSync(0, 'utf8').trim();

function isValid(str: string): boolean {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  for (const ch of str) {
    if ('([{'.includes(ch)) stack.push(ch);
    else if (stack.length === 0 || stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}

console.log(isValid(s) ? 'true' : 'false');
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNext() ? sc.next().trim() : "";
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') stack.push(c);
            else {
                if (stack.isEmpty()) { System.out.println("false"); return; }
                char top = stack.pop();
                if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{')) {
                    System.out.println("false");
                    return;
                }
            }
        }
        System.out.println(stack.isEmpty() ? "true" : "false");
    }
}
`,
      rust: `use std::io::{self, Read};

fn main() {
    let mut s = String::new();
    io::stdin().read_to_string(&mut s).unwrap();
    let s = s.trim();
    let mut stack = Vec::new();
    for ch in s.chars() {
        match ch {
            '(' | '[' | '{' => stack.push(ch),
            ')' => if stack.pop() != Some('(') { println!("false"); return; },
            ']' => if stack.pop() != Some('[') { println!("false"); return; },
            '}' => if stack.pop() != Some('{') { println!("false"); return; },
            _ => {}
        }
    }
    println!("{}", if stack.is_empty() { "true" } else { "false" });
}
`,
      cpp: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    string s;
    cin >> s;
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else {
            if (st.empty()) { cout << "false\\n"; return 0; }
            char t = st.top(); st.pop();
            if ((c == ')' && t != '(') || (c == ']' && t != '[') || (c == '}' && t != '{')) {
                cout << "false\\n"; return 0;
            }
        }
    }
    cout << (st.empty() ? "true" : "false") << "\\n";
    return 0;
}
`,
      c: `#include <stdio.h>
#include <string.h>

int main() {
    char s[10005], st[10005];
    if (scanf("%10000s", s) != 1) return 0;
    int top = 0;
    for (int i = 0; s[i]; i++) {
        char c = s[i];
        if (c == '(' || c == '[' || c == '{') st[top++] = c;
        else {
            if (top == 0) { printf("false\\n"); return 0; }
            char t = st[--top];
            if ((c == ')' && t != '(') || (c == ']' && t != '[') || (c == '}' && t != '{')) {
                printf("false\\n"); return 0;
            }
        }
    }
    printf("%s\\n", top == 0 ? "true" : "false");
    return 0;
}
`,
      go: `package main

import (
	"fmt"
	"strings"
)

func main() {
	var s string
	fmt.Scan(&s)
	s = strings.TrimSpace(s)
	stack := []rune{}
	pairs := map[rune]rune{')': '(', ']': '[', '}': '{'}
	for _, ch := range s {
		if ch == '(' || ch == '[' || ch == '{' {
			stack = append(stack, ch)
		} else {
			if len(stack) == 0 || stack[len(stack)-1] != pairs[ch] {
				fmt.Println("false")
				return
			}
			stack = stack[:len(stack)-1]
		}
	}
	fmt.Println(len(stack) == 0)
}
`,
    },
    testCases: [
      { id: 1, label: 'Sample 1', input: '()[]{}', expectedOutput: 'true', isSample: true },
      { id: 2, label: 'Sample 2', input: '(]', expectedOutput: 'false', isSample: true },
      { id: 3, label: 'Nested', input: '{[()]}', expectedOutput: 'true', isSample: false },
      { id: 4, label: 'Unclosed', input: '(((', expectedOutput: 'false', isSample: false },
    ],
  },
  {
    id: 'maximum-subarray',
    title: '3. Maximum Subarray',
    difficulty: 'Medium',
    category: 'Dynamic Programming',
    tags: ['Array', 'Divide & Conquer', 'DP'],
    acceptanceRate: '51.4%',
    description: `Given an integer array \`nums\`, find the contiguous subarray with the largest sum, and return its sum.

**Input Format:**
- Single line of space-separated integers \`nums\`.

**Output Format:**
- Single integer representing the maximum subarray sum.`,
    examples: [
      {
        input: '-2 1 -3 4 -1 2 1 -5 4',
        output: '6',
        explanation: 'The subarray [4, -1, 2, 1] has the largest sum 6.',
      },
      {
        input: '1',
        output: '1',
        explanation: 'Single element subarray [1].',
      },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    solutionWalkthrough: {
      intuition:
        "Kadane's Algorithm: At each index, either extend the previous subarray or start a fresh subarray at the current element — whichever gives a larger sum.",
      approach: [
        'Initialize `curr = nums[0]` and `best = nums[0]`.',
        'For each subsequent element `x`: `curr = max(x, curr + x)`.',
        'Update `best = max(best, curr)`.',
        'Print `best`.',
      ],
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
      visualSteps: [
        { step: 1, title: 'Start at index 0', state: 'x = -2 | curr = -2, best = -2', detail: 'Initialize with first value.' },
        { step: 2, title: 'Negative prefix dropped', state: 'x = 1 | max(1, -2+1) = 1 | best = 1', detail: 'Starting fresh at 1 beats extending -2.' },
        { step: 3, title: 'Peak subarray [4,-1,2,1]', state: 'curr = 6, best = 6', detail: 'Accumulates 4 + (-1) + 2 + 1 = 6.' },
      ],
      optimalCode: {
        python: `import sys
nums = list(map(int, sys.stdin.read().split()))
curr = best = nums[0]
for x in nums[1:]:
    curr = max(x, curr + x)
    best = max(best, curr)
print(best)`,
        javascript: `const fs = require('fs');
const nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
let curr = nums[0], best = nums[0];
for (let i = 1; i < nums.length; i++) {
  curr = Math.max(nums[i], curr + nums[i]);
  best = Math.max(best, curr);
}
console.log(best);`,
      },
    },
    starterCode: {
      python: `import sys

nums = list(map(int, sys.stdin.read().split()))
curr = best = nums[0]
for x in nums[1:]:
    curr = max(x, curr + x)
    best = max(best, curr)
print(best)
`,
      javascript: `const fs = require('fs');
const nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);

let curr = nums[0], best = nums[0];
for (let i = 1; i < nums.length; i++) {
  curr = Math.max(nums[i], curr + nums[i]);
  best = Math.max(best, curr);
}
console.log(best);
`,
      typescript: `import * as fs from 'fs';
const nums: number[] = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
let curr = nums[0], best = nums[0];
for (let i = 1; i < nums.length; i++) {
  curr = Math.max(nums[i], curr + nums[i]);
  best = Math.max(best, curr);
}
console.log(best);
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        List<Integer> list = new ArrayList<>();
        while (sc.hasNextInt()) list.add(sc.nextInt());
        int curr = list.get(0), best = list.get(0);
        for (int i = 1; i < list.size(); i++) {
            curr = Math.max(list.get(i), curr + list.get(i));
            best = Math.max(best, curr);
        }
        System.out.println(best);
    }
}
`,
      rust: `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    let nums: Vec<i64> = input.split_whitespace().map(|s| s.parse().unwrap()).collect();
    let mut curr = nums[0];
    let mut best = nums[0];
    for &x in &nums[1..] {
        curr = x.max(curr + x);
        best = best.max(curr);
    }
    println!("{}", best);
}
`,
      cpp: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    long long x, curr, best;
    if (!(cin >> curr)) return 0;
    best = curr;
    while (cin >> x) {
        curr = max(x, curr + x);
        best = max(best, curr);
    }
    cout << best << "\\n";
    return 0;
}
`,
      c: `#include <stdio.h>

int main() {
    long long x, curr, best;
    if (scanf("%lld", &curr) != 1) return 0;
    best = curr;
    while (scanf("%lld", &x) == 1) {
        curr = x > curr + x ? x : curr + x;
        if (curr > best) best = curr;
    }
    printf("%lld\\n", best);
    return 0;
}
`,
      go: `package main

import (
	"fmt"
	"io"
	"os"
	"strconv"
	"strings"
)

func main() {
	b, _ := io.ReadAll(os.Stdin)
	fields := strings.Fields(string(b))
	curr, _ := strconv.Atoi(fields[0])
	best := curr
	for _, f := range fields[1:] {
		x, _ := strconv.Atoi(f)
		if x > curr+x {
			curr = x
		} else {
			curr = curr + x
		}
		if curr > best {
			best = curr
		}
	}
	fmt.Println(best)
}
`,
    },
    testCases: [
      { id: 1, label: 'Sample 1', input: '-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6', isSample: true },
      { id: 2, label: 'Single Element', input: '1', expectedOutput: '1', isSample: true },
      { id: 3, label: 'All Negative', input: '-5 -2 -9 -1', expectedOutput: '-1', isSample: false },
      { id: 4, label: 'All Positive', input: '5 4 -1 7 8', expectedOutput: '23', isSample: false },
    ],
  },
  {
    id: 'longest-substring',
    title: '4. Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    category: 'Sliding Window',
    tags: ['Hash Table', 'String', 'Sliding Window'],
    acceptanceRate: '35.9%',
    description: `Given a string \`s\`, find the length of the **longest substring** without repeating characters.

**Input Format:**
- A single line string \`s\` (may be empty).

**Output Format:**
- Single integer representing the maximum length.`,
    examples: [
      { input: 'abcabcbb', output: '3', explanation: 'The answer is "abc", with length 3.' },
      { input: 'bbbbb', output: '1', explanation: 'The answer is "b", with length 1.' },
    ],
    constraints: ['0 <= s.length <= 5 * 10^4', 's consists of English letters, digits, symbols and spaces.'],
    solutionWalkthrough: {
      intuition:
        'Use a sliding window `[left, right]` and a map of each character’s latest index. When a duplicate appears inside the window, jump `left` directly past the previous occurrence.',
      approach: [
        'Maintain `lastSeen` map and `left = 0`, `best = 0`.',
        'Expand `right` from `0` to `len(s) - 1`.',
        'If `s[right]` was seen at index `>= left`, move `left = lastSeen[s[right]] + 1`.',
        'Update `lastSeen[s[right]] = right` and `best = max(best, right - left + 1)`.',
      ],
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(min(n, alphabet))',
      visualSteps: [
        { step: 1, title: 'Window "abc"', state: 'left=0, right=2 | best=3', detail: 'All characters unique so far.' },
        { step: 2, title: 'Duplicate "a" at index 3', state: 'left jumps 0 -> 1 | window="bca"', detail: 'Skip old "a" at index 0.' },
        { step: 3, title: 'Continue scan', state: 'best = 3', detail: 'Maximum window size remains 3.' },
      ],
      optimalCode: {
        python: `import sys
s = sys.stdin.read().rstrip("\\r\\n")
last = {}
left = best = 0
for right, ch in enumerate(s):
    if ch in last and last[ch] >= left:
        left = last[ch] + 1
    last[ch] = right
    best = max(best, right - left + 1)
print(best)`,
        javascript: `const fs = require('fs');
const s = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '');
const last = new Map();
let left = 0, best = 0;
for (let right = 0; right < s.length; right++) {
  const ch = s[right];
  if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;
  last.set(ch, right);
  best = Math.max(best, right - left + 1);
}
console.log(best);`,
      },
    },
    starterCode: {
      python: `import sys
s = sys.stdin.read().rstrip("\\r\\n")
last = {}
left = best = 0
for right, ch in enumerate(s):
    if ch in last and last[ch] >= left:
        left = last[ch] + 1
    last[ch] = right
    best = max(best, right - left + 1)
print(best)
`,
      javascript: `const fs = require('fs');
const s = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '');
const last = new Map();
let left = 0, best = 0;
for (let right = 0; right < s.length; right++) {
  const ch = s[right];
  if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;
  last.set(ch, right);
  best = Math.max(best, right - left + 1);
}
console.log(best);
`,
      typescript: `import * as fs from 'fs';
const s: string = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '');
const last = new Map<string, number>();
let left = 0, best = 0;
for (let right = 0; right < s.length; right++) {
  const ch = s[right];
  if (last.has(ch) && (last.get(ch) as number) >= left) left = (last.get(ch) as number) + 1;
  last.set(ch, right);
  best = Math.max(best, right - left + 1);
}
console.log(best);
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine() : "";
        Map<Character, Integer> last = new HashMap<>();
        int left = 0, best = 0;
        for (int r = 0; r < s.length(); r++) {
            char c = s.charAt(r);
            if (last.containsKey(c) && last.get(c) >= left) {
                left = last.get(c) + 1;
            }
            last.put(c, r);
            best = Math.max(best, r - left + 1);
        }
        System.out.println(best);
    }
}
`,
      rust: `use std::collections::HashMap;
use std::io::{self, Read};

fn main() {
    let mut s = String::new();
    io::stdin().read_to_string(&mut s).unwrap();
    let s = s.trim_end_matches(&['\\r', '\\n'][..]);
    let mut last = HashMap::new();
    let mut left = 0usize;
    let mut best = 0usize;
    for (r, ch) in s.chars().enumerate() {
        if let Some(&prev) = last.get(&ch) {
            if prev >= left { left = prev + 1; }
        }
        last.insert(ch, r);
        best = best.max(r - left + 1);
    }
    println!("{}", best);
}
`,
      cpp: `#include <iostream>
#include <string>
#include <unordered_map>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    unordered_map<char, int> last;
    int left = 0, best = 0;
    for (int r = 0; r < (int)s.size(); r++) {
        if (last.count(s[r]) && last[s[r]] >= left) left = last[s[r]] + 1;
        last[s[r]] = r;
        best = max(best, r - left + 1);
    }
    cout << best << "\\n";
    return 0;
}
`,
      c: `#include <stdio.h>
#include <string.h>

int main() {
    char s[50005];
    if (!fgets(s, sizeof(s), stdin)) { printf("0\\n"); return 0; }
    int last[256];
    for (int i = 0; i < 256; i++) last[i] = -1;
    int left = 0, best = 0;
    for (int r = 0; s[r] && s[r] != '\\n' && s[r] != '\\r'; r++) {
        unsigned char c = s[r];
        if (last[c] >= left) left = last[c] + 1;
        last[c] = r;
        if (r - left + 1 > best) best = r - left + 1;
    }
    printf("%d\\n", best);
    return 0;
}
`,
      go: `package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	reader := bufio.NewReader(os.Stdin)
	s, _ := reader.ReadString('\\n')
	for len(s) > 0 && (s[len(s)-1] == '\\n' || s[len(s)-1] == '\\r') {
		s = s[:len(s)-1]
	}
	last := make(map[byte]int)
	left, best := 0, 0
	for r := 0; r < len(s); r++ {
		if prev, ok := last[s[r]]; ok && prev >= left {
			left = prev + 1
		}
		last[s[r]] = r
		if r-left+1 > best {
			best = r - left + 1
		}
	}
	fmt.Println(best)
}
`,
    },
    testCases: [
      { id: 1, label: 'Sample 1', input: 'abcabcbb', expectedOutput: '3', isSample: true },
      { id: 2, label: 'Sample 2', input: 'bbbbb', expectedOutput: '1', isSample: true },
      { id: 3, label: 'Sample 3', input: 'pwwkew', expectedOutput: '3', isSample: false },
      { id: 4, label: 'Empty', input: '', expectedOutput: '0', isSample: false },
    ],
  },
  {
    id: 'merge-intervals',
    title: '5. Merge Intervals',
    difficulty: 'Hard',
    category: 'Intervals & Sorting',
    tags: ['Array', 'Sorting'],
    acceptanceRate: '48.1%',
    description: `Given an array of intervals \`[start, end]\`, merge all overlapping intervals and print the resulting non-overlapping intervals sorted by start time.

**Input Format:**
- First line: integer \`n\` (number of intervals)
- Next \`n\` lines: two space-separated integers \`start end\`

**Output Format:**
- Each merged interval on its own line as \`start end\`.`,
    examples: [
      {
        input: '4\n1 3\n2 6\n8 10\n15 18',
        output: '1 6\n8 10\n15 18',
        explanation: 'Intervals [1,3] and [2,6] overlap and merge into [1,6].',
      },
    ],
    constraints: ['1 <= n <= 10^4', '0 <= start <= end <= 10^4'],
    solutionWalkthrough: {
      intuition:
        'Sorting intervals by start time ensures any overlapping intervals appear consecutively. We only ever need to compare the next interval with the last merged interval.',
      approach: [
        'Sort intervals by `start` ascending.',
        'Push the first interval into `merged`.',
        'For each interval `[s, e]`: if `s <= merged[-1][1]`, extend `merged[-1][1] = max(merged[-1][1], e)`.',
        'Otherwise, append `[s, e]` to `merged`.',
      ],
      timeComplexity: 'O(n log n)',
      spaceComplexity: 'O(n)',
      visualSteps: [
        { step: 1, title: 'Sort by Start', state: '[[1,3], [2,6], [8,10], [15,18]]', detail: 'Intervals ordered by start.' },
        { step: 2, title: 'Merge [1,3] & [2,6]', state: '2 <= 3 -> [1, max(3,6)] = [1,6]', detail: 'Overlapping interval extended.' },
        { step: 3, title: 'Append [8,10] & [15,18]', state: '[[1,6], [8,10], [15,18]]', detail: 'No overlap with previous end.' },
      ],
      optimalCode: {
        python: `import sys
lines = sys.stdin.read().strip().splitlines()
n = int(lines[0])
intervals = [list(map(int, lines[i+1].split())) for i in range(n)]
intervals.sort()
merged = [intervals[0]]
for s, e in intervals[1:]:
    if s <= merged[-1][1]:
        merged[-1][1] = max(merged[-1][1], e)
    else:
        merged.append([s, e])
for s, e in merged:
    print(s, e)`,
        javascript: `const fs = require('fs');
const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
const n = Number(lines[0]);
const intervals = lines.slice(1, n + 1).map(l => l.trim().split(/\\s+/).map(Number));
intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const merged = [intervals[0]];
for (let i = 1; i < intervals.length; i++) {
  const [s, e] = intervals[i];
  const last = merged[merged.length - 1];
  if (s <= last[1]) last[1] = Math.max(last[1], e);
  else merged.push([s, e]);
}
console.log(merged.map(([s, e]) => s + ' ' + e).join('\\n'));`,
      },
    },
    starterCode: {
      python: `import sys

lines = sys.stdin.read().strip().splitlines()
n = int(lines[0])
intervals = [list(map(int, lines[i + 1].split())) for i in range(n)]
intervals.sort()

merged = [intervals[0]]
for s, e in intervals[1:]:
    if s <= merged[-1][1]:
        merged[-1][1] = max(merged[-1][1], e)
    else:
        merged.append([s, e])

for s, e in merged:
    print(f"{s} {e}")
`,
      javascript: `const fs = require('fs');
const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
const n = Number(lines[0]);
const intervals = lines.slice(1, n + 1).map(l => l.trim().split(/\\s+/).map(Number));
intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

const merged = [intervals[0]];
for (let i = 1; i < intervals.length; i++) {
  const [s, e] = intervals[i];
  const last = merged[merged.length - 1];
  if (s <= last[1]) last[1] = Math.max(last[1], e);
  else merged.push([s, e]);
}
console.log(merged.map(([s, e]) => s + ' ' + e).join('\\n'));
`,
      typescript: `import * as fs from 'fs';
const lines: string[] = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
const n: number = Number(lines[0]);
const intervals: [number, number][] = lines.slice(1, n + 1).map(l => {
  const [a, b] = l.trim().split(/\\s+/).map(Number);
  return [a, b];
});
intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const merged: [number, number][] = [intervals[0]];
for (let i = 1; i < intervals.length; i++) {
  const [s, e] = intervals[i];
  const last = merged[merged.length - 1];
  if (s <= last[1]) last[1] = Math.max(last[1], e);
  else merged.push([s, e]);
}
console.log(merged.map(([s, e]) => \`\${s} \${e}\`).join('\\n'));
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[][] intervals = new int[n][2];
        for (int i = 0; i < n; i++) {
            intervals[i][0] = sc.nextInt();
            intervals[i][1] = sc.nextInt();
        }
        Arrays.sort(intervals, (a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
        List<int[]> merged = new ArrayList<>();
        merged.add(intervals[0]);
        for (int i = 1; i < n; i++) {
            int[] last = merged.get(merged.size() - 1);
            if (intervals[i][0] <= last[1]) last[1] = Math.max(last[1], intervals[i][1]);
            else merged.add(intervals[i]);
        }
        for (int[] iv : merged) System.out.println(iv[0] + " " + iv[1]);
    }
}
`,
      rust: `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    let mut it = input.split_whitespace().map(|s| s.parse::<i64>().unwrap());
    let n = it.next().unwrap() as usize;
    let mut ivs: Vec<(i64, i64)> = (0..n).map(|_| (it.next().unwrap(), it.next().unwrap())).collect();
    ivs.sort();
    let mut merged = vec![ivs[0]];
    for &(s, e) in &ivs[1..] {
        let last = merged.last_mut().unwrap();
        if s <= last.1 { last.1 = last.1.max(e); }
        else { merged.push((s, e)); }
    }
    for (s, e) in merged { println!("{} {}", s, e); }
}
`,
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<int, int>> ivs(n);
    for (int i = 0; i < n; i++) cin >> ivs[i].first >> ivs[i].second;
    sort(ivs.begin(), ivs.end());
    vector<pair<int, int>> merged = {ivs[0]};
    for (int i = 1; i < n; i++) {
        if (ivs[i].first <= merged.back().second) {
            merged.back().second = max(merged.back().second, ivs[i].second);
        } else {
            merged.push_back(ivs[i]);
        }
    }
    for (auto &p : merged) cout << p.first << " " << p.second << "\\n";
    return 0;
}
`,
      c: `#include <stdio.h>
#include <stdlib.h>

typedef struct { int s, e; } Iv;
int cmp(const void *a, const void *b) {
    Iv *x = (Iv*)a, *y = (Iv*)b;
    return x->s != y->s ? x->s - y->s : x->e - y->e;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    Iv ivs[10005];
    for (int i = 0; i < n; i++) scanf("%d %d", &ivs[i].s, &ivs[i].e);
    qsort(ivs, n, sizeof(Iv), cmp);
    Iv cur = ivs[0];
    for (int i = 1; i < n; i++) {
        if (ivs[i].s <= cur.e) {
            if (ivs[i].e > cur.e) cur.e = ivs[i].e;
        } else {
            printf("%d %d\\n", cur.s, cur.e);
            cur = ivs[i];
        }
    }
    printf("%d %d\\n", cur.s, cur.e);
    return 0;
}
`,
      go: `package main

import (
	"fmt"
	"sort"
)

func main() {
	var n int
	fmt.Scan(&n)
	ivs := make([][2]int, n)
	for i := 0; i < n; i++ {
		fmt.Scan(&ivs[i][0], &ivs[i][1])
	}
	sort.Slice(ivs, func(i, j int) bool {
		if ivs[i][0] != ivs[j][0] { return ivs[i][0] < ivs[j][0] }
		return ivs[i][1] < ivs[j][1]
	})
	merged := [][2]int{ivs[0]}
	for _, iv := range ivs[1:] {
		last := &merged[len(merged)-1]
		if iv[0] <= last[1] {
			if iv[1] > last[1] { last[1] = iv[1] }
		} else {
			merged = append(merged, iv)
		}
	}
	for _, iv := range merged {
		fmt.Printf("%d %d\\n", iv[0], iv[1])
	}
}
`,
    },
    testCases: [
      { id: 1, label: 'Sample 1', input: '4\n1 3\n2 6\n8 10\n15 18', expectedOutput: '1 6\n8 10\n15 18', isSample: true },
      { id: 2, label: 'Touching', input: '2\n1 4\n4 5', expectedOutput: '1 5', isSample: true },
      { id: 3, label: 'Unsorted & Nested', input: '3\n6 8\n1 9\n2 4', expectedOutput: '1 9', isSample: false },
    ],
  },
];
