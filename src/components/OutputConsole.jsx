import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Terminal,
  Activity,
  Clock,
  Cpu,
  Cloud,
  Sparkles,
  ArrowUpRight,
  Eye,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Copy,
  Check,
  Pin,
  CornerDownRight,
  CornerUpLeft,
  X,
} from 'lucide-react';

function VisualDiff({ expected = '', actual = '' }) {
  const expLines = expected.replace(/\r\n/g, '\n').split('\n');
  const actLines = actual.replace(/\r\n/g, '\n').split('\n');
  const maxLines = Math.max(expLines.length, actLines.length);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-mono">
      <div className="rounded-lg bg-[#070a10] border border-slate-800 overflow-hidden">
        <div className="px-2.5 py-1 bg-slate-900/90 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
          Expected Output
        </div>
        <div className="p-2.5 space-y-0.5 overflow-x-auto">
          {Array.from({ length: maxLines }).map((_, i) => {
            const e = expLines[i] ?? '';
            const a = actLines[i] ?? '';
            const diff = e.trimEnd() !== a.trimEnd();
            return (
              <div
                key={i}
                className={`px-1.5 rounded ${
                  diff ? 'bg-emerald-500/15 text-emerald-300' : 'text-slate-300'
                }`}
              >
                {e === '' ? <span className="text-slate-600 italic">(empty)</span> : e}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg bg-[#070a10] border border-slate-800 overflow-hidden">
        <div className="px-2.5 py-1 bg-slate-900/90 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
          Your Output
        </div>
        <div className="p-2.5 space-y-0.5 overflow-x-auto">
          {Array.from({ length: maxLines }).map((_, i) => {
            const e = expLines[i] ?? '';
            const a = actLines[i] ?? '';
            const diff = e.trimEnd() !== a.trimEnd();
            return (
              <div
                key={i}
                className={`px-1.5 rounded ${
                  diff ? 'bg-rose-500/15 text-rose-300' : 'text-slate-300'
                }`}
              >
                {a === '' ? <span className="text-slate-600 italic">(empty)</span> : a}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CopyOutputButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handleCopy}
      title="Copy output"
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
    >
      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function TreeNodeView({ node }) {
  if (!node) {
    return (
      <div className="px-1.5 py-0.5 text-[10px] font-mono text-slate-600 italic">None</div>
    );
  }
  const hasChildren = node.left || node.right;
  return (
    <div className="flex flex-col items-center">
      <div className="w-8 h-8 rounded-full bg-indigo-500/20 border-2 border-indigo-400/80 flex items-center justify-center text-xs font-mono font-bold text-slate-100 shadow-sm">
        {String(node.val)}
      </div>
      {hasChildren && (
        <div className="flex items-start gap-4 mt-2 pt-2 border-t border-slate-700/80 relative">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-mono text-slate-500 mb-1">L</span>
            <TreeNodeView node={node.left} />
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-mono text-slate-500 mb-1">R</span>
            <TreeNodeView node={node.right} />
          </div>
        </div>
      )}
    </div>
  );
}

function FrameBox({ frame, prevFrame, isTop, returnVal, watchedVars, onToggleWatch }) {
  const entries = Object.entries(frame.locals || {});
  const scalars = [];
  const arrays = [];
  const dicts = [];
  const linkedLists = [];
  const trees = [];

  // Map active index pointers -> list of variable names (e.g. 0 -> ['i', 'left'])
  const pointerMap = new Map();
  for (const [k, v] of entries) {
    if (
      typeof v === 'number' &&
      Number.isInteger(v) &&
      v >= 0 &&
      /^(i|j|idx|pos|mid|left|right|slow|fast|ptr|p1|p2)$/.test(k)
    ) {
      if (!pointerMap.has(v)) pointerMap.set(v, []);
      pointerMap.get(v).push(k);
    }
  }

  for (const [k, v] of entries) {
    if (Array.isArray(v)) {
      arrays.push([k, v, 'array']);
    } else if (v && typeof v === 'object' && v.__tuple__) {
      arrays.push([k, v.__tuple__, 'tuple']);
    } else if (v && typeof v === 'object' && v.__linkedlist__) {
      linkedLists.push([k, v.__linkedlist__]);
    } else if (v && typeof v === 'object' && v.__tree__) {
      trees.push([k, v.__tree__]);
    } else if (v && typeof v === 'object') {
      dicts.push([k, v]);
    } else {
      scalars.push([k, v]);
    }
  }

  // Compact Main Block box when it has no local variables (matching Programiz style)
  if (
    frame.func === 'Main Block' &&
    scalars.length === 0 &&
    arrays.length === 0 &&
    dicts.length === 0 &&
    linkedLists.length === 0 &&
    trees.length === 0
  ) {
    return (
      <div className="rounded-md border border-dashed border-slate-600/90 bg-[#111827] px-3 py-2 text-xs font-mono font-semibold text-slate-200 whitespace-nowrap">
        Main Block
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border p-3 space-y-3 min-w-[230px] max-w-full ${
        isTop
          ? 'border-dashed border-sky-500/70 bg-[#0c121e]'
          : 'border-slate-700/80 bg-[#0e1420]'
      }`}
    >
      {/* Frame Header */}
      <div className="inline-flex flex-col">
        {frame.func !== 'Main Block' && (
          <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 bg-slate-800/80 border border-slate-700/70 border-b-0 rounded-t w-fit">
            function
          </span>
        )}
        <div className="px-2.5 py-1 rounded bg-[#111827] border border-slate-700/80 text-xs font-mono font-semibold text-slate-100">
          {frame.func}
          {frame.func !== 'Main Block' ? ` (line ${frame.line})` : ''}
        </div>
      </div>

      {/* Scalar Variables Table (click any variable to pin/watch) */}
      {scalars.length > 0 && (
        <div className="rounded border border-slate-700/80 overflow-hidden bg-[#070a10]">
          {scalars.map(([k, v]) => {
            const changed = prevFrame && JSON.stringify(prevFrame.locals?.[k]) !== JSON.stringify(v);
            const isWatched = watchedVars?.has(k);
            return (
              <div
                key={k}
                onClick={() => onToggleWatch?.(k)}
                title={isWatched ? 'Unpin variable' : 'Pin variable to Watch strip'}
                className={`group grid grid-cols-2 border-b last:border-b-0 border-slate-800 text-xs font-mono cursor-pointer hover:bg-slate-800/50 transition ${
                  changed ? 'bg-emerald-500/15' : ''
                }`}
              >
                <div className="px-2.5 py-1.5 text-slate-300 border-r border-slate-800 truncate flex items-center gap-1.5">
                  <Pin
                    className={`w-2.5 h-2.5 shrink-0 transition ${
                      isWatched
                        ? 'text-amber-400 opacity-100'
                        : 'text-slate-500 opacity-0 group-hover:opacity-70'
                    }`}
                  />
                  <span className="truncate">{k}</span>
                </div>
                <div
                  className={`px-2.5 py-1.5 truncate ${
                    changed ? 'text-emerald-300 font-semibold' : 'text-slate-100'
                  }`}
                >
                  {JSON.stringify(v)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Visual Array / 2D Matrix Boxes */}
      {arrays.map(([k, arr, kind]) => {
        const isMatrix = arr.length > 0 && arr.every((row) => Array.isArray(row));
        return (
          <div key={k} className="space-y-0">
            <div className="inline-flex flex-col">
              <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 bg-slate-800/80 border border-slate-700/70 border-b-0 rounded-t w-fit">
                {isMatrix ? 'matrix 2D' : kind}
              </span>
              <span className="px-2 py-0.5 bg-[#111827] border border-slate-700/80 border-b-0 text-xs font-mono text-slate-200 w-fit">
                {k}
              </span>
            </div>

            {isMatrix ? (
              <div className="border border-slate-700/80 bg-[#070a10] rounded-b rounded-tr overflow-x-auto p-1.5">
                <table className="border-collapse font-mono text-xs">
                  <thead>
                    <tr>
                      <th className="w-6 text-[10px] text-slate-600 font-normal" />
                      {arr[0].map((_, cIdx) => (
                        <th key={cIdx} className="px-2 py-0.5 text-[10px] text-slate-500 font-normal">
                          {cIdx}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {arr.map((row, rIdx) => (
                      <tr key={rIdx}>
                        <td className="pr-2 text-[10px] text-slate-500 text-right">{rIdx}</td>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="border border-slate-800 px-2.5 py-1 text-center text-slate-100 min-w-[30px]"
                          >
                            {typeof cell === 'object' ? JSON.stringify(cell) : String(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-wrap border border-slate-700/80 bg-[#070a10] rounded-b rounded-tr overflow-x-auto">
                {arr.length === 0 ? (
                  <span className="px-3 py-1.5 text-xs font-mono text-slate-500 italic">empty</span>
                ) : (
                  arr.map((item, idx) => {
                    const ptrs = isTop ? pointerMap.get(idx) || [] : [];
                    const isPointed = ptrs.length > 0;
                    return (
                      <div
                        key={idx}
                        className={`flex flex-col items-center min-w-[36px] border-r last:border-r-0 border-slate-800 px-2 py-1 font-mono ${
                          isPointed ? 'bg-emerald-500/20' : ''
                        }`}
                      >
                        {ptrs.length > 0 && (
                          <span className="mb-0.5 px-1 rounded bg-emerald-500/30 text-[9px] font-bold text-emerald-200 leading-tight">
                            {ptrs.join(',')}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500">{idx}</span>
                        <span
                          className={`text-xs font-semibold ${
                            isPointed ? 'text-emerald-300' : 'text-slate-100'
                          }`}
                        >
                          {typeof item === 'object' ? JSON.stringify(item) : String(item)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Visual Dict / Map Boxes */}
      {dicts.map(([k, obj]) => {
        const kv = Object.entries(obj);
        return (
          <div key={k} className="space-y-0">
            <div className="inline-flex flex-col">
              <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 bg-slate-800/80 border border-slate-700/70 border-b-0 rounded-t w-fit">
                dict
              </span>
              <span className="px-2 py-0.5 bg-[#111827] border border-slate-700/80 border-b-0 text-xs font-mono text-slate-200 w-fit">
                {k}
              </span>
            </div>
            <div className="rounded-b rounded-tr border border-slate-700/80 bg-[#070a10] overflow-hidden">
              {kv.length === 0 ? (
                <div className="px-2.5 py-1.5 text-xs font-mono text-slate-500 italic">{'{}'}</div>
              ) : (
                kv.map(([dk, dv]) => (
                  <div
                    key={dk}
                    className="grid grid-cols-2 border-b last:border-b-0 border-slate-800 text-xs font-mono"
                  >
                    <div className="px-2.5 py-1 text-indigo-300 border-r border-slate-800 truncate">
                      {dk}
                    </div>
                    <div className="px-2.5 py-1 text-emerald-300 truncate">
                      {JSON.stringify(dv)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}

      {/* Visual Linked List Boxes */}
      {linkedLists.map(([k, ll]) => (
        <div key={k} className="space-y-0">
          <div className="inline-flex flex-col">
            <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 bg-slate-800/80 border border-slate-700/70 border-b-0 rounded-t w-fit">
              linked list
            </span>
            <span className="px-2 py-0.5 bg-[#111827] border border-slate-700/80 border-b-0 text-xs font-mono text-slate-200 w-fit">
              {k}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border border-slate-700/80 bg-[#070a10] rounded-b rounded-tr p-2.5 overflow-x-auto font-mono">
            {ll.nodes.map((val, idx) => (
              <React.Fragment key={idx}>
                <div className="inline-flex items-center rounded border border-cyan-500/50 bg-[#0e1420] overflow-hidden">
                  <span className="px-2 py-1 text-xs font-semibold text-slate-100 border-r border-slate-700">
                    {String(val)}
                  </span>
                  <span className="px-1.5 py-1 text-[10px] text-cyan-400">•</span>
                </div>
                <span className="text-cyan-400 text-xs">→</span>
              </React.Fragment>
            ))}
            {ll.hasCycle ? (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] text-amber-300 font-semibold">
                ↻ Cycle
              </span>
            ) : (
              <span className="text-xs text-slate-500 italic">None</span>
            )}
          </div>
        </div>
      ))}

      {/* Visual Binary Tree Boxes */}
      {trees.map(([k, root]) => (
        <div key={k} className="space-y-0">
          <div className="inline-flex flex-col">
            <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 bg-slate-800/80 border border-slate-700/70 border-b-0 rounded-t w-fit">
              binary tree
            </span>
            <span className="px-2 py-0.5 bg-[#111827] border border-slate-700/80 border-b-0 text-xs font-mono text-slate-200 w-fit">
              {k}
            </span>
          </div>
          <div className="border border-slate-700/80 bg-[#070a10] rounded-b rounded-tr p-3 overflow-x-auto flex justify-center">
            <TreeNodeView node={root} />
          </div>
        </div>
      ))}

      {scalars.length === 0 &&
        arrays.length === 0 &&
        dicts.length === 0 &&
        linkedLists.length === 0 &&
        trees.length === 0 && (
          <div className="text-[11px] font-mono text-slate-500 italic">No local variables yet</div>
        )}

      {isTop && returnVal !== undefined && returnVal !== null && (
        <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-xs font-mono font-semibold text-emerald-300">
          <span>↳ return</span>
          <span>{JSON.stringify(returnVal)}</span>
        </div>
      )}
    </div>
  );
}

const VERDICT_STYLES = {
  Accepted: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  Executed: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  'Wrong Answer': 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  'Compile Error': 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  'Runtime Error': 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  'Time Limit Exceeded': 'text-amber-400 bg-amber-500/10 border-amber-500/30',
};

export default function OutputConsole({
  result,
  traceResult,
  traceStepIdx,
  onTraceStepChange,
  breakpoints,
  needsStdin,
  customInput,
  onCustomInputChange,
  isLoading,
  isPlayground,
  onJumpToLine,
}) {
  const [activeTab, setActiveTab] = useState('tests');
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [isPlayingTrace, setIsPlayingTrace] = useState(false);
  const [pausedAtBreakpoint, setPausedAtBreakpoint] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [watchedVars, setWatchedVars] = useState(() => new Set());

  const handleToggleWatch = (varName) => {
    setWatchedVars((prev) => {
      const next = new Set(prev);
      if (next.has(varName)) next.delete(varName);
      else next.add(varName);
      return next;
    });
  };

  useEffect(() => {
    if (!result) return;
    setActiveTab('tests');
    setSelectedCaseIdx(0);
  }, [result]);

  useEffect(() => {
    if (!traceResult) return;
    setActiveTab('visualizer');
    setPausedAtBreakpoint(false);
    setIsPlayingTrace((traceResult.steps || []).length > 0);
  }, [traceResult]);

  useEffect(() => {
    const steps = traceResult?.steps || [];
    if (!isPlayingTrace || steps.length === 0) return;
    if (traceStepIdx >= steps.length - 1) {
      setIsPlayingTrace(false);
      return;
    }
    const delayMs = Math.round(650 / speed);
    const id = setTimeout(() => {
      const nextIdx = traceStepIdx + 1;
      const nextStep = steps[nextIdx];
      onTraceStepChange(nextIdx);
      if (nextStep?.line && breakpoints?.has(nextStep.line)) {
        setIsPlayingTrace(false);
        setPausedAtBreakpoint(true);
      } else {
        setPausedAtBreakpoint(false);
      }
    }, delayMs);
    return () => clearTimeout(id);
  }, [isPlayingTrace, traceStepIdx, traceResult, speed, breakpoints, onTraceStepChange]);

  const diagnostics = result?.diagnostics || [];
  const testResults = result?.testResults || [];
  const activeCase = testResults[selectedCaseIdx];

  return (
    <div className="h-full flex flex-col bg-[#0b0f17] border-t border-slate-800/80">
      {/* Console Header Tabs */}
      <div className="h-10 px-3 border-b border-slate-800/80 bg-[#0e1420] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('tests')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition ${
              activeTab === 'tests'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isPlayground ? 'Output' : 'Test Cases'}</span>
          </button>

          <button
            onClick={() => setActiveTab('visualizer')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition ${
              activeTab === 'visualizer'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
            <span>Execution Visualizer</span>
          </button>
        </div>
      </div>

      {/* Console Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* Smart Stdin Bar (only shown when code reads input/stdin) */}
        {needsStdin && (
          <div className="rounded-lg bg-[#070a10] border border-indigo-500/30 p-2.5 flex flex-col gap-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Program Input (stdin detected)
            </div>
            <textarea
              value={customInput}
              onChange={(e) => onCustomInputChange(e.target.value)}
              rows={2}
              placeholder="Enter input values for input() / stdin..."
              className="w-full rounded bg-[#0b0f17] border border-slate-800 px-2.5 py-1.5 text-xs font-mono text-slate-200 resize-y focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        )}

        {isLoading && (
          <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span>Compiling &amp; executing...</span>
          </div>
        )}

        {!isLoading && activeTab === 'tests' && (
          <div className="space-y-3">
            {result && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                  VERDICT_STYLES[result.verdict] || 'text-slate-200 bg-slate-800/40 border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {result.verdict === 'Accepted' || result.verdict === 'Executed' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span className="text-sm font-bold">{result.verdict}</span>
                  {result.totalCount > 0 && !isPlayground && (
                    <span className="text-xs opacity-90">
                      ({result.passedCount}/{result.totalCount} test cases passed)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs opacity-90">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="w-3.5 h-3.5" />
                    {result.totalTimeMs} ms
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {result.engine === 'local' ? (
                      <Cpu className="w-3.5 h-3.5" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5" />
                    )}
                    {result.engine === 'local' ? 'Local' : 'Cloud'}
                  </span>
                </div>
              </div>
            )}

            {testResults.length > 0 && (
              <div className="space-y-3">
                {!isPlayground && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {testResults.map((tc, idx) => {
                      const ok = tc.status === 'Accepted' || tc.status === 'Executed';
                      return (
                        <button
                          key={tc.id}
                          onClick={() => setSelectedCaseIdx(idx)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                            selectedCaseIdx === idx
                              ? 'bg-slate-800 border-indigo-500/50 text-slate-100'
                              : 'bg-[#111827] border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              ok ? 'bg-emerald-400' : 'bg-rose-400'
                            }`}
                          />
                          <span>{tc.label || `Case ${idx + 1}`}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeCase && (
                  <div className="space-y-2.5">
                    {isPlayground ? (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] uppercase tracking-wider text-slate-500">
                            Program Output (stdout)
                          </span>
                          <CopyOutputButton text={activeCase.actualOutput} />
                        </div>
                        <pre className="p-3 rounded-lg bg-[#070a10] border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                          {activeCase.actualOutput || '(no output)'}
                        </pre>
                      </div>
                    ) : (
                      <>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                            Input
                          </div>
                          <pre className="p-2.5 rounded-lg bg-[#070a10] border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto">
                            {activeCase.input || '(empty)'}
                          </pre>
                        </div>
                        <VisualDiff
                          expected={activeCase.expectedOutput}
                          actual={activeCase.actualOutput}
                        />
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {!result && (
              <div className="py-12 text-center text-xs text-slate-500">
                Click <strong className="text-slate-300">Run</strong> (or{' '}
                <strong className="text-amber-300">Visualize</strong>) to compile &amp; execute your
                code.
              </div>
            )}

            {diagnostics.length > 0 && (
              <div className="space-y-2 pt-1">
                {diagnostics.map((d, idx) => (
                  <div
                    key={idx}
                    onClick={() => onJumpToLine(d.line, d.column)}
                    className="group cursor-pointer rounded-xl bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/25 p-3 space-y-1.5 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-rose-500/20 text-rose-300">
                          {d.errorType}
                        </span>
                        <span className="text-xs font-mono text-slate-300">
                          Line {d.line}, Col {d.column}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-rose-300 opacity-75 group-hover:opacity-100">
                        Jump to line <ArrowUpRight className="w-3 h-3" />
                      </span>
                    </div>
                    <div className="text-xs font-mono text-rose-200">{d.message}</div>
                    {d.hint && (
                      <div className="flex items-start gap-2 rounded-lg bg-[#070a10] border border-slate-800 p-2 text-xs text-amber-200/90">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{d.hint}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!isLoading && activeTab === 'visualizer' && (
          <div className="space-y-3">
            {!traceResult ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Click <strong className="text-amber-300">Visualize</strong> in the top bar to
                step through execution with live memory frames &amp; arrays!
              </div>
            ) : !traceResult.supported || traceResult.error ? (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3.5 text-xs text-amber-200">
                {traceResult.message || traceResult.error}
              </div>
            ) : (traceResult.steps || []).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No execution steps captured.
              </div>
            ) : (
              (() => {
                const steps = traceResult.steps;
                const current = steps[Math.min(traceStepIdx, steps.length - 1)];
                const prev = traceStepIdx > 0 ? steps[traceStepIdx - 1] : null;
                const frames = current.frames || [
                  { func: current.func, line: current.line, locals: current.locals },
                ];
                const prevFrames = prev?.frames || [];
                const maxDepth = Math.max(
                  1,
                  ...steps.map((s) => (s.frames ? s.frames.length : 1))
                );
                const currentDepth = frames.length;

                const handleStepOver = () => {
                  setIsPlayingTrace(false);
                  setPausedAtBreakpoint(false);
                  for (let idx = traceStepIdx + 1; idx < steps.length; idx++) {
                    const d = (steps[idx].frames || [1]).length;
                    if (d <= currentDepth) {
                      onTraceStepChange(idx);
                      return;
                    }
                  }
                  onTraceStepChange(steps.length - 1);
                };

                const handleStepOut = () => {
                  setIsPlayingTrace(false);
                  setPausedAtBreakpoint(false);
                  if (currentDepth <= 1) {
                    onTraceStepChange(steps.length - 1);
                    return;
                  }
                  for (let idx = traceStepIdx + 1; idx < steps.length; idx++) {
                    const d = (steps[idx].frames || [1]).length;
                    if (d < currentDepth) {
                      onTraceStepChange(idx);
                      return;
                    }
                  }
                  onTraceStepChange(steps.length - 1);
                };

                return (
                  <div className="space-y-3">
                    {/* Programiz-style Stepper Toolbar */}
                    <div className="rounded-xl bg-[#111827] border border-slate-800 p-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => {
                            setIsPlayingTrace(false);
                            setPausedAtBreakpoint(false);
                            onTraceStepChange(Math.max(0, traceStepIdx - 1));
                          }}
                          disabled={traceStepIdx === 0}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-200 transition"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Prev</span>
                        </button>

                        <button
                          onClick={() => {
                            setPausedAtBreakpoint(false);
                            setIsPlayingTrace((p) => !p);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/30 text-sky-300 text-xs font-semibold transition"
                        >
                          {isPlayingTrace ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                          <span>
                            Step {traceStepIdx + 1} / {steps.length}
                          </span>
                        </button>

                        <button
                          onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
                          title="Toggle playback speed"
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-semibold text-slate-200 transition"
                        >
                          {speed}x
                        </button>

                        <button
                          onClick={() => {
                            setIsPlayingTrace(false);
                            setPausedAtBreakpoint(false);
                            onTraceStepChange(Math.min(steps.length - 1, traceStepIdx + 1));
                          }}
                          disabled={traceStepIdx >= steps.length - 1}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-200 transition"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={handleStepOver}
                          disabled={traceStepIdx >= steps.length - 1}
                          title="Step Over (skip helper call internals)"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-200 transition"
                        >
                          <CornerDownRight className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="hidden sm:inline">Over</span>
                        </button>

                        <button
                          onClick={handleStepOut}
                          disabled={traceStepIdx >= steps.length - 1}
                          title="Step Out (run until current function returns)"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-200 transition"
                        >
                          <CornerUpLeft className="w-3.5 h-3.5 text-amber-400" />
                          <span className="hidden sm:inline">Out</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="hidden sm:inline-flex items-center px-2 py-1 rounded bg-slate-800/80 border border-slate-700/70 text-[11px] font-mono text-slate-300">
                          Max Depth: {maxDepth}
                        </span>
                        {traceResult.truncated && (
                          <span className="inline-flex items-center px-2 py-1 rounded bg-amber-500/20 border border-amber-500/35 text-[11px] font-mono text-amber-300">
                            Max 1000 steps
                          </span>
                        )}
                        {pausedAtBreakpoint && (
                          <span className="inline-flex items-center px-2 py-1 rounded bg-rose-500/20 border border-rose-500/35 text-[11px] font-mono text-rose-300">
                            Breakpoint L{current.line}
                          </span>
                        )}
                        <button
                          onClick={() => {
                            setIsPlayingTrace(false);
                            setPausedAtBreakpoint(false);
                            onTraceStepChange(0);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-xs font-medium transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset</span>
                        </button>
                      </div>
                    </div>

                    {current.error && (
                      <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 p-2.5 text-xs font-mono text-rose-300">
                        {current.error}
                      </div>
                    )}

                    {/* Output Box at Top (shown when stdout has output, matching Programiz layout) */}
                    {current.stdout && (
                      <div className="space-y-0">
                        <div className="flex items-center justify-between">
                          <span className="inline-block px-2.5 py-0.5 text-[11px] font-mono text-slate-300 bg-[#111827] border border-slate-700/80 border-b-0 rounded-t">
                            Output
                          </span>
                          <CopyOutputButton text={current.stdout} />
                        </div>
                        <div className="rounded-b rounded-tr border border-slate-700/80 bg-[#0b0f17] p-3">
                          <pre className="text-xs font-mono text-slate-100 max-h-28 overflow-y-auto whitespace-pre-wrap">
                            {current.stdout}
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* Pinned / Watched Variables Strip */}
                    {watchedVars.size > 0 && (
                      <div className="rounded-lg bg-[#111827] border border-amber-500/30 px-3 py-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                          <Pin className="w-3 h-3" />
                          Watch
                        </span>
                        {Array.from(watchedVars).map((name) => {
                          const val = current.locals?.[name];
                          return (
                            <span
                              key={name}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#070a10] border border-slate-700 text-xs font-mono"
                            >
                              <span className="text-indigo-300">{name}:</span>
                              <span className="text-emerald-300">
                                {val !== undefined ? JSON.stringify(val) : '—'}
                              </span>
                              <button
                                onClick={() => handleToggleWatch(name)}
                                className="text-slate-500 hover:text-rose-300"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Call Stack & Memory Diagram */}
                    <div className="rounded-xl bg-[#070a10] border border-slate-800 p-5 min-h-[340px] overflow-auto">
                      <div className="flex items-start gap-4 min-w-max">
                        {frames.map((fr, fIdx) => (
                          <React.Fragment key={`${fr.func}-${fIdx}`}>
                            {fIdx > 0 && (
                              <div className="flex items-center self-start mt-4 shrink-0">
                                <div className="w-10 border-t-2 border-dashed border-sky-400" />
                                <div className="w-0 h-0 border-y-4 border-y-transparent border-l-[6px] border-l-sky-400" />
                              </div>
                            )}
                            <FrameBox
                              frame={fr}
                              prevFrame={
                                prevFrames[fIdx]?.func === fr.func ? prevFrames[fIdx] : null
                              }
                              isTop={fIdx === frames.length - 1}
                              returnVal={
                                fIdx === frames.length - 1 && current.event === 'return'
                                  ? current.returnVal
                                  : null
                              }
                              watchedVars={watchedVars}
                              onToggleWatch={handleToggleWatch}
                            />
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}
      </div>
    </div>
  );
}
