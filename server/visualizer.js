import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { wrapWithHarnessIfNeeded } from './harness.js';

const PYTHON_TRACER_TEMPLATE = `
import sys, json, io, math

_USER_FILE = __USER_FILE__
_MAX_STEPS = 1000
_steps = []
_pending = None
_stdout_buf = io.StringIO()
_orig_stdout = sys.stdout
sys.stdout = _stdout_buf

class _MaxStepsReached(BaseException):
    pass

def _get_node_val(obj):
    for attr in ("val", "value", "data", "key"):
        if hasattr(obj, attr):
            return getattr(obj, attr)
    return repr(obj)[:30]

def _serialize_tree(obj, depth=0, seen=None):
    if obj is None:
        return None
    if seen is None:
        seen = set()
    oid = id(obj)
    if oid in seen or depth > 5:
        return {"val": "...", "left": None, "right": None}
    seen.add(oid)
    return {
        "val": _safe_repr(_get_node_val(obj), 1),
        "left": _serialize_tree(getattr(obj, "left", None), depth + 1, seen),
        "right": _serialize_tree(getattr(obj, "right", None), depth + 1, seen),
    }

def _serialize_linked_list(obj):
    nodes = []
    seen = set()
    cur = obj
    has_cycle = False
    while cur is not None and len(nodes) < 20:
        oid = id(cur)
        if oid in seen:
            has_cycle = True
            break
        seen.add(oid)
        nodes.append(_safe_repr(_get_node_val(cur), 1))
        cur = getattr(cur, "next", None)
    return {"nodes": nodes, "hasCycle": has_cycle}

def _safe_repr(val, depth=0):
    if depth > 2:
        return repr(val)[:60]
    if val is None or isinstance(val, (bool, int)):
        return val
    if isinstance(val, float):
        if math.isnan(val):
            return "NaN"
        if math.isinf(val):
            return "Infinity" if val > 0 else "-Infinity"
        return val
    if isinstance(val, str):
        return val if len(val) <= 80 else val[:77] + "..."
    if isinstance(val, (list, tuple)):
        items = [_safe_repr(x, depth + 1) for x in val[:24]]
        return items if isinstance(val, list) else {"__tuple__": items}
    if isinstance(val, dict):
        out = {}
        for k, v in list(val.items())[:20]:
            out[str(k)] = _safe_repr(v, depth + 1)
        return out
    if (hasattr(val, "left") or hasattr(val, "right")) and any(hasattr(val, a) for a in ("val", "value", "data", "key")):
        return {"__tree__": _serialize_tree(val)}
    if hasattr(val, "next") and any(hasattr(val, a) for a in ("val", "value", "data", "key")):
        return {"__linkedlist__": _serialize_linked_list(val)}
    return repr(val)[:80]

def _extract_frames(frame):
    chain = []
    cur = frame
    while cur is not None:
        if cur.f_code.co_filename == _USER_FILE and cur.f_lineno <= __USER_LINE_COUNT__:
            loc = {}
            for k, v in cur.f_locals.items():
                if k.startswith("_") or callable(v) or type(v).__name__ == "module":
                    continue
                try:
                    loc[k] = _safe_repr(v)
                except Exception:
                    loc[k] = "<unprintable>"
            chain.append({
                "func": "Main Block" if cur.f_code.co_name == "<module>" else cur.f_code.co_name,
                "line": cur.f_lineno,
                "locals": loc,
            })
        cur = cur.f_back
    chain.reverse()
    return chain

def _flush_pending(frame, err_msg=None, ret_val=None):
    global _pending
    if _pending is None:
        return
    if len(_steps) >= _MAX_STEPS:
        raise _MaxStepsReached()
    frames = _extract_frames(frame) if frame is not None else (_steps[-1]["frames"] if _steps else [])
    if not frames:
        frames = [{"func": _pending["func"], "line": _pending["line"], "locals": {}}]
    _steps.append({
        "step": len(_steps) + 1,
        "line": _pending["line"],
        "event": "exception" if err_msg else _pending["event"],
        "func": frames[-1]["func"],
        "locals": frames[-1]["locals"],
        "frames": frames,
        "returnVal": ret_val,
        "stdout": _stdout_buf.getvalue(),
        "error": err_msg,
    })
    _pending = None

def _tracer(frame, event, arg):
    global _pending
    if frame.f_code.co_filename != _USER_FILE:
        return _tracer
    if event not in ("call", "line", "return", "exception"):
        return _tracer
    if event == "call" and frame.f_code.co_name == "<module>":
        return _tracer
    line_no = frame.f_lineno
    if line_no > __USER_LINE_COUNT__:
        return _tracer

    func_name = "Main Block" if frame.f_code.co_name == "<module>" else frame.f_code.co_name

    if event == "return":
        _flush_pending(frame, ret_val=_safe_repr(arg))
        return _tracer

    if event == "exception" and arg:
        _flush_pending(frame, err_msg=f"{arg[0].__name__}: {arg[1]}")
        return _tracer

    _flush_pending(frame)
    _pending = {"line": line_no, "event": event, "func": func_name}
    return _tracer

sys.stdin = io.StringIO(__STDIN_JSON__)
sys.settrace(_tracer)
try:
    with open(_USER_FILE, "r", encoding="utf-8") as _f:
        _code_obj = compile(_f.read(), _USER_FILE, "exec")
    _ns = {"__name__": "__main__", "__file__": _USER_FILE}
    exec(_code_obj, _ns)
    _flush_pending(None)
except _MaxStepsReached:
    _pending = None
except SyntaxError as _sex:
    _steps.append({
        "step": 1,
        "line": _sex.lineno or 1,
        "event": "exception",
        "func": "Main Block",
        "locals": {},
        "frames": [{"func": "Main Block", "line": _sex.lineno or 1, "locals": {}}],
        "stdout": _stdout_buf.getvalue(),
        "error": f"{type(_sex).__name__}: {_sex.msg}",
    })
except Exception as _ex:
    if _pending is not None:
        _flush_pending(None, err_msg=f"{type(_ex).__name__}: {_ex}")
    elif not _steps or _steps[-1]["error"] is None:
        _steps.append({
            "step": len(_steps) + 1,
            "line": _steps[-1]["line"] if _steps else 1,
            "event": "exception",
            "func": "Main Block",
            "locals": _steps[-1]["locals"] if _steps else {},
            "frames": _steps[-1]["frames"] if _steps else [],
            "stdout": _stdout_buf.getvalue(),
            "error": f"{type(_ex).__name__}: {_ex}",
        })
finally:
    sys.settrace(None)
    sys.stdout = _orig_stdout

print(json.dumps({"steps": _steps, "truncated": len(_steps) >= _MAX_STEPS}, allow_nan=False))
`;

/**
 * Instruments JavaScript source using TypeScript's AST so we can capture
 * line-by-line variables, call-stack frames, return values, and console.log output.
 */
function instrumentJavaScript(jsCode) {
  const sf = ts.createSourceFile('user.js', jsCode, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  const f = ts.factory;

  function collectScopeNames(node, isRoot = false) {
    const names = new Set();
    if (!isRoot && ts.isFunctionLike(node) && node.parameters) {
      for (const p of node.parameters) {
        if (ts.isIdentifier(p.name)) names.add(p.name.text);
      }
    }
    function walkDecls(n) {
      if (n !== node && ts.isFunctionLike(n)) return;
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name)) {
        names.add(n.name.text);
      } else if (ts.isForOfStatement(n) || ts.isForInStatement(n) || ts.isForStatement(n)) {
        if (n.initializer && ts.isVariableDeclarationList(n.initializer)) {
          for (const d of n.initializer.declarations) {
            if (ts.isIdentifier(d.name)) names.add(d.name.text);
          }
        }
      }
      ts.forEachChild(n, walkDecls);
    }
    walkDecls(node);
    return Array.from(names);
  }

  function makeLocalsFn(varNames) {
    const props = varNames.map((name) =>
      f.createPropertyAssignment(
        f.createIdentifier(name),
        f.createConditionalExpression(
          f.createBinaryExpression(
            f.createTypeOfExpression(f.createIdentifier(name)),
            f.createToken(ts.SyntaxKind.ExclamationEqualsEqualsToken),
            f.createStringLiteral('undefined')
          ),
          f.createToken(ts.SyntaxKind.QuestionToken),
          f.createIdentifier(name),
          f.createToken(ts.SyntaxKind.ColonToken),
          f.createStringLiteral('<uninitialized>')
        )
      )
    );
    // Wrap in try/catch per-variable? Safer: return object via try-catch for TDZ let/const!
    const stmts = [
      f.createVariableStatement(
        undefined,
        f.createVariableDeclarationList(
          [f.createVariableDeclaration('_o', undefined, undefined, f.createObjectLiteralExpression([]))],
          ts.NodeFlags.Const
        )
      ),
      ...varNames.map((name) =>
        f.createTryStatement(
          f.createBlock([
            f.createExpressionStatement(
              f.createBinaryExpression(
                f.createElementAccessExpression(f.createIdentifier('_o'), f.createStringLiteral(name)),
                f.createToken(ts.SyntaxKind.EqualsToken),
                f.createIdentifier(name)
              )
            ),
          ]),
          f.createCatchClause(undefined, f.createBlock([])),
          undefined
        )
      ),
      f.createReturnStatement(f.createIdentifier('_o')),
    ];
    return f.createArrowFunction(undefined, undefined, [], undefined, f.createToken(ts.SyntaxKind.EqualsGreaterThanToken), f.createBlock(stmts));
  }

  function makeTraceCall(line, event, funcName, varNames, retExpr = null) {
    const args = [
      f.createNumericLiteral(line),
      f.createStringLiteral(event),
      f.createStringLiteral(funcName),
      makeLocalsFn(varNames),
    ];
    if (retExpr) args.push(retExpr);
    return f.createExpressionStatement(
      f.createCallExpression(f.createIdentifier('__cfTrace'), undefined, args)
    );
  }

  function getLine(node) {
    const pos = node.getStart(sf);
    return sf.getLineAndCharacterOfPosition(pos).line + 1;
  }

  function transformStatements(statements, funcName, varNames) {
    const out = [];
    for (const stmt of statements) {
      if (ts.isFunctionDeclaration(stmt)) {
        out.push(visitNode(stmt, funcName, varNames));
        continue;
      }
      const line = getLine(stmt);
      if (ts.isReturnStatement(stmt)) {
        if (stmt.expression) {
          const tmpId = f.createUniqueName('_cfRet');
          out.push(
            f.createVariableStatement(
              undefined,
              f.createVariableDeclarationList(
                [f.createVariableDeclaration(tmpId, undefined, undefined, visitExpr(stmt.expression))],
                ts.NodeFlags.Const
              )
            )
          );
          out.push(makeTraceCall(line, 'return', funcName, varNames, tmpId));
          out.push(f.createReturnStatement(tmpId));
        } else {
          out.push(makeTraceCall(line, 'return', funcName, varNames, f.createIdentifier('undefined')));
          out.push(stmt);
        }
        continue;
      }
      out.push(makeTraceCall(line, 'line', funcName, varNames));
      out.push(visitNode(stmt, funcName, varNames));
    }
    return out;
  }

  function visitExpr(expr) {
    return ts.visitEachChild(expr, (child) => {
      if (ts.isArrowFunction(child) || ts.isFunctionExpression(child)) {
        const name = child.name ? child.name.text : 'anonymous';
        const fnVars = collectScopeNames(child, false);
        if (ts.isBlock(child.body)) {
          const line = getLine(child);
          const bodyStmts = [
            f.createExpressionStatement(
              f.createCallExpression(f.createIdentifier('__cfPush'), undefined, [
                f.createStringLiteral(name),
                f.createNumericLiteral(line),
                makeLocalsFn(fnVars),
              ])
            ),
            f.createTryStatement(
              f.createBlock(transformStatements(child.body.statements, name, fnVars)),
              undefined,
              f.createBlock([
                f.createExpressionStatement(f.createCallExpression(f.createIdentifier('__cfPop'), undefined, [])),
              ])
            ),
          ];
          return ts.factory.updateArrowFunction
            ? ts.isArrowFunction(child)
              ? f.updateArrowFunction(child, child.modifiers, child.typeParameters, child.parameters, child.type, child.equalsGreaterThanToken, f.createBlock(bodyStmts))
              : f.updateFunctionExpression(child, child.modifiers, child.asteriskToken, child.name, child.typeParameters, child.parameters, child.type, f.createBlock(bodyStmts))
            : child;
        }
      }
      return visitExpr(child);
    }, undefined);
  }

  function visitNode(node, funcName, varNames) {
    if (ts.isFunctionDeclaration(node) && node.body) {
      const name = node.name ? node.name.text : 'anonymous';
      const fnVars = collectScopeNames(node, false);
      const line = getLine(node);
      const wrappedBody = f.createBlock([
        f.createExpressionStatement(
          f.createCallExpression(f.createIdentifier('__cfPush'), undefined, [
            f.createStringLiteral(name),
            f.createNumericLiteral(line),
            makeLocalsFn(fnVars),
          ])
        ),
        f.createTryStatement(
          f.createBlock(transformStatements(node.body.statements, name, fnVars)),
          undefined,
          f.createBlock([
            f.createExpressionStatement(f.createCallExpression(f.createIdentifier('__cfPop'), undefined, [])),
          ])
        ),
      ]);
      return f.updateFunctionDeclaration(node, node.modifiers, node.asteriskToken, node.name, node.typeParameters, node.parameters, node.type, wrappedBody);
    }
    if (ts.isBlock(node)) {
      return f.updateBlock(node, transformStatements(node.statements, funcName, varNames));
    }
    if (ts.isIfStatement(node)) {
      return f.updateIfStatement(
        node,
        visitExpr(node.expression),
        ts.isBlock(node.thenStatement)
          ? visitNode(node.thenStatement, funcName, varNames)
          : f.createBlock(transformStatements([node.thenStatement], funcName, varNames)),
        node.elseStatement
          ? ts.isBlock(node.elseStatement) || ts.isIfStatement(node.elseStatement)
            ? visitNode(node.elseStatement, funcName, varNames)
            : f.createBlock(transformStatements([node.elseStatement], funcName, varNames))
          : undefined
      );
    }
    if (ts.isForStatement(node)) {
      return f.updateForStatement(
        node,
        node.initializer,
        node.condition,
        node.incrementor,
        ts.isBlock(node.statement)
          ? visitNode(node.statement, funcName, varNames)
          : f.createBlock(transformStatements([node.statement], funcName, varNames))
      );
    }
    if (ts.isForOfStatement(node)) {
      return f.updateForOfStatement(
        node,
        node.awaitModifier,
        node.initializer,
        node.expression,
        ts.isBlock(node.statement)
          ? visitNode(node.statement, funcName, varNames)
          : f.createBlock(transformStatements([node.statement], funcName, varNames))
      );
    }
    if (ts.isWhileStatement(node)) {
      return f.updateWhileStatement(
        node,
        node.expression,
        ts.isBlock(node.statement)
          ? visitNode(node.statement, funcName, varNames)
          : f.createBlock(transformStatements([node.statement], funcName, varNames))
      );
    }
    return ts.visitEachChild(node, (c) => visitNode(c, funcName, varNames), undefined);
  }

  const rootVars = collectScopeNames(sf, true);
  const transformedRoot = f.updateSourceFile(sf, transformStatements(sf.statements, 'Main Block', rootVars));
  const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });
  return printer.printFile(transformedRoot);
}

async function visualizeJsOrTs({ language, code }) {
  let jsCode = code;
  if (language === 'typescript') {
    const sf = ts.createSourceFile('solution.ts', code, ts.ScriptTarget.ES2022, true);
    if (sf.parseDiagnostics?.length) {
      const d = sf.parseDiagnostics[0];
      const { line } = sf.getLineAndCharacterOfPosition(d.start || 0);
      const errLine = line + 1;
      const errMsg = ts.flattenDiagnosticMessageText(d.messageText, '\n');
      return {
        supported: true,
        truncated: false,
        steps: [
          {
            step: 1,
            line: errLine,
            event: 'exception',
            func: 'Main Block',
            locals: {},
            frames: [{ func: 'Main Block', line: errLine, locals: {} }],
            returnVal: null,
            stdout: '',
            error: `SyntaxError: ${errMsg}`,
          },
        ],
      };
    }
    jsCode = ts.transpileModule(code, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;
  }

  const instrumented = instrumentJavaScript(jsCode);
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeforge-jsviz-'));
  try {
    const runnerPath = path.join(tmpDir, 'viz_runner.cjs');
    const runnerSrc = `
const _steps = [];
const _MAX = 1000;
let _stdout = '';
const _origLog = console.log;
console.log = (...args) => {
  _stdout += args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') + '\\n';
};

function _nodeVal(v) {
  if ('val' in v) return v.val;
  if ('value' in v) return v.value;
  if ('data' in v) return v.data;
  return v.key;
}

function _serTree(v, depth = 0, seen = new Set()) {
  if (!v || typeof v !== 'object') return null;
  if (seen.has(v) || depth > 5) return { val: '...', left: null, right: null };
  seen.add(v);
  return {
    val: _safe(_nodeVal(v), 1),
    left: _serTree(v.left ?? null, depth + 1, seen),
    right: _serTree(v.right ?? null, depth + 1, seen),
  };
}

function _serList(v) {
  const nodes = [];
  const seen = new Set();
  let cur = v;
  let hasCycle = false;
  while (cur && typeof cur === 'object' && nodes.length < 20) {
    if (seen.has(cur)) { hasCycle = true; break; }
    seen.add(cur);
    nodes.push(_safe(_nodeVal(cur), 1));
    cur = cur.next ?? null;
  }
  return { nodes, hasCycle };
}

function _safe(val, depth = 0) {
  if (depth > 2) return String(val).slice(0, 60);
  if (val === null || val === undefined || typeof val === 'boolean') return val;
  if (typeof val === 'number') {
    if (Number.isNaN(val)) return 'NaN';
    if (!Number.isFinite(val)) return val > 0 ? 'Infinity' : '-Infinity';
    return val;
  }
  if (typeof val === 'string') return val.length <= 80 ? val : val.slice(0, 77) + '...';
  if (Array.isArray(val)) return val.slice(0, 24).map(x => _safe(x, depth + 1));
  if (val instanceof Map) {
    const o = {};
    for (const [k, v] of Array.from(val.entries()).slice(0, 20)) o[String(k)] = _safe(v, depth + 1);
    return o;
  }
  if (typeof val === 'object') {
    const hasVal = 'val' in val || 'value' in val || 'data' in val || 'key' in val;
    if (hasVal && ('left' in val || 'right' in val)) return { __tree__: _serTree(val) };
    if (hasVal && 'next' in val) return { __linkedlist__: _serList(val) };
    const o = {};
    for (const [k, v] of Object.entries(val).slice(0, 20)) o[k] = _safe(v, depth + 1);
    return o;
  }
  return String(val).slice(0, 80);
}

function _cleanLocals(raw) {
  const out = {};
  for (const [k, v] of Object.entries(raw || {})) {
    if (k.startsWith('_') || typeof v === 'function' || v === '<uninitialized>') continue;
    out[k] = _safe(v);
  }
  return out;
}

const _stack = [{ func: 'Main Block', line: 1, getLocals: () => ({}) }];

function __cfPush(func, line, getLocals) {
  _stack.push({ func, line, getLocals });
  __cfTrace(line, 'call', func, getLocals);
}

function __cfPop() {
  if (_stack.length > 1) _stack.pop();
}

function __cfTrace(line, event, func, getLocals, retVal) {
  if (_steps.length >= _MAX) throw new Error('__CF_MAX_STEPS__');
  const top = _stack[_stack.length - 1];
  if (top) {
    top.line = line;
    top.getLocals = getLocals;
  }
  const frames = _stack.map(fr => ({
    func: fr.func,
    line: fr.line,
    locals: _cleanLocals(fr.getLocals ? fr.getLocals() : {}),
  }));
  _steps.push({
    step: _steps.length + 1,
    line,
    event,
    func,
    locals: frames[frames.length - 1]?.locals || {},
    frames,
    returnVal: event === 'return' ? _safe(retVal) : null,
    stdout: _stdout,
    error: null,
  });
}

try {
${instrumented}
__cfTrace(_steps.length ? _steps[_steps.length - 1].line : 1, 'line', 'Main Block', () => ({}));
} catch (err) {
  if (err && err.message !== '__CF_MAX_STEPS__') {
    _steps.push({
      step: _steps.length + 1,
      line: _steps.length ? _steps[_steps.length - 1].line : 1,
      event: 'exception',
      func: _stack[_stack.length - 1]?.func || 'Main Block',
      locals: {},
      frames: _steps.length ? _steps[_steps.length - 1].frames : [],
      returnVal: null,
      stdout: _stdout,
      error: err.name + ': ' + err.message,
    });
  }
}

process.stdout.write(JSON.stringify({ steps: _steps, truncated: _steps.length >= _MAX }));
`;
    await fs.writeFile(runnerPath, runnerSrc, 'utf8');

    return await new Promise((resolve) => {
      const child = spawn('node', [runnerPath], { cwd: tmpDir, stdio: ['ignore', 'pipe', 'pipe'] });
      let out = '';
      let err = '';
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        resolve({ supported: true, steps: [], error: 'Execution timed out during trace.' });
      }, 5000);
      child.stdout.on('data', (c) => (out += c.toString('utf8')));
      child.stderr.on('data', (c) => (err += c.toString('utf8')));
      child.on('close', () => {
        clearTimeout(timer);
        try {
          const parsed = JSON.parse(out);
          resolve({ supported: true, ...parsed });
        } catch {
          resolve({ supported: true, steps: [], error: err || 'Failed to trace JavaScript/TypeScript code.' });
        }
      });
    });
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function visualizeExecution({ language, code, problemId, stdin = '' }) {
  if (language === 'javascript' || language === 'typescript') {
    return visualizeJsOrTs({ language, code });
  }

  if (language !== 'python') {
    return {
      supported: false,
      message: `Live step-by-step memory & call-stack visualization is supported for Python 3, JavaScript, and TypeScript.`,
      steps: [],
    };
  }

  const userLineCount = code.split(/\r?\n/).length;
  const runnableCode = wrapWithHarnessIfNeeded(code, language, problemId);
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeforge-viz-'));

  try {
    const userFile = path.join(tmpDir, 'user_code.py');
    const runnerFile = path.join(tmpDir, 'trace_runner.py');
    await fs.writeFile(userFile, runnableCode, 'utf8');

    const runnerSrc = PYTHON_TRACER_TEMPLATE
      .replaceAll('__USER_FILE__', JSON.stringify(userFile))
      .replaceAll('__USER_LINE_COUNT__', String(userLineCount))
      .replaceAll('__STDIN_JSON__', JSON.stringify(stdin));

    await fs.writeFile(runnerFile, runnerSrc, 'utf8');

    const result = await new Promise((resolve) => {
      const child = spawn('python', [runnerFile], { cwd: tmpDir, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        resolve({ error: 'Execution timed out during trace.' });
      }, 5000);

      child.stdout.on('data', (c) => (stdout += c.toString('utf8')));
      child.stderr.on('data', (c) => (stderr += c.toString('utf8')));
      child.on('close', () => {
        clearTimeout(timer);
        try {
          const parsed = JSON.parse(stdout);
          resolve({ supported: true, ...parsed, stderr });
        } catch {
          resolve({
            supported: true,
            steps: [],
            error: stderr || 'Failed to parse trace output (check syntax errors).',
          });
        }
      });
    });

    return result;
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
