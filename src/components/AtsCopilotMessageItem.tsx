import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  Copy,
  GitCompare,
  User,
  Wand2,
} from "lucide-react";
import type { AtsChatMessage, AtsResumePatch } from "../types";

interface AtsCopilotMessageItemProps {
  msg: AtsChatMessage;
  copiedId: string | null;
  openDiffIds: Record<string, boolean>;
  isLoading: boolean;
  onToggleDiff: (patchId: string) => void;
  onCopy: (id: string, value: string) => void;
  onApplyPatch?: (patch: AtsResumePatch, messageId: string) => void;
  onOpenBuilder?: () => void;
  onSendFollowUp: (prompt: string) => void;
}

export const AtsCopilotMessageItem: React.FC<AtsCopilotMessageItemProps> = ({
  msg,
  copiedId,
  openDiffIds,
  isLoading,
  onToggleDiff,
  onCopy,
  onApplyPatch,
  onOpenBuilder,
  onSendFollowUp,
}) => {
  const isUser = msg.role === "user";

  return (
    <div className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
      <div
        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
          isUser
            ? "bg-zinc-950 dark:bg-violet-600 text-white"
            : msg.isError
              ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60"
              : "bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-400 border border-violet-200 dark:border-violet-800/60"
        }`}
      >
        {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
      </div>

      <div
        className={`flex-1 min-w-0 max-w-[90%] space-y-2.5 ${
          isUser ? "flex flex-col items-end" : ""
        }`}
      >
        {/* Core Message Bubble */}
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs leading-relaxed ${
            isUser
              ? "bg-violet-700 dark:bg-violet-600 text-white rounded-tr-xs"
              : msg.isError
                ? "bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 rounded-tl-xs"
                : "bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 rounded-tl-xs"
          }`}
        >
          <p className="whitespace-pre-wrap">{msg.text}</p>
          <div
            className={`mt-1.5 flex items-center gap-2 text-[10px] font-mono tabular-nums ${
              isUser ? "text-violet-200 justify-end" : "text-zinc-400 dark:text-zinc-500"
            }`}
          >
            <span>{msg.timestamp}</span>
            {!isUser && msg.modelUsed && (
              <>
                <span aria-hidden="true">·</span>
                <span>{msg.modelUsed}</span>
              </>
            )}
          </div>
        </div>

        {/* Short Missing Gaps Digest */}
        {!isUser && msg.shortMissingPoints && msg.shortMissingPoints.length > 0 && (
          <div className="rounded-xl bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 border-b border-zinc-200 dark:border-zinc-800 pb-1.5">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                What's Missing ({msg.shortMissingPoints.length})
              </span>
            </div>
            <ul className="space-y-2">
              {msg.shortMissingPoints.map((pt, idx) => {
                const sevColor =
                  pt.severity === "critical"
                    ? "text-rose-700 dark:text-rose-400"
                    : pt.severity === "polish"
                      ? "text-violet-700 dark:text-violet-400"
                      : "text-purple-700 dark:text-purple-400";
                const sevLabel =
                  pt.severity === "critical"
                    ? "Critical"
                    : pt.severity === "polish"
                      ? "Polish"
                      : "Recommended";
                return (
                  <li
                    key={pt.id || idx}
                    className="text-xs leading-snug border-b border-zinc-200/70 dark:border-zinc-800/70 last:border-b-0 pb-1.5 last:pb-0"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-zinc-950 dark:text-white">
                        {pt.title}
                      </span>
                      <span className={`text-[10px] font-semibold shrink-0 ${sevColor}`}>
                        {sevLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
                      {pt.whyItMatters}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* One-Click Apply Patch Cards with Before/After Diff */}
        {!isUser && msg.patches && msg.patches.length > 0 && (
          <div className="space-y-2">
            {msg.patches.map((patch) => {
              const showDiff = !!openDiffIds[patch.id];
              return (
                <div
                  key={patch.id}
                  className={`rounded-xl border p-3 space-y-2 transition-colors ${
                    patch.applied
                      ? "bg-violet-50/70 dark:bg-violet-950/30 border-violet-300 dark:border-violet-700"
                      : "bg-zinc-50 dark:bg-[#16161d] border-zinc-200 dark:border-zinc-800 hover:border-violet-400 dark:hover:border-violet-600"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-violet-700 dark:text-violet-400 uppercase tracking-wider">
                        {patch.targetSection}
                        {patch.estimatedPointsGain ? ` · +${patch.estimatedPointsGain} ATS pts` : ""}
                      </span>
                      <p className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                        {patch.label}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-expanded={showDiff}
                        onClick={() => onToggleDiff(patch.id)}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                        title="Preview Before vs After change"
                      >
                        <GitCompare className="w-3 h-3" />
                        <span>{showDiff ? "Hide Diff" : "Diff"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopy(patch.id, patch.afterText)}
                        className="p-1.5 rounded-lg bg-white dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                        title="Copy suggestion"
                        aria-label="Copy suggestion"
                      >
                        {copiedId === patch.id ? (
                          <Check className="w-3 h-3 text-violet-600 dark:text-violet-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>

                  {showDiff && patch.beforeText ? (
                    <div className="space-y-1.5 text-[11px] rounded-lg bg-white dark:bg-[#09090b] p-2.5 border border-zinc-200 dark:border-zinc-800">
                      <div className="text-rose-700 dark:text-rose-300 line-through decoration-rose-400/70">
                        - {patch.beforeText}
                      </div>
                      <div className="text-violet-700 dark:text-violet-300 font-medium">
                        + {patch.afterText}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-800 dark:text-zinc-200 bg-white dark:bg-[#09090b] p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 leading-relaxed">
                      {patch.afterText}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    {onApplyPatch ? (
                      <button
                        type="button"
                        disabled={patch.applied}
                        onClick={() => onApplyPatch(patch, msg.id)}
                        className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          patch.applied
                            ? "bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200 border border-violet-300 dark:border-violet-700 cursor-default"
                            : "bg-violet-700 hover:bg-violet-600 text-white shadow-xs"
                        }`}
                      >
                        {patch.applied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Applied to Resume</span>
                          </>
                        ) : (
                          <>
                            <Wand2 className="w-3.5 h-3.5" />
                            <span>Apply Fix to Resume</span>
                          </>
                        )}
                      </button>
                    ) : onOpenBuilder ? (
                      <button
                        type="button"
                        onClick={onOpenBuilder}
                        className="w-full py-1.5 px-3 rounded-lg bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <span>Open in Resume Builder</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Follow-up Suggestion Buttons */}
        {!isUser && msg.followUpPrompts && msg.followUpPrompts.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {msg.followUpPrompts.map((fp, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isLoading}
                onClick={() => onSendFollowUp(fp)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#16161d] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                {fp}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
