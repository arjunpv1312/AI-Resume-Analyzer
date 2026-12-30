import type { AnalysisHistoryItem } from "./HistoryComparisonModal";
import {
  calculateScoreImprovement,
  clampComparisonScore,
  type ComparisonMetric,
} from "./HistoryComparisonSections";

export function buildComparisonMetrics(
  item1?: AnalysisHistoryItem,
  item2?: AnalysisHistoryItem
): ComparisonMetric[] {
  if (!item1 || !item2) return [];

  const fmt1 = clampComparisonScore(
    item1.result?.atsAnalysis?.formattingScore ?? item1.result?.formattingHealthScore,
    70
  );
  const fmt2 = clampComparisonScore(
    item2.result?.atsAnalysis?.formattingScore ?? item2.result?.formattingHealthScore,
    70
  );
  const bpq1 = clampComparisonScore(item1.result?.atsAnalysis?.bulletPointQualityScore, 70);
  const bpq2 = clampComparisonScore(item2.result?.atsAnalysis?.bulletPointQualityScore, 70);

  return [
    {
      label: "Overall Match Score",
      v1: clampComparisonScore(item1.result?.overallScore),
      v2: clampComparisonScore(item2.result?.overallScore),
      ...calculateScoreImprovement(item1.result?.overallScore, item2.result?.overallScore),
      color: "from-violet-700 to-purple-600",
    },
    {
      label: "ATS Compatibility",
      v1: clampComparisonScore(item1.result?.atsCompatibility),
      v2: clampComparisonScore(item2.result?.atsCompatibility),
      ...calculateScoreImprovement(
        item1.result?.atsCompatibility,
        item2.result?.atsCompatibility
      ),
      color: "from-violet-600 to-purple-500",
    },
    {
      label: "Skills Vector Match",
      v1: clampComparisonScore(item1.result?.skillsMatch),
      v2: clampComparisonScore(item2.result?.skillsMatch),
      ...calculateScoreImprovement(item1.result?.skillsMatch, item2.result?.skillsMatch),
      color: "from-purple-700 to-violet-500",
    },
    {
      label: "Formatting Health",
      v1: fmt1,
      v2: fmt2,
      ...calculateScoreImprovement(fmt1, fmt2),
      color: "from-zinc-800 to-violet-600 dark:from-violet-500 dark:to-purple-400",
    },
    {
      label: "Bullet Quality",
      v1: bpq1,
      v2: bpq2,
      ...calculateScoreImprovement(bpq1, bpq2),
      color: "from-purple-600 to-rose-500",
    },
  ];
}

export function computeVersionDiffHighlights(
  item1?: AnalysisHistoryItem,
  item2?: AnalysisHistoryItem
): { newlyAddedSkills: string[]; resolvedMissingKeywords: string[] } {
  const skills1 = new Set<string>(
    Array.isArray(item1?.result?.foundSkills) ? item1.result.foundSkills : []
  );
  const skills2 = new Set<string>(
    Array.isArray(item2?.result?.foundSkills) ? item2.result.foundSkills : []
  );
  const newlyAddedSkills = Array.from(skills2).filter((s) => !skills1.has(s));

  const missing1: string[] = Array.isArray(item1?.result?.atsAnalysis?.jobKeywordsMissing)
    ? item1.result.atsAnalysis.jobKeywordsMissing
    : Array.isArray(item1?.result?.missingSkills)
      ? item1.result.missingSkills
      : [];
  const rawMissing2: string[] = Array.isArray(item2?.result?.atsAnalysis?.jobKeywordsMissing)
    ? item2.result.atsAnalysis.jobKeywordsMissing
    : Array.isArray(item2?.result?.missingSkills)
      ? item2.result.missingSkills
      : [];
  const missing2Set = new Set<string>(
    rawMissing2.map((k: string) => String(k).toLowerCase())
  );
  const resolvedMissingKeywords = missing1.filter(
    (k: string) => !missing2Set.has(String(k).toLowerCase())
  );

  return { newlyAddedSkills, resolvedMissingKeywords };
}

export function buildComparisonReportText(
  item1: AnalysisHistoryItem,
  item2: AnalysisHistoryItem,
  newlyAddedSkills: string[]
): string {
  const ovDelta = calculateScoreImprovement(item1.result?.overallScore, item2.result?.overallScore);
  const atsDelta = calculateScoreImprovement(
    item1.result?.atsCompatibility,
    item2.result?.atsCompatibility
  );
  const skDelta = calculateScoreImprovement(item1.result?.skillsMatch, item2.result?.skillsMatch);

  return `RESUME VERSION COMPARISON REPORT:
Baseline (${item1.versionName || item1.fileName}): Overall ${clampComparisonScore(item1.result?.overallScore)}%, ATS ${clampComparisonScore(item1.result?.atsCompatibility)}%, Skills ${clampComparisonScore(item1.result?.skillsMatch)}%
Optimized (${item2.versionName || item2.fileName}): Overall ${clampComparisonScore(item2.result?.overallScore)}%, ATS ${clampComparisonScore(item2.result?.atsCompatibility)}%, Skills ${clampComparisonScore(item2.result?.skillsMatch)}%

IMPROVEMENT DELTA:
• Overall Score: ${ovDelta.pts >= 0 ? "+" : ""}${ovDelta.pts} pts (${ovDelta.pct}% change)
• ATS Compatibility: ${atsDelta.pts >= 0 ? "+" : ""}${atsDelta.pts} pts (${atsDelta.pct}% change)
• Skills Match: ${skDelta.pts >= 0 ? "+" : ""}${skDelta.pts} pts (${skDelta.pct}% change)
• Newly Added Skills: ${newlyAddedSkills.join(", ") || "None"}
`;
}
