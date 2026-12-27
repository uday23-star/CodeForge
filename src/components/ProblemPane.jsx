import React, { useState } from 'react';
import {
  BookOpen,
  Lightbulb,
  History,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Clock,
  HardDrive,
  CheckCircle2,
  XCircle,
  Sparkles,
  Copy,
  Terminal,
} from 'lucide-react';

function renderFormattedText(text) {
  if (!text) return null;
  return text.split('\n').map((line, i) => {
    if (!line.trim()) return <div key={i} className="h-2" />;
    // Simple inline code & bold formatting
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <p key={i} className="text-sm text-slate-300 leading-relaxed">
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={idx} className="font-semibold text-slate-100">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={idx}
                className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-800/90 text-indigo-300 text-xs font-mono border border-slate-700/60"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </p>
    );
  });
}

export default function ProblemPane({
  problem,
  isPlayground,
  submissions,
  onLoadReferenceCode,
  runtimes,
}) {
  const [activeTab, setActiveTab] = useState('description');
  const [traceStep, setTraceStep] = useState(0);
  const [refLang, setRefLang] = useState('python');

  if (isPlayground) {
    return (
      <div className="h-full flex flex-col bg-[#0b0f17] border-r border-slate-800/80">
        <div className="h-11 px-4 border-b border-slate-800/80 flex items-center gap-2 bg-[#0e1420] shrink-0">
          <Terminal className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
            Multi-Language Compiler Playground
          </span>
        </div>
        <div className="p-5 overflow-y-auto space-y-5">
          <div className="rounded-xl bg-gradient-to-br from-indigo-500/10 via-slate-900 to-cyan-500/10 border border-indigo-500/20 p-4">
            <h2 className="text-base font-semibold text-slate-100 mb-1.5">
              Compile &amp; Run Any Language
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Write any program or custom algorithm in the editor, enter optional{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 text-xs">
                stdin
              </code>{' '}
              input in the console below, and click <strong>Compile &amp; Run</strong>.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Available Runtimes ({runtimes.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {runtimes.map((rt) => (
                <div
                  key={rt.id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#111827] border border-slate-800/80 text-xs"
                >
                  <span className="font-medium text-slate-200">{rt.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      rt.engine === 'local'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                    }`}
                  >
                    {rt.engine === 'local' ? 'Local' : 'Cloud'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-[#111827] border border-slate-800 p-4 space-y-2">
            <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Interactive Error Diagnostics
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Syntax errors, type mismatches, and runtime tracebacks are automatically parsed into
              actionable error cards with line highlights and fix hints. Click any error card in the
              console to jump straight to the offending line.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0b0f17] text-slate-500 text-sm">
        Loading problem...
      </div>
    );
  }

  const walkthrough = problem.solutionWalkthrough;
  const steps = walkthrough?.visualSteps || [];
  const currentStep = steps[Math.min(traceStep, Math.max(0, steps.length - 1))];

  return (
    <div className="h-full flex flex-col bg-[#0b0f17] border-r border-slate-800/80">
      {/* Tabs */}
      <div className="h-11 px-2 border-b border-slate-800/80 flex items-center gap-1 bg-[#0e1420] shrink-0">
        <button
          onClick={() => setActiveTab('description')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'description'
              ? 'bg-slate-800 text-slate-100 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
          <span>Description</span>
        </button>

        <button
          onClick={() => setActiveTab('walkthrough')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'walkthrough'
              ? 'bg-slate-800 text-slate-100 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
          <span>How It&apos;s Solved</span>
        </button>

        <button
          onClick={() => setActiveTab('submissions')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'submissions'
              ? 'bg-slate-800 text-slate-100 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
          }`}
        >
          <History className="w-3.5 h-3.5 text-cyan-400" />
          <span>Submissions</span>
          {submissions.length > 0 && (
            <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-slate-700 text-[10px] text-slate-200">
              {submissions.length}
            </span>
          )}
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {activeTab === 'description' && (
          <>
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h1 className="text-lg font-bold text-slate-100 tracking-tight">{problem.title}</h1>
                <span className="text-xs text-slate-400 font-medium">
                  Acceptance: <span className="text-slate-200">{problem.acceptanceRate}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {problem.category}
                </span>
                {problem.tags?.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md text-[11px] bg-slate-800/80 text-slate-400 border border-slate-700/60"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">{renderFormattedText(problem.description)}</div>

            {/* Examples */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Examples
              </h3>
              {problem.examples?.map((ex, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#111827] border border-slate-800/90 p-3.5 space-y-2"
                >
                  <div className="text-xs font-semibold text-slate-300">Example {idx + 1}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                        Input (stdin)
                      </div>
                      <pre className="p-2 rounded-lg bg-[#070a10] border border-slate-800 text-slate-200 overflow-x-auto">
                        {ex.input}
                      </pre>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                        Output (stdout)
                      </div>
                      <pre className="p-2 rounded-lg bg-[#070a10] border border-slate-800 text-emerald-300 overflow-x-auto">
                        {ex.output}
                      </pre>
                    </div>
                  </div>
                  {ex.explanation && (
                    <div className="text-xs text-slate-400 pt-1">
                      <span className="font-semibold text-slate-300">Explanation: </span>
                      {ex.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Constraints */}
            {problem.constraints?.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Constraints
                </h3>
                <ul className="space-y-1.5">
                  {problem.constraints.map((c, idx) => (
                    <li key={idx} className="text-xs font-mono text-slate-300 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {activeTab === 'walkthrough' && walkthrough && (
          <div className="space-y-5">
            {/* Intuition */}
            <div className="rounded-xl bg-gradient-to-br from-amber-500/10 via-[#111827] to-indigo-500/10 border border-amber-500/20 p-4 space-y-2">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Core Intuition</span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{walkthrough.intuition}</p>
            </div>

            {/* Complexity */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#111827] border border-slate-800 p-3 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Time Complexity</div>
                  <div className="text-sm font-mono font-semibold text-slate-100">
                    {walkthrough.timeComplexity}
                  </div>
                </div>
              </div>
              <div className="rounded-lg bg-[#111827] border border-slate-800 p-3 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
                  <HardDrive className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Space Complexity</div>
                  <div className="text-sm font-mono font-semibold text-slate-100">
                    {walkthrough.spaceComplexity}
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Step-by-Step Visual Trace */}
            {steps.length > 0 && (
              <div className="rounded-xl bg-[#111827] border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Interactive Trace ({traceStep + 1} / {steps.length})
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setTraceStep((s) => Math.max(0, s - 1))}
                      disabled={traceStep === 0}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 transition"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setTraceStep((s) => Math.min(steps.length - 1, s + 1))}
                      disabled={traceStep >= steps.length - 1}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 transition"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setTraceStep(0)}
                      title="Reset trace"
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress dots */}
                <div className="flex items-center gap-1.5">
                  {steps.map((st, idx) => (
                    <button
                      key={st.step}
                      onClick={() => setTraceStep(idx)}
                      className={`h-1.5 flex-1 rounded-full transition ${
                        idx <= traceStep ? 'bg-indigo-500' : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>

                {currentStep && (
                  <div className="p-3 rounded-lg bg-[#070a10] border border-slate-800/90 space-y-2">
                    <div className="text-xs font-semibold text-indigo-300">
                      Step {currentStep.step}: {currentStep.title}
                    </div>
                    <div className="font-mono text-xs text-emerald-300 bg-emerald-500/5 border border-emerald-500/20 rounded px-2.5 py-1.5">
                      {currentStep.state}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{currentStep.detail}</p>
                  </div>
                )}
              </div>
            )}

            {/* Step-by-step Algorithm */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Algorithm Steps
              </h3>
              <ol className="space-y-2">
                {walkthrough.approach?.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm text-slate-300 bg-[#111827]/70 border border-slate-800/70 rounded-lg p-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Optimal Reference Code */}
            {walkthrough.optimalCode && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Reference Solution
                    </h3>
                    <div className="flex rounded-md bg-slate-900 border border-slate-800 p-0.5">
                      {Object.keys(walkthrough.optimalCode).map((lang) => (
                        <button
                          key={lang}
                          onClick={() => setRefLang(lang)}
                          className={`px-2 py-0.5 text-[11px] rounded font-medium capitalize transition ${
                            refLang === lang
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => onLoadReferenceCode(refLang, walkthrough.optimalCode[refLang])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 transition"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Load into Editor</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-[#070a10] border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
                  {walkthrough.optimalCode[refLang]}
                </pre>
              </div>
            )}
          </div>
        )}

        {activeTab === 'submissions' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent Submissions
            </h3>
            {submissions.length === 0 ? (
              <div className="rounded-xl bg-[#111827] border border-slate-800 p-6 text-center text-xs text-slate-400">
                No submissions yet for this problem. Click <strong>Submit</strong> to evaluate your
                solution against all test cases!
              </div>
            ) : (
              submissions.map((sub) => {
                const isAccepted = sub.verdict === 'Accepted';
                return (
                  <div
                    key={sub.id}
                    className="rounded-xl bg-[#111827] border border-slate-800 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      {isAccepted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                      <div>
                        <div
                          className={`text-xs font-semibold ${
                            isAccepted ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {sub.verdict}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {sub.passedCount}/{sub.totalCount} tests • {sub.language}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono text-slate-200">{sub.totalTimeMs} ms</div>
                      <div className="text-[10px] text-slate-500">
                        {new Date(sub.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
