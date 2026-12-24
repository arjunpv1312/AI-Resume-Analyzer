import React from "react";
import {
  Bot,
  Check,
  Edit3,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Target,
  Trash2,
  Wand2,
  Zap,
} from "lucide-react";
import type { AtsChatModelMode, AtsChatPersona, AtsResumePatch } from "../types";

export const PERSONA_META: Record<
  AtsChatPersona,
  { label: string; shortDesc: string; icon: React.ReactNode }
> = {
  scanner: {
    label: "ATS Gap Scanner",
    shortDesc: "Spots missing keywords & weak signals fast",
    icon: <Target className="w-3.5 h-3.5" />,
  },
  recruiter: {
    label: "Hiring Recruiter",
    shortDesc: "6-second scan & executive narrative critique",
    icon: <ShieldCheck className="w-3.5 h-3.5" />,
  },
  rewriter: {
    label: "XYZ Bullet Coach",
    shortDesc: "Rewrites bullets with quantified impact metrics",
    icon: <Edit3 className="w-3.5 h-3.5" />,
  },
};

export const QUICK_PROMPTS = [
  {
    label: "Find What's Missing",
    prompt:
      "Give me a short, crystal-clear breakdown of what is missing from my resume for this job and the best quick fixes I can apply.",
  },
  {
    label: "Fix Weak Bullets",
    prompt:
      "Identify my weakest experience bullets and give quantified XYZ replacements ready to apply.",
  },
  {
    label: "Inject JD Keywords",
    prompt:
      "Which high-priority job description keywords am I missing, and where should I insert them naturally?",
  },
  {
    label: "Tighten Summary",
    prompt:
      "Rewrite my professional summary into a crisp 3-line executive hook aligned to the target role.",
  },
];

interface AtsCopilotTopBarProps {
  persona: AtsChatPersona;
  onPersonaChange: (p: AtsChatPersona) => void;
  modelMode: AtsChatModelMode;
  onModelModeChange: (m: AtsChatModelMode) => void;
  canUndo: boolean;
  onUndoLastPatch?: () => void;
  onClearChat: () => void;
  isLoading: boolean;
  onQuickPrompt: (prompt: string) => void;
}

export const AtsCopilotTopBar: React.FC<AtsCopilotTopBarProps> = ({
  persona,
  onPersonaChange,
  modelMode,
  onModelModeChange,
  canUndo,
  onUndoLastPatch,
  onClearChat,
  isLoading,
  onQuickPrompt,
}) => (
  <>
    {/* Top Role & Model Bar */}
    <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] space-y-2.5 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800/60 flex items-center justify-center text-violet-700 dark:text-violet-400 shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                ATS Gap Copilot
              </h4>
              <span className="text-[10px] font-mono text-violet-700 dark:text-violet-400 tabular-nums shrink-0">
                {modelMode === "fast"
                  ? "Lite"
                  : modelMode === "deep"
                    ? "Deep Think"
                    : modelMode === "standard"
                      ? "Hydrogen"
                      : "Smart Route"}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              {PERSONA_META[persona].shortDesc}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canUndo && onUndoLastPatch && (
            <button
              type="button"
              onClick={onUndoLastPatch}
              className="px-2 py-1 rounded-lg bg-white dark:bg-[#16161d] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              title="Undo last resume patch"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClearChat}
            className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Reset conversation thread"
            aria-label="Reset conversation thread"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Persona Segmented Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-white dark:bg-[#16161d] rounded-lg border border-zinc-200 dark:border-zinc-800">
        {(["scanner", "recruiter", "rewriter"] as AtsChatPersona[]).map((pKey) => {
          const active = persona === pKey;
          return (
            <button
              key={pKey}
              type="button"
              aria-pressed={active}
              onClick={() => onPersonaChange(pKey)}
              className={`px-2 py-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap truncate ${
                active
                  ? "bg-violet-700 dark:bg-violet-600 text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              {PERSONA_META[pKey].icon}
              <span className="truncate">{PERSONA_META[pKey].label}</span>
            </button>
          );
        })}
      </div>

      {/* Speed / Depth Selector */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1 shrink-0">
          <Sliders className="w-3 h-3 text-zinc-400" /> Depth:
        </span>
        <div className="flex items-center gap-1 bg-white dark:bg-[#16161d] p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
          {(
            [
              { id: "auto", label: "Auto" },
              { id: "fast", label: "Fast" },
              { id: "standard", label: "Balanced" },
              { id: "deep", label: "Deep Audit" },
            ] as { id: AtsChatModelMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={modelMode === opt.id}
              onClick={() => onModelModeChange(opt.id)}
              className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                modelMode === opt.id
                  ? "bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>

    {/* Quick Action Bar */}
    <div className="px-3 py-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#09090b]/50 flex items-center gap-1.5 overflow-x-auto shrink-0">
      {QUICK_PROMPTS.map((qp) => (
        <button
          key={qp.label}
          type="button"
          disabled={isLoading}
          onClick={() => onQuickPrompt(qp.prompt)}
          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#16161d] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 hover:border-violet-400 dark:hover:border-violet-600 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Zap className="w-3 h-3 text-violet-600 dark:text-violet-400 shrink-0" />
          <span>{qp.label}</span>
        </button>
      ))}
    </div>
  </>
);

interface AtsCopilotFixAllBannerProps {
  unappliedPatches: { patch: AtsResumePatch; messageId: string }[];
  isFixAllPreviewOpen: boolean;
  selectedBatchPatchIds: Record<string, boolean>;
  selectedBatchCount: number;
  isBatchApplying: boolean;
  onTogglePreview: () => void;
  onClosePreview: () => void;
  onTogglePatchSelection: (patchId: string, checked: boolean) => void;
  onConfirmFixAll: () => void;
}

export const AtsCopilotFixAllBanner: React.FC<AtsCopilotFixAllBannerProps> = ({
  unappliedPatches,
  isFixAllPreviewOpen,
  selectedBatchPatchIds,
  selectedBatchCount,
  isBatchApplying,
  onTogglePreview,
  onClosePreview,
  onTogglePatchSelection,
  onConfirmFixAll,
}) => {
  if (unappliedPatches.length === 0) return null;

  return (
    <div className="border-b border-violet-200 dark:border-violet-800/60 bg-violet-50/80 dark:bg-violet-950/25 px-3 py-2.5 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-950 dark:text-white">
            <Wand2 className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />
            <span className="truncate">
              {unappliedPatches.length} High-Confidence Fix{unappliedPatches.length > 1 ? "es" : ""} Ready
            </span>
          </div>
          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate tabular-nums">
            Est. +{unappliedPatches.reduce((sum, e) => sum + (e.patch.estimatedPointsGain || 4), 0)} ATS pts across formatting, keywords & bullets
          </p>
        </div>
        <button
          type="button"
          aria-expanded={isFixAllPreviewOpen}
          onClick={onTogglePreview}
          disabled={isBatchApplying}
          className="px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Wand2 className="w-3 h-3" />
          <span>{isFixAllPreviewOpen ? "Hide Preview" : `Fix All (${unappliedPatches.length})`}</span>
        </button>
      </div>

      {isFixAllPreviewOpen && (
        <div className="mt-2.5 pt-2.5 border-t border-violet-200 dark:border-violet-800/60 space-y-2">
          <div className="max-h-52 overflow-y-auto space-y-2 pr-0.5">
            {unappliedPatches.map(({ patch }) => {
              const isChecked = selectedBatchPatchIds[patch.id] !== false;
              return (
                <label
                  key={`batch-${patch.id}`}
                  className="block rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-2.5 space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => onTogglePatchSelection(patch.id, e.target.checked)}
                        className="rounded border-zinc-300 text-violet-700 focus:ring-violet-600 shrink-0"
                      />
                      <span className="text-[11px] font-bold text-zinc-950 dark:text-white truncate">
                        {patch.label}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-violet-700 dark:text-violet-300 tabular-nums shrink-0">
                      {patch.category || patch.targetSection} · +{patch.estimatedPointsGain || 4} pts
                    </span>
                  </div>
                  <div className="text-[10px] space-y-1 pl-5">
                    {patch.beforeText && (
                      <div className="text-rose-700 dark:text-rose-300 line-through truncate">
                        - {patch.beforeText}
                      </div>
                    )}
                    <div className="text-violet-700 dark:text-violet-300 font-medium line-clamp-2">
                      + {patch.afterText}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClosePreview}
              disabled={isBatchApplying}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirmFixAll}
              disabled={selectedBatchCount === 0 || isBatchApplying}
              className="px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-600 disabled:opacity-40 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {isBatchApplying
                  ? "Applying & Re-Scoring..."
                  : `Apply All (${selectedBatchCount})`}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
