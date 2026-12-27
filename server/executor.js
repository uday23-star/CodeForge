import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { parseDiagnostics } from './errorParser.js';

const LANGUAGE_SPECS = [
  { id: 'python', name: 'Python 3', monacoId: 'python', ext: 'py', pistonLang: 'python', pistonVer: '3.10.0' },
  { id: 'javascript', name: 'JavaScript (Node.js)', monacoId: 'javascript', ext: 'js', pistonLang: 'javascript', pistonVer: '18.15.0' },
  { id: 'typescript', name: 'TypeScript', monacoId: 'typescript', ext: 'ts', pistonLang: 'typescript', pistonVer: '5.0.3' },
  { id: 'java', name: 'Java', monacoId: 'java', ext: 'java', pistonLang: 'java', pistonVer: '15.0.2' },
  { id: 'rust', name: 'Rust', monacoId: 'rust', ext: 'rs', pistonLang: 'rust', pistonVer: '1.68.2' },
  { id: 'cpp', name: 'C++ (GCC)', monacoId: 'cpp', ext: 'cpp', pistonLang: 'c++', pistonVer: '10.2.0' },
  { id: 'c', name: 'C (GCC)', monacoId: 'c', ext: 'c', pistonLang: 'c', pistonVer: '10.2.0' },
  { id: 'go', name: 'Go', monacoId: 'go', ext: 'go', pistonLang: 'go', pistonVer: '1.16.2' },
  { id: 'ruby', name: 'Ruby', monacoId: 'ruby', ext: 'rb', pistonLang: 'ruby', pistonVer: '3.0.1' },
  { id: 'php', name: 'PHP', monacoId: 'php', ext: 'php', pistonLang: 'php', pistonVer: '8.2.3' },
  { id: 'csharp', name: 'C# (.NET)', monacoId: 'csharp', ext: 'cs', pistonLang: 'csharp', pistonVer: '6.12.0' },
  { id: 'kotlin', name: 'Kotlin', monacoId: 'kotlin', ext: 'kt', pistonLang: 'kotlin', pistonVer: '1.8.20' },
  { id: 'swift', name: 'Swift', monacoId: 'swift', ext: 'swift', pistonLang: 'swift', pistonVer: '5.3.3' },
  { id: 'bash', name: 'Bash', monacoId: 'shell', ext: 'sh', pistonLang: 'bash', pistonVer: '5.2.0' },
];

function checkCmd(cmd, args = ['--version']) {
  try {
    const res = spawnSync(cmd, args, { timeout: 3000, encoding: 'utf8' });
    if (res.status === 0 || res.stdout || res.stderr) {
      const verLine = (res.stdout || res.stderr || '').split(/\r?\n/)[0]?.trim();
      return { available: true, version: verLine || 'installed' };
    }
  } catch {
    // ignore
  }
  return { available: false, version: null };
}

const LOCAL_CAPABILITIES = {
  python: checkCmd('python', ['--version']),
  javascript: checkCmd('node', ['-v']),
  typescript: { available: true, version: `TypeScript ${ts.version} + Node ${process.version}` },
  java: checkCmd('javac', ['-version']),
  rust: checkCmd('rustc', ['--version']),
  cpp: checkCmd('g++', ['--version']),
  c: checkCmd('gcc', ['--version']),
  go: checkCmd('go', ['version']),
};

export function getRuntimes() {
  return LANGUAGE_SPECS.map((spec) => {
    const local = LOCAL_CAPABILITIES[spec.id];
    const isLocal = Boolean(local?.available);
    return {
      ...spec,
      engine: isLocal ? 'local' : 'cloud',
      version: isLocal ? local.version : `Cloud Sandbox (${spec.pistonVer})`,
    };
  });
}

function runProcess(cmd, args, { cwd, stdin = '', timeoutMs = 5000 }) {
  return new Promise((resolve) => {
    const start = performance.now();
    const child = spawn(cmd, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      if (stdout.length < 100_000) stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      if (stderr.length < 100_000) stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: stderr || err.message,
        exitCode: 1,
        durationMs: Math.round(performance.now() - start),
        timedOut,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        exitCode: code ?? (timedOut ? 124 : 1),
        durationMs: Math.round(performance.now() - start),
        timedOut,
      });
    });

    if (stdin !== undefined && stdin !== null) {
      child.stdin.write(stdin);
    }
    child.stdin.end();
  });
}

function checkTypeScriptSyntax(code) {
  const sf = ts.createSourceFile('solution.ts', code, ts.ScriptTarget.ES2022, true);
  const diagnostics = sf.parseDiagnostics || [];
  if (diagnostics.length > 0) {
    return diagnostics.map((d) => {
      const { line, character } = sf.getLineAndCharacterOfPosition(d.start || 0);
      return {
        line: line + 1,
        column: character + 1,
        severity: 'error',
        errorType: `TS${d.code}`,
        message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
        hint: 'Check TypeScript syntax near the highlighted line.',
      };
    });
  }
  return [];
}

async function runViaPiston(spec, code, stdin) {
  const start = performance.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const resp = await fetch('https://emkc.org/api/v2/piston/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        language: spec.pistonLang,
        version: spec.pistonVer,
        files: [{ name: spec.id === 'java' ? 'Main.java' : `main.${spec.ext}`, content: code }],
        stdin: stdin || '',
      }),
    });
    clearTimeout(timer);
    if (!resp.ok) {
      const txt = await resp.text();
      return {
        compile: { success: false, stderr: `Cloud compiler error (${resp.status}): ${txt}`, durationMs: 0, diagnostics: [] },
        run: null,
      };
    }
    const data = await resp.json();
    const durationMs = Math.round(performance.now() - start);
    if (data.compile && data.compile.code !== 0) {
      const cErr = data.compile.stderr || data.compile.output || 'Compilation failed';
      return {
        compile: {
          success: false,
          stderr: cErr,
          durationMs,
          diagnostics: parseDiagnostics(cErr, spec.id),
        },
        run: null,
      };
    }
    const r = data.run || {};
    const rErr = r.stderr || '';
    return {
      compile: { success: true, stderr: '', durationMs: 0, diagnostics: [] },
      run: {
        stdout: r.stdout || '',
        stderr: rErr,
        exitCode: r.code ?? 0,
        durationMs,
        timedOut: r.signal === 'SIGKILL',
        diagnostics: rErr ? parseDiagnostics(rErr, spec.id) : [],
      },
    };
  } catch (err) {
    return {
      compile: {
        success: false,
        stderr: `Cloud sandbox unreachable (${err.message}). Install ${spec.name} locally or check network access.`,
        durationMs: Math.round(performance.now() - start),
        diagnostics: [],
      },
      run: null,
    };
  }
}

/**
 * Compiles (if needed) and runs code against an array of testCases: [{ id, label, input, expectedOutput, isSample }]
 */
export async function executeAgainstTests({ language, code, testCases = [] }) {
  const spec = LANGUAGE_SPECS.find((l) => l.id === language);
  if (!spec) {
    throw new Error(`Unsupported language: ${language}`);
  }

  const isLocal = Boolean(LOCAL_CAPABILITIES[language]?.available);
  if (!isLocal) {
    // Run each test case via Piston
    const results = [];
    let compileInfo = { success: true, durationMs: 0, stderr: '', diagnostics: [] };
    for (const tc of testCases) {
      const res = await runViaPiston(spec, code, tc.input);
      if (!res.compile.success) {
        compileInfo = res.compile;
        return {
          engine: 'cloud',
          compile: compileInfo,
          results: [],
        };
      }
      results.push({ tc, run: res.run });
    }
    return { engine: 'cloud', compile: compileInfo, results };
  }

  // Local execution inside isolated temp folder
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeforge-'));
  try {
    let execCmd = '';
    let execArgs = [];
    let compileInfo = { success: true, durationMs: 0, stderr: '', diagnostics: [] };

    if (language === 'python') {
      const filePath = path.join(tmpDir, 'solution.py');
      await fs.writeFile(filePath, code, 'utf8');
      execCmd = 'python';
      execArgs = [filePath];
    } else if (language === 'javascript') {
      const filePath = path.join(tmpDir, 'solution.cjs');
      await fs.writeFile(filePath, code, 'utf8');
      execCmd = 'node';
      execArgs = [filePath];
    } else if (language === 'typescript') {
      const cStart = performance.now();
      const syntaxErrors = checkTypeScriptSyntax(code);
      if (syntaxErrors.length > 0) {
        return {
          engine: 'local',
          compile: {
            success: false,
            durationMs: Math.round(performance.now() - cStart),
            stderr: syntaxErrors.map((d) => `solution.ts(${d.line},${d.column}): error ${d.errorType}: ${d.message}`).join('\n'),
            diagnostics: syntaxErrors,
          },
          results: [],
        };
      }
      const transpiled = ts.transpileModule(code, {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
        },
      });
      const outPath = path.join(tmpDir, 'solution.cjs');
      await fs.writeFile(outPath, transpiled.outputText, 'utf8');
      compileInfo.durationMs = Math.round(performance.now() - cStart);
      execCmd = 'node';
      execArgs = [outPath];
    } else if (language === 'java') {
      const filePath = path.join(tmpDir, 'Main.java');
      await fs.writeFile(filePath, code, 'utf8');
      const comp = await runProcess('javac', [filePath], { cwd: tmpDir, timeoutMs: 12000 });
      compileInfo.durationMs = comp.durationMs;
      if (comp.exitCode !== 0) {
        compileInfo.success = false;
        compileInfo.stderr = comp.stderr || comp.stdout;
        compileInfo.diagnostics = parseDiagnostics(compileInfo.stderr, 'java');
        return { engine: 'local', compile: compileInfo, results: [] };
      }
      execCmd = 'java';
      execArgs = ['-cp', tmpDir, 'Main'];
    } else if (language === 'rust') {
      const filePath = path.join(tmpDir, 'main.rs');
      const exePath = path.join(tmpDir, process.platform === 'win32' ? 'main.exe' : 'main');
      await fs.writeFile(filePath, code, 'utf8');
      const comp = await runProcess('rustc', [filePath, '-O', '-o', exePath], { cwd: tmpDir, timeoutMs: 15000 });
      compileInfo.durationMs = comp.durationMs;
      if (comp.exitCode !== 0) {
        compileInfo.success = false;
        compileInfo.stderr = comp.stderr || comp.stdout;
        compileInfo.diagnostics = parseDiagnostics(compileInfo.stderr, 'rust');
        return { engine: 'local', compile: compileInfo, results: [] };
      }
      execCmd = exePath;
      execArgs = [];
    } else if (language === 'cpp' || language === 'c') {
      const filePath = path.join(tmpDir, language === 'cpp' ? 'main.cpp' : 'main.c');
      const exePath = path.join(tmpDir, process.platform === 'win32' ? 'main.exe' : 'main');
      await fs.writeFile(filePath, code, 'utf8');
      const compiler = language === 'cpp' ? 'g++' : 'gcc';
      const comp = await runProcess(compiler, [filePath, '-O2', '-o', exePath], { cwd: tmpDir, timeoutMs: 12000 });
      compileInfo.durationMs = comp.durationMs;
      if (comp.exitCode !== 0) {
        compileInfo.success = false;
        compileInfo.stderr = comp.stderr || comp.stdout;
        compileInfo.diagnostics = parseDiagnostics(compileInfo.stderr, language);
        return { engine: 'local', compile: compileInfo, results: [] };
      }
      execCmd = exePath;
      execArgs = [];
    } else if (language === 'go') {
      const filePath = path.join(tmpDir, 'main.go');
      const exePath = path.join(tmpDir, process.platform === 'win32' ? 'main.exe' : 'main');
      await fs.writeFile(filePath, code, 'utf8');
      const comp = await runProcess('go', ['build', '-o', exePath, filePath], { cwd: tmpDir, timeoutMs: 15000 });
      compileInfo.durationMs = comp.durationMs;
      if (comp.exitCode !== 0) {
        compileInfo.success = false;
        compileInfo.stderr = comp.stderr || comp.stdout;
        compileInfo.diagnostics = parseDiagnostics(compileInfo.stderr, 'go');
        return { engine: 'local', compile: compileInfo, results: [] };
      }
      execCmd = exePath;
      execArgs = [];
    }

    const results = [];
    for (const tc of testCases) {
      const run = await runProcess(execCmd, execArgs, { cwd: tmpDir, stdin: tc.input, timeoutMs: 5000 });
      results.push({
        tc,
        run: {
          ...run,
          diagnostics: run.stderr ? parseDiagnostics(run.stderr, language) : [],
        },
      });
    }

    return { engine: 'local', compile: compileInfo, results };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export function normalizeOutput(str) {
  if (!str) return '';
  return str
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}
