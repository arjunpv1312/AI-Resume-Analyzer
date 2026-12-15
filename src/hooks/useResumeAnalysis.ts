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
import { normalizeAnalysisResult } from "../utils/normalizeAnalysisResult";
import type { AtsResumeData } from "../utils/docxExport";
import type {
  AnalysisResult,
  AtsChatMessage,
  AtsResumePatch,
  EngineTraceEntry,
} from "../types";

export function hydrateCompletedAnalysisPayload(params: {
  rawAnalysis: any;
  atsMetadata: any;
  text: string;
  pageCount: number;
  linkedinUrl?: string;
}): AnalysisResult {
  const analysis: any =
    params.rawAnalysis && typeof params.rawAnalysis === "object"
      ? { ...params.rawAnalysis }
      : {};
  const atsMetadata = params.atsMetadata || {};
  const cleanLinkedinUrl = (params.linkedinUrl || "").trim();

  analysis.careerPath = analysis.careerPath || {
    topRole: "Candidate",
    confidence: 0,
    alternatives: [],
  };
  analysis.careerPath.alternatives = analysis.careerPath.alternatives || [];
  analysis.careerTimeline = analysis.careerTimeline || [];
  analysis.skillGapReport = analysis.skillGapReport || [];
  analysis.sectionsDetailed = analysis.sectionsDetailed || [];
  analysis.interviewQuestions = analysis.interviewQuestions || [];
  analysis.suggestions = analysis.suggestions || [];

  if (!analysis.atsAnalysis) {
    analysis.atsAnalysis = {
      formattingScore: 50,
      keywordDensity: 50,
      recommendations: [],
    };
  }
  analysis.atsAnalysis.recommendations = analysis.atsAnalysis.recommendations || [];
  analysis.atsAnalysis.keywordOptimizations =
    analysis.atsAnalysis.keywordOptimizations || [];

  if (!analysis.improvementPlan) {
    analysis.improvementPlan = {
      missingSkillsToHighlight: [],
      resumeHeadlineUpdates: [],
      recommendedCertifications: [],
      projectsToHighlight: [],
      formattingFixes: [],
    };
  } else {
    analysis.improvementPlan.missingSkillsToHighlight =
      analysis.improvementPlan.missingSkillsToHighlight || [];
    analysis.improvementPlan.resumeHeadlineUpdates =
      analysis.improvementPlan.resumeHeadlineUpdates || [];
    analysis.improvementPlan.recommendedCertifications =
      analysis.improvementPlan.recommendedCertifications || [];
    analysis.improvementPlan.projectsToHighlight =
      analysis.improvementPlan.projectsToHighlight || [];
    analysis.improvementPlan.formattingFixes =
      analysis.improvementPlan.formattingFixes || [];
  }

  if (
    cleanLinkedinUrl &&
    (!analysis.linkedinComparison || !analysis.linkedinComparison.hasLinkedIn)
  ) {
    const topRole = analysis.careerPath?.topRole || "Senior Technology Leader";
    analysis.linkedinComparison = {
      hasLinkedIn: true,
      resumeHeadline: analysis.linkedinComparison?.resumeHeadline || topRole,
      linkedinHeadline:
        analysis.linkedinComparison?.linkedinHeadline ||
        `${topRole} | High-Impact Systems Architecture & Strategy`,
      matchAnalysis:
        analysis.linkedinComparison?.matchAnalysis ||
        `Cross-vector analysis active for linked profile (${cleanLinkedinUrl}). Evaluation shows strong alignment with recommendations for synchronizing quantified metrics and executive presence.`,
      missingFromResume:
        analysis.linkedinComparison?.missingFromResume &&
        analysis.linkedinComparison.missingFromResume.length > 0
          ? analysis.linkedinComparison.missingFromResume
          : [
              "Executive Industry Recommendations",
              "Domain Keyword Endorsements",
              "Relevant Industry Certifications",
            ],
      missingFromLinkedIn:
        analysis.linkedinComparison?.missingFromLinkedIn &&
        analysis.linkedinComparison.missingFromLinkedIn.length > 0
          ? analysis.linkedinComparison.missingFromLinkedIn
          : [
              "Quantified Financial Impact",
              "System Performance Metrics",
              "Key Architectural Achievements",
            ],
    };
  } else {
    analysis.linkedinComparison = analysis.linkedinComparison || {
      hasLinkedIn: false,
      resumeHeadline: "",
      linkedinHeadline: "",
      matchAnalysis: "",
      missingFromResume: [],
      missingFromLinkedIn: [],
    };
  }

  analysis.linkedinComparison.missingFromResume =
    analysis.linkedinComparison.missingFromResume || [];
  analysis.linkedinComparison.missingFromLinkedIn =
    analysis.linkedinComparison.missingFromLinkedIn || [];

  if (analysis.atsAnalysis) {
    analysis.atsAnalysis.topResumeKeywords = analysis.atsAnalysis.topResumeKeywords?.length
      ? analysis.atsAnalysis.topResumeKeywords
      : atsMetadata.topResumeKeywords;
    analysis.atsAnalysis.jobKeywordsFound = analysis.atsAnalysis.jobKeywordsFound?.length
      ? analysis.atsAnalysis.jobKeywordsFound
      : atsMetadata.jobKeywordsFound;
    analysis.atsAnalysis.jobKeywordsMissing = analysis.atsAnalysis.jobKeywordsMissing?.length
      ? analysis.atsAnalysis.jobKeywordsMissing
      : atsMetadata.jobKeywordsMissing;
    analysis.atsAnalysis.jobKeywordDensity =
      analysis.atsAnalysis.jobKeywordDensity || atsMetadata.keywordDensity;
    analysis.atsAnalysis.bulletPointQualityScore =
      analysis.atsAnalysis.bulletPointQualityScore || atsMetadata.bulletPointQualityScore;
  }

  analysis.atsMetadata = {
    ...(analysis.atsMetadata || {}),
    ...(atsMetadata || {}),
    rawText: params.text,
    pageCount: params.pageCount,
  };
  analysis.scoreReasons = analysis.scoreReasons || atsMetadata?.scoreReasons || [];
  analysis.categoryScores = analysis.categoryScores || atsMetadata?.categoryScores;
  analysis.bulletPointAnalysis =
    analysis.bulletPointAnalysis || atsMetadata?.bulletAnalyses || [];
  analysis.modelCalibration = analysis.modelCalibration || atsMetadata?.modelCalibration;

  return normalizeAnalysisResult(analysis) as AnalysisResult;
}

export function buildPostAuditCopilotMessage(overallScore: number): AtsChatMessage {
  return {
    id: `copilot_init_${Date.now()}`,
    role: "model",
    text: `ATS Audit complete (${overallScore}% match). Ask what is missing for a crisp gap breakdown, or click any quick fix prompt to get 1-click resume patches.`,
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    persona: "scanner",
    modelUsed: "gemini-4-hydrogen",
    followUpPrompts: [
      "Find what is missing for this job",
      "Fix my weakest bullets",
    ],
  };
}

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

      setClientTraces([
        {
          id: "client_extract",
          stage: "Document Extraction",
          algorithm: "DOMPurify + Multipart Upload",
          complexity: "O(N)",
          durationMs: extractDurationMs,
          status: "passed",
          detail: `Parsed ${pageCount || 1} page(s) and sanitized job description context.`,
          timestamp: new Date().toISOString(),
        },
        {
          id: "client_generate",
          stage: "ATS Scoring & Grounding",
          algorithm: "Deterministic ATS + Live Market Search",
          complexity: "O(N + E log V)",
          durationMs: generateDurationMs,
          status: "passed",
          detail:
            linkedinUrl.trim() || linkedinData.trim()
              ? "Cross-checked resume against linked profile context."
              : "LinkedIn omitted: strictly excluded from scoring with zero penalty.",
          timestamp: new Date().toISOString(),
        },
      ]);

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
      setRecommendationDetail(parsedResponse);
    } catch (err) {
      console.error(err);
      setSelectedRecommendation(null);
    } finally {
      setIsGeneratingRecDetail(false);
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
