import React from "react";
import { Layout, Type } from "lucide-react";
import type { AnalysisResult } from "../types";
import type { FormattingFixesState } from "./ResumeQuickFixToolbar";
import { getCanvasFontFamilyStyle } from "../utils/resumeCanvasFormatter";

interface ResumeCanvasStageProps {
  result: AnalysisResult;
  file: File | null;
  resumeText: string;
  zoomLevel: number;
  fixes: FormattingFixesState;
  showKeywordHeatmap: boolean;
}

export const ResumeCanvasStage: React.FC<ResumeCanvasStageProps> = ({
  result,
  file,
  resumeText,
  zoomLevel,
  fixes,
  showKeywordHeatmap,
}) => {
  const fontFamilyStyle = getCanvasFontFamilyStyle(
    fixes.convertToStandardFont,
    fixes.selectedFont
  );

  return (
    <div className="flex justify-center overflow-x-auto py-4 bg-zinc-100 dark:bg-[#09090b] rounded-3xl p-6 border border-zinc-200 dark:border-zinc-800">
      <div
        style={{
          transform: `scale(${zoomLevel / 100})`,
          transformOrigin: "top center",
          ...fontFamilyStyle,
          ...(fixes.standardizeMargins
            ? { padding: "3rem", margin: "0 auto", maxWidth: "800px" }
            : {}),
        }}
        className={`w-full max-w-3xl bg-white dark:bg-[#111116] border ${
          fixes.standardizeMargins
            ? "border-violet-500 ring-1 ring-violet-500/30 shadow-xl"
            : "border-zinc-200 dark:border-zinc-800 shadow-lg"
        } rounded-2xl p-10 md:p-14 text-zinc-800 dark:text-zinc-200 transition-all duration-200 relative`}
      >
        {/* Active Quick Fix Indicator Overlay */}
        <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-none">
          {fixes.standardizeMargins && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded bg-violet-50 dark:bg-violet-950/90 text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-700/60 text-[10px] font-mono font-bold shadow-xs">
              <Layout className="w-3 h-3 text-violet-600 dark:text-violet-400" />
              <span>1.0" ATS Margins</span>
            </span>
          )}
          {fixes.convertToStandardFont && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded bg-purple-50 dark:bg-purple-950/90 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700/60 text-[10px] font-mono font-bold shadow-xs">
              <Type className="w-3 h-3 text-purple-600 dark:text-purple-400" />
              <span>{fixes.selectedFont}</span>
            </span>
          )}
        </div>

        {/* Header Metadata */}
        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-black tracking-widest text-violet-700 dark:text-violet-400 uppercase">
                Candidate Profile & ATS Blueprint
              </span>
              <h2 className="text-2xl font-black font-display text-zinc-950 dark:text-white mt-1">
                {file?.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ") || "Executive Candidate"}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Target Role:{" "}
                <strong className="text-zinc-900 dark:text-zinc-200">
                  {result.careerPath.topRole || "Executive Mandate"}
                </strong>
              </p>
            </div>

            <div className="flex flex-col items-end">
              <span className="text-3xl font-black font-display text-violet-700 dark:text-violet-400 tabular-nums">
                {result.overallScore}%
              </span>
              <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                ATS Match Score
              </span>
            </div>
          </div>
        </div>

        {/* Heatmap Legend */}
        {showKeywordHeatmap && (
          <div className="mb-6 p-3 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
            <span className="font-bold text-zinc-600 dark:text-zinc-400">Keyword Heatmap:</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-600 dark:bg-violet-400" />
                <span className="text-violet-700 dark:text-violet-300 font-semibold tabular-nums">
                  {result.foundSkills.length} Found Skills
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 dark:bg-rose-400" />
                <span className="text-rose-700 dark:text-rose-300 font-semibold tabular-nums">
                  {result.missingSkills?.length ?? result.skillGapReport?.length ?? 0} Missing Gaps
                </span>
              </span>
            </div>
          </div>
        )}

        {/* Document Content */}
        <div className="space-y-6 text-sm leading-relaxed whitespace-pre-wrap font-sans">
          {resumeText.split("\n\n").map((section, idx) => {
            const lines = section.split("\n");
            const isHeading =
              lines[0] && lines[0] === lines[0].toUpperCase() && lines[0].length < 60;

            return (
              <div key={`sec-${lines[0]?.slice(0, 20) || idx}-${idx}`} className="space-y-2">
                {isHeading ? (
                  <>
                    <h4 className="text-xs font-black tracking-wider text-violet-700 dark:text-violet-400 uppercase pt-2 border-b border-zinc-100 dark:border-zinc-800 pb-1">
                      {lines[0]}
                    </h4>
                    <p className="text-zinc-700 dark:text-zinc-300 text-xs md:text-sm font-medium">
                      {lines.slice(1).join("\n")}
                    </p>
                  </>
                ) : (
                  <p className="text-zinc-700 dark:text-zinc-300 text-xs md:text-sm font-medium">
                    {section}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Document Footer */}
        <div className="mt-12 pt-6 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
          <span>Verified with Executive ATS Engine</span>
          <span>Page 1 of 1 · Presentation Ready</span>
        </div>
      </div>
    </div>
  );
};
