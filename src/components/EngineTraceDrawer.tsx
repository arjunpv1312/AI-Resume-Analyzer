import React, { useEffect } from "react";
import { CheckCircle2, Clock, Cpu, ShieldCheck, Terminal, X } from "lucide-react";
import type { EngineTraceEntry } from "../types";

interface EngineTraceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  serverTraces?: EngineTraceEntry[];
  clientTraces?: EngineTraceEntry[];
  attestationDigest?: string;
}

export const EngineTraceDrawer: React.FC<EngineTraceDrawerProps> = ({
  isOpen,
  onClose,
  serverTraces = [],
  clientTraces = [],
  attestationDigest,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const combinedTraces = [...clientTraces, ...serverTraces];
  const totalMs = combinedTraces.reduce((acc, item) => acc + (Number(item.durationMs) || 0), 0);

  return (
    <div
      className="fixed inset-0 z-[210] flex justify-end bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="engine-trace-drawer-title"
    >
      <div
        className="w-full max-w-xl h-full bg-white dark:bg-[#09090b] border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#4c1d95]/15 border border-[#4c1d95]/30 flex items-center justify-center text-[#7e22ce] dark:text-purple-300">
              <Terminal className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="engine-trace-drawer-title"
                className="text-sm font-black uppercase tracking-wider text-zinc-950 dark:text-white"
              >
                Analysis Engine Trace Log
              </h3>
              <p className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                {combinedTraces.length} execution stages · {totalMs.toFixed(1)} ms cumulative
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors duration-150 cursor-pointer"
            aria-label="Close Engine Trace Log"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {attestationDigest && (
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#4c1d95] dark:text-purple-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>SHA-256 Attestation Seal</span>
              </div>
              <div className="font-mono text-[11px] break-all text-zinc-700 dark:text-zinc-300 tabular-nums">
                {attestationDigest}
              </div>
            </div>
          )}

          {combinedTraces.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
              Run or refresh an analysis to inspect real-time algorithmic execution timings and Big-O complexity proofs.
            </div>
          ) : (
            combinedTraces.map((entry, idx) => (
              <div
                key={entry.id || `trace-${idx}`}
                className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/75 border border-zinc-200 dark:border-zinc-800 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400 shrink-0" />
                    <span className="text-xs font-bold text-zinc-950 dark:text-white">
                      {entry.stage}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono tabular-nums text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-purple-500/15 text-[#4c1d95] dark:text-purple-300 font-bold">
                      {entry.complexity}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {Number(entry.durationMs).toFixed(1)}ms
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                  <Cpu className="w-3 h-3 text-zinc-400 shrink-0" />
                  <span>{entry.algorithm}</span>
                </div>

                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {entry.detail}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
