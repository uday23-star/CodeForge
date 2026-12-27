import React, { useState } from 'react';
import {
  Play,
  Terminal,
  ChevronDown,
  Loader2,
  Eye,
  Share2,
  Download,
  Check,
  AlignLeft,
} from 'lucide-react';

export default function Navbar({
  runtimes,
  selectedLanguage,
  onSelectLanguage,
  isRunning,
  isVisualizing,
  onRun,
  onVisualize,
  onFormat,
  onShare,
  onDownload,
}) {
  const [copied, setCopied] = useState(false);

  const handleShareClick = () => {
    onShare();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <header className="h-14 border-b border-slate-800/80 bg-[#0b0f17] px-4 flex items-center justify-between gap-4 shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="/logo.svg"
          alt="CodeForge Logo"
          className="w-8 h-8 rounded-lg shadow-lg shadow-cyan-500/15 shrink-0"
        />
        <div className="leading-tight">
          <div className="font-semibold text-sm text-slate-100 tracking-tight">CodeForge</div>
          <div className="text-[10px] text-cyan-400 font-medium tracking-wider uppercase">
            Compiler &amp; Visualizer
          </div>
        </div>
      </div>

      {/* Center Actions: Run & Visualize */}
      <div className="flex items-center gap-2">
        <button
          onClick={onRun}
          disabled={isRunning || isVisualizing}
          title="Compile & Run (Ctrl+Enter)"
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {isRunning ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
          ) : (
            <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/20" />
          )}
          <span>Run</span>
        </button>

        <button
          onClick={onVisualize}
          disabled={isRunning || isVisualizing}
          title="Step-by-Step Live Execution Visualizer (Ctrl+Shift+V)"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {isVisualizing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Eye className="w-3.5 h-3.5" />
          )}
          <span>Visualize</span>
        </button>
      </div>

      {/* Right: Format, Share, Download & Language Selector */}
      <div className="flex items-center gap-2">
        <button
          onClick={onFormat}
          title="Format Code (Shift+Alt+F)"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#111827] hover:bg-[#161e2e] border border-slate-700/80 text-slate-300 text-xs font-medium transition"
        >
          <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden lg:inline">Format</span>
        </button>

        <button
          onClick={handleShareClick}
          title="Copy shareable link"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#111827] hover:bg-[#161e2e] border border-slate-700/80 text-slate-300 text-xs font-medium transition"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Share2 className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span className="hidden md:inline">{copied ? 'Copied' : 'Share'}</span>
        </button>

        <button
          onClick={onDownload}
          title="Download source file"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#111827] hover:bg-[#161e2e] border border-slate-700/80 text-slate-300 text-xs font-medium transition"
        >
          <Download className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden md:inline">Download</span>
        </button>

        <div className="relative flex items-center">
          <Terminal className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          <select
            value={selectedLanguage}
            onChange={(e) => onSelectLanguage(e.target.value)}
            aria-label="Select programming language"
            className="appearance-none bg-[#111827] hover:bg-[#161e2e] border border-slate-700/80 text-slate-100 text-xs font-medium rounded-lg pl-8 pr-7 py-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition"
          >
            {runtimes.map((rt) => (
              <option key={rt.id} value={rt.id}>
                {rt.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 pointer-events-none" />
        </div>
      </div>
    </header>
  );
}
