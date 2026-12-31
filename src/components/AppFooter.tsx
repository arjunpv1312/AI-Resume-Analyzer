import React from "react";
import { BrainCircuit } from "lucide-react";

export const AppFooter: React.FC<{ onOpenPurgePrompt: () => void }> = ({
  onOpenPurgePrompt,
}) => (
  <footer className="py-12 border-t border-zinc-200 dark:border-zinc-800/80 text-center mt-16 bg-zinc-50/70 dark:bg-[#09090b]/80 relative">
    <div className="flex items-center justify-center gap-3 mb-4">
      <BrainCircuit className="h-5 w-5 text-[#7e22ce] dark:text-purple-400" />
      <span className="font-display font-black text-sm uppercase tracking-widest text-zinc-900 dark:text-white">
        Executive Career Intelligence
      </span>
    </div>
    <div className="flex justify-center mb-5">
      <button
        type="button"
        onClick={onOpenPurgePrompt}
        className="px-6 py-2 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors duration-150 text-[10px] font-black uppercase tracking-widest cursor-pointer"
      >
        Purge Session
      </button>
    </div>
    <p className="text-zinc-500 dark:text-zinc-400 text-[10px] font-bold uppercase tracking-[0.2em]">
      © 2026 Executive Career Intelligence · Browser-local drafts with one-click session purge.
    </p>
  </footer>
);
