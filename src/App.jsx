import React, { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import Navbar from './components/Navbar.jsx';
import OutputConsole from './components/OutputConsole.jsx';

const PLAYGROUND_TEMPLATES = {
  python: `print("Hello from Python!")\n`,
  javascript: `console.log("Hello from Node.js!");\n`,
  typescript: `const msg: string = "Hello from TypeScript!";\nconsole.log(msg);\n`,
  java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}\n`,
  rust: `fn main() {\n    println!("Hello from Rust!");\n}\n`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello from C++!\\n";\n    return 0;\n}\n`,
  c: `#include <stdio.h>\n\nint main() {\n    printf("Hello from C!\\n");\n    return 0;\n}\n`,
  go: `package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("Hello from Go!")\n}\n`,
  ruby: `puts "Hello from Ruby!"\n`,
  php: `<?php\necho "Hello from PHP!\\n";\n`,
  csharp: `using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello from C#!");\n    }\n}\n`,
  kotlin: `fun main() {\n    println("Hello from Kotlin!")\n}\n`,
  swift: `print("Hello from Swift!")\n`,
  bash: `echo "Hello from Bash!"\n`,
};

export default function App() {
  const [runtimes, setRuntimes] = useState([]);
  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      return params.get('lang') || 'python';
    } catch {
      return 'python';
    }
  });
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');

  const [isRunning, setIsRunning] = useState(false);
  const [isVisualizing, setIsVisualizing] = useState(false);
  const [result, setResult] = useState(null);
  const [traceResult, setTraceResult] = useState(null);
  const [traceStepIdx, setTraceStepIdx] = useState(0);
  const [breakpoints, setBreakpoints] = useState(() => new Set());

  // Resizable 40% / 60% split pane
  const [inputWidthPct, setInputWidthPct] = useState(40);
  const isDraggingRef = useRef(false);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);

  useEffect(() => {
    fetch('/api/runtimes')
      .then((r) => r.json())
      .then((data) => setRuntimes(data.runtimes || []))
      .catch((err) => console.error('Failed to load runtimes:', err));
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const sharedCode = params.get('code');
      const sharedLang = params.get('lang');
      if (sharedCode && (!sharedLang || sharedLang === selectedLanguage)) {
        const decoded = decodeURIComponent(escape(atob(sharedCode)));
        setCode(decoded);
        return;
      }
    } catch {
      // ignore invalid hash
    }
    const storageKey = `codeforge_code_playground_${selectedLanguage}`;
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      setCode(saved);
    } else {
      setCode(PLAYGROUND_TEMPLATES[selectedLanguage] || '');
    }
  }, [selectedLanguage]);

  const handleCodeChange = (val) => {
    const next = val ?? '';
    setCode(next);
    localStorage.setItem(`codeforge_code_playground_${selectedLanguage}`, next);
  };

  const handleResetCode = () => {
    localStorage.removeItem(`codeforge_code_playground_${selectedLanguage}`);
    setCode(PLAYGROUND_TEMPLATES[selectedLanguage] || '');
    setResult(null);
    setTraceResult(null);
    setTraceStepIdx(0);
  };

  // Apply Monaco error markers & live execution line highlight
  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;
    const model = editor.getModel();
    if (!model) return;

    const diagnostics = result?.diagnostics || [];
    const markers = diagnostics.map((d) => ({
      startLineNumber: Math.max(1, d.line || 1),
      startColumn: Math.max(1, d.column || 1),
      endLineNumber: Math.max(1, d.line || 1),
      endColumn: model.getLineMaxColumn(Math.min(model.getLineCount(), Math.max(1, d.line || 1))),
      message: `${d.errorType}: ${d.message}`,
      severity:
        d.severity === 'warning'
          ? monaco.MarkerSeverity.Warning
          : monaco.MarkerSeverity.Error,
    }));
    monaco.editor.setModelMarkers(model, 'codeforge', markers);

    const newDecos = diagnostics.map((d) => ({
      range: new monaco.Range(Math.max(1, d.line || 1), 1, Math.max(1, d.line || 1), 1),
      options: {
        isWholeLine: true,
        className: 'monaco-error-line',
      },
    }));

    const activeStep = traceResult?.steps?.[traceStepIdx];
    if (activeStep?.line) {
      newDecos.push({
        range: new monaco.Range(activeStep.line, 1, activeStep.line, 1),
        options: {
          isWholeLine: true,
          className: 'monaco-exec-line',
        },
      });
      editor.revealLineInCenterIfOutsideViewport(activeStep.line);
    }

    for (const bpLine of breakpoints) {
      newDecos.push({
        range: new monaco.Range(bpLine, 1, bpLine, 1),
        options: {
          isWholeLine: true,
          glyphMarginClassName: 'monaco-breakpoint-glyph',
          className: 'monaco-breakpoint-line',
        },
      });
    }

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecos);
  }, [result, traceResult, traceStepIdx, breakpoints]);

  const handleJumpToLine = (line = 1, column = 1) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.revealLineInCenter(line);
    editor.setPosition({ lineNumber: line, column: column || 1 });
    editor.focus();
  };

  const needsStdin = /\binput\s*\(|sys\.stdin|readFileSync\s*\(\s*0|process\.stdin|\bScanner\s*\(|cin\s*>>|\bscanf\s*\(|io::stdin|fmt\.Scan|\bSTDIN\b|Console\.In|readLine/.test(
    code
  );

  const handleRun = useCallback(async () => {
    if (isRunning || isVisualizing) return;
    setIsRunning(true);
    try {
      const resp = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: 'playground',
          language: selectedLanguage,
          code,
          customInput: needsStdin ? customInput : '',
        }),
      });
      const data = await resp.json();
      setResult(data);
    } catch (err) {
      setResult({
        verdict: 'Runtime Error',
        engine: 'local',
        compile: { success: false, stderr: err.message, durationMs: 0 },
        diagnostics: [
          {
            line: 1,
            column: 1,
            severity: 'error',
            errorType: 'NetworkError',
            message: err.message,
            hint: 'Ensure the backend server is running.',
          },
        ],
        testResults: [],
      });
    } finally {
      setIsRunning(false);
    }
  }, [isRunning, isVisualizing, selectedLanguage, code, needsStdin, customInput]);

  const handleVisualize = useCallback(async () => {
    if (isRunning || isVisualizing) return;
    setIsVisualizing(true);
    try {
      const resp = await fetch('/api/visualize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: 'playground',
          language: selectedLanguage,
          code,
          customInput: needsStdin ? customInput : '',
        }),
      });
      const data = await resp.json();
      setTraceStepIdx(0);
      setTraceResult(data);
    } catch (err) {
      setTraceResult({ supported: true, error: err.message, steps: [] });
    } finally {
      setIsVisualizing(false);
    }
  }, [isRunning, isVisualizing, selectedLanguage, code, needsStdin, customInput]);

  const handleFormat = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.getAction('editor.action.formatDocument')?.run();
  }, []);

  const handleShare = useCallback(() => {
    try {
      const encoded = btoa(unescape(encodeURIComponent(code)));
      const hash = `#lang=${encodeURIComponent(selectedLanguage)}&code=${encodeURIComponent(encoded)}`;
      window.history.replaceState(null, '', hash);
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
    } catch (err) {
      console.error('Failed to share:', err);
    }
  }, [code, selectedLanguage]);

  const handleDownload = useCallback(() => {
    const ext = runtimes.find((r) => r.id === selectedLanguage)?.ext || 'txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedLanguage === 'java' ? 'Main.java' : `main.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }, [code, selectedLanguage, runtimes]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRun();
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handleVisualize();
      } else if (e.shiftKey && e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleFormat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRun, handleVisualize, handleFormat]);

  useEffect(() => {
    const onMouseMove = (e) => {
      if (!isDraggingRef.current) return;
      const pct = (e.clientX / window.innerWidth) * 100;
      setInputWidthPct(Math.min(70, Math.max(25, pct)));
    };
    const onMouseUp = () => {
      isDraggingRef.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const activeMonacoLang =
    runtimes.find((r) => r.id === selectedLanguage)?.monacoId || 'python';

  return (
    <div className="h-screen w-screen flex flex-col bg-[#070a10] text-slate-100 overflow-hidden">
      <Navbar
        runtimes={runtimes}
        selectedLanguage={selectedLanguage}
        onSelectLanguage={setSelectedLanguage}
        isRunning={isRunning}
        isVisualizing={isVisualizing}
        onRun={handleRun}
        onVisualize={handleVisualize}
        onFormat={handleFormat}
        onShare={handleShare}
        onDownload={handleDownload}
      />

      <main className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Side: Full-Height Code Editor (40%) */}
        <div
          style={{ width: `${inputWidthPct}%` }}
          className="h-full min-w-[260px] border-r border-slate-800/80 bg-[#0b0f17]"
        >
          <Editor
            height="100%"
            language={activeMonacoLang}
            value={code}
            theme="codeforge-dark"
            beforeMount={(monaco) => {
              monaco.editor.defineTheme('codeforge-dark', {
                base: 'vs-dark',
                inherit: true,
                rules: [
                  { token: 'keyword', foreground: 'c678dd', fontStyle: 'bold' },
                  { token: 'keyword.flow', foreground: 'c678dd' },
                  { token: 'function', foreground: '61afef' },
                  { token: 'method', foreground: '61afef' },
                  { token: 'entity.name.function', foreground: '61afef' },
                  { token: 'support.function', foreground: '61afef' },
                  { token: 'identifier.function', foreground: '61afef' },
                  { token: 'class', foreground: 'e5c07b' },
                  { token: 'type', foreground: 'e5c07b' },
                  { token: 'type.identifier', foreground: 'e5c07b' },
                  { token: 'string', foreground: '98c379' },
                  { token: 'number', foreground: 'd19a66' },
                  { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
                  { token: 'operator', foreground: '56b6c2' },
                  { token: 'delimiter', foreground: '94a3b8' },
                ],
                colors: {
                  'editor.background': '#0b0f17',
                  'editor.foreground': '#e2e8f0',
                  'editorLineNumber.foreground': '#475569',
                  'editorLineNumber.activeForeground': '#94a3b8',
                  'editor.lineHighlightBackground': '#131b2b',
                  'editorCursor.foreground': '#38bdf8',
                  'editor.selectionBackground': '#33415599',
                },
              });

              const legend = {
                tokenTypes: ['function', 'method', 'class'],
                tokenModifiers: ['declaration'],
              };
              const semLangs = ['python', 'javascript', 'typescript', 'java', 'rust', 'cpp', 'c', 'go'];
              for (const lang of semLangs) {
                monaco.languages.registerDocumentSemanticTokensProvider(lang, {
                  getLegend: () => legend,
                  provideDocumentSemanticTokens(model) {
                    const data = [];
                    let prevLine = 0;
                    let prevChar = 0;
                    const lines = model.getLinesContent();
                    const keywords = new Set([
                      'if', 'elif', 'else', 'for', 'while', 'return', 'def', 'class',
                      'import', 'from', 'as', 'with', 'try', 'except', 'raise', 'in',
                      'and', 'or', 'not', 'is', 'lambda', 'yield', 'assert', 'switch',
                      'catch', 'throw', 'new', 'typeof', 'void', 'function', 'fn', 'func',
                    ]);

                    for (let i = 0; i < lines.length; i++) {
                      const lineText = lines[i];
                      // Match function/method calls & definitions: `name(` or `.name(` or `class Name`
                      const regex = /(?:\bclass\s+([A-Za-z_]\w*)|(\.)?([A-Za-z_]\w*)\s*(?=\())/g;
                      let m;
                      while ((m = regex.exec(lineText)) !== null) {
                        let startCol = 0;
                        let len = 0;
                        let typeIdx = 0;
                        if (m[1]) {
                          startCol = m.index + m[0].lastIndexOf(m[1]);
                          len = m[1].length;
                          typeIdx = 2; // class
                        } else if (m[3]) {
                          if (keywords.has(m[3])) continue;
                          startCol = m.index + (m[2] ? 1 : 0);
                          len = m[3].length;
                          typeIdx = m[2] ? 1 : 0; // method or function
                        }
                        if (len === 0) continue;
                        const deltaLine = i - prevLine;
                        const deltaStart = deltaLine === 0 ? startCol - prevChar : startCol;
                        data.push(deltaLine, deltaStart, len, typeIdx, 0);
                        prevLine = i;
                        prevChar = startCol;
                      }
                    }
                    return { data: new Uint32Array(data) };
                  },
                  releaseDocumentSemanticTokens() {},
                });
              }
            }}
            onChange={handleCodeChange}
            onMount={(editor, monaco) => {
              editorRef.current = editor;
              monacoRef.current = monaco;
              document.fonts?.ready?.then(() => {
                monaco.editor.remeasureFonts();
              });
              editor.onMouseDown((e) => {
                const t = e.target.type;
                if (
                  (t === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN ||
                    t === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS) &&
                  e.target.position?.lineNumber
                ) {
                  const lineNum = e.target.position.lineNumber;
                  setBreakpoints((prev) => {
                    const next = new Set(prev);
                    if (next.has(lineNum)) next.delete(lineNum);
                    else next.add(lineNum);
                    return next;
                  });
                }
              });
            }}
            options={{
              fontSize: 14,
              fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
              glyphMargin: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              smoothScrolling: true,
              'semanticHighlighting.enabled': true,
              occurrencesHighlight: 'singleFile',
              selectionHighlight: false,
              padding: { top: 14, bottom: 14 },
              automaticLayout: true,
              tabSize: 4,
            }}
          />
        </div>

        {/* Horizontal Resize Handle */}
        <div
          onMouseDown={() => {
            isDraggingRef.current = true;
            document.body.style.cursor = 'col-resize';
          }}
          className="w-1.5 bg-[#0b0f17] hover:bg-indigo-500/60 cursor-col-resize transition shrink-0"
        />

        {/* Right Side: Full-Height Execution & Visualizer Panel (60%) */}
        <div style={{ width: `${100 - inputWidthPct}%` }} className="h-full min-w-[280px]">
          <OutputConsole
            result={result}
            traceResult={traceResult}
            traceStepIdx={traceStepIdx}
            onTraceStepChange={setTraceStepIdx}
            breakpoints={breakpoints}
            needsStdin={needsStdin}
            customInput={customInput}
            onCustomInputChange={setCustomInput}
            isLoading={isRunning || isVisualizing}
            isPlayground={true}
            onJumpToLine={handleJumpToLine}
          />
        </div>
      </main>
    </div>
  );
}
