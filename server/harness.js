/**
 * Smart Function Harness:
 * If a user writes a LeetCode-style function (e.g., `def two_sum(nums, target): return i, j`)
 * without reading stdin or printing to stdout, this module appends a problem-specific
 * runner at the end of the file (preserving 1-based line numbers for error diagnostics).
 */

function hasExplicitIO(code, language) {
  if (language === 'python') {
    return /\bsys\.stdin\b|\binput\s*\(|\bprint\s*\(/.test(code);
  }
  if (language === 'javascript' || language === 'typescript') {
    return /\breadFileSync\b|\bprocess\.stdin\b|\bconsole\.log\b/.test(code);
  }
  return true;
}

const PYTHON_PARSERS = {
  'two-sum': `
if __name__ == "__main__":
    import sys as _sys
    _lines = _sys.stdin.read().strip().splitlines()
    _nums = list(map(int, _lines[0].split())) if len(_lines) > 0 and _lines[0].strip() else []
    _target = int(_lines[1]) if len(_lines) > 1 else 0
    _fn = globals().get("two_sum") or globals().get("twoSum") or globals().get("solve")
    if _fn:
        _res = _fn(_nums, _target)
        if isinstance(_res, (list, tuple)):
            print(" ".join(map(str, _res)))
        else:
            print(_res)
`,
  'valid-parentheses': `
if __name__ == "__main__":
    import sys as _sys
    _s = _sys.stdin.read().strip()
    _fn = globals().get("is_valid") or globals().get("isValid") or globals().get("solve")
    if _fn:
        _res = _fn(_s)
        if isinstance(_res, bool):
            print("true" if _res else "false")
        else:
            print(_res)
`,
  'maximum-subarray': `
if __name__ == "__main__":
    import sys as _sys
    _nums = list(map(int, _sys.stdin.read().split()))
    _fn = globals().get("max_subarray") or globals().get("maxSubArray") or globals().get("solve")
    if _fn:
        print(_fn(_nums))
`,
  'longest-substring': `
if __name__ == "__main__":
    import sys as _sys
    _s = _sys.stdin.read().rstrip("\\r\\n")
    _fn = globals().get("length_of_longest_substring") or globals().get("lengthOfLongestSubstring") or globals().get("solve")
    if _fn:
        print(_fn(_s))
`,
  'merge-intervals': `
if __name__ == "__main__":
    import sys as _sys
    _lines = _sys.stdin.read().strip().splitlines()
    _n = int(_lines[0]) if _lines else 0
    _ivs = [list(map(int, _lines[i + 1].split())) for i in range(_n)]
    _fn = globals().get("merge") or globals().get("merge_intervals") or globals().get("solve")
    if _fn:
        _res = _fn(_ivs)
        if isinstance(_res, list):
            for _iv in _res:
                print(f"{_iv[0]} {_iv[1]}")
        else:
            print(_res)
`,
};

const JS_PARSERS = {
  'two-sum': `
;(() => {
  const _fs = require('fs');
  const _lines = _fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
  const _nums = _lines[0] ? _lines[0].trim().split(/\\s+/).map(Number) : [];
  const _target = _lines[1] ? Number(_lines[1].trim()) : 0;
  const _fn = typeof twoSum === 'function' ? twoSum : typeof two_sum === 'function' ? two_sum : typeof solve === 'function' ? solve : null;
  if (_fn) {
    const _res = _fn(_nums, _target);
    console.log(Array.isArray(_res) ? _res.join(' ') : _res);
  }
})();
`,
  'valid-parentheses': `
;(() => {
  const _fs = require('fs');
  const _s = _fs.readFileSync(0, 'utf8').trim();
  const _fn = typeof isValid === 'function' ? isValid : typeof is_valid === 'function' ? is_valid : typeof solve === 'function' ? solve : null;
  if (_fn) {
    const _res = _fn(_s);
    console.log(typeof _res === 'boolean' ? (_res ? 'true' : 'false') : _res);
  }
})();
`,
  'maximum-subarray': `
;(() => {
  const _fs = require('fs');
  const _nums = _fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
  const _fn = typeof maxSubArray === 'function' ? maxSubArray : typeof max_subarray === 'function' ? max_subarray : typeof solve === 'function' ? solve : null;
  if (_fn) console.log(_fn(_nums));
})();
`,
  'longest-substring': `
;(() => {
  const _fs = require('fs');
  const _s = _fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '');
  const _fn = typeof lengthOfLongestSubstring === 'function' ? lengthOfLongestSubstring : typeof solve === 'function' ? solve : null;
  if (_fn) console.log(_fn(_s));
})();
`,
  'merge-intervals': `
;(() => {
  const _fs = require('fs');
  const _lines = _fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
  const _n = Number(_lines[0] || 0);
  const _ivs = _lines.slice(1, _n + 1).map(l => l.trim().split(/\\s+/).map(Number));
  const _fn = typeof merge === 'function' ? merge : typeof solve === 'function' ? solve : null;
  if (_fn) {
    const _res = _fn(_ivs);
    if (Array.isArray(_res)) console.log(_res.map(iv => iv[0] + ' ' + iv[1]).join('\\n'));
    else console.log(_res);
  }
})();
`,
};

export function wrapWithHarnessIfNeeded(code, language, problemId) {
  if (!problemId || problemId === 'playground') return code;
  if (hasExplicitIO(code, language)) return code;

  if (language === 'python' && PYTHON_PARSERS[problemId]) {
    return `${code}\n${PYTHON_PARSERS[problemId]}`;
  }
  if ((language === 'javascript' || language === 'typescript') && JS_PARSERS[problemId]) {
    return `${code}\n${JS_PARSERS[problemId]}`;
  }
  return code;
}
