/**
 * Parses compiler and runtime stderr across multiple languages into structured
 * diagnostics (line, column, errorType, message, hint) for inline editor markers
 * and interactive error cards.
 */

const COMMON_HINTS = [
  {
    pattern: /SyntaxError|expected ['";)\]}]|unexpected token|invalid syntax/i,
    hint: 'Check for missing brackets, parentheses, colons, quotes, or semicolons near the highlighted line.',
  },
  {
    pattern: /IndentationError|unexpected indent|expected an indented block/i,
    hint: 'Python requires consistent 4-space indentation inside functions, loops, and conditionals.',
  },
  {
    pattern: /NameError|is not defined|cannot find symbol|not found in this scope|undeclared/i,
    hint: 'This variable or function name is used before being declared, or it may be misspelled.',
  },
  {
    pattern: /TypeError|incompatible types|mismatched types|cannot convert/i,
    hint: 'A value of the wrong data type was passed or operated on. Check your variable types and return types.',
  },
  {
    pattern: /IndexError|ArrayIndexOutOfBoundsException|index out of bounds|out of range/i,
    hint: 'You tried to access an array/list index that does not exist. Verify your loop bounds (e.g., < len instead of <= len).',
  },
  {
    pattern: /ZeroDivisionError|division by zero|ArithmeticException/i,
    hint: 'A division or modulo by zero occurred. Guard against zero denominators before dividing.',
  },
  {
    pattern: /RecursionError|StackOverflowError|maximum call stack/i,
    hint: 'Infinite recursion detected. Ensure your recursive function has a reachable base case.',
  },
  {
    pattern: /KeyError/i,
    hint: 'Tried to access a dictionary key that does not exist. Use .get(key) or check `if key in dict:` first.',
  },
];

function getHint(text) {
  for (const item of COMMON_HINTS) {
    if (item.pattern.test(text)) {
      return item.hint;
    }
  }
  return 'Inspect the highlighted line and verify variable types, bounds, and syntax.';
}

export function parseDiagnostics(stderr, language) {
  if (!stderr || !stderr.trim()) return [];

  const diagnostics = [];
  const lines = stderr.split(/\r?\n/);

  if (language === 'python') {
    // Match: File "...", line 12
    const fileLineRegex = /File ".*?", line (\d+)/g;
    let lastLine = null;
    for (const raw of lines) {
      const m = /File ".*?", line (\d+)/.exec(raw);
      if (m) {
        lastLine = parseInt(m[1], 10);
      }
      const errMatch = /^([A-Za-z_]*Error|Exception):\s*(.+)$/.exec(raw.trim());
      if (errMatch) {
        diagnostics.push({
          line: lastLine || 1,
          column: 1,
          severity: 'error',
          errorType: errMatch[1],
          message: errMatch[2],
          hint: getHint(raw),
        });
      }
    }
    if (diagnostics.length === 0 && lastLine) {
      diagnostics.push({
        line: lastLine,
        column: 1,
        severity: 'error',
        errorType: 'RuntimeError',
        message: lines[lines.length - 1] || stderr.trim(),
        hint: getHint(stderr),
      });
    }
  } else if (language === 'javascript' || language === 'typescript') {
    // Node stack trace or TS compiler output
    // e.g. solution.ts(4,12): error TS2322: Type 'string' is not assignable to type 'number'.
    // or /tmp/.../solution.js:5
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const tsMatch = /\((\d+),(\d+)\):\s*error\s+(TS\d+):\s*(.+)$/.exec(raw);
      if (tsMatch) {
        diagnostics.push({
          line: parseInt(tsMatch[1], 10),
          column: parseInt(tsMatch[2], 10),
          severity: 'error',
          errorType: tsMatch[3],
          message: tsMatch[4],
          hint: getHint(tsMatch[4]),
        });
        continue;
      }

      const nodeFileMatch = /(?:solution|main)\.(?:js|mjs|cjs|ts):(\d+)(?::(\d+))?/.exec(raw);
      if (nodeFileMatch && diagnostics.length === 0) {
        const errLine = lines.find((l) => /^[A-Za-z]*Error:\s*.+/.test(l.trim()));
        const errParts = errLine ? /^([A-Za-z]*Error):\s*(.+)$/.exec(errLine.trim()) : null;
        diagnostics.push({
          line: parseInt(nodeFileMatch[1], 10),
          column: nodeFileMatch[2] ? parseInt(nodeFileMatch[2], 10) : 1,
          severity: 'error',
          errorType: errParts ? errParts[1] : 'RuntimeError',
          message: errParts ? errParts[2] : raw.trim(),
          hint: getHint(stderr),
        });
      }
    }
  } else if (language === 'java') {
    // Main.java:10: error: ';' expected
    for (const raw of lines) {
      const m = /Main\.java:(\d+):\s*(error|warning):\s*(.+)$/.exec(raw);
      if (m) {
        diagnostics.push({
          line: parseInt(m[1], 10),
          column: 1,
          severity: m[2],
          errorType: m[2] === 'error' ? 'CompilationError' : 'Warning',
          message: m[3],
          hint: getHint(m[3]),
        });
      }
      const stackMatch = /at Main\.\w+\(Main\.java:(\d+)\)/.exec(raw);
      if (stackMatch && diagnostics.length === 0) {
        const firstLine = lines[0] || 'Runtime Exception';
        diagnostics.push({
          line: parseInt(stackMatch[1], 10),
          column: 1,
          severity: 'error',
          errorType: firstLine.split(':')[0] || 'Exception',
          message: firstLine,
          hint: getHint(firstLine),
        });
      }
    }
  } else if (language === 'rust') {
    // error[E0308]: mismatched types \n --> main.rs:4:18
    for (let i = 0; i < lines.length; i++) {
      const errHeader = /^error(?:\[(E\d+)\])?:\s*(.+)$/.exec(lines[i].trim());
      if (errHeader) {
        let lineNum = 1;
        let colNum = 1;
        for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
          const loc = /-->\s*[^:]+:(\d+):(\d+)/.exec(lines[j]);
          if (loc) {
            lineNum = parseInt(loc[1], 10);
            colNum = parseInt(loc[2], 10);
            break;
          }
        }
        diagnostics.push({
          line: lineNum,
          column: colNum,
          severity: 'error',
          errorType: errHeader[1] ? `Rust ${errHeader[1]}` : 'CompileError',
          message: errHeader[2],
          hint: getHint(errHeader[2]),
        });
      }
    }
  } else if (language === 'c' || language === 'cpp' || language === 'go') {
    for (const raw of lines) {
      const m = /(?:main|solution)\.(?:c|cpp|go):(\d+):(\d+):\s*(?:(error|warning|fatal error):\s*)?(.+)$/.exec(raw);
      if (m) {
        diagnostics.push({
          line: parseInt(m[1], 10),
          column: parseInt(m[2], 10),
          severity: m[3] === 'warning' ? 'warning' : 'error',
          errorType: m[3] ? m[3].toUpperCase() : 'CompileError',
          message: m[4],
          hint: getHint(m[4]),
        });
      }
    }
  }

  // Generic fallback if stderr exists but no structured line was matched
  if (diagnostics.length === 0) {
    const firstNonEmpty = lines.find((l) => l.trim().length > 0) || stderr.trim();
    const genericLine = /line\s+(\d+)/i.exec(stderr);
    diagnostics.push({
      line: genericLine ? parseInt(genericLine[1], 10) : 1,
      column: 1,
      severity: 'error',
      errorType: 'ExecutionError',
      message: firstNonEmpty.slice(0, 240),
      hint: getHint(stderr),
    });
  }

  return diagnostics;
}
