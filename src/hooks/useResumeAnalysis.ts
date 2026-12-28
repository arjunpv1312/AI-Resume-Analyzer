import { useEffect, useRef, useState } from "react";
import DOMPurify from "dompurify";
import type { Dispatch, SetStateAction } from "react";
import {
  apiFetchWithTimeout,
  ApiRequestError,
  extractApiErrorMessage,
  isAbortError,
  parseApiErrorResponse,
} from "../utils/apiError";
import {
  buildAnalysisClientTraces,
  buildPostAuditCopilotMessage,
  hydrateCompletedAnalysisPayload,
} from "../utils/resumeAnalysisHydration";
import type { AtsResumeData } from "../utils/docxExport";
import type {
  AnalysisResult,
  AtsChatMessage,
  AtsResumePatch,
  EngineTraceEntry,
} from "../types";

export { buildPostAuditCopilotMessage, hydrateCompletedAnalysisPayload };

export interface UseResumeAnalysisOptions {
  file: File | null;
  setFile: Dispatch<SetStateAction<File | null>>;
  pastedResumeText: string;
  jobDescription: string;
  linkedinUrl: string;
  linkedinData: string;
  portfolioUrl: string;
  setError: Dispatch<SetStateAction<string | null>>;
  setResult: Dispatch<SetStateAction<AnalysisResult | null>>;
  setSharedResumeData: Dispatch<SetStateAction<AtsResumeData | null>>;
  setPendingPatchToApply: Dispatch<
    SetStateAction<{ patch: AtsResumePatch; messageId: string } | null>
  >;
  setSharedChatMessages: Dispatch<SetStateAction<AtsChatMessage[]>>;
  saveToHistory: (
    analysis: AnalysisResult,
    targetFile: File,
    jd: string,
    resumeDataSnap?: AtsResumeData | null,
    rawText?: string
  ) => void;
}

export function useResumeAnalysis({
  file,
  setFile,
  pastedResumeText,
  jobDescription,
  linkedinUrl,
  linkedinData,
  portfolioUrl,
  setError,
  setResult,
  setSharedResumeData,
  setPendingPatchToApply,
  setSharedChatMessages,
  saveToHistory,
}: UseResumeAnalysisOptions) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState<string>("");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [clientTraces, setClientTraces] = useState<EngineTraceEntry[]>([]);
  const [selectedRecommendation, setSelectedRecommendation] = useState<string | null>(null);
  const [recommendationDetail, setRecommendationDetail] = useState<{
    explanation: string;
    examples: string[];
  } | null>(null);
  const [isGeneratingRecDetail, setIsGeneratingRecDetail] = useState(false);

  const isMountedRef = useRef(true);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const analyzeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      analyzeAbortRef.current?.abort();
      if (analyzeTimerRef.current) clearInterval(analyzeTimerRef.current);
    };
  }, []);

  const abortAnalysis = () => {
    analyzeAbortRef.current?.abort();
    analyzeAbortRef.current = null;
    if (analyzeTimerRef.current) {
      clearInterval(analyzeTimerRef.current);
      analyzeTimerRef.current = null;
    }
    setIsAnalyzing(false);
  };

  const resetAnalysisLifecycle = () => {
    abortAnalysis();
    setClientTraces([]);
    setSelectedRecommendation(null);
    setRecommendationDetail(null);
    setIsGeneratingRecDetail(false);
    setAnalysisStep("");
    setElapsedTime(0);
  };

  const analyzeResume = async () => {
    const trimmedPaste = pastedResumeText.trim();
    const activeFile =
      file ||
      (trimmedPaste
        ? new File([trimmedPaste], "Pasted_Resume.txt", { type: "text/plain" })
        : null);

    if (!activeFile) {
      setError("Upload a resume file or paste resume text to run an analysis.");
      return;
    }

    if (!file && activeFile) {
      setFile(activeFile);
    }

    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;
    if (analyzeTimerRef.current) clearInterval(analyzeTimerRef.current);

    setIsAnalyzing(true);
    setError(null);
    setElapsedTime(0);
    setAnalysisStep("Preparing resume analysis...");
    const startTime = Date.now();
    const timer = setInterval(() => {
      if (isMountedRef.current) {
        setElapsedTime((Date.now() - startTime) / 1000);
      }
    }, 100);
    analyzeTimerRef.current = timer;

    try {
      const healthCheck = await apiFetchWithTimeout("/api/health", {
        signal: controller.signal,
        timeoutMs: 5_000,
      }).catch(() => null);
      if (controller.signal.aborted || !isMountedRef.current) return;
      if (!healthCheck || !healthCheck.ok) {
        console.warn("Health check returned non-OK. Continuing with analysis request...");
      }

      setAnalysisStep("Sanitizing inputs & formatting document...");
      const cleanJD = DOMPurify.sanitize(jobDescription);

      const formData = new FormData();
      formData.append("resume", activeFile);
      formData.append("jobDescription", cleanJD);
      if (linkedinUrl) {
        formData.append("linkedinUrl", DOMPurify.sanitize(linkedinUrl));
      }

      setAnalysisStep("Extracting resume sections and text...");

      const extractT0 = performance.now();
      const extractionResponse = await apiFetchWithTimeout("/api/analyze", {
        method: "POST",
        body: formData,
        signal: controller.signal,
        timeoutMs: 45_000,
      });

      if (!extractionResponse.ok) {
        const parsedError = await parseApiErrorResponse(
          extractionResponse,
          "Cognitive extraction failed."
        );
        throw new ApiRequestError(parsedError);
      }

      const contentType = extractionResponse.headers.get("content-type");
      const handledBy = extractionResponse.headers.get("X-Handled-By");

      if (!contentType || !contentType.includes("application/json")) {
        const textError = await extractionResponse.text();
        console.error(
          `Incompatible format from ${handledBy || "Unknown Engine"}. CT: ${contentType}. Body:`,
          textError.substring(0, 200)
        );
        throw new Error(
          "Neural response synchronization failed: Invalid data format received. Try a different file format."
        );
      }

      const extractDurationMs = Math.round((performance.now() - extractT0) * 10) / 10;
      setAnalysisStep("Evaluating ATS compatibility and skill match...");
      const { text, pageCount, atsMetadata } = await extractionResponse.json();

      setAnalysisStep("Generating live benchmarks and action plan...");

      const generateT0 = performance.now();
      const generationResponse = await apiFetchWithTimeout("/api/generate-analysis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        timeoutMs: 60_000,
        body: JSON.stringify({
          text,
          jobDescription,
          pageCount,
          atsMetadata,
          linkedinUrl,
          linkedinData,
          portfolioUrl,
        }),
      });

      if (!generationResponse.ok) {
        const parsedError = await parseApiErrorResponse(
          generationResponse,
          "Analysis service is temporarily unavailable. Please retry in a moment."
        );
        throw new ApiRequestError(parsedError);
      }

      const generateDurationMs = Math.round((performance.now() - generateT0) * 10) / 10;
      setAnalysisStep("Finalizing scorecard...");

      const analysis: AnalysisResult = await generationResponse.json();
      if (controller.signal.aborted || !isMountedRef.current) return;

      setClientTraces(
        buildAnalysisClientTraces({
          pageCount,
          extractDurationMs,
          generateDurationMs,
          hasLinkedInContext: Boolean(linkedinUrl.trim() || linkedinData.trim()),
        })
      );

      const normalizedAnalysis = hydrateCompletedAnalysisPayload({
        rawAnalysis: analysis,
        atsMetadata,
        text,
        pageCount,
        linkedinUrl,
      });

      setResult(normalizedAnalysis);
      setSharedResumeData(null);
      setPendingPatchToApply(null);
      setSharedChatMessages([buildPostAuditCopilotMessage(normalizedAnalysis.overallScore)]);
      saveToHistory(normalizedAnalysis, activeFile, jobDescription, null, text);
    } catch (err: any) {
      if (isAbortError(err) || controller.signal.aborted) {
        return;
      }
      console.error("Analysis Error:", err);
      if (isMountedRef.current) {
        setError(
          extractApiErrorMessage(err, "Interruption in analysis processing. Please retry.")
        );
      }
    } finally {
      clearInterval(timer);
      if (analyzeTimerRef.current === timer) {
        analyzeTimerRef.current = null;
      }
      if (isMountedRef.current && analyzeAbortRef.current === controller) {
        setIsAnalyzing(false);
        analyzeAbortRef.current = null;
      }
    }
  };

  const handleExpandRecommendation = async (recommendation: string) => {
    if (selectedRecommendation === recommendation) {
      setSelectedRecommendation(null);
      return;
    }

    setSelectedRecommendation(recommendation);
    setRecommendationDetail(null);
    setIsGeneratingRecDetail(true);

    try {
      const response = await apiFetchWithTimeout("/api/expand-recommendation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        timeoutMs: 30_000,
        body: JSON.stringify({ recommendation, jobDescription }),
      });

      if (!response.ok) {
        const parsedError = await parseApiErrorResponse(
          response,
          "Intelligence processing failed."
        );
        throw new ApiRequestError(parsedError);
      }

      const parsedResponse = await response.json();
      if (isMountedRef.current) {
        setRecommendationDetail(parsedResponse);
      }
    } catch (err) {
      console.error(err);
      if (isMountedRef.current) {
        setSelectedRecommendation(null);
      }
    } finally {
      if (isMountedRef.current) {
        setIsGeneratingRecDetail(false);
      }
    }
  };

  return {
    isAnalyzing,
    analysisStep,
    elapsedTime,
    clientTraces,
    setClientTraces,
    selectedRecommendation,
    setSelectedRecommendation,
    recommendationDetail,
    isGeneratingRecDetail,
    analyzeResume,
    handleExpandRecommendation,
    abortAnalysis,
    resetAnalysisLifecycle,
  };
}
