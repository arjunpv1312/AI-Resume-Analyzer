import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { serializeResumeDataToText } from "./useAtsScoreEngine";
import { applyPatchToSnapshot } from "../utils/resumePatch";
import { apiFetchWithTimeout } from "../utils/apiError";
import type { AtsResumeData } from "../utils/docxExport";
import type { AnalysisResult, AtsChatMessage, AtsResumePatch } from "../types";

export interface BatchUndoSnapshot {
  resumeData: AtsResumeData | null;
  result: AnalysisResult | null;
  chatMessages: AtsChatMessage[];
}

export function buildFallbackAtsResume(
  result: AnalysisResult,
  file: File | null,
  rawText: string
): AtsResumeData {
  return {
    name: file ? file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ") : "Candidate",
    title: result?.careerPath?.topRole || result?.targetRole || "Professional",
    contact: { email: "", phone: "", location: "" },
    summary: result?.summary || rawText.slice(0, 280),
    experience: [
      {
        id: "exp_1",
        company: "Primary Experience",
        position: result?.careerPath?.topRole || result?.targetRole || "Specialist",
        duration: "Current",
        bulletPoints: (result?.bulletPointAnalysis || [])
          .slice(0, 4)
          .map((b: any) => b?.improved || b?.original)
          .filter(Boolean),
      },
    ],
    education: [],
    skills: {
      core: result?.foundSkills || [],
    },
    estimatedAtsScore: result?.overallScore || 75,
  };
}

export function mergeBatchPatchedAnalysis(params: {
  result: AnalysisResult;
  updatedResume: AtsResumeData;
  updatedPlainText: string;
  entries: { patch: AtsResumePatch; messageId: string }[];
  serverScoreData?: any;
  scoreFallback?: boolean;
}): AnalysisResult {
  const { result, updatedResume, updatedPlainText, entries, serverScoreData, scoreFallback } =
    params;

  let nextFormatting = result.atsAnalysis?.formattingScore ?? 75;
  let nextBulletQuality = result.atsAnalysis?.bulletPointQualityScore ?? 72;
  let nextKeywordDensity = result.atsAnalysis?.keywordDensity ?? 70;
  let nextAtsCompatibility = result.atsCompatibility ?? 75;
  let nextFoundKeywords = result.atsAnalysis?.jobKeywordsFound || [];
  let nextMissingKeywords = result.atsAnalysis?.jobKeywordsMissing || [];
  let nextOverallScore = result.overallScore;

  if (serverScoreData && typeof serverScoreData === "object") {
    if (typeof serverScoreData.formattingScore === "number") {
      nextFormatting = serverScoreData.formattingScore;
    }
    if (typeof serverScoreData.bulletPointQualityScore === "number") {
      nextBulletQuality = serverScoreData.bulletPointQualityScore;
    }
    if (typeof serverScoreData.keywordDensity === "number") {
      nextKeywordDensity = serverScoreData.keywordDensity;
    }
    if (typeof serverScoreData.overallAtsScore === "number") {
      nextAtsCompatibility = Math.max(result.atsCompatibility, serverScoreData.overallAtsScore);
    }
    if (
      Array.isArray(serverScoreData.jobKeywordsFound) &&
      serverScoreData.jobKeywordsFound.length > 0
    ) {
      nextFoundKeywords = Array.from(
        new Set([...nextFoundKeywords, ...serverScoreData.jobKeywordsFound])
      );
    }
    if (Array.isArray(serverScoreData.jobKeywordsMissing)) {
      nextMissingKeywords = serverScoreData.jobKeywordsMissing;
    }
    const addedSkills = entries.flatMap((e) => e.patch.skillsToAdd || []);
    if (addedSkills.length > 0) {
      const addedLower = new Set(addedSkills.map((s) => s.toLowerCase()));
      nextFoundKeywords = Array.from(new Set([...nextFoundKeywords, ...addedSkills]));
      nextMissingKeywords = nextMissingKeywords.filter((k) => !addedLower.has(k.toLowerCase()));
    }
    nextOverallScore = Math.min(
      99,
      Math.max(
        result.overallScore,
        Math.round(nextAtsCompatibility * 0.45 + nextFormatting * 0.25 + nextBulletQuality * 0.3)
      )
    );
  } else if (scoreFallback) {
    nextOverallScore = Math.min(99, result.overallScore + Math.min(8, entries.length * 2));
    nextFormatting = Math.min(99, nextFormatting + 4);
    nextBulletQuality = Math.min(99, nextBulletQuality + 5);
  }

  const addedSkillTokens = entries.flatMap((e) => e.patch.skillsToAdd || []);
  const mergedFoundSkills = Array.from(
    new Set([...(result.foundSkills || []), ...addedSkillTokens, ...nextFoundKeywords])
  );
  const mergedFoundLower = new Set(mergedFoundSkills.map((s) => s.toLowerCase()));
  const updatedMissingSkills = (result.missingSkills || []).filter(
    (s) => !mergedFoundLower.has(s.toLowerCase())
  );

  return {
    ...result,
    overallScore: nextOverallScore,
    atsCompatibility: nextAtsCompatibility,
    formattingHealthScore: nextFormatting,
    summary: updatedResume.summary || result.summary,
    foundSkills: mergedFoundSkills,
    missingSkills: updatedMissingSkills,
    atsAnalysis: {
      ...result.atsAnalysis,
      formattingScore: nextFormatting,
      bulletPointQualityScore: nextBulletQuality,
      keywordDensity: nextKeywordDensity,
      jobKeywordsFound: nextFoundKeywords,
      jobKeywordsMissing: nextMissingKeywords,
    },
    atsMetadata: {
      ...(result.atsMetadata || {}),
      rawText: updatedPlainText,
    },
  };
}

export interface UseBatchPatchWorkflowOptions {
  result: AnalysisResult | null;
  file: File | null;
  jobDescription: string;
  sharedResumeData: AtsResumeData | null;
  sharedChatMessages: AtsChatMessage[];
  setSharedResumeData: Dispatch<SetStateAction<AtsResumeData | null>>;
  setResult: Dispatch<SetStateAction<AnalysisResult | null>>;
  setSharedChatMessages: Dispatch<SetStateAction<AtsChatMessage[]>>;
  setSnapshotToast: Dispatch<SetStateAction<string | null>>;
}

export function useBatchPatchWorkflow({
  result,
  file,
  jobDescription,
  sharedResumeData,
  sharedChatMessages,
  setSharedResumeData,
  setResult,
  setSharedChatMessages,
  setSnapshotToast,
}: UseBatchPatchWorkflowOptions) {
  const [isBatchApplyingPatches, setIsBatchApplyingPatches] = useState(false);
  const [batchUndoSnapshot, setBatchUndoSnapshot] = useState<BatchUndoSnapshot | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showTemporaryToast = (message: string, durationMs: number) => {
    setSnapshotToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setSnapshotToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  };

  const handleApplyBatchPatchesFromDrawer = async (
    entries: { patch: AtsResumePatch; messageId: string }[]
  ) => {
    if (!result || entries.length === 0 || isBatchApplyingPatches) return;
    setIsBatchApplyingPatches(true);
    try {
      const undoBaseline: BatchUndoSnapshot = {
        resumeData: sharedResumeData ? JSON.parse(JSON.stringify(sharedResumeData)) : null,
        result: JSON.parse(JSON.stringify(result)),
        chatMessages: JSON.parse(JSON.stringify(sharedChatMessages)),
      };

      let baseResume: AtsResumeData | null = sharedResumeData;
      const rawText =
        result?.atsMetadata?.rawText ||
        result?.resumeRewriteDraft ||
        result?.summary ||
        result?.executiveSummary ||
        "";

      if (!baseResume) {
        try {
          const genRes = await apiFetchWithTimeout("/api/generate-ats-resume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            timeoutMs: 45_000,
            body: JSON.stringify({
              resumeText: rawText,
              jobDescription,
              analysisResult: result,
            }),
          });
          const genData = await genRes.json();
          if (genRes.ok && genData?.name) {
            baseResume = genData;
          }
        } catch {
          // Fall back to deterministic structure from current analysis below
        }
      }

      if (!baseResume) {
        baseResume = buildFallbackAtsResume(result, file, rawText);
      }

      const updatedResume = entries.reduce(
        (acc, entry) => applyPatchToSnapshot(acc, entry.patch),
        baseResume
      );
      const updatedPlainText = serializeResumeDataToText(updatedResume);

      let serverScoreData: any = undefined;
      let scoreFallback = false;

      try {
        const rescoreRes = await apiFetchWithTimeout("/api/ats-analyze-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          timeoutMs: 15_000,
          body: JSON.stringify({
            resumeText: updatedPlainText,
            jobDescription,
            fileName: file?.name || "Draft_Resume.pdf",
          }),
        });
        if (rescoreRes.ok) {
          serverScoreData = await rescoreRes.json();
        } else {
          scoreFallback = true;
        }
      } catch {
        scoreFallback = true;
      }

      const updatedResult = mergeBatchPatchedAnalysis({
        result,
        updatedResume,
        updatedPlainText,
        entries,
        serverScoreData,
        scoreFallback,
      });

      const appliedPairKeys = new Set(entries.map((e) => `${e.messageId}::${e.patch.id}`));
      setBatchUndoSnapshot(undoBaseline);
      setSharedResumeData(updatedResume);
      setResult(updatedResult);
      setSharedChatMessages((prev) =>
        prev.map((m) => ({
          ...m,
          patches: m.patches?.map((p) =>
            appliedPairKeys.has(`${m.id}::${p.id}`) ? { ...p, applied: true } : p
          ),
        }))
      );
      showTemporaryToast(
        `Applied ${entries.length} ATS patches · Score updated to ${updatedResult.overallScore}%`,
        3500
      );
    } finally {
      setIsBatchApplyingPatches(false);
    }
  };

  const handleUndoBatchFromDrawer = () => {
    if (!batchUndoSnapshot) return;
    setSharedResumeData(batchUndoSnapshot.resumeData);
    if (batchUndoSnapshot.result) {
      setResult(batchUndoSnapshot.result);
    }
    setSharedChatMessages(batchUndoSnapshot.chatMessages);
    setBatchUndoSnapshot(null);
    showTemporaryToast("Reverted batch ATS optimization", 3000);
  };

  const resetBatchPatchState = () => {
    setBatchUndoSnapshot(null);
    setIsBatchApplyingPatches(false);
  };

  return {
    isBatchApplyingPatches,
    batchUndoSnapshot,
    handleApplyBatchPatchesFromDrawer,
    handleUndoBatchFromDrawer,
    resetBatchPatchState,
  };
}
