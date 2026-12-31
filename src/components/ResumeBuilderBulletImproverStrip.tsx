import React from "react";
import { ChevronDown, ChevronUp, RefreshCcw, Wand2 } from "lucide-react";
import type { AtsResumeData } from "../utils/docxExport";
import type { BulletImprovementResult } from "../utils/resumeBuilderFallbacks";

interface ResumeBuilderBulletImproverStripProps {
  resumeData: AtsResumeData | null;
  isOpen: boolean;
  selectedExpKey: string;
  isImprovingBullet: boolean;
  bulletImprovementResult: BulletImprovementResult | null;
  onToggleOpen: () => void;
  onChangeSelectedExpKey: (value: string) => void;
  onExecuteImprove: () => void;
  onApplyImprovedBullet: (newBullet: string) => void;
}

export const ResumeBuilderBulletImproverStrip: React.FC<
  ResumeBuilderBulletImproverStripProps
> = ({
  resumeData,
  isOpen,
  selectedExpKey,
  isImprovingBullet,
  bulletImprovementResult,
  onToggleOpen,
  onChangeSelectedExpKey,
  onExecuteImprove,
  onApplyImprovedBullet,
}) => (
  <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] shrink-0">
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={onToggleOpen}
      className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-zinc-50 dark:hover:bg-[#16161d] transition-colors cursor-pointer"
    >
      <span className="flex items-center gap-2">
        <Wand2 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
        Targeted Bullet XYZ Metric Enhancer
      </span>
      {isOpen ? (
        <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
      ) : (
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
      )}
    </button>

    {isOpen && (
      <div className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] space-y-2.5">
        <label htmlFor="bullet-enhancer-select" className="sr-only">
          Select experience bullet to rewrite with metrics
        </label>
        <select
          id="bullet-enhancer-select"
          value={selectedExpKey}
          onChange={(e) => onChangeSelectedExpKey(e.target.value)}
          className="w-full bg-white dark:bg-[#111116] border border-zinc-300 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white outline-none focus:border-violet-600"
        >
          {resumeData?.experience?.flatMap((exp, expIdx) =>
            exp.bulletPoints?.map((bp, bpIdx) => (
              <option
                key={`bullet-opt-${exp.id || expIdx}-${bpIdx}`}
                value={`${exp.id || `exp_${expIdx}`}:${bpIdx}`}
              >
                {exp.company} ({exp.position}): "{bp.slice(0, 50)}..."
              </option>
            )) || []
          )}
        </select>

        <button
          type="button"
          onClick={onExecuteImprove}
          disabled={isImprovingBullet || !selectedExpKey}
          className="w-full py-2 px-3 rounded-lg bg-violet-700 hover:bg-violet-600 disabled:opacity-40 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isImprovingBullet ? (
            <>
              <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
              <span>Injecting Quantified XYZ Metrics...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-3.5 h-3.5" />
              <span>Rewrite Selected Bullet with Metrics</span>
            </>
          )}
        </button>

        {bulletImprovementResult && (
          <div className="p-3 rounded-xl bg-white dark:bg-[#111116] border border-violet-300 dark:border-violet-700/60 space-y-2">
            <p className="text-xs text-zinc-950 dark:text-white leading-relaxed">
              {bulletImprovementResult.improvedBullet}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {bulletImprovementResult.explanation}
              </span>
              <button
                type="button"
                onClick={() => onApplyImprovedBullet(bulletImprovementResult.improvedBullet)}
                className="px-3 py-1 rounded-lg bg-violet-700 hover:bg-violet-600 text-white font-semibold text-xs shrink-0 cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    )}
  </div>
);
