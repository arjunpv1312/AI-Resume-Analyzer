import React from "react";
import { Wand2, Zap } from "lucide-react";
import type { AnalysisResult } from "../types";

export interface PriorityNextActionItem {
  id: string;
  title: string;
  detail: string;
  impact: string;
  actionLabel: string;
  kind: "copilot" | "builder";
  prompt?: string;
}

export function buildPriorityNextActions(
  result: AnalysisResult
): PriorityNextActionItem[] {
  const actions: PriorityNextActionItem[] = [];

  const topGap = result.skillGapReport?.[0];
  if (topGap) {
    actions.push({
      id: `gap-${topGap.skill}`,
      title: `Add ${topGap.skill}`,
      detail: `${topGap.importance} role requirement missing from current resume text.`,
      impact: topGap.importance === "Critical" ? "+8-10% fit" : "+4-6% fit",
      actionLabel: "Fix in Copilot",
      kind: "copilot",
      prompt: `Show me where to naturally integrate "${topGap.skill}" into my experience bullets without fabricating work I haven't done.`,
    });
  }

  const bulletScore = result.atsAnalysis?.bulletPointQualityScore ?? 100;
  if (bulletScore < 78) {
    actions.push({
      id: "bullet-impact",
      title: "Quantify weak bullets",
      detail: `Bullet impact currently ${bulletScore}%. Replace vague verbs with measurable metrics.`,
      impact: `+${Math.min(12, Math.max(4, Math.round((85 - bulletScore) * 0.4)))}% ATS`,
      actionLabel: "Fix in Copilot",
      kind: "copilot",
      prompt:
        "Rewrite my weakest 3 experience bullets using strong action verbs and quantified outcomes.",
    });
  }

  const formattingScore = result.atsAnalysis?.formattingScore ?? 100;
  if (formattingScore < 85 && actions.length < 3) {
    actions.push({
      id: "formatting-pass",
      title: "Clean ATS layout",
      detail: `Formatting score is ${formattingScore}%. Standardize section headers and spacing.`,
      impact: "Parser safe",
      actionLabel: "Open Builder",
      kind: "builder",
    });
  }

  const topRec =
    result.atsAnalysis?.recommendations?.[0] || result.suggestions?.[0];
  if (topRec && actions.length < 3) {
    actions.push({
      id: "top-rec",
      title: "Top AI improvement",
      detail: topRec,
      impact: "High lift",
      actionLabel: "Fix in Copilot",
      kind: "copilot",
      prompt: `Apply this improvement to my resume with an exact edit patch: ${topRec}`,
    });
  }

  return actions.slice(0, 3);
}

interface PriorityNextActionsStripProps {
  actions: PriorityNextActionItem[];
  onOpenResumeBuilder: () => void;
  onFixInCopilot: (prompt: string) => void;
}

export const PriorityNextActionsStrip: React.FC<
  PriorityNextActionsStripProps
> = ({ actions, onOpenResumeBuilder, onFixInCopilot }) => {
  if (actions.length === 0) return null;

  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 no-print">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#7e22ce] dark:text-purple-400 shrink-0" />
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-900 dark:text-white">
            Priority Next Actions
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 tabular-nums">
          {actions.length} fast wins
        </span>
      </div>
      <div className="grid md:grid-cols-3 gap-3">
        {actions.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                  {item.title}
                </span>
                <span className="text-[11px] font-bold font-mono text-[#4c1d95] dark:text-purple-300 tabular-nums shrink-0">
                  {item.impact}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                {item.detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (item.kind === "builder") {
                  onOpenResumeBuilder();
                } else if (item.prompt) {
                  onFixInCopilot(item.prompt);
                }
              }}
              className="self-start px-3 py-1.5 rounded-lg bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-[11px] font-bold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wand2 className="w-3 h-3" />
              <span>{item.actionLabel}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
