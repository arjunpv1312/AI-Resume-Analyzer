import { useState, useEffect, useRef } from "react";
import type { AtsResumeData } from "../utils/docxExport";
import { apiFetchWithTimeout } from "../utils/apiError";
import {
  buildClientTokenSet,
  computeSectionStrengths,
  hasKeywordIndexed,
  METRIC_IMPACT_RX,
  serializeResumeDataToText,
  WEAK_PHRASE_RX,
  type SectionStrengthMetric,
} from "./atsScoreEngineUtils";

export type { SectionStrengthMetric } from "./atsScoreEngineUtils";
export { serializeResumeDataToText } from "./atsScoreEngineUtils";

export interface AtsEngineResult {
  liveScore: number;
  rulesScore: number;
  formattingScore: number;
  bulletQualityScore: number;
  keywordCoveragePct: number;
  flags: string[];
  weakPhrasesDetected: string[];
  sectionMetrics: SectionStrengthMetric[];
  jobKeywordsFound: string[];
  jobKeywordsMissing: string[];
  isCalculating: boolean;
}


/**
 * Hook calling the ATS analyzer engine whenever the resume text content is modified,
 * using O(N) inverted indexing for instant client scoring before async server sync.
 */
export function useAtsScoreEngine({
  resumeData,
  jobDescription,
  initialScore = 75,
  initialKeywordsMissing = [],
  initialKeywordsFound = [],
}: {
  resumeData: AtsResumeData | null;
  jobDescription: string;
  initialScore?: number;
  initialKeywordsMissing?: string[];
  initialKeywordsFound?: string[];
}): AtsEngineResult {
  const [liveScore, setLiveScore] = useState<number>(initialScore);
  const [rulesScore, setRulesScore] = useState<number>(initialScore);
  const [formattingScore, setFormattingScore] = useState<number>(85);
  const [bulletQualityScore, setBulletQualityScore] = useState<number>(75);
  const [flags, setFlags] = useState<string[]>([]);
  const [weakPhrasesDetected, setWeakPhrasesDetected] = useState<string[]>([]);
  const [sectionMetrics, setSectionMetrics] = useState<SectionStrengthMetric[]>([]);
  const [jobKeywordsFound, setJobKeywordsFound] = useState<string[]>(initialKeywordsFound);
  const [jobKeywordsMissing, setJobKeywordsMissing] = useState<string[]>(initialKeywordsMissing);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);

  const debounceTimerRef = useRef<any>(null);
  const lastAnalyzedTextRef = useRef<string>("");

  useEffect(() => {
    if (!resumeData) return;

    const currentText = serializeResumeDataToText(resumeData);
    if (!currentText.trim()) return;

    const lowerText = currentText.toLowerCase();
    const tokenIndex = buildClientTokenSet(lowerText);
    const missingSet = new Set((initialKeywordsMissing || []).map((m) => m.toLowerCase()));
    const allTrackedKeywords = Array.from(
      new Set([...(initialKeywordsFound || []), ...(initialKeywordsMissing || [])])
    ).filter(Boolean);

    const localFound: string[] = [];
    const localMissing: string[] = [];
    let newlyMatchedCount = 0;

    for (const kw of allTrackedKeywords) {
      if (hasKeywordIndexed(kw, tokenIndex, lowerText)) {
        localFound.push(kw);
        if (missingSet.has(kw.toLowerCase())) {
          newlyMatchedCount++;
        }
      } else {
        localMissing.push(kw);
      }
    }

    // Single-pass quantified bullets & weak-phrase detection
    const bullets = resumeData.experience?.flatMap((e) => e.bulletPoints || []) || [];
    let quantifiedCount = 0;
    const foundWeakSet = new Set<string>();

    for (const b of bullets) {
      if (METRIC_IMPACT_RX.test(b)) {
        quantifiedCount++;
      }
      WEAK_PHRASE_RX.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = WEAK_PHRASE_RX.exec(b)) !== null) {
        foundWeakSet.add(match[1].toLowerCase());
      }
    }
    const foundWeak = Array.from(foundWeakSet);

    const metricRatio = bullets.length > 0 ? quantifiedCount / bullets.length : 0;
    const instantBulletScore = Math.round(metricRatio * 100);
    const instantMetricBonus = Math.round(metricRatio * 10);
    const instantBonus = newlyMatchedCount * 2.5;

    setSectionMetrics(
      computeSectionStrengths(resumeData, quantifiedCount, bullets.length, foundWeak.length)
    );
    setWeakPhrasesDetected(foundWeak);
    setBulletQualityScore(instantBulletScore);
    if (allTrackedKeywords.length > 0) {
      setJobKeywordsFound(localFound);
      setJobKeywordsMissing(localMissing);
    }

    const calculatedInstantScore = Math.min(
      99,
      Math.max(55, Math.round(initialScore + instantBonus + instantMetricBonus - foundWeak.length * 1.5))
    );
    setLiveScore(calculatedInstantScore);

    if (currentText === lastAnalyzedTextRef.current) {
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setIsCalculating(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        lastAnalyzedTextRef.current = currentText;

        const res = await apiFetchWithTimeout("/api/ats-analyze-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          timeoutMs: 12_000,
          body: JSON.stringify({
            resumeText: currentText,
            jobDescription,
            fileName: `${(resumeData.name || "Resume").replace(/\s+/g, "_")}_ATS.pdf`,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (Number.isFinite(data.overallAtsScore)) {
            setLiveScore(Math.max(data.overallAtsScore, calculatedInstantScore));
          }
          if (Number.isFinite(data.rulesScore)) setRulesScore(data.rulesScore);
          if (Number.isFinite(data.formattingScore)) setFormattingScore(data.formattingScore);
          if (Number.isFinite(data.bulletPointQualityScore)) {
            setBulletQualityScore(data.bulletPointQualityScore);
          }
          if (Array.isArray(data.flags)) setFlags(data.flags);
          if (Array.isArray(data.jobKeywordsFound) && data.jobKeywordsFound.length > 0) {
            setJobKeywordsFound(Array.from(new Set([...localFound, ...data.jobKeywordsFound])));
          }
          if (Array.isArray(data.jobKeywordsMissing) && data.jobKeywordsMissing.length > 0) {
            const trulyMissing = data.jobKeywordsMissing.filter(
              (k: string) => !hasKeywordIndexed(k, tokenIndex, lowerText)
            );
            setJobKeywordsMissing(trulyMissing);
          }
        }
      } catch (err) {
        console.warn("Live ATS engine background calculation error:", err);
      } finally {
        setIsCalculating(false);
      }
    }, 350);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [resumeData, jobDescription, initialScore, initialKeywordsMissing, initialKeywordsFound]);

  const totalKw = jobKeywordsFound.length + jobKeywordsMissing.length;
  const keywordCoveragePct = totalKw > 0 ? Math.round((jobKeywordsFound.length / totalKw) * 100) : 100;

  return {
    liveScore,
    rulesScore,
    formattingScore,
    bulletQualityScore,
    keywordCoveragePct,
    flags,
    weakPhrasesDetected,
    sectionMetrics,
    jobKeywordsFound,
    jobKeywordsMissing,
    isCalculating,
  };
}
