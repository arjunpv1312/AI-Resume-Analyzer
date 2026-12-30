import React from "react";
import { X, Share2, Image as ImageIcon } from "lucide-react";
import type { CardFormat, CardTheme } from "../utils/trustScoreCardRenderer";

export const ShareTrustScoreHeader: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="p-6 bg-zinc-50 dark:bg-[#111116] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
    <div className="flex items-center gap-3">
      <div className="h-11 w-11 rounded-xl bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/60 flex items-center justify-center text-violet-700 dark:text-violet-300">
        <Share2 className="w-5 h-5" />
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3
            id="share-trust-score-modal-title"
            className="text-lg font-bold font-display tracking-tight text-zinc-950 dark:text-white"
          >
            Share My Trust Score
          </h3>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            · Social Card Studio
          </span>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
          High-resolution social media graphic card for LinkedIn posts and profile headers
        </p>
      </div>
    </div>

    <button
      type="button"
      onClick={onClose}
      className="h-9 w-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors flex items-center justify-center cursor-pointer"
      aria-label="Close modal"
    >
      <X className="w-5 h-5" />
    </button>
  </div>
);

export const ShareTrustScoreFormatSelector: React.FC<{
  format: CardFormat;
  onChangeFormat: (next: CardFormat) => void;
}> = ({ format, onChangeFormat }) => (
  <div className="space-y-1.5">
    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
      Graphic Format
    </span>
    <div className="flex gap-2">
      <button
        type="button"
        aria-pressed={format === "post"}
        onClick={() => onChangeFormat("post")}
        className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
          format === "post"
            ? "bg-violet-700 text-white"
            : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
        }`}
      >
        Post (1200×628)
      </button>
      <button
        type="button"
        aria-pressed={format === "banner"}
        onClick={() => onChangeFormat("banner")}
        className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
          format === "banner"
            ? "bg-violet-700 text-white"
            : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
        }`}
      >
        Banner (1584×396)
      </button>
    </div>
  </div>
);

export const ShareTrustScorePaletteSelector: React.FC<{
  theme: CardTheme;
  onChangeTheme: (next: CardTheme) => void;
}> = ({ theme, onChangeTheme }) => (
  <div className="space-y-1.5">
    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
      Card Palette
    </span>
    <div className="flex gap-2">
      <button
        type="button"
        aria-pressed={theme === "obsidian-violet"}
        onClick={() => onChangeTheme("obsidian-violet")}
        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
          theme === "obsidian-violet"
            ? "bg-zinc-950 text-white border border-violet-500"
            : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
        }`}
      >
        Obsidian
      </button>
      <button
        type="button"
        aria-pressed={theme === "royal-purple"}
        onClick={() => onChangeTheme("royal-purple")}
        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
          theme === "royal-purple"
            ? "bg-purple-700 text-white"
            : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
        }`}
      >
        Royal
      </button>
      <button
        type="button"
        aria-pressed={theme === "clean-white"}
        onClick={() => onChangeTheme("clean-white")}
        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
          theme === "clean-white"
            ? "bg-zinc-200 text-zinc-950 font-bold"
            : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
        }`}
      >
        White
      </button>
    </div>
  </div>
);

export const ShareTrustScoreCanvasPreview: React.FC<{
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  format: CardFormat;
}> = ({ canvasRef, format }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400 px-1">
      <span className="font-semibold flex items-center gap-1.5">
        <ImageIcon className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
        <span>High-Resolution Graphic Preview</span>
      </span>
      <span className="font-mono text-[11px] text-violet-700 dark:text-violet-300">
        {format === "post"
          ? "1200 × 628 px (LinkedIn Post)"
          : "1584 × 396 px (Banner)"}
      </span>
    </div>

    <div className="w-full bg-zinc-100 dark:bg-[#09090b] p-2 md:p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex items-center justify-center">
      <canvas
        ref={canvasRef}
        className="w-full h-auto max-h-[380px] rounded-lg shadow-md object-contain border border-zinc-200 dark:border-zinc-800"
      />
    </div>
  </div>
);
